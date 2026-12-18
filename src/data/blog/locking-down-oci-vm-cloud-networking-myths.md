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

Before my DevOps internship, I spun up [Oracle Cloud (OCI) Always Free VMs](https://www.oracle.com/apac/cloud/free/) and opened `0.0.0.0/0` <abbr title="Inbound traffic coming from the internet">ingress</abbr> on everything. I did not understand cloud firewalls at the time and just wanted stuff to connect.

This week I finally went back to clean up that account. On my **230+ day-old VM**, running `journalctl -u ssh` just hung. Automated SSH scanners had filled the binary journal to **2.4 GB** on free-tier storage, and `journalctl` choked trying to read it. Even a fresh **4-day-old VM** sitting in the same subnet already had **1,486** failed SSH probes.

## The Log Damage

Since `journalctl` timed out on the older VM, I checked the rotated plain-text logs in `/var/log/auth.log` instead:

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

2,271 hits in a single 4-day log rotation on an idle IP. Along with the usual `admin` and `debian` noise, bots were actively probing `deploy` and `github-runner`.

First step was reclaiming disk space and capping `journald` so this cannot happen again:

```bash
sudo journalctl --vacuum-size=100M
# Vacuuming done, freed 2.3G of archived journals

sudo mkdir -p /etc/systemd/journald.conf.d
printf "[Journal]\nSystemMaxUse=100M\nMaxRetentionSec=14day\n" \
  | sudo tee /etc/systemd/journald.conf.d/99-cap.conf
sudo systemctl restart systemd-journald
```

## 4 Things I Got Wrong About OCI Networking

_(If you come from AWS: OCI's `VCN` is a `VPC`, and an `NSG` is roughly a `Security Group`.)_

Instead of guessing rules, I traced a packet from the public internet down to `sshd` and wrote down my assumptions first. Four of them were flat-out wrong.

### 1. Assuming "no NSG attached" meant allow-all

OCI is deny-by-default. Neither of my VMs had an NSG attached to their <abbr title="Virtual Network Interface Card">VNIC</abbr>, which means the NSG layer was allowing nothing. The only reason the VMs were wide open was the `0.0.0.0/0` ingress rule sitting on the **Subnet Security List**.

### 2. Thinking Security List and NSG run sequentially

I initially planned to lock down the NSGs and leave TCP 22 open on the Subnet Security List as an "emergency switch" in case I locked myself out. That breaks the whole fix.

At the VNIC, OCI combines the Subnet Security List and the VNIC's NSGs using **logical `OR`** (the union of all allow rules). Leaving port 22 on the Security List overrides every NSG in that subnet.

The actual point of NSGs is **micro-segmentation**: giving each VM its own ingress rules without splitting everything into separate subnets and duplicating Security Lists. If you actually get locked out, use an OCI Instance Console Connection or add a temporary `/32` rule for your own IP.

### 3. Confusing the VNIC firewall with `iptables`/`ufw`

I originally grouped the VNIC and `ufw` together as "VM-level firewalls." They are completely separate boundaries:

- **VNIC (Security Lists + NSGs):** Runs at the hypervisor/cloud network layer. Even if someone gets `root` on the Linux guest, they cannot touch these rules without separate OCI IAM access.
- **`ufw` / `iptables`:** Runs inside the Linux kernel.

### 4. Duplicating egress rules into every NSG

Because Security Lists and NSGs are OR'd together, copying standard outbound <abbr title="Outbound traffic leaving the VM">egress</abbr> rules into every NSG is pointless. Put shared egress once in the Subnet Security List and keep NSGs strictly for per-VM ingress.

## The Actual Packet Path

```text
Internet
  -> Public IP
  -> Internet Gateway (1:1 NAT to Private IP)
  -> VCN Route Table
  -> Subnet
  -> VNIC [Evaluates (Subnet Security List OR VNIC NSG) - Deny by Default]
  -> Linux Kernel Firewall (ufw / iptables)
  -> App / tailscaled (UDP 41641)
```

## Killing Public Port 22 with Tailscale

Changing SSH to a random port buys a few hours before scanners find it anyway. Dropping public SSH completely and routing access over Tailscale is cleaner.

### 1. Restrict SSH to `tailscale0` in UFW

Keep your current SSH session open and verify changes in a second terminal before closing anything:

```bash
sudo ufw allow in on tailscale0 to any port 22 proto tcp
sudo ufw status numbered
# Delete the old generic 22/tcp rule by its index number:
sudo ufw delete <RULE_NUM>
```

I left `sshd_config` alone instead of pinning `ListenAddress` to the Tailscale IP. Hardcoding `ListenAddress` can fail on reboot if `sshd` starts before `tailscaled` brings the interface up; firewalling on `tailscale0` avoids that boot race.

### 2. Remove TCP 22 from OCI and allow UDP 41641

- **Subnet Security List:** Keep baseline egress. Delete `0.0.0.0/0 -> TCP 22`.
- **VM NSG:** Allow inbound **UDP `41641`**.

Tailscale still connects without UDP 41641 open (it punches out via NAT or falls back to encrypted DERP relays), so this is not strictly required. Opening 41641 lets peers establish a direct WireGuard tunnel instead of taking the relay latency hit.

## Verification

Tested from Windows on an external Wi-Fi network after the cutover.

Public TCP 22 now times out silently at the OCI VNIC boundary:

```powershell
PS> Test-NetConnection -ComputerName 203.0.113.10 -Port 22
WARNING: TCP connect to (203.0.113.10 : 22) failed
WARNING: Ping to 203.0.113.10 failed with status: TimedOut

ComputerName           : 203.0.113.10
RemoteAddress          : 203.0.113.10
RemotePort             : 22
TcpTestSucceeded       : False
```

Tailscale routes direct over UDP 41641 instead of falling back to DERP:

```powershell
PS> tailscale ping 100.64.0.10
pong from oci-vm-01 (100.64.0.10) via 203.0.113.10:41641 in 52ms
```

SSH auth noise dropped to zero the minute the Security List rule came off, and management traffic stays direct at 52ms over WireGuard.
