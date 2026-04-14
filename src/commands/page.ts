import * as fs from 'fs';
import { Command } from 'commander';
import ora from 'ora';
import { createClient } from '../config';
import { formatTable, printSuccess, printError, printInfo, outputResult } from '../utils';

export function registerPageCommands(program: Command): void {
  const page = program.command('page').description('Manage pages (documents)');

  page
    .command('list <item-id>')
    .description('List pages in a project')
    .option('-c, --cat-id <cat-id>', 'Filter by catalog ID')
    .option('-p, --page <num>', 'Page number', '1')
    .option('-s, --page-size <size>', 'Page size', '50')
    .option('-j, --json', 'Output as JSON')
    .action(async (itemId, options) => {
      const spinner = ora('Fetching pages...').start();
      try {
        const client = createClient();
        const params: Record<string, unknown> = {
          item_id: Number(itemId),
          page: Number(options.page),
          page_size: Number(options.pageSize),
        };
        if (options.catId) params.cat_id = Number(options.catId);

        const result = await client.callTool('list_pages', params) as any;
        spinner.stop();

        if (options.json) {
          outputResult(result, true);
          return;
        }

        if (!result.pages || result.pages.length === 0) {
          printSuccess('No pages found.');
          return;
        }

        console.log(formatTable(
          ['ID', 'Title', 'Cat ID', 'Order', 'Author', 'Updated'],
          result.pages.map((p: any) => [
            String(p.page_id),
            p.page_title,
            String(p.cat_id || 0),
            String(p.s_number || 0),
            p.author_username || '-',
            p.addtime || '-',
          ])
        ));
        console.log(`\nTotal: ${result.total} pages (showing page ${result.page}/${Math.ceil(result.total / result.page_size)})`);
      } catch (err: any) {
        spinner.stop();
        printError(err.message);
      }
    });

  page
    .command('get')
    .description('Get page details')
    .option('--page-id <id>', 'Page ID')
    .option('--item-id <id>', 'Project ID (use with --title)')
    .option('--title <title>', 'Page title (use with --item-id)')
    .option('-j, --json', 'Output as JSON')
    .action(async (options) => {
      if (!options.pageId && !(options.itemId && options.title)) {
        printError('Provide --page-id or --item-id with --title');
        return;
      }

      const spinner = ora('Fetching page...').start();
      try {
        const client = createClient();
        const params: Record<string, unknown> = {};
        if (options.pageId) params.page_id = Number(options.pageId);
        if (options.itemId) params.item_id = Number(options.itemId);
        if (options.title) params.page_title = options.title;

        const result = await client.callTool('get_page', params) as any;
        spinner.stop();

        if (options.json) {
          outputResult(result, true);
          return;
        }

        console.log(formatTable(
          ['Field', 'Value'],
          [
            ['ID', String(result.page_id)],
            ['Title', result.page_title],
            ['Item ID', String(result.item_id)],
            ['Cat ID', String(result.cat_id || 0)],
            ['Type', result.type],
            ['Content Hash', result.content_hash || '-'],
            ['Order', String(result.s_number || 0)],
            ['Author', result.author_username || '-'],
            ['Updated', result.addtime || '-'],
            ['Attachments', String(result.attachment_count || 0)],
          ]
        ));
        console.log('\n--- Content ---');
        console.log(result.content);
      } catch (err: any) {
        spinner.stop();
        printError(err.message);
      }
    });

  page
    .command('create <item-id> <title>')
    .description('Create a new page')
    .option('-c, --content <content>', 'Page content (Markdown)')
    .option('-f, --file <path>', 'Read content from file')
    .option('--cat-name <name>', 'Catalog name (auto-create if not exists)')
    .option('-o, --order <s-number>', 'Sort order')
    .option('-j, --json', 'Output as JSON')
    .action(async (itemId, title, options) => {
      let content = options.content || '';
      if (options.file) {
        try {
          content = fs.readFileSync(options.file, 'utf-8');
        } catch (err: any) {
          printError(`Failed to read file: ${err.message}`);
          return;
        }
      }
      if (!content) {
        content = `# ${title}\n\n`;
        printInfo('No content provided, using default template.');
      }

      const spinner = ora('Creating page...').start();
      try {
        const client = createClient();
        const params: Record<string, unknown> = {
          item_id: Number(itemId),
          page_title: title,
          page_content: content,
        };
        if (options.catName) params.cat_name = options.catName;
        if (options.order) params.s_number = Number(options.order);

        const result = await client.callTool('create_page', params) as any;
        spinner.stop();

        if (options.json) {
          outputResult(result, true);
          return;
        }

        printSuccess(`Page created: ${title} (ID: ${result.page_id})`);
      } catch (err: any) {
        spinner.stop();
        printError(err.message);
      }
    });

  page
    .command('update <page-id>')
    .description('Update an existing page')
    .option('-c, --content <content>', 'New page content (Markdown)')
    .option('-f, --file <path>', 'Read content from file')
    .option('-t, --title <title>', 'New page title')
    .option('--expected-hash <hash>', 'Expected content hash (optimistic lock)')
    .option('-j, --json', 'Output as JSON')
    .action(async (pageId, options) => {
      let content = options.content || '';
      if (options.file) {
        try {
          content = fs.readFileSync(options.file, 'utf-8');
        } catch (err: any) {
          printError(`Failed to read file: ${err.message}`);
          return;
        }
      }
      if (!content) {
        printError('Content is required. Use -c or -f to provide content.');
        return;
      }

      const spinner = ora('Updating page...').start();
      try {
        const client = createClient();
        const params: Record<string, unknown> = {
          page_id: Number(pageId),
          page_content: content,
        };
        if (options.title) params.page_title = options.title;
        if (options.expectedHash) params.expected_hash = options.expectedHash;

        const result = await client.callTool('update_page', params) as any;
        spinner.stop();

        if (options.json) {
          outputResult(result, true);
          return;
        }

        printSuccess(`Page updated: ID ${pageId}`);
      } catch (err: any) {
        spinner.stop();
        printError(err.message);
      }
    });

  page
    .command('upsert <item-id> <title>')
    .description('Create or update page by title (smart match)')
    .option('-c, --content <content>', 'Page content (Markdown)')
    .option('-f, --file <path>', 'Read content from file')
    .option('--cat-name <name>', 'Catalog name')
    .option('-o, --order <s-number>', 'Sort order')
    .option('-j, --json', 'Output as JSON')
    .action(async (itemId, title, options) => {
      let content = options.content || '';
      if (options.file) {
        try {
          content = fs.readFileSync(options.file, 'utf-8');
        } catch (err: any) {
          printError(`Failed to read file: ${err.message}`);
          return;
        }
      }
      if (!content) {
        printError('Content is required. Use -c or -f to provide content.');
        return;
      }

      const spinner = ora('Upserting page...').start();
      try {
        const client = createClient();
        const params: Record<string, unknown> = {
          item_id: Number(itemId),
          page_title: title,
          page_content: content,
        };
        if (options.catName) params.cat_name = options.catName;
        if (options.order) params.s_number = Number(options.order);

        const result = await client.callTool('upsert_page', params) as any;
        spinner.stop();

        if (options.json) {
          outputResult(result, true);
          return;
        }

        printSuccess(`Page upserted: ${title} (ID: ${result.page_id}, action: ${result.action || 'unknown'})`);
      } catch (err: any) {
        spinner.stop();
        printError(err.message);
      }
    });

  page
    .command('batch-upsert <item-id>')
    .description('Batch create/update pages from a JSON file')
    .option('-f, --file <path>', 'JSON file with pages array')
    .option('-j, --json', 'Output as JSON')
    .action(async (itemId, options) => {
      if (!options.file) {
        printError('--file is required. Provide a JSON file with pages array.');
        printInfo('Format: [{"page_title": "...", "page_content": "...", "cat_name": "..."}]');
        return;
      }

      let pages: any[];
      try {
        const raw = fs.readFileSync(options.file, 'utf-8');
        pages = JSON.parse(raw);
        if (!Array.isArray(pages)) {
          printError('JSON file must contain an array of pages');
          return;
        }
      } catch (err: any) {
        printError(`Failed to read/parse file: ${err.message}`);
        return;
      }

      const spinner = ora(`Batch upserting ${pages.length} pages...`).start();
      try {
        const client = createClient();
        const result = await client.callTool('batch_upsert_pages', {
          item_id: Number(itemId),
          pages,
        }) as any;
        spinner.stop();

        if (options.json) {
          outputResult(result, true);
          return;
        }

        printSuccess(`Batch upsert completed: ${pages.length} pages processed`);
        if (result.results) {
          for (const r of result.results) {
            console.log(`  ${r.action === 'created' ? '+' : '~'} ${r.page_title} (ID: ${r.page_id})`);
          }
        }
      } catch (err: any) {
        spinner.stop();
        printError(err.message);
      }
    });

  page
    .command('delete <page-id>')
    .description('Delete a page (soft delete)')
    .option('-j, --json', 'Output as JSON')
    .action(async (pageId, options) => {
      const spinner = ora('Deleting page...').start();
      try {
        const client = createClient();
        const result = await client.callTool('delete_page', { page_id: Number(pageId) }) as any;
        spinner.stop();

        if (options.json) {
          outputResult(result, true);
          return;
        }

        printSuccess(`Page deleted: ID ${pageId}`);
      } catch (err: any) {
        spinner.stop();
        printError(err.message);
      }
    });

  page
    .command('search <query>')
    .description('Search pages by keyword')
    .option('-i, --item-id <id>', 'Limit search to a project')
    .option('-m, --mode <mode>', 'Search mode: title (default), content, all', 'title')
    .option('-j, --json', 'Output as JSON')
    .action(async (query, options) => {
      const spinner = ora('Searching...').start();
      try {
        const client = createClient();
        const params: Record<string, unknown> = {
          query,
          search_mode: options.mode || 'title',
        };
        if (options.itemId) params.item_id = Number(options.itemId);

        const result = await client.callTool('search_pages', params) as any;
        spinner.stop();

        if (options.json) {
          outputResult(result, true);
          return;
        }

        if (!result.pages || result.pages.length === 0) {
          printSuccess(`No pages found for "${query}"`);
          return;
        }

        console.log(formatTable(
          ['ID', 'Title', 'Item ID', 'Cat ID', 'Updated'],
          result.pages.map((p: any) => [
            String(p.page_id),
            p.page_title,
            String(p.item_id),
            String(p.cat_id || 0),
            p.addtime || '-',
          ])
        ));
        console.log(`\nFound: ${result.total} pages (mode: ${result.search_mode})`);
      } catch (err: any) {
        spinner.stop();
        printError(err.message);
      }
    });

  page
    .command('template [type]')
    .description('Get document template (api, database, general, runapi_comment)')
    .option('-j, --json', 'Output as JSON')
    .action(async (type, options) => {
      const spinner = ora('Fetching template...').start();
      try {
        const client = createClient();
        const result = await client.callTool('get_page_template', { type: type || 'api' }) as any;
        spinner.stop();

        if (options.json) {
          outputResult(result, true);
          return;
        }

        console.log(result.template);
      } catch (err: any) {
        spinner.stop();
        printError(err.message);
      }
    });

  page
    .command('history <page-id>')
    .description('Get page modification history')
    .option('-l, --limit <n>', 'Number of records', '20')
    .option('-j, --json', 'Output as JSON')
    .action(async (pageId, options) => {
      const spinner = ora('Fetching history...').start();
      try {
        const client = createClient();
        const result = await client.callTool('get_page_history', {
          page_id: Number(pageId),
          limit: Number(options.limit),
        }) as any;
        spinner.stop();

        if (options.json) {
          outputResult(result, true);
          return;
        }

        if (!result.history || result.history.length === 0) {
          printSuccess('No history found.');
          return;
        }

        console.log(formatTable(
          ['Version ID', 'Author', 'Time'],
          result.history.map((h: any) => [
            String(h.version_id),
            h.author_username || '-',
            h.addtime || '-',
          ])
        ));
      } catch (err: any) {
        spinner.stop();
        printError(err.message);
      }
    });

  page
    .command('from-comment <item-id>')
    .description('Create page from code comment (showdoc format)')
    .option('-c, --content <content>', 'Comment content')
    .option('-f, --file <path>', 'Read comment from file')
    .option('-j, --json', 'Output as JSON')
    .action(async (itemId, options) => {
      let content = options.content || '';
      if (options.file) {
        try {
          content = fs.readFileSync(options.file, 'utf-8');
        } catch (err: any) {
          printError(`Failed to read file: ${err.message}`);
          return;
        }
      }
      if (!content) {
        printError('Comment content is required. Use -c or -f.');
        return;
      }

      const spinner = ora('Creating page from comment...').start();
      try {
        const client = createClient();
        const result = await client.callTool('create_page_by_comment', {
          item_id: Number(itemId),
          comment_content: content,
        }) as any;
        spinner.stop();

        if (options.json) {
          outputResult(result, true);
          return;
        }

        printSuccess(`Page created from comment (ID: ${result.page_id})`);
      } catch (err: any) {
        spinner.stop();
        printError(err.message);
      }
    });
}
