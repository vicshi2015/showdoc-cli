import * as path from 'path';
import * as fs from 'fs';
import * as os from 'os';
import dotenv from 'dotenv';
import { McpClient, McpConfig } from './mcp-client';

const CONFIG_DIR = path.join(os.homedir(), '.lx-showdoc');
const CONFIG_FILE = path.join(CONFIG_DIR, '.env');

const searchPaths = [
  path.resolve(process.cwd(), '.env'),
  CONFIG_FILE,
];

function loadDotenv(): void {
  for (const p of searchPaths) {
    if (fs.existsSync(p)) {
      dotenv.config({ path: p, override: false });
      return;
    }
  }
}

loadDotenv();

export function getConfigPath(): string {
  return CONFIG_FILE;
}

export function loadConfig(): McpConfig {
  const url = process.env.SHOWDOC_URL || '';
  const token = process.env.SHOWDOC_TOKEN || '';

  if (!url) {
    console.error('Error: SHOWDOC_URL is not set.');
    console.error('');
    console.error('Configuration search order:');
    console.error('  1. Current directory .env');
    console.error(`  2. ${CONFIG_FILE}`);
    console.error('  3. Environment variables');
    console.error('');
    console.error('Run "lx-showdoc config" to create global config, or run "lx-showdoc --init" for local .env');
    process.exit(1);
  }

  if (!token) {
    console.error('Error: SHOWDOC_TOKEN is not set.');
    console.error('Get your AI Token from ShowDoc > Project Settings > Open API');
    console.error(`Run "lx-showdoc config" to set it in ${CONFIG_FILE}`);
    process.exit(1);
  }

  return { url, token };
}

export function createClient(): McpClient {
  return new McpClient(loadConfig());
}

export function ensureEnvFile(): void {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) {
    const examplePath = path.resolve(process.cwd(), '.env.example');
    if (fs.existsSync(examplePath)) {
      fs.copyFileSync(examplePath, envPath);
      console.log('Created .env file from .env.example. Please edit it with your configuration.');
    } else {
      const content = `# ShowDoc MCP Server URL\nSHOWDOC_URL=http://localhost/showdoc/mcp.php\n\n# ShowDoc AI Token\nSHOWDOC_TOKEN=ai_your_token_here\n`;
      fs.writeFileSync(envPath, content);
      console.log('Created .env file. Please edit it with your configuration.');
    }
  }
}

export function ensureGlobalConfig(url?: string, token?: string): void {
  if (!fs.existsSync(CONFIG_DIR)) {
    fs.mkdirSync(CONFIG_DIR, { recursive: true });
  }

  if (fs.existsSync(CONFIG_FILE)) {
    const existing = dotenv.parse(fs.readFileSync(CONFIG_FILE));
    url = url || existing.SHOWDOC_URL || '';
    token = token || existing.SHOWDOC_TOKEN || '';
  }

  const content = `# ShowDoc MCP Server URL\nSHOWDOC_URL=${url || 'http://localhost/showdoc/mcp.php'}\n\n# ShowDoc AI Token (from ShowDoc > Project Settings > Open API)\nSHOWDOC_TOKEN=${token || 'ai_your_token_here'}\n`;
  fs.writeFileSync(CONFIG_FILE, content);
  console.log(`Global config written to ${CONFIG_FILE}`);
}

export function showConfig(): void {
  const sources = [
    { name: 'Current dir .env', path: searchPaths[0] },
    { name: 'Global config', path: searchPaths[1] },
  ];

  console.log('Configuration sources (priority order):');
  for (const s of sources) {
    const exists = fs.existsSync(s.path);
    console.log(`  ${exists ? '●' : '○'} ${s.name}: ${s.path}`);
  }
  console.log(`  ● Environment variables: SHOWDOC_URL, SHOWDOC_TOKEN`);
  console.log('');

  const url = process.env.SHOWDOC_URL || '(not set)';
  const token = process.env.SHOWDOC_TOKEN || '(not set)';
  const maskedToken = token.startsWith('ai_') && token.length > 10
    ? token.substring(0, 8) + '***' + token.substring(token.length - 6)
    : token;

  console.log('Current values:');
  console.log(`  SHOWDOC_URL:   ${url}`);
  console.log(`  SHOWDOC_TOKEN: ${maskedToken}`);
}
