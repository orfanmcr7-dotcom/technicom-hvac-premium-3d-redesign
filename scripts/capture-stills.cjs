/* Pictures of every camera position, used where live 3D cannot run.
   Start `npm run dev -- --port 5199` first, then: node scripts/capture-stills.cjs [view ...]   (needs playwright) */
const { chromium } = require('playwright'), { mkdirSync, readFileSync } = require('node:fs'), path = require('node:path');
(async () => {
  const out = path.join(__dirname, '../public/img/house'); mkdirSync(path.join(out, 't'), { recursive: true });
  const all = [...readFileSync(path.join(__dirname, '../src/three/views.js'), 'utf8').split('/* Flights')[0].matchAll(/^ {2}(\w+): \{/gm)].map((m) => m[1]), views = process.argv.length > 2 ? process.argv.slice(2) : all;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
  await p.goto(`http://localhost:5199/dev/house.html?v=${views[0]}`); await p.waitForFunction(() => document.title === 'ready', null, { timeout: 60000 });
  for (const v of views) {
    const url = await p.evaluate((v) => { W.settle(v); W.step(v === 'install' ? 200 : 40, .05); W.draw(.001); if (W.turning) return ''; const c = document.getElementById('c'), t = document.createElement('canvas'); t.width = 440; t.height = 275; const x = t.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, 440, 275); return [c.toDataURL('image/webp', .8), t.toDataURL('image/webp', .78)]; }, v);
    if (!url) throw new Error(`${v} had already started turning`);
    url.forEach((u, i) => require('node:fs').writeFileSync(path.join(out, i ? 't' : '', `${v}.webp`), Buffer.from(u.split(',')[1], 'base64'))); console.log(v); // the picture, and a small one for the chooser
  }
  await b.close();
})();
