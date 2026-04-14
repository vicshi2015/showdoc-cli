import { Command } from 'commander';
import ora from 'ora';
import { createClient } from '../config';
import { formatTable, printSuccess, printError, outputResult } from '../utils';

export function registerCatalogCommands(program: Command): void {
  const catalog = program.command('catalog').description('Manage catalogs (folders)');

  catalog
    .command('list <item-id>')
    .description('List catalog tree of a project')
    .option('-j, --json', 'Output as JSON')
    .action(async (itemId, options) => {
      const spinner = ora('Fetching catalogs...').start();
      try {
        const client = createClient();
        const result = await client.callTool('list_catalogs', { item_id: Number(itemId) }) as any;
        spinner.stop();

        if (options.json) {
          outputResult(result, true);
          return;
        }

        if (!result.catalogs || result.catalogs.length === 0) {
          printSuccess('No catalogs found. Project is empty or uses flat structure.');
          return;
        }

        const flattenCatalogs = (cats: any[], level = 0): string[][] => {
          const rows: string[][] = [];
          for (const cat of cats) {
            const indent = '  '.repeat(level);
            rows.push([
              String(cat.cat_id),
              indent + cat.cat_name,
              String(cat.parent_cat_id || 0),
              String(cat.s_number || 0),
            ]);
            if (cat.children && cat.children.length > 0) {
              rows.push(...flattenCatalogs(cat.children, level + 1));
            }
          }
          return rows;
        };

        console.log(formatTable(
          ['ID', 'Name', 'Parent', 'Order'],
          flattenCatalogs(result.catalogs)
        ));
      } catch (err: any) {
        spinner.stop();
        printError(err.message);
      }
    });

  catalog
    .command('get <cat-id>')
    .description('Get catalog details')
    .option('-j, --json', 'Output as JSON')
    .action(async (catId, options) => {
      const spinner = ora('Fetching catalog...').start();
      try {
        const client = createClient();
        const result = await client.callTool('get_catalog', { cat_id: Number(catId) }) as any;
        spinner.stop();

        if (options.json) {
          outputResult(result, true);
          return;
        }

        console.log(formatTable(
          ['Field', 'Value'],
          [
            ['ID', String(result.cat_id)],
            ['Name', result.cat_name],
            ['Parent ID', String(result.parent_cat_id || 0)],
            ['Order', String(result.s_number || 0)],
            ['Level', String(result.level || 0)],
          ]
        ));
      } catch (err: any) {
        spinner.stop();
        printError(err.message);
      }
    });

  catalog
    .command('create <item-id> <name>')
    .description('Create a catalog in a project')
    .option('-p, --parent <parent-cat-id>', 'Parent catalog ID (default: root)')
    .option('-o, --order <s-number>', 'Sort order')
    .option('-j, --json', 'Output as JSON')
    .action(async (itemId, name, options) => {
      const spinner = ora('Creating catalog...').start();
      try {
        const client = createClient();
        const params: Record<string, unknown> = {
          item_id: Number(itemId),
          cat_name: name,
        };
        if (options.parent) params.parent_cat_id = Number(options.parent);
        if (options.order) params.s_number = Number(options.order);

        const result = await client.callTool('create_catalog', params) as any;
        spinner.stop();

        if (options.json) {
          outputResult(result, true);
          return;
        }

        printSuccess(`Catalog created: ${name} (ID: ${result.cat_id})`);
      } catch (err: any) {
        spinner.stop();
        printError(err.message);
      }
    });

  catalog
    .command('update <cat-id>')
    .description('Update a catalog')
    .option('-n, --name <name>', 'New catalog name')
    .option('-o, --order <s-number>', 'New sort order')
    .option('-j, --json', 'Output as JSON')
    .action(async (catId, options) => {
      if (!options.name && options.order === undefined) {
        printError('At least one of --name or --order is required');
        return;
      }

      const spinner = ora('Updating catalog...').start();
      try {
        const client = createClient();
        const params: Record<string, unknown> = { cat_id: Number(catId) };
        if (options.name) params.cat_name = options.name;
        if (options.order !== undefined) params.s_number = Number(options.order);

        const result = await client.callTool('update_catalog', params) as any;
        spinner.stop();

        if (options.json) {
          outputResult(result, true);
          return;
        }

        printSuccess(`Catalog updated: ID ${catId}`);
      } catch (err: any) {
        spinner.stop();
        printError(err.message);
      }
    });

  catalog
    .command('delete <cat-id>')
    .description('Delete a catalog and all its pages')
    .option('-j, --json', 'Output as JSON')
    .action(async (catId, options) => {
      const spinner = ora('Deleting catalog...').start();
      try {
        const client = createClient();
        const result = await client.callTool('delete_catalog', { cat_id: Number(catId) }) as any;
        spinner.stop();

        if (options.json) {
          outputResult(result, true);
          return;
        }

        printSuccess(`Catalog deleted: ID ${catId}`);
      } catch (err: any) {
        spinner.stop();
        printError(err.message);
      }
    });
}
