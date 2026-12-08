import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

// Copy entry index.html and .nojekyll for GitHub Pages
fs.copyFileSync(path.join(root, 'index.html'), path.join(dist, 'index.html'));
fs.writeFileSync(path.join(dist, '.nojekyll'), '');

// Copy organized static folders: html/, css/, js/, assets/
for (const dir of ['html', 'css', 'js', 'assets']) {
  const srcDir = path.join(root, dir);
  if (fs.existsSync(srcDir)) {
    fs.cpSync(srcDir, path.join(dist, dir), {
      recursive: true,
      filter: (src) => !src.endsWith('.test.js'),
    });
  }
}

const subPages = fs.existsSync(path.join(dist, 'html'))
  ? fs.readdirSync(path.join(dist, 'html')).filter((f) => f.endsWith('.html')).length
  : 0;

console.log(`Static build complete: index.html + ${subPages} pages in html/, plus css/, js/, assets/ copied to dist/.`);
