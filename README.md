# Technicom HVAC website

Redesign of technicomhvac.com: ten static pages with live 3D equipment (Three.js), GSAP and Lenis.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes the finished site to `dist/`.

## Where things are

| Path | What it holds |
|---|---|
| `src/content/content.json` | All company copy, extracted from the original site by script. Edit copy here. |
| `src/site/render.js` | Page templates and navigation |
| `src/css/site.css` | Styles |
| `src/js/main.js` | Menus, scrolling, reveals, contact form |
| `src/three/` | Equipment models, hero camera script, services showcase |
| `public/img/` | Original logos and photos, plus rendered market scenes |
| `art/` | Blender (Cycles) scripts that made the rendered scenes |
| `dev/` | Model bench and GLB exporter; not part of the site |

The root `.html` files are empty stubs filled in by the plugin in `vite.config.js`.

## Contact form

Set `VITE_FORM_ENDPOINT` at build time to the URL of a form service that accepts JSON (Formspree, Basin, your own API). Without it, Submit opens the visitor's email app with the message addressed to info@technicommechanical.com.

## Hosting

Any static host that serves `/hvac` from `hvac.html` works: Netlify, Cloudflare Pages, GitHub Pages, or Vercel (`vercel.json` is included). Page addresses match the original site.

### Preview on GitHub Pages

`.github/workflows/pages.yml` builds and publishes every push to `main`. It needs Settings > Pages > Source set to "GitHub Actions" once. The preview is marked `noindex` so search engines skip it; remove `SITE_PREVIEW` from the workflow if this ever becomes the real site.

The Google reviews widget (Elfsight) and the Google map load from those services. If Elfsight limits the widget to certain domains, add the new domain in its settings.

## Check the copy against the original

`python3 scripts/verify-content.py <folder of saved original pages>` compares every word, link and title with the built site.
