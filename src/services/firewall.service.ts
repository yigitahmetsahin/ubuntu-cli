import { Injectable } from '@nestjs/common';
import { SystemService } from './system.service';

export type FirewallRole =
  | 'redis'
  | 'mariadb'
  | 'api'
  | 'ui-app'
  | 'vpn'
  | 'deployinator';

@Injectable()
export class FirewallService {
  constructor(private readonly system: SystemService) {}

  async ensureUfw(): Promise<void> {
    const exists = await this.system.commandExists('ufw');
    if (!exists) {
      await this.system.run('apt', ['install', '-y', 'ufw']);
    }
  }

  async resetBaseRules(): Promise<void> {
    await this.system.run('ufw', ['--force', 'reset']);
    await this.system.run('ufw', ['default', 'deny', 'incoming']);
    await this.system.run('ufw', ['default', 'allow', 'outgoing']);
    await this.system.run('ufw', ['allow', 'ssh']);
  }

  async allowRole(role: FirewallRole, source?: string): Promise<string[]> {
    const allowed: string[] = [];
    const allow = async (rule: string): Promise<void> => {
      if (source) {
        const [port, proto] = rule.split('/');
        const args = proto
          ? ['allow', 'from', source, 'to', 'any', 'port', port, 'proto', proto]
          : ['allow', 'from', source, 'to', 'any', 'port', port];
        await this.system.run('ufw', args);
        allowed.push(`${rule} from ${source}`);
      } else {
        await this.system.run('ufw', ['allow', rule]);
        allowed.push(rule);
      }
    };

    switch (role) {
      case 'redis':
        await allow('6379/tcp');
        break;
      case 'mariadb':
        await allow('3306/tcp');
        break;
      case 'api':
      case 'ui-app':
        await allow('80/tcp');
        await allow('80/udp');
        await allow('443/tcp');
        await allow('443/udp');
        break;
      case 'vpn':
        await allow('1194/udp');
        await allow('443/tcp');
        await allow('943/tcp');
        break;
      case 'deployinator':
        await allow('80/tcp');
        await allow('3000/tcp');
        await allow('443/tcp');
        break;
      default:
        break;
    }

    return allowed;
  }

  async enable(): Promise<void> {
    await this.system.run('ufw', ['--force', 'enable']);
  }

  async status(): Promise<void> {
    await this.system.run('ufw', ['status', 'verbose']);
  }
}
