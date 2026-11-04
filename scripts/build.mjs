import { build } from 'esbuild';
import { mkdir, cp, copyFile, readFile, writeFile, rm } from 'node:fs/promises';
await mkdir('dist', { recursive: true });
await Promise.all(['index', 'YuGothB'].map(name => rm(`dist/fonts/${name}.ttf`, { force: true })));
await Promise.all([
  build({ entryPoints: ['src/app.js'], bundle: true, minify: true, format: 'esm', outfile: 'dist/app.js', legalComments: 'eof' }),
  copyFile('index.html', 'dist/index.html'),
  copyFile('src/style.css', 'dist/style.css'),
  cp('public', 'dist', { recursive: true, filter: path => !path.endsWith('.ttf') }),
]);
await Promise.all(['index','YuGothB'].map(name=>rm(`dist/fonts/${name}.woff`,{force:true})));
const notices = [];
for (const [name, path] of [['opentype.js','node_modules/opentype.js/LICENSE'],['tiny-inflate','node_modules/tiny-inflate/LICENSE'],['string.prototype.codepointat','node_modules/string.prototype.codepointat/LICENSE-MIT.txt']]) {
  notices.push(`${name}\n${await readFile(path, 'utf8')}`);
}
await writeFile('dist/THIRD_PARTY_NOTICES.txt', notices.join('\n\n---\n\n'));
console.log('Built static website → dist/');
