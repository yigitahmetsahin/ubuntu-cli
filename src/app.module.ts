import { Module } from '@nestjs/common';
import { CommandRunnerModule } from 'nest-commander';
import { FirewallCommand } from './commands/firewall.command';
import { NetworkCommand } from './commands/network.command';
import { InitialSetupCommand } from './commands/initial-setup.command';
import { AuthorizedKeyCommand } from './commands/authorized-key.command';
import { RootCommand } from './commands/root.command';
import { SystemService } from './services/system.service';
import { FirewallService } from './services/firewall.service';
import { NetworkService } from './services/network.service';
import { SshService } from './services/ssh.service';
import { Fail2BanService } from './services/fail2ban.service';
import { AuthorizedKeyService } from './services/authorized-key.service';

@Module({
  imports: [CommandRunnerModule],
  providers: [
    RootCommand,
    FirewallCommand,
    NetworkCommand,
    InitialSetupCommand,
    AuthorizedKeyCommand,
    SystemService,
    FirewallService,
    NetworkService,
    SshService,
    Fail2BanService,
    AuthorizedKeyService,
  ],
})
export class AppModule {}
