import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outputDir = resolve(root, process.argv.includes('--production') ? 'dist' : 'preview-3d-dist');
const result = await build({
  root,
  configFile: false,
  publicDir: false,
  build: {
    write: false,
    target: 'es2022',
    lib: { entry: resolve(root, 'src/three-preview/main.ts'), formats: ['iife'], name: 'FarmPreview' },
    cssCodeSplit: false,
    modulePreload: false,
  },
});
const output = (Array.isArray(result) ? result : [result]).flatMap(bundle => bundle.output);
const chunks = output.filter(asset => asset.type === 'chunk');
const css = output.filter(asset => asset.type === 'asset' && asset.fileName.endsWith('.css'));
if (chunks.length !== 1 || css.length !== 1) throw new Error('Expected a self-contained script and stylesheet.');
const page = await readFile(resolve(root, 'index.html'), 'utf8');
const license = await readFile(resolve(root, 'node_modules/three/LICENSE'), 'utf8');
const scriptTag = /<script\b[^>]*\bsrc=["'][^"']*three-preview\/main\.ts["'][^>]*>\s*<\/script>/i;
if (!scriptTag.test(page)) throw new Error('Missing preview entry script in the HTML template.');
const js = chunks[0].code.replace(/<\/script/gi, '<\\/script');
const html = page.replace(scriptTag, '').replace('</head>', () => '<style>' + css[0].source + '</style>\n</head>')
  .replace('</body>', () => '<!-- Three.js\n' + license + '\n-->\n<script>' + js + '</script>\n</body>');
await mkdir(outputDir, { recursive: true });
const target = resolve(outputDir, 'index.html');
const content = html.replace(/\r\n/g, '\n');
await writeFile(target, content);
console.log('Standalone farm:', target, '(' + Buffer.byteLength(content) + ' bytes)');
