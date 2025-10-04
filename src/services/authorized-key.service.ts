import { Injectable } from '@nestjs/common';
import { SystemService } from './system.service';
import { log, success } from '../shared/logging';

@Injectable()
export class AuthorizedKeyService {
  constructor(private readonly system: SystemService) {}

  async ensureUserExists(username: string): Promise<void> {
    try {
      await this.system.run('id', ['-u', username]);
    } catch {
      throw new Error(`User '${username}' does not exist.`);
    }
  }

  async addKey(username: string, publicKey: string): Promise<void> {
    const homeDir = await this.system.getUserHomeDirectory(username);
    if (!homeDir) {
      throw new Error(`Could not determine home directory for '${username}'.`);
    }

    const sshDir = `${homeDir}/.ssh`;
    const authorizedKeys = `${sshDir}/authorized_keys`;

    await this.system.ensureDir(sshDir, 0o700);
    const exists = await this.system.fileExists(authorizedKeys);
    if (!exists) {
      await this.system.writeFile(authorizedKeys, '', 0o600);
    }

    const added = await this.system.appendUnique(authorizedKeys, publicKey);
    if (added) {
      log(`Added key to ${authorizedKeys}`);
    } else {
      log(`Key already present in ${authorizedKeys}`);
    }

    await this.system.run('chown', ['-R', `${username}:${username}`, sshDir]);
    await this.system.run('chmod', ['700', sshDir]);
    await this.system.run('chmod', ['600', authorizedKeys]);

    success(`SSH key configured for '${username}'`);
  }
}
