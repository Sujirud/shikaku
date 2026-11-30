// Fails the build unless dist/ is exactly one self-contained index.html within the size budget.
import { readdirSync, readFileSync, statSync } from 'node:fs';

const MAX_BYTES = 250 * 1024;
const files = readdirSync('dist', { recursive: true }).filter((f) => statSync(`dist/${f}`).isFile());
const problems = [];

if (files.length !== 1 || files[0] !== 'index.html') problems.push(`dist must contain only index.html, found: ${files.join(', ')}`);

const html = readFileSync('dist/index.html', 'utf8');
const bytes = Buffer.byteLength(html);
if (bytes > MAX_BYTES) problems.push(`index.html is ${bytes} bytes, budget is ${MAX_BYTES}`);

const external = html.match(/(?:src|href)\s*=\s*["']?(?:https?:)?\/\/[^"'\s>]+|import\s*\(?\s*["'](?:https?:)?\/\/[^"']+|url\(\s*["']?(?:https?:)?\/\/[^)]+/gi);
if (external) problems.push(`external references: ${[...new Set(external)].join(', ')}`);

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`dist/index.html: ${(bytes / 1024).toFixed(1)} KB, self-contained`);
