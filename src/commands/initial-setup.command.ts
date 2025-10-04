import { Command, CommandRunner, Option } from 'nest-commander';
import { Injectable } from '@nestjs/common';
import { prompt } from 'inquirer';
import { SystemService } from '../services/system.service';
import { SshService } from '../services/ssh.service';
import { Fail2BanService } from '../services/fail2ban.service';
import { log, success, warning } from '../shared/logging';

interface InitialSetupOptions {
  fail2ban?: boolean;
}

@Injectable()
@Command({
  name: 'initial-setup',
  description: 'Perform initial server setup and hardening',
})
export class InitialSetupCommand extends CommandRunner {
  constructor(
    private readonly system: SystemService,
    private readonly ssh: SshService,
    private readonly fail2ban: Fail2BanService,
  ) {
    super();
  }

  @Option({
    flags: '--fail2ban',
    description: 'Install and configure Fail2Ban',
  })
  parseFail2Ban(): boolean {
    return true;
  }

  async run(
    passedParams: string[],
    options: InitialSetupOptions,
  ): Promise<void> {
    this.system.ensureRoot();
    log('Starting Ubuntu Server Initial Setup and Security Hardening...');

    let installFail2Ban = options.fail2ban ?? false;
    if (!options.fail2ban) {
      const answer = await prompt<{ install: boolean }>([
        {
          type: 'confirm',
          name: 'install',
          message: 'Install Fail2Ban?',
          default: false,
        },
      ]);
      installFail2Ban = answer.install;
    }

    log('Step 1: Updating system packages...');
    await this.system.run('apt', ['update', '-y']);
    await this.system.run('apt', ['upgrade', '-y']);
    success('System packages updated successfully');

    log('Step 2: Hardening SSH configuration...');
    await this.ssh.harden();

    if (installFail2Ban) {
      log('Step 3: Installing and configuring Fail2Ban...');
      await this.fail2ban.install();
      await this.fail2ban.configure();
      await this.fail2ban.restart();
    } else {
      warning('Skipping Fail2Ban installation');
    }

    log('Step 4: Restarting SSH service to apply changes...');
    await this.ssh.restart();

    log('Checking service status...');
    await this.system.run('ufw', ['status']);
    if (installFail2Ban) {
      await this.system.run('systemctl', [
        'status',
        'fail2ban',
        '--no-pager',
        '-l',
      ]);
    }
    await this.ssh.validate();

    success('Setup completed successfully!');
    warning(
      'Ensure you have SSH key-based access configured before logging out!',
    );
  }
}
