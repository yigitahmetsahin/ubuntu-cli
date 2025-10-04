import { Injectable } from '@nestjs/common';
import { execa } from 'execa';
import type { Options } from 'execa';
import {
  access as fsAccess,
  constants as fsConstants,
  copyFile as fsCopyFile,
  mkdir as fsMkdir,
  readFile as fsReadFile,
  writeFile as fsWriteFile,
  chmod as fsChmod,
} from 'fs/promises';
import { basename } from 'path';

@Injectable()
export class SystemService {
  ensureRoot(): void {
    if (typeof process.getuid !== 'function' || process.getuid() !== 0) {
      throw new Error('Please run this command as root (sudo)');
    }
  }

  async commandExists(cmd: string): Promise<boolean> {
    try {
      await execa('bash', ['-c', `command -v ${cmd}`]);
      return true;
    } catch {
      return false;
    }
  }

  async run(
    command: string,
    args: string[] = [],
    options: Options = {},
  ): Promise<void> {
    await execa(command, args, {
      stdio: 'inherit',
      shell: false,
      ...options,
    });
  }

  async runCapture(
    command: string,
    args: string[] = [],
    options: Options = {},
  ): Promise<string> {
    const result = await execa(command, args, {
      stdio: 'pipe',
      shell: false,
      ...options,
    });
    const stdout = typeof result.stdout === 'string' ? result.stdout : '';
    return stdout.trim();
  }

  async runShell(command: string): Promise<string> {
    const result = await execa('bash', ['-c', command]);
    const stdout = typeof result.stdout === 'string' ? result.stdout : '';
    return stdout.trim();
  }

  async fileExists(path: string): Promise<boolean> {
    try {
      await fsAccess(path, fsConstants.F_OK);
      return true;
    } catch {
      return false;
    }
  }

  async backupFile(path: string): Promise<string | null> {
    const exists = await this.fileExists(path);
    if (!exists) {
      return null;
    }

    const backupPath = `${path}.backup.${this.timestamp()}`;
    await fsCopyFile(path, backupPath);
    return backupPath;
  }

  async writeFile(path: string, data: string, mode?: number): Promise<void> {
    await fsWriteFile(path, data, { encoding: 'utf-8' });
    if (mode) {
      await fsChmod(path, mode);
    }
  }

  async readFile(path: string): Promise<string> {
    return fsReadFile(path, 'utf-8');
  }

  async ensureDir(path: string, mode = 0o755): Promise<void> {
    await fsMkdir(path, { recursive: true, mode });
  }

  timestamp(): string {
    return new Date()
      .toISOString()
      .replace(/[-:]/g, '')
      .replace('T', '_')
      .replace('Z', '');
  }

  async replaceOrAppendConfig(
    filePath: string,
    key: string,
    value: string,
  ): Promise<void> {
    const exists = await this.fileExists(filePath);
    let content = exists ? await this.readFile(filePath) : '';

    const regex = new RegExp(`^#?${key}\\s+.*$`, 'm');
    if (regex.test(content)) {
      content = content.replace(regex, `${key} ${value}`);
    } else {
      if (!content.endsWith('\n')) {
        content += '\n';
      }
      content += `${key} ${value}\n`;
    }

    await this.writeFile(filePath, content);
  }

  async getUserHomeDirectory(username: string): Promise<string | null> {
    try {
      const stdout = await this.runShell(
        `getent passwd ${username} | cut -d: -f6`,
      );
      if (stdout) {
        return stdout;
      }
    } catch {
      // ignore
    }
    try {
      const result = await execa('bash', ['-c', `eval echo ~${username}`]);
      const stdout = typeof result.stdout === 'string' ? result.stdout : '';
      return stdout.trim();
    } catch {
      return null;
    }
  }

  async appendUnique(path: string, line: string): Promise<boolean> {
    const exists = await this.fileExists(path);
    if (exists) {
      const content = await this.readFile(path);
      const lines = content.split('\n');
      if (lines.includes(line)) {
        return false;
      }
    }

    await fsWriteFile(path, `${line}\n`, { flag: 'a', encoding: 'utf-8' });
    return true;
  }

  formatBackupMessage(path: string, backupPath: string | null): string {
    if (!backupPath) {
      return `No existing ${basename(path)} to back up.`;
    }
    return `Backed up ${path} to ${backupPath}`;
  }
}
