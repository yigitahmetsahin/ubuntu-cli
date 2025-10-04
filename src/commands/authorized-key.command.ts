import { Command, CommandRunner } from 'nest-commander';
import { Injectable } from '@nestjs/common';
import { prompt } from 'inquirer';
import { AuthorizedKeyService } from '../services/authorized-key.service';
import { SystemService } from '../services/system.service';

@Injectable()
@Command({
  name: 'authorized-key',
  description: 'Add an SSH public key to a user account',
})
export class AuthorizedKeyCommand extends CommandRunner {
  constructor(
    private readonly system: SystemService,
    private readonly authorizedKey: AuthorizedKeyService,
  ) {
    super();
  }

  async run(): Promise<void> {
    this.system.ensureRoot();

    const { username } = await prompt<{ username: string }>([
      {
        type: 'input',
        name: 'username',
        message: 'Enter the username to add the key for:',
        validate: (value: string) =>
          value.trim().length > 0 ? true : 'Username cannot be empty',
      },
    ]);

    await this.authorizedKey.ensureUserExists(username);

    const { publicKey } = await prompt<{ publicKey: string }>([
      {
        type: 'input',
        name: 'publicKey',
        message: 'Paste the SSH public key (ssh-ed25519/ssh-rsa/ecdsa-...):',
        validate: (value: string) =>
          value.trim().length > 0 ? true : 'Public key cannot be empty',
      },
    ]);

    await this.authorizedKey.addKey(username, publicKey.trim());
  }
}
