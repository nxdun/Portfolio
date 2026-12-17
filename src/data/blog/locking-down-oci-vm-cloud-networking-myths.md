---
title: "Locking Down an Exposed OCI VM: 4 Cloud Networking Myths I Had to Unlearn"
author: Nadun Lakshan
pubDatetime: 2026-12-17T14:00:00+05:30
slug: locking-down-oci-vm-cloud-networking-myths
featured: true
draft: false
tags:
  - oci
  - networking
  - linux
  - security
  - tailscale
description: "Auditing an old Oracle Cloud free-tier account exposed 2.4 GB of SSH bot-scan journal bloat and 4 flawed mental models about OCI VCNs, Security Lists, NSGs, and Tailscale."
---

Years ago, before my DevOps internship, I spun up Oracle Cloud (OCI) Always Free VMs and opened `0.0.0.0/0` ingress on everything so I wouldn't have to deal with firewall errors while testing.

This week I audited that old account. On a 4-day-old VM, `sshd` had already logged **1,486** failed login and invalid-user probes. On an older VM in the same subnet, running `journalctl -u ssh` hung completely—automated SSH scanners had bloated the binary journal to **2.4 GB** on free-tier storage until `journalctl` choked trying to scan it.

Here is the real damage, the 4 cloud networking assumptions I got wrong while fixing it, and how I eliminated public port 22 completely using OCI Network Security Groups (NSGs) and Tailscale.

## The Baseline: What Open Port 22 Actually Looks Like

Because `journalctl` stalled on the older VM, I bypassed it and inspected the rotated plain-text logs in `/var/log/auth.log`:

```bash
$ sudo journalctl --disk-usage
Archived and active journals take up 2.4G in the file system.

$ sudo grep -cE "Failed password|Invalid user" /var/log/auth.log
2271

$ sudo grep -oP 'Invalid user \K\S+' /var/log/auth.log | sort | uniq -c | sort -nr | head -n 5
    487 admin
    368 user
    261 debian
     29 deploy
     27 github-runner
```

That was **2,271 probes in roughly 4 days** on a single idle IP—not just generic `admin` and `debian` guesses, but targeted CI/CD accounts like `deploy` and `github-runner`.

Before touching the network, I reclaimed the disk and set a hard retention ceiling on `journald`:

```bash
sudo journalctl --vacuum-size=100M
# Vacuuming done, freed 2.3G of archived journals

sudo mkdir -p /etc/systemd/journald.conf.d
printf "[Journal]\nSystemMaxUse=100M\nMaxRetentionSec=14day\n" \
  | sudo tee /etc/systemd/journald.conf.d/99-cap.conf
sudo systemctl restart systemd-journald
```

## 4 Cloud Networking Myths I Had to Unlearn

Instead of blindly copying rules, I mapped the packet path from the public internet down to `sshd`—and caught four flaws in my own mental model.

### 1. "No NSG attached means allow-all"
**Reality:** OCI is **deny-by-default**. When a VM's VNIC has no NSG assigned, the NSG layer contributes zero allow rules. My VMs were exposed strictly because the **Subnet Security List** had a wide-open `0.0.0.0/0` ingress rule.

### 2. "Traffic evaluates Security List first, then NSG sequentially"
**Reality:** At the VNIC boundary, OCI merges Subnet Security Lists and VNIC NSGs using **logical `OR`** (the union of all allow rules).

My first instinct was to leave TCP 22 open on the Subnet Security List as an "emergency lockout switch" while locking down individual NSGs. Because of `OR` logic, that single subnet rule overrides every NSG in the subnet and keeps port 22 exposed everywhere.

The real reason NSGs exist is **micro-segmentation**: you can isolate per-workload rules on individual VNICs without creating a separate subnet and duplicated Security List per VM. If you ever get locked out, the safe recovery path is an OCI Instance Console Connection or a temporary `/32` rule for your current IP—never a permanent `0.0.0.0/0` fallback.

### 3. "The VNIC firewall is just the VM's `iptables`/`ufw`"
**Reality:** These are two completely different trust boundaries:
* **VNIC (Security Lists + NSGs):** Enforced at the **hypervisor/cloud network layer**. Even if an attacker gets `root` inside the Linux guest, they cannot bypass VNIC rules without separate cloud IAM permissions.
* **`iptables` / `ufw`:** Enforced inside the **Linux kernel** (OS layer).

Both matter for defense in depth, but they are not interchangeable.

### 4. "Mirror common egress rules in both Security List and NSG"
**Reality:** Redundant. Put shared baseline rules (like standard outbound egress) once in the Subnet Security List, and keep NSGs focused exclusively on per-VM ingress deltas.

## The Actual Packet Path

Once those four misconceptions were stripped out, the real request lifecycle became clean:

```text
Internet
  -> Public IP
  -> Internet Gateway (1:1 NAT to Private IP)
  -> VCN Route Table
  -> Subnet
  -> VNIC [Evaluates (Subnet Security List OR VNIC NSG) — Deny by Default]
  -> Linux Kernel Firewall (ufw / iptables)
  -> Application / tailscaled (UDP 41641)
```

## The Fix: Zero Public SSH with Tailscale

Moving SSH to a non-standard port only reduces log noise for a few hours before scanners sweep higher ports. The clean fix is removing public SSH altogether and routing management traffic over a WireGuard mesh via Tailscale.

### 1. Lock SSH to `tailscale0` at the OS layer
Before dropping cloud rules, restrict the host firewall so `sshd` only accepts connections arriving over the Tailscale interface (keep your active session open and test in a second terminal):

```bash
sudo ufw allow in on tailscale0 to any port 22 proto tcp
sudo ufw status numbered
# Remove the old generic 22/tcp rule by index:
sudo ufw delete <RULE_NUM>
```

*(Note: Firewalling on `tailscale0` is safer than hardcoding `ListenAddress` in `sshd_config`, which can fail on reboot if `sshd` starts before `tailscaled` brings up the `100.x.y.z` interface.)*

### 2. Strip TCP 22 from OCI and open UDP 41641
* **Subnet Security List:** Keep baseline egress; remove `0.0.0.0/0 -> TCP 22` completely.
* **VM NSG:** Allow inbound **UDP `41641`**.

One nuance worth knowing: Tailscale does **not** strictly require inbound UDP 41641 to work—it traverses NAT using outbound connections and falls back to encrypted DERP relays. Opening UDP 41641 on the NSG upgrades connections from relayed traffic to direct peer-to-peer WireGuard tunnels with lower latency.

## Verification

Tested from an external Windows machine over Wi-Fi after applying the rules:

**1. Public TCP 22 is silently dropped at the OCI VNIC boundary (timed out, not rejected by OS):**

```powershell
PS> Test-NetConnection -ComputerName 203.0.113.10 -Port 22
WARNING: TCP connect to (203.0.113.10 : 22) failed
WARNING: Ping to 203.0.113.10 failed with status: TimedOut

ComputerName           : 203.0.113.10
RemotePort             : 203.0.113.10
RemotePort             : 22
TcpTestSucceeded       : False
```

**2. Tailscale establishes a direct P2P tunnel over UDP 41641 (no DERP relay):**

```powershell
PS> tailscale ping 100.64.0.10
pong from oci-vm-01 (100.64.0.10) via 203.0.113.10:41641 in 52ms
```

**3. Public SSH scan noise drops to zero:**

After the cutover, failed SSH probes on the newly hardened VM stopped at the exact timestamp the Security List rule was removed—no more `journald` bloat, no exposed management ports, and direct 52ms access over WireGuard.
