#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { ensureEnvFile, ensureGlobalConfig, showConfig } from './config';
import { registerItemCommands } from './commands/item';
import { registerCatalogCommands } from './commands/catalog';
import { registerPageCommands } from './commands/page';
import { registerImportCommands } from './commands/import';
import { registerAttachmentCommands } from './commands/attachment';

const program = new Command();

program
  .name('lx-showdoc')
  .description('CLI tool for ShowDoc - manage API documentation from the command line')
  .version('1.0.0')
  .option('--init', 'Initialize .env configuration file in current directory')
  .hook('preAction', (cmd) => {
    if (cmd.opts().init) {
      ensureEnvFile();
      process.exit(0);
    }
  });

program
  .command('config')
  .description('Configure or view global settings')
  .option('-u, --url <url>', 'ShowDoc MCP server URL')
  .option('-t, --token <token>', 'ShowDoc AI Token')
  .option('-s, --show', 'Show current configuration')
  .action(async (options) => {
    if (options.show) {
      showConfig();
      return;
    }

    if (options.url || options.token) {
      ensureGlobalConfig(options.url, options.token);
      return;
    }

    showConfig();
  });

registerItemCommands(program);
registerCatalogCommands(program);
registerPageCommands(program);
registerImportCommands(program);
registerAttachmentCommands(program);

program.on('command:*', () => {
  console.error(chalk.red(`Unknown command: ${program.args.join(' ')}`));
  console.log(chalk.gray('Run "lx-showdoc --help" for available commands.'));
  process.exit(1);
});

program.parse();
