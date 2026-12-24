/* Pictures of every camera position, used where live 3D cannot run.
   Start `npm run dev -- --port 5199` first, then: node scripts/capture-stills.cjs [view ...]   (needs playwright) */
const { chromium } = require('playwright'), { mkdirSync, readFileSync } = require('node:fs'), path = require('node:path');
(async () => {
  const out = path.join(__dirname, '../public/img/house'); mkdirSync(out, { recursive: true });
  const all = [...readFileSync(path.join(__dirname, '../src/three/views.js'), 'utf8').split('/* Flights')[0].matchAll(/^ {2}(\w+): \{/gm)].map((m) => m[1]), views = process.argv.length > 2 ? process.argv.slice(2) : all;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
  await p.goto(`http://localhost:5199/dev/house.html?v=${views[0]}`); await p.waitForFunction(() => document.title === 'ready', null, { timeout: 60000 });
  for (const v of views) {
    const url = await p.evaluate((v) => { W.settle(v); W.step(v === 'install' ? 200 : 40, .05); W.draw(.001); if (W.turning) return ''; return document.getElementById('c').toDataURL('image/webp', .8); }, v);
    if (!url) throw new Error(`${v} had already started turning`);
    require('node:fs').writeFileSync(path.join(out, `${v}.webp`), Buffer.from(url.split(',')[1], 'base64')); console.log(v);
  }
  await b.close();
})();
