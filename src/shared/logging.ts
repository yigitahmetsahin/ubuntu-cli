import chalk from 'chalk';

const timestamp = (): string => {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
};

export const log = (message: string): void => {
  console.log(`${chalk.blue(`[${timestamp()}]`)} ${message}`);
};

export const success = (message: string): void => {
  console.log(`${chalk.green('[SUCCESS]')} ${message}`);
};

export const warning = (message: string): void => {
  console.warn(`${chalk.yellow('[WARNING]')} ${message}`);
};

export const error = (message: string): void => {
  console.error(`${chalk.red('[ERROR]')} ${message}`);
};
