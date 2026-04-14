import { Command } from 'commander';
import ora from 'ora';
import { createClient } from '../config';
import { formatTable, printSuccess, printError, outputResult } from '../utils';

export function registerItemCommands(program: Command): void {
  const item = program.command('item').description('Manage ShowDoc projects (items)');

  item
    .command('list')
    .description('List all accessible projects')
    .option('-j, --json', 'Output as JSON')
    .action(async (options) => {
      const spinner = ora('Fetching projects...').start();
      try {
        const client = createClient();
        const result = await client.callTool('list_items') as any;
        spinner.stop();

        if (options.json) {
          outputResult(result, true);
          return;
        }

        if (!result.items || result.items.length === 0) {
          printSuccess('No projects found.');
          return;
        }

        console.log(formatTable(
          ['ID', 'Name', 'Type', 'Role', 'Description'],
          result.items.map((i: any) => [
            String(i.item_id),
            i.item_name,
            i.item_type === 3 ? 'RunApi' : 'Doc',
            i.role,
            (i.item_description || '').substring(0, 40),
          ])
        ));
        console.log(`\nTotal: ${result.total} projects`);
      } catch (err: any) {
        spinner.stop();
        printError(err.message);
      }
    });

  item
    .command('get <item-id>')
    .description('Get project details')
    .option('-j, --json', 'Output as JSON')
    .action(async (itemId, options) => {
      const spinner = ora('Fetching project...').start();
      try {
        const client = createClient();
        const result = await client.callTool('get_item', { item_id: Number(itemId) }) as any;
        spinner.stop();

        if (options.json) {
          outputResult(result, true);
          return;
        }

        console.log(formatTable(
          ['Field', 'Value'],
          [
            ['ID', String(result.item_id)],
            ['Name', result.item_name],
            ['Type', result.item_type === 3 ? 'RunApi' : 'Doc'],
            ['Role', result.role],
            ['Description', result.item_description || '-'],
            ['Pages', String(result.page_count)],
            ['Created', result.create_time],
            ['Updated', result.last_update_time],
          ]
        ));
      } catch (err: any) {
        spinner.stop();
        printError(err.message);
      }
    });

  item
    .command('create <name>')
    .description('Create a new project')
    .option('-d, --description <desc>', 'Project description')
    .option('-t, --type <type>', 'Project type: 1=Doc (default), 3=RunApi', '1')
    .option('-j, --json', 'Output as JSON')
    .action(async (name, options) => {
      const spinner = ora('Creating project...').start();
      try {
        const client = createClient();
        const result = await client.callTool('create_item', {
          item_name: name,
          item_type: Number(options.type),
          item_description: options.description || '',
        }) as any;
        spinner.stop();

        if (options.json) {
          outputResult(result, true);
          return;
        }

        printSuccess(`Project created: ${result.item_name} (ID: ${result.item_id})`);
      } catch (err: any) {
        spinner.stop();
        printError(err.message);
      }
    });

  item
    .command('update <item-id>')
    .description('Update project info')
    .option('-n, --name <name>', 'New project name')
    .option('-d, --description <desc>', 'New project description')
    .option('-j, --json', 'Output as JSON')
    .action(async (itemId, options) => {
      if (!options.name && !options.description) {
        printError('At least one of --name or --description is required');
        return;
      }

      const spinner = ora('Updating project...').start();
      try {
        const client = createClient();
        const params: Record<string, unknown> = { item_id: Number(itemId) };
        if (options.name) params.item_name = options.name;
        if (options.description) params.item_description = options.description;

        const result = await client.callTool('update_item', params) as any;
        spinner.stop();

        if (options.json) {
          outputResult(result, true);
          return;
        }

        printSuccess(`Project updated: ID ${itemId}`);
      } catch (err: any) {
        spinner.stop();
        printError(err.message);
      }
    });

  item
    .command('delete <item-id>')
    .description('Delete a project (soft delete)')
    .option('-j, --json', 'Output as JSON')
    .action(async (itemId, options) => {
      const spinner = ora('Deleting project...').start();
      try {
        const client = createClient();
        const result = await client.callTool('delete_item', { item_id: Number(itemId) }) as any;
        spinner.stop();

        if (options.json) {
          outputResult(result, true);
          return;
        }

        printSuccess(`Project deleted: ID ${itemId}`);
      } catch (err: any) {
        spinner.stop();
        printError(err.message);
      }
    });
}
