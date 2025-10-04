#!/usr/bin/env node

import { CommandFactory } from 'nest-commander';
import { AppModule } from './app.module';

async function bootstrap() {
  await CommandFactory.runWithoutClosing(AppModule, {
    enablePositionalOptions: true,
    logger: ['error', 'warn'],
  });
}

bootstrap().catch((err) => {
  console.error(err);
  process.exit(1);
});
