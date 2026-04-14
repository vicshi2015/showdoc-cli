import * as fs from 'fs';
import { Command } from 'commander';
import ora from 'ora';
import { createClient } from '../config';
import { printSuccess, printError, outputResult } from '../utils';

export function registerAttachmentCommands(program: Command): void {
  const attachment = program.command('attachment').description('Manage attachments');

  attachment
    .command('upload <item-id>')
    .description('Upload an attachment')
    .option('-f, --file <path>', 'File to upload (required)')
    .option('-p, --page-id <id>', 'Associate with page ID')
    .option('-j, --json', 'Output as JSON')
    .action(async (itemId, options) => {
      if (!options.file) {
        printError('--file is required');
        return;
      }

      let fileBuffer: Buffer;
      try {
        fileBuffer = fs.readFileSync(options.file);
      } catch (err: any) {
        printError(`Failed to read file: ${err.message}`);
        return;
      }

      const fileName = options.file.split('/').pop() || 'file';
      const base64 = fileBuffer.toString('base64');

      const spinner = ora('Uploading attachment...').start();
      try {
        const client = createClient();
        const params: Record<string, unknown> = {
          item_id: Number(itemId),
          file_base64: base64,
          file_name: fileName,
        };
        if (options.pageId) params.page_id = Number(options.pageId);

        const result = await client.callTool('upload_attachment', params) as any;
        spinner.stop();

        if (options.json) {
          outputResult(result, true);
          return;
        }

        printSuccess(`Attachment uploaded: ${fileName}`);
        if (result.url) console.log(`  URL: ${result.url}`);
      } catch (err: any) {
        spinner.stop();
        printError(err.message);
      }
    });

  attachment
    .command('list')
    .description('List attachments')
    .option('-i, --item-id <id>', 'Project ID')
    .option('-p, --page-id <id>', 'Page ID')
    .option('-j, --json', 'Output as JSON')
    .action(async (options) => {
      const spinner = ora('Fetching attachments...').start();
      try {
        const client = createClient();
        const params: Record<string, unknown> = {};
        if (options.itemId) params.item_id = Number(options.itemId);
        if (options.pageId) params.page_id = Number(options.pageId);

        const result = await client.callTool('list_attachments', params) as any;
        spinner.stop();

        if (options.json) {
          outputResult(result, true);
          return;
        }

        if (!result.attachments || result.attachments.length === 0) {
          printSuccess('No attachments found.');
          return;
        }

        for (const a of result.attachments) {
          console.log(`  ${a.file_name || a.display_name} (${a.file_size || '?'}) - ${a.url || 'no url'}`);
        }
      } catch (err: any) {
        spinner.stop();
        printError(err.message);
      }
    });

  attachment
    .command('delete')
    .description('Delete an attachment')
    .option('--file-id <id>', 'File ID')
    .option('--sign <sign>', 'File sign')
    .option('-j, --json', 'Output as JSON')
    .action(async (options) => {
      if (!options.fileId && !options.sign) {
        printError('Provide --file-id or --sign');
        return;
      }

      const spinner = ora('Deleting attachment...').start();
      try {
        const client = createClient();
        const params: Record<string, unknown> = {};
        if (options.fileId) params.file_id = Number(options.fileId);
        if (options.sign) params.sign = options.sign;

        const result = await client.callTool('delete_attachment', params) as any;
        spinner.stop();

        if (options.json) {
          outputResult(result, true);
          return;
        }

        printSuccess('Attachment deleted');
      } catch (err: any) {
        spinner.stop();
        printError(err.message);
      }
    });
}
