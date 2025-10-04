import { Command, CommandRunner } from 'nest-commander';
import { Injectable } from '@nestjs/common';
import { prompt } from 'inquirer';
import {
  NetworkService,
  NetworkConfigOptions,
} from '../services/network.service';
import { SystemService } from '../services/system.service';
import { warning, log } from '../shared/logging';

@Injectable()
@Command({
  name: 'network-config',
  description: 'Configure network interface via netplan',
})
export class NetworkCommand extends CommandRunner {
  constructor(
    private readonly system: SystemService,
    private readonly network: NetworkService,
  ) {
    super();
  }

  async run(): Promise<void> {
    this.system.ensureRoot();
    log('Network configuration mode selected');

    await this.network.ensureNetplan();

    const interfaces = await this.network.listInterfaces();
    if (interfaces.length === 0) {
      throw new Error('No network interfaces found to configure.');
    }

    const existing = await this.network.listNetplanInterfaces();
    const missing = interfaces.filter((iface) => !existing.includes(iface));

    let choices = missing;
    if (choices.length === 0) {
      warning(
        'All detected interfaces appear to be defined in netplan already.',
      );
      const { reconfigure } = await prompt<{ reconfigure: boolean }>([
        {
          type: 'confirm',
          name: 'reconfigure',
          message: 'Reconfigure an existing interface?',
          default: false,
        },
      ]);

      if (!reconfigure) {
        log('No changes requested. Exiting.');
        return;
      }

      choices = existing.length > 0 ? existing : interfaces;
    }

    const { iface } = await prompt<{ iface: string }>([
      {
        type: 'list',
        name: 'iface',
        message: 'Select interface to configure:',
        choices,
      },
    ]);

    const { dhcp } = await prompt<{ dhcp: boolean }>([
      {
        type: 'confirm',
        name: 'dhcp',
        message: `Use DHCP for IPv4 on ${iface}?`,
        default: false,
      },
    ]);

    const { networkType } = await prompt<{ networkType: 'public' | 'local' }>([
      {
        type: 'list',
        name: 'networkType',
        message: 'Select network type:',
        choices: [
          {
            name: 'Public network (default route, internet access)',
            value: 'public',
          },
          {
            name: 'Local network (route specific CIDR ranges only)',
            value: 'local',
          },
        ],
      },
    ]);

    let localCidr: string | undefined;
    if (networkType === 'local') {
      const { cidr } = await prompt<{ cidr: string }>([
        {
          type: 'input',
          name: 'cidr',
          message: 'Enter CIDR range for local traffic (e.g., 192.168.0.0/16):',
          validate: (value: string) =>
            /^([0-9]{1,3}\.){3}[0-9]{1,3}\/(3[0-2]|[12]?[0-9])$/.test(value) &&
            value !== '0.0.0.0/0'
              ? true
              : 'Invalid CIDR range. Try again (0.0.0.0/0 not allowed).',
        },
      ]);
      localCidr = cidr;
    }

    let staticAddress: string | undefined;
    let gateway4: string | undefined;
    let dns: string[] | undefined;

    if (!dhcp) {
      const { address } = await prompt<{ address: string }>([
        {
          type: 'input',
          name: 'address',
          message: 'Static IPv4 (CIDR, e.g., 192.168.1.50/24):',
          validate: (value: string) =>
            /^([0-9]{1,3}\.){3}[0-9]{1,3}\/(3[0-2]|[12]?[0-9])$/.test(value)
              ? true
              : 'Invalid CIDR. Try again.',
        },
      ]);
      staticAddress = address;

      if (networkType === 'public') {
        const { gateway } = await prompt<{ gateway: string }>([
          {
            type: 'input',
            name: 'gateway',
            message: 'Default gateway IPv4 (e.g., 192.168.1.1):',
            validate: (value: string) =>
              /^([0-9]{1,3}\.){3}[0-9]{1,3}$/.test(value)
                ? true
                : 'Invalid IPv4. Try again.',
          },
        ]);
        gateway4 = gateway;
      }

      const dnsAnswer = (await prompt([
        {
          type: 'input',
          name: 'dnsInput',
          message:
            'DNS servers (comma-separated, e.g., 1.1.1.1,8.8.8.8) [optional]:',
        },
      ])) as { dnsInput?: string };
      const dnsInput = dnsAnswer.dnsInput ?? '';
      if (dnsInput.trim().length > 0) {
        const entries: string[] = dnsInput
          .split(',')
          .map((entry) => entry.trim())
          .filter((entry) => entry.length > 0);
        dns = entries;
      }
    }

    const { optional } = await prompt<{ optional: boolean }>([
      {
        type: 'confirm',
        name: 'optional',
        message: 'Mark interface as optional (skip boot wait)?',
        default: true,
      },
    ]);

    const options: NetworkConfigOptions = {
      iface,
      dhcp4: dhcp,
      networkType,
      localCidr,
      staticAddress,
      gateway4,
      dns,
      optional,
    };

    await this.network.configureNetplan(options);
  }
}
