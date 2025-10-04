import { Injectable } from '@nestjs/common';
import { SystemService } from './system.service';
import { log, success } from '../shared/logging';

export type NetworkType = 'public' | 'local';

export interface NetworkConfigOptions {
  iface: string;
  dhcp4: boolean;
  networkType: NetworkType;
  localCidr?: string;
  staticAddress?: string;
  gateway4?: string;
  dns?: string[];
  optional?: boolean;
}

@Injectable()
export class NetworkService {
  constructor(private readonly system: SystemService) {}

  async ensureNetplan(): Promise<void> {
    const exists = await this.system.commandExists('netplan');
    if (!exists) {
      await this.system.run('apt', ['update', '-y']);
      await this.system.run('apt', ['install', '-y', 'netplan.io']);
    }
  }

  async listInterfaces(): Promise<string[]> {
    const stdout = await this.system.runCapture('ip', ['-o', 'link', 'show']);
    const interfaces = stdout
      .split('\n')
      .map((line) => line.split(': ')[1])
      .filter(
        (iface) =>
          iface &&
          !iface.startsWith('lo') &&
          !/^docker|veth|br|virbr|tun|tap|wg|cni|flannel|kube/.test(iface),
      )
      .map((iface) => iface.split('@')[0]);
    return [...new Set(interfaces)];
  }

  async listNetplanInterfaces(): Promise<string[]> {
    try {
      await this.system.run('netplan', ['get']);
    } catch {
      return [];
    }
    const stdout = await this.system.runShell(
      'netplan get 2>/dev/null | awk \' $1=="ethernets:" {in_eth=1; next} in_eth && NF==0 {in_eth=0} in_eth && $1 ~ /^[a-zA-Z0-9_-]+:/ {gsub(":","",$1); print $1}\'',
    );
    if (!stdout) {
      return [];
    }
    return stdout.trim().split('\n');
  }

  buildNetplanYaml(options: NetworkConfigOptions): string {
    const lines: string[] = [
      'network:',
      '    version: 2',
      '    renderer: networkd',
      '    ethernets:',
      `        ${options.iface}:`,
    ];

    if (options.dhcp4) {
      lines.push('            dhcp4: true');
      if (options.networkType === 'local' && options.localCidr) {
        lines.push('            dhcp4-overrides:');
        lines.push('                use-routes: false');
        lines.push('                use-dns: false');
        lines.push('                route-metric: 500');
        lines.push('            routes:');
        lines.push(`            - to: ${options.localCidr}`);
        lines.push('              scope: link');
      }
    } else {
      lines.push('            dhcp4: false');
      if (options.staticAddress) {
        lines.push(`            addresses: [${options.staticAddress}]`);
      }
      lines.push('            routes:');
      if (options.networkType === 'local' && options.localCidr) {
        lines.push(`            - to: ${options.localCidr}`);
        lines.push('              scope: link');
      } else if (options.networkType === 'public' && options.gateway4) {
        lines.push('            - to: default');
        lines.push(`              via: ${options.gateway4}`);
        lines.push('              metric: 100');
      }

      if (options.dns?.length) {
        lines.push('            nameservers:');
        lines.push(`                addresses: [${options.dns.join(', ')}]`);
      }
    }

    if (options.optional) {
      lines.push('            optional: true');
    }

    return `${lines.join('\n')}\n`;
  }

  async configureNetplan(options: NetworkConfigOptions): Promise<string> {
    const netplanFile = `/etc/netplan/60-${options.iface}.yaml`;
    const backup = await this.system.backupFile(netplanFile);
    if (backup) {
      log(this.system.formatBackupMessage(netplanFile, backup));
    }

    const yaml = this.buildNetplanYaml(options);
    await this.system.writeFile(netplanFile, yaml);
    log(`Wrote netplan configuration to ${netplanFile}`);

    await this.system.run('netplan', ['generate']);
    success('Netplan configuration is syntactically valid.');

    await this.system.run('netplan', ['apply']);
    success('Netplan configuration applied.');

    await this.system.run('ip', ['addr', 'show', options.iface]);
    await this.system.run('networkctl', [
      'status',
      options.iface,
      '--no-pager',
    ]);

    return netplanFile;
  }
}
