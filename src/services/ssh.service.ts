import { Injectable } from '@nestjs/common';
import { SystemService } from './system.service';
import { log, success } from '../shared/logging';

@Injectable()
export class SshService {
  private readonly configPath = '/etc/ssh/sshd_config';

  constructor(private readonly system: SystemService) {}

  async backupConfig(): Promise<string | null> {
    const backup = await this.system.backupFile(this.configPath);
    if (backup) {
      log(this.system.formatBackupMessage(this.configPath, backup));
    }
    return backup;
  }

  async harden(): Promise<void> {
    await this.backupConfig();

    await this.system.replaceOrAppendConfig(
      this.configPath,
      'PermitRootLogin',
      'prohibit-password',
    );
    await this.system.replaceOrAppendConfig(
      this.configPath,
      'PubkeyAuthentication',
      'yes',
    );
    await this.system.replaceOrAppendConfig(
      this.configPath,
      'AuthorizedKeysFile',
      '.ssh/authorized_keys',
    );
    await this.system.replaceOrAppendConfig(
      this.configPath,
      'PasswordAuthentication',
      'no',
    );
    await this.system.replaceOrAppendConfig(
      this.configPath,
      'ChallengeResponseAuthentication',
      'no',
    );
    await this.system.replaceOrAppendConfig(this.configPath, 'UsePAM', 'no');
    await this.system.replaceOrAppendConfig(
      this.configPath,
      'X11Forwarding',
      'no',
    );
    await this.system.replaceOrAppendConfig(this.configPath, 'PrintMotd', 'no');
    await this.system.replaceOrAppendConfig(
      this.configPath,
      'ClientAliveInterval',
      '300',
    );
    await this.system.replaceOrAppendConfig(
      this.configPath,
      'ClientAliveCountMax',
      '2',
    );
    await this.system.replaceOrAppendConfig(
      this.configPath,
      'MaxAuthTries',
      '3',
    );
    await this.system.replaceOrAppendConfig(
      this.configPath,
      'MaxStartups',
      '10:30:60',
    );
    await this.system.replaceOrAppendConfig(
      this.configPath,
      'LoginGraceTime',
      '60',
    );

    success('SSH configuration hardened');
  }

  async restart(): Promise<void> {
    await this.system.run('systemctl', ['restart', 'ssh']);
    success('SSH service restarted');
  }

  async validate(): Promise<void> {
    await this.system.run('sshd', ['-t']);
    success('SSH configuration is valid');
  }
}
