import { build } from 'esbuild';
import { mkdir, cp, copyFile, readFile, writeFile, rm } from 'node:fs/promises';
import { toWoff } from './woff.mjs';
await mkdir('dist', { recursive: true });
await Promise.all(['index', 'YuGothB'].map(name => rm(`dist/fonts/${name}.ttf`, { force: true })));
await Promise.all([
  build({ entryPoints: ['src/app.js'], bundle: true, minify: true, format: 'esm', outfile: 'dist/app.js', legalComments: 'eof' }),
  copyFile('index.html', 'dist/index.html'),
  copyFile('src/style.css', 'dist/style.css'),
  cp('public', 'dist', { recursive: true, filter: path => !path.endsWith('.ttf') }),
]);
for (const name of ['index', 'YuGothB']) {
  const source = await readFile(`public/fonts/${name}.ttf`);
  const compressed = toWoff(source);
  await writeFile(`dist/fonts/${name}.woff`, compressed);
  console.log(`${name}: ${(source.length/1048576).toFixed(1)} MB → ${(compressed.length/1048576).toFixed(1)} MB`);
}
const notices = [];
for (const [name, path] of [['opentype.js','node_modules/opentype.js/LICENSE'],['tiny-inflate','node_modules/tiny-inflate/LICENSE'],['string.prototype.codepointat','node_modules/string.prototype.codepointat/LICENSE-MIT.txt']]) {
  notices.push(`${name}\n${await readFile(path, 'utf8')}`);
}
await writeFile('dist/THIRD_PARTY_NOTICES.txt', notices.join('\n\n---\n\n'));
console.log('Built static website → dist/');
