// Build script: bundles src/main.js (with three.js) into a single self-contained HTML file.
//   node tools/build.mjs          → minified build
//   node tools/build.mjs --dev    → unminified build with inline sourcemap (for debugging)
//   node tools/build.mjs --watch  → dev build, rebuilds on change
//
// Outputs
//   index.html               full HTML document (open directly in a browser, works offline)
//   sw.js                    service worker: caches the page, icons and fonts so the installed app runs offline
//   dist/nova-lancer.html    same page without the <html>/<head>/<body> wrapper (for hosting as an Artifact)
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const watch = process.argv.includes('--watch');
const dev = watch || process.argv.includes('--dev');

const TEMPLATE = path.join(root, 'src', 'template.html');
const OUT_FULL = path.join(root, 'index.html');
const OUT_FRAGMENT = path.join(root, 'dist', 'nova-lancer.html');

// Everything a phone needs to install the page as an app. Only in the full document: a hosted fragment lives on
// somebody else's origin. The install prompt can fire before the game script runs, so it is parked on window.
const APP_HEAD = `<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#03050b">
<meta name="description" content="NOVA LANCER: jogo de nave 3D em português, com 7 missões. Instale no celular e jogue sem internet.">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Nova Lancer">
<link rel="icon" type="image/png" sizes="192x192" href="icons/icon-192.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<script>
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.__installPrompt = e; });
if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
</script>
`;

function writeHtml(js) {
  const tpl = fs.readFileSync(TEMPLATE, 'utf8');
  const [head, body] = tpl.split('<!-- @@BODY@@ -->');
  if (body === undefined) throw new Error('template.html is missing the <!-- @@BODY@@ --> marker');
  const safeJs = js.replace(/<\/script/gi, '<\\/script');
  const bodyWithScript = body.replace('<!-- @@SCRIPT@@ -->', () => `<script>\n${safeJs}\n</script>`);
  const full =
    '<!doctype html>\n<html lang="pt-BR">\n<head>\n<meta charset="utf-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' +
    APP_HEAD + head.trim() + '\n</head>\n<body>\n' + bodyWithScript.trim() + '\n</body>\n</html>\n';
  const fragment = head.trim() + '\n' + bodyWithScript.trim() + '\n';
  fs.mkdirSync(path.dirname(OUT_FRAGMENT), { recursive: true });
  fs.writeFileSync(OUT_FULL, full);
  const hash = createHash('sha256').update(full);
  for (const f of ['manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png']) hash.update(fs.readFileSync(path.join(root, f)));
  const sw = fs.readFileSync(path.join(root, 'src', 'sw.js'), 'utf8');
  fs.writeFileSync(path.join(root, 'sw.js'), sw.replace('@@VERSION@@', hash.digest('hex').slice(0, 12)));
  fs.writeFileSync(OUT_FRAGMENT, fragment);
  const kb = (Buffer.byteLength(full) / 1024).toFixed(0);
  console.log(`[build] ${new Date().toLocaleTimeString()}  index.html ${kb} KB${dev ? ' (dev)' : ''}`);
}

const options = {
  entryPoints: [path.join(root, 'src', 'main.js')],
  bundle: true,
  format: 'iife',
  target: ['es2020'],
  minify: !dev,
  sourcemap: dev ? 'inline' : false,
  legalComments: 'eof',
  write: false,
  logLevel: 'warning',
  define: { __DEV__: dev ? 'true' : 'false' },
  plugins: [{
    name: 'html-writer',
    setup(build) {
      build.onEnd(result => {
        if (result.errors.length) return;
        try { writeHtml(result.outputFiles[0].text); } catch (e) { console.error(e); }
      });
    },
  }],
};

if (watch) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
  fs.watch(TEMPLATE, () => ctx.rebuild().catch(() => {}));
  console.log('[build] watching src/ …');
} else {
  const result = await esbuild.build(options);
  if (result.errors.length) process.exit(1);
}
