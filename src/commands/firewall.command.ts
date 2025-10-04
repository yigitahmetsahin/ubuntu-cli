import { Command, CommandRunner, Option } from 'nest-commander';
import { Injectable } from '@nestjs/common';
import { prompt } from 'inquirer';
import { FirewallService } from '../services/firewall.service';
import type { FirewallRole } from '../services/firewall.service';
import { SystemService } from '../services/system.service';
import { log, success } from '../shared/logging';

interface FirewallOptions {
  role?: FirewallRole;
  source?: string;
}

const firewallRoles: FirewallRole[] = [
  'redis',
  'mariadb',
  'api',
  'ui-app',
  'vpn',
  'deployinator',
];

@Injectable()
@Command({ name: 'firewall-config', description: 'Configure UFW firewall' })
export class FirewallCommand extends CommandRunner {
  constructor(
    private readonly system: SystemService,
    private readonly firewall: FirewallService,
  ) {
    super();
  }

  @Option({
    flags: '-r, --role <role>',
    description: 'Firewall role to apply',
  })
  parseRole(value: string): FirewallRole {
    if (!firewallRoles.includes(value as FirewallRole)) {
      throw new Error(
        `Invalid role. Supported roles: ${firewallRoles.join(', ')}`,
      );
    }
    return value as FirewallRole;
  }

  @Option({
    flags: '-s, --source <cidr>',
    description: 'Restrict access to specific source CIDR (redis/mariadb only)',
  })
  parseSource(value: string): string {
    return value;
  }

  async run(_passedParams: string[], options: FirewallOptions): Promise<void> {
    this.system.ensureRoot();
    log('Firewall configuration mode selected');

    let role = options.role;
    if (!role) {
      const answer = await prompt<{ role: FirewallRole }>([
        {
          type: 'list',
          name: 'role',
          message: 'Select firewall role to configure:',
          choices: firewallRoles,
        },
      ]);
      role = answer.role;
    }

    if (!role) {
      throw new Error('No firewall role selected');
    }

    let source = options.source;
    if (!source && (role === 'redis' || role === 'mariadb')) {
      const answer = await prompt<{ source?: string }>([
        {
          type: 'input',
          name: 'source',
          message:
            'Restrict access to a specific IP/CIDR (leave empty to allow all):',
        },
      ]);
      source = answer.source || undefined;
    }

    await this.firewall.ensureUfw();
    await this.firewall.resetBaseRules();
    const opened = await this.firewall.allowRole(role, source);
    await this.firewall.enable();

    success('UFW firewall configured and enabled');
    if (opened.length > 0) {
      log(`Additional allowed ports: ${opened.join(', ')}`);
    }

    await this.firewall.status();
  }
}
