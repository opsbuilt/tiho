// Marks a tool as ready in src/core/registry.js and adds its loader (step 1 of "How to add a tool").
// Usage: node scripts/ready-tool.js <tool-id>
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const id = process.argv[2];
const file = resolve(import.meta.dirname, '..', 'src', 'core', 'registry.js');
const source = readFileSync(file, 'utf8');
const line = new RegExp(`\\{ id: '${id}', (category: '[a-z]+'), (accepts: \\[[^\\]]*\\]), ready: false, (related: \\[[^\\]]*\\]) \\},`);
const match = source.match(line);
if (!match) {
  console.error(`No one-line, not-ready entry found for "${id}".`);
  process.exit(1);
}
const replacement = `{
    id: '${id}',
    ${match[1]},
    ${match[2]},
    ready: true,
    ${match[3]},
    load: () => import('../tools/${id}/index.js'),
  },`;
writeFileSync(file, source.replace(line, replacement));
console.log(`${id} is now ready.`);
