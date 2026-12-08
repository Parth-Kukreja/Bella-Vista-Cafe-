import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

let errors = 0;

// 1. Validate JS syntax across all scripts and enforce no inline style attributes
for (const dir of ['js', 'scripts']) {
  const folder = path.join(root, dir);
  if (!fs.existsSync(folder)) continue;
  for (const file of fs.readdirSync(folder)) {
    if (!file.endsWith('.js') && !file.endsWith('.mjs')) continue;
    const full = path.join(folder, file);
    try {
      execFileSync(process.execPath, ['--check', full], { stdio: 'pipe' });
    } catch (err) {
      console.error(`Syntax error in ${dir}/${file}:`, err.stderr?.toString() || err.message);
      errors++;
    }
    if (dir === 'js' && !file.endsWith('.test.js')) {
      const jsContent = fs.readFileSync(full, 'utf8');
      if (jsContent.includes('style="')) {
        console.error(`Inline style attribute found in ${dir}/${file}`);
        errors++;
      }
    }
  }
}

// 2. Collect all HTML files (root index.html + html/*.html)
const htmlPaths = [];
if (fs.existsSync(path.join(root, 'index.html'))) {
  htmlPaths.push(path.join(root, 'index.html'));
}
const htmlDir = path.join(root, 'html');
if (fs.existsSync(htmlDir)) {
  for (const file of fs.readdirSync(htmlDir)) {
    if (file.endsWith('.html')) htmlPaths.push(path.join(htmlDir, file));
  }
}

const refPattern = /(?:href|src)="((?:\.\.\/|\.\/)[^"#?]+)"/g;
for (const htmlPath of htmlPaths) {
  const relHtml = path.relative(root, htmlPath);
  const baseDir = path.dirname(htmlPath);
  const content = fs.readFileSync(htmlPath, 'utf8');

  if (content.includes('style="')) {
    console.error(`Inline style attribute found in ${relHtml}`);
    errors++;
  }

  let match;
  while ((match = refPattern.exec(content)) !== null) {
    const relRef = match[1];
    const resolved = path.resolve(baseDir, relRef);
    if (!fs.existsSync(resolved)) {
      console.error(`Missing asset or link referenced in ${relHtml}: ${relRef}`);
      errors++;
    }
  }
}

if (errors > 0) {
  console.error(`Lint failed with ${errors} issue(s).`);
  process.exit(1);
}

console.log(`Lint passed: verified ${htmlPaths.length} HTML files, zero inline styles, all JS modules, and all relative asset paths.`);
