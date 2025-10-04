import { Injectable } from '@nestjs/common';
import { SystemService } from './system.service';
import { log, success } from '../shared/logging';

@Injectable()
export class Fail2BanService {
  constructor(private readonly system: SystemService) {}

  async install(): Promise<void> {
    await this.system.run('apt', ['install', '-y', 'fail2ban']);
  }

  async configure(): Promise<void> {
    const jailLocal = '/etc/fail2ban/jail.local';
    const filterPath = '/etc/fail2ban/filter.d/sshd-aggressive.conf';

    const jailContent = String.raw`
[DEFAULT]
# Ban hosts for 1 hour (3600 seconds)
bantime = 3600

# A host is banned if it has generated "maxretry" during the last "findtime" seconds
findtime = 600

# Number of failures before a host get banned
maxretry = 3

# Destination email for notifications
destemail = root@localhost

# Sender email
sender = root@localhost

# MTA (mail transfer agent) to use
mta = sendmail

# Default protocol
protocol = tcp

# Specify chain where jumps would need to be added in iptables-* actions
chain = INPUT

# Default action
action = %(action_)s

[sshd]
enabled = true
port = ssh
filter = sshd
logpath = /var/log/auth.log
maxretry = 3
bantime = 3600
findtime = 600

[sshd-ddos]
enabled = true
port = ssh
filter = sshd-ddos
logpath = /var/log/auth.log
maxretry = 6
bantime = 3600
findtime = 600
`;

    const filterContent = String.raw`
[Definition]
failregex = ^%(__prefix_line)s(?:error: PAM: )?[aA]uthentication (?:failure|error|failed) for .* from <HOST>( via \S+)?\s*$
            ^%(__prefix_line)s(?:error: )?Received disconnect from <HOST>: 3: .*: Auth fail$
            ^%(__prefix_line)s(?:error: )?Connection closed by <HOST> port \d+ \[preauth\]$
            ^%(__prefix_line)s(?:error: )?PAM: Authentication failure for .* from <HOST>\s*$
            ^%(__prefix_line)s(?:error: )?PAM: User not known to the underlying authentication module for .* from <HOST>\s*$
            ^%(__prefix_line)s(?:error: )?maximum authentication attempts exceeded for .* from <HOST>.*ssh2$
            ^%(__prefix_line)s(?:error: )?User .* from <HOST> not allowed because not listed in AllowUsers$
            ^%(__prefix_line)s(?:error: )?authentication failure; logname=\S* uid=\S* euid=\S* tty=\S* ruser=\S* rhost=<HOST>(?:\s+user=.*)?\s*$
            ^%(__prefix_line)s(?:error: )?refused connect from \S+ \(<HOST>\)$
            ^%(__prefix_line)s(?:error: )?Invalid user .* from <HOST>\s*$
            ^%(__prefix_line)s(?:error: )?User .* from <HOST> not allowed because account is locked$
            ^%(__prefix_line)s(?:error: )?Disconnecting: Too many authentication failures for .* \[preauth\]$

ignoreregex =
`;

    await this.system.writeFile(jailLocal, jailContent.trimStart());
    log(`Wrote Fail2Ban jail configuration to ${jailLocal}`);

    await this.system.writeFile(filterPath, filterContent.trimStart());
    log(`Wrote Fail2Ban filter configuration to ${filterPath}`);
  }

  async restart(): Promise<void> {
    await this.system.run('systemctl', ['enable', 'fail2ban']);
    await this.system.run('systemctl', ['restart', 'fail2ban']);
    success('Fail2Ban installed, configured, and started');
  }
}
