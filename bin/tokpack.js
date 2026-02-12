#!/usr/bin/env node

import { readdir, readFile, stat } from 'node:fs/promises';
import { join, extname, relative } from 'node:path';
import { parseArgs } from 'node:util';

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '__pycache__', '.next', 'coverage']);
const BINARY_EXTS = new Set(['.png','.jpg','.jpeg','.gif','.webp','.ico','.woff','.woff2','.ttf','.eot','.mp3','.mp4','.zip','.tar','.gz','.exe','.dll','.so','.dylib','.pdf','.lock']);
const PRIORITY = { '.ts': 0, '.tsx': 0, '.js': 1, '.jsx': 1, '.py': 2, '.md': 3 };

const CHARS_PER_TOKEN = 4;

function tokensFor(text) {
  return Math.ceil(text.length / CHARS_PER_TOKEN);
}

async function walk(dir) {
  const entries = [];
  for (const d of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, d.name);
    if (d.isDirectory()) {
      if (!SKIP_DIRS.has(d.name) && !d.name.startsWith('.')) {
        entries.push(...await walk(full));
      }
    } else if (d.isFile() && !BINARY_EXTS.has(extname(d.name).toLowerCase())) {
      const s = await stat(full);
      entries.push({ path: full, size: s.size, ext: extname(d.name).toLowerCase() });
    }
  }
  return entries;
}

function priorityOf(ext) {
  return PRIORITY[ext] ?? 10;
}

function rank(files) {
  return files.sort((a, b) => {
    const p = priorityOf(a.ext) - priorityOf(b.ext);
    if (p !== 0) return p;
    return a.size - b.size; // smaller first within same priority
  });
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      budget: { type: 'string', short: 'b', default: '8000' },
      help:   { type: 'boolean', short: 'h', default: false },
    },
  });

  if (values.help || positionals.length === 0) {
    console.log(`Usage: tokpack <directory> [--budget <tokens>]

Pack directory files into token-budgeted output for LLM context.

Options:
  -b, --budget <n>  Token budget (default: 8000)
  -h, --help        Show this help`);
    process.exit(0);
  }

  const dir = positionals[0];
  const budget = parseInt(values.budget, 10);
  let used = 0;
  let packed = 0;
  let skipped = 0;

  const files = rank(await walk(dir));
  const output = [];

  for (const f of files) {
    const content = await readFile(f.path, 'utf-8').catch(() => null);
    if (!content) continue;

    const rel = relative(dir, f.path);
    const header = `\`\`\`${rel}\n`;
    const footer = '\n```\n\n';
    const block = header + content + footer;
    const tokens = tokensFor(block);

    if (used + tokens > budget) { skipped++; continue; }
    output.push(block);
    used += tokens;
    packed++;
  }

  process.stdout.write(output.join(''));
  process.stderr.write(`\n--- tokpack: ${packed} files packed, ${skipped} skipped, ${used}/${budget} tokens used ---\n`);
}

main().catch(e => { console.error(e); process.exit(1); });
