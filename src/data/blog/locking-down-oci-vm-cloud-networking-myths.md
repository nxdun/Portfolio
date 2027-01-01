---
title: "The $0 Autonomous AI Stack: 1 GB Free-Tier RAM, Free APIs, and Zero Open Ports"
author: Nadun Lakshan
pubDatetime: 2026-12-17T16:00:00+05:30
slug: zero-dollar-autonomous-ai-stack-oci-free-tier
featured: true
draft: false
tags:
  - ai-agents
  - oci
  - linux
  - networking
  - devops
description: "Running a 24/7 Telegram-controlled AI agent on an Oracle Cloud Always Free 1 GB VM with free APIs, zero-idle-RAM CLI tools, and no open SSH ports."
---

I run a 24/7 personal AI agent ([Hermes](https://hermesagent.com/)) controlled over Telegram on an Oracle Cloud [Always Free](https://www.oracle.com/apac/cloud/free) AMD `x86_64` VM (the free Arm instances are almost always out of capacity). It has **952 MiB of usable RAM** and handles multi-model delegation, web scraping, voice transcription, Google Drive sync, GitHub workflows, and messaging.

Monthly bill: **$0**.

The whole trick is refusing to run local browsers or local ML models on the box, then backing the remaining RAM with a 2 GB swapfile.

## The Stack

| Layer                            | Tool                                                                                                   | Why it fits $0 / 1 GB                                          |
| :------------------------------- | :----------------------------------------------------------------------------------------------------- | :------------------------------------------------------------- |
| **Compute**                      | OCI Always Free Micro (`x86_64`, Ubuntu 20.04)                                                         | 952 MiB RAM, 1 OCPU; kept alive with 2 GB swap + `systemd` cap |
| **Primary LLM**                  | NVIDIA NIM (`nvidia/nemotron-3.5-super-vl-120b-a12b`)                                                  | Free dev tier, 1M context window                               |
| **Fallback / Subagents**         | OpenRouter [Free Models](https://openrouter.ai/collections/free-models/llms.txt) (`z-ai/glm-5.3:free`) | Handles isolated subagent tasks via `advanced-delegation`      |
| **Web Scraping**                 | Firecrawl (Free Tier)                                                                                  | Replaces headless Chromium completely                          |
| **Speech-to-Text**               | Groq (`whisper-large-v3-turbo`)                                                                        | Free tier via `curl`; no local Whisper                         |
| **Private Access**               | Tailscale (Personal Free)                                                                              | Replaces public SSH; direct P2P over UDP `41641`               |
| **Outbound Egress** _(optional)_ | Cloudflare WARP + `wireproxy`                                                                          | Local SOCKS5 on `127.0.0.1:40000` for clean IPs                |
| **File Sync**                    | `rclone` + Google Drive                                                                                | 15 GB free, 0 MB idle RAM                                      |

## 1. Surviving on 952 MiB of RAM

Here is the actual VM after `hermes-gateway` had been up for 120+ hours:

```bash
$ uname -m && lsb_release -ds && free -h
x86_64
Ubuntu 20.04.6 LTS
              total        used        free      shared  buff/cache   available
Mem:          952Mi       460Mi       175Mi       0.0Ki       316Mi       345Mi
Swap:         2.0Gi       304Mi       1.7Gi

$ ps -eo comm,rss --sort=-rss | head -n 10
COMMAND           RSS
hermes          325964
tailscaled      25224
snapd           16200
oci-wlp         12784
gomon           12048
sshd             9096
updater          7924
systemd          6456
systemd-journal  6212
```

The Python gateway sits around ~318 MiB RSS, `tailscaled` takes ~25 MiB, and the rest is OS overhead. That leaves **345 MiB available**.

A few habits keep the OOM killer away:

- **Add a 2 GB swapfile on day one.** Without it, `pip` installs or `git fetch` during updates will wedge SSH. Even with swap, a `git fetch` timed out during a recent update while the gateway was live—running `systemctl --user stop hermes-gateway` first let it finish cleanly.
- **Cap the service with `systemd`.** Run `loginctl enable-linger ubuntu` so the gateway survives SSH disconnects, and set `MemoryMax=600M` in `~/.config/systemd/user/hermes-gateway.service.d/override.conf`. If it leaks memory, `systemd` restarts the process instead of locking up the VM.
- **Cap `journald` early.** On an older OCI VM in this same account, SSH scanners bloated `/var/log/journal` to **2.4 GB** until `journalctl` hung trying to read it. Lock it down immediately:

```bash
sudo journalctl --vacuum-size=100M
sudo mkdir -p /etc/systemd/journald.conf.d
printf "[Journal]\nSystemMaxUse=100M\nMaxRetentionSec=14day\n" \
  | sudo tee /etc/systemd/journald.conf.d/99-cap.conf
sudo systemctl restart systemd-journald
```

- **Keep memory files small.** Bloated `MEMORY.md` and `SOUL.md` files waste both RAM and API tokens. Keep them terse and prune context long before the window fills up.

## 2. Free APIs and Zero-Idle-RAM Tools

I picked Hermes over heavier plugin-based frameworks because it sticks close to raw CLI execution. On 1 GB of RAM, that isn't just a preference—it's the only way the box stays up.

Headless Chromium and local `faster-whisper` will kill a 952 MiB VM on launch, so I stripped `browser`, `computer_use`, and `image_gen` out of the local toolsets completely. Web search and scraping go over HTTPS to Firecrawl's free tier, and voice notes go through a plain `curl` call to Groq's `whisper-large-v3-turbo` endpoint.

The same rule applies to MCP servers. Every idle Python MCP server sits there burning 80–150 MiB of RAM; spin up three and you're out of memory before sending a prompt. Instead, I give the agent standalone CLI binaries: `gh`, `aria2c`, `yt-dlp`, `ffmpeg`, `rclone`, and `wacli` for WhatsApp lookups. When the agent isn't calling them, they use **0 MB of RAM**.

_(Quick Ubuntu 20.04 gotcha: don't compile Go or Rust binaries on a 1 GB VM, and double-check your `GLIBC` version before pulling prebuilt releases.)_

### Clean egress with `wireproxy`

Datacenter IPs get rate-limited and CAPTCHA-blocked fast by tools like `yt-dlp`. Installing the full Cloudflare WARP daemon rewrites host routing tables and can fight with Tailscale, so I run `wireproxy` with a WARP WireGuard config as a local SOCKS5 proxy instead:

```bash
$ ss -tlnp | grep 40000
LISTEN 0      128   127.0.0.1:40000   0.0.0.0:*   users:(("wireproxy",pid=900,fd=11))
```

Host routing stays untouched, and any CLI tool that needs a clean IP just points to `socks5://127.0.0.1:40000`.

## 3. Two-Tier Routing and Untrusted Execution

Sending every tiny task to your main model burns free-tier limits fast. I split traffic into two tiers:

- **Main session:** NVIDIA NIM (`nvidia/nemotron-3.5-super-vl-120b-a12b`), proactively pruned at 48k tokens.
- **Fallback and subagents:** OpenRouter's free pool, delegating isolated subtasks to `z-ai/glm-5.3:free` via Hermes's [advanced-delegation](https://hermesagent.com/marketplace/advanced-delegation) skill.

It's the same workflow I use for local coding: do the architecture thinking upfront with a stronger model, then hand tight, specific execution tasks to cheaper ones.

One operational rule I brought over from my [ICAC 2025 paper](https://doi.org/10.1109/ICAC69156.2025.11361517) on multi-agent MCP orchestration: **treat every CLI call an LLM makes as untrusted.** Keep this VM isolated from personal machines, never auto-approve destructive shell commands, and disable retry loops on external actions like messaging so a flaky exit code doesn't spam someone five times.

## 4. Closing Port 22 Without Paying for a Bastion

Public TCP 22 on a free cloud IP gets hammered immediately. A 4-day-old VM on my subnet logged **1,486** failed SSH probes; an older one logged **2,271** in a single 4-day rotation, with bots trying `deploy` and `github-runner` right alongside `admin`.

If you're used to AWS, OCI's `VCN` is a `VPC` and an `NSG` is a `Security Group`. Tracing packets from the internet to `sshd` reveals two easy traps:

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

1. **Security Lists and NSGs combine with `OR`.** OCI is deny-by-default, but at the VNIC it takes the union of both allow lists. Don't leave TCP 22 open on the Subnet Security List as a "backup" while locking down NSGs—that one subnet rule exposes every VM in the subnet. If you lock yourself out, use an OCI Instance Console Connection or add a temporary `/32` rule for your IP.
2. **VNIC rules and `ufw` are separate layers.** VNIC rules run at the hypervisor (guest `root` can't touch them); `ufw` runs in the kernel. Lock down both.

### Cutting over to Tailscale

First, restrict SSH to `tailscale0` in `ufw` while keeping your current session open and testing in a second terminal. Don't hardcode `ListenAddress` in `sshd_config`—if `sshd` boots before `tailscaled` brings the interface up, SSH won't start.

```bash
sudo ufw allow in on tailscale0 to any port 22 proto tcp
sudo ufw status numbered
# Delete the old generic 22/tcp rule by index:
sudo ufw delete <RULE_NUM>
```

Next, delete the `0.0.0.0/0` TCP 22 rule from OCI, keep standard outbound egress on the Subnet Security List, and open inbound **UDP `41641`** on the VM's NSG. Tailscale works without UDP `41641` via encrypted DERP relays, but opening it gives you direct WireGuard tunnels.

### Verifying from outside

Port 22 now times out silently at the OCI VNIC boundary:

```powershell
PS> Test-NetConnection -ComputerName 203.0.113.10 -Port 22
WARNING: TCP connect to (203.0.113.10 : 22) failed
WARNING: Ping to 203.0.113.10 failed with status: TimedOut

ComputerName           : 203.0.113.10
RemoteAddress          : 203.0.113.10
RemotePort             : 22
TcpTestSucceeded       : False
```

And Tailscale connects direct over UDP `41641` with no relay hop:

```powershell
PS> tailscale ping 100.64.0.10
pong from oci-agent-01 (100.64.0.10) via 203.0.113.10:41641 in 52ms
```

## 5. Freezing Repeatable Workflows into Skills

Whenever I repeat the same multi-step instruction to the agent, I save it as a reusable skill file—WARP-proxied media downloads (`aria2c` + `yt-dlp` + `rclone`), headless GitHub flows, WhatsApp lookups.

The one I use most across every client (Hermes, Claude, Gemini) is **`handover`**. Long sessions rot quickly and waste tokens, and asking an LLM to "summarize our chat" usually gives you fluffy prose that drops exact file paths and flags. My `handover` skill forces the model to dump the active state—objective, stack, decisions, open issues, and exact next commands—into a single dense code block capped at 900 words so I can paste it straight into a fresh session.

You can grab the full prompt from [this GitHub Gist](https://gist.github.com/nxdun/e06165f54eda52037a0f7a41a8ec7121) and drop it directly into your skills directory or custom instructions.

---

You don't need a $20 VPS or a stack of Docker containers to run a useful agent. Treat 1 GB of RAM like an embedded box, offload the heavy lifting to free APIs, and keep everything else as a cold CLI binary until you actually need it.
