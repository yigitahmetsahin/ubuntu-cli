## Ubuntu CLI (Nest Commander)

`ubuntu-cli` is a NestJS + nest-commander rewrite of the `ubuntu_server_setup.sh` script. It provides the same interactive flows for hardening Ubuntu servers but with a TypeScript/Node.js implementation.

### Prerequisites
- Node.js 20+
- npm
- Root privileges (`sudo`) for commands that touch system configuration

### Installation

```bash
npm install
```

### Build

```bash
npm run build
```

### Usage

After building, run the CLI as root:

```bash
sudo node dist/main <command>
```

Commands:
- `initial-setup` – updates system packages, hardens SSH, optional Fail2Ban install
- `network-config` – interactive netplan configuration for a network interface
- `firewall-config` – UFW reset + role-based rules (`redis`, `mariadb`, `api`, `ui-app`, `vpn`, `deployinator`)
- `authorized-key` – add an SSH public key to a user account

During development, you can run without building:

```bash
sudo npx ts-node src/main.ts <command>
```

### Notes
- The CLI enforces root usage for safety.
- File backups mirror the Bash script (e.g., SSH config backups).
- Outputs and prompts mimic the original script for familiarity.

