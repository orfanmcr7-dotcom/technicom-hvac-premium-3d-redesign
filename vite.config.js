import { defineConfig } from 'vite';
import { PAGES, REDIRECTS, render } from './src/site/render.js';

const files = [...Object.keys(PAGES), ...Object.keys(REDIRECTS)];
export default defineConfig({
  base: './',
  build: { target: ['chrome87', 'edge88', 'firefox78', 'safari14'], rollupOptions: { input: Object.fromEntries(files.map((f) => [f, `${f}.html`])) }, chunkSizeWarningLimit: 900 },
  plugins: [{
    // Each root .html file is an empty stub; its markup is rendered from src/site/render.js.
    name: 'technicom-pages',
    transformIndexHtml: { order: 'pre', handler: (html, ctx) => {
      const f = ctx.filename.split('/').pop().replace('.html', '');
      const out = files.includes(f) ? render(f) : html;
      return process.env.SITE_PREVIEW && !out.includes('name="robots"') ? out.replace('</head>', '<meta name="robots" content="noindex"></head>') : out;
    } },
  }],
});
