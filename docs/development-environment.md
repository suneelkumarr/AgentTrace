# Development Environment Setup

Reproducible local setup for AgentTrace on **Windows 11 + WSL2 Ubuntu 24.04**.

## Verified Toolchain Versions

- **Host OS:** Windows 11 with WSL2 (`Linux 6.18.58.1-microsoft-standard-WSL2 x86_64`)
- **Linux Distro:** Ubuntu 24.04 LTS (`Ubuntu-24.04`)
- **C/LLVM Toolchain:** `clang 18` + `lld 18` + `sqlite3` (`libsqlite3-dev`)
- **Blood Compiler:** `blood 0.0.25 (store vintage #e480e909)` (pinned in [`crates/agenttrace-core/package.blood`](../crates/agenttrace-core/package.blood))
- **Dashboard Toolchain:** Node.js `v24.14.1` + npm `11.19.0`

## Setup Steps (WSL2 Ubuntu 24.04)

1. Install Ubuntu 24.04 on WSL2 (from Windows PowerShell):
   ```powershell
   wsl --install -d Ubuntu-24.04
   ```

2. Install system prerequisites inside WSL2 Ubuntu:
   ```bash
   sudo apt-get update && sudo apt-get install -y clang lld curl sqlite3 libsqlite3-dev ca-certificates
   ```

3. Install Blood `0.0.25`:
   ```bash
   curl -fsSLO https://github.com/anomalyco/blood/raw/HEAD/tools/install/install.sh && sh install.sh
   export PATH="$HOME/.blood/bin:$PATH"
   blood --version
   ```

4. Verify `agenttrace-core`:
   ```bash
   cd /mnt/d/AgentTrace/crates/agenttrace-core
   blood check
   blood lint
   blood test
   ```

> **Workspace note:** The repository is located at `d:\AgentTrace` (`/mnt/d/AgentTrace` in WSL2) so both Antigravity on Windows and Blood in WSL2 share the same working tree. For maximum build throughput on Linux-only workflows, `~/projects/agenttrace` on ext4 avoids 9P filesystem overhead.
