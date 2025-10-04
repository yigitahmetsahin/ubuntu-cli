import { Command, CommandRunner } from 'nest-commander';
import { Injectable } from '@nestjs/common';
import { log } from '../shared/logging';

@Injectable()
@Command({
  name: 'ubuntu-cli',
  arguments: '<operation>',
  description:
    'Ubuntu server setup operations (initial-setup, network-config, firewall-config, authorized-key)',
  options: { isDefault: true },
})
export class RootCommand extends CommandRunner {
  run(): void {
    log(
      'Use one of the subcommands: initial-setup, network-config, firewall-config, authorized-key',
    );
  }
}
