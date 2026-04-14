import * as fs from 'fs';
import { Command } from 'commander';
import ora from 'ora';
import { createClient } from '../config';
import { printSuccess, printError, printInfo, outputResult } from '../utils';

export function registerImportCommands(program: Command): void {
  const imp = program.command('import').description('Import data into ShowDoc');

  imp
    .command('openapi')
    .description('Import OpenAPI/Swagger document')
    .option('-i, --item-id <id>', 'Target project ID (creates new if omitted)')
    .option('-c, --content <json>', 'OpenAPI JSON content')
    .option('-f, --file <path>', 'OpenAPI JSON file path')
    .option('-u, --url <url>', 'OpenAPI document URL')
    .option('--format <format>', 'Import format: markdown (default) or runapi', 'markdown')
    .option('-j, --json', 'Output as JSON')
    .action(async (options) => {
      let openapiContent = options.content || '';
      if (options.file) {
        try {
          openapiContent = fs.readFileSync(options.file, 'utf-8');
        } catch (err: any) {
          printError(`Failed to read file: ${err.message}`);
          return;
        }
      }

      if (!openapiContent && !options.url) {
        printError('Provide OpenAPI content via -c, -f, or -u');
        return;
      }

      const spinner = ora('Importing OpenAPI document...').start();
      try {
        const client = createClient();
        const params: Record<string, unknown> = {
          format: options.format || 'markdown',
        };
        if (options.itemId) params.item_id = Number(options.itemId);
        if (openapiContent) params.openapi_content = openapiContent;
        if (options.url) params.openapi_url = options.url;

        const result = await client.callTool('import_openapi', params) as any;
        spinner.stop();

        if (options.json) {
          outputResult(result, true);
          return;
        }

        printSuccess(`OpenAPI document imported successfully`);
        if (result.item_id) printInfo(`Project ID: ${result.item_id}`);
        if (result.pages_created) printInfo(`Pages created: ${result.pages_created}`);
        if (result.pages_updated) printInfo(`Pages updated: ${result.pages_updated}`);
      } catch (err: any) {
        spinner.stop();
        printError(err.message);
      }
    });
}
