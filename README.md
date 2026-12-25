# Technicom HVAC website

One live 3D house is the whole website. Visitors turn it, open it, fly into its rooms and see how each service works; on arrival, each room and each service makes one full 360° turn. The original pages open as panels over it. Built with Three.js and plain HTML, CSS and JavaScript (Vite).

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
| `src/site/render.js` | Pages, menus and the nine services. Service explanations are looked up in `content.json`, never typed. |
| `src/css/site.css` | Styles |
| `src/js/main.js` | Page changes without reloading, labels, unattended tour, menus, contact form |
| `src/three/views.js` | Every camera position, flight, label, clickable point and the tour order. Start here to change what the camera does. |
| `src/three/world.js` | Renderer, camera, animation, lens effects, slow-device handling |
| `src/three/house.js` | Loads the house; surface patterns, baked light, the opening front, see-through walls |
| `src/three/system.js` | Furnace, condenser, ducts, vents, thermostat, filter, fresh-air unit, water heater, airflow |
| `src/three/yard.js` | Sky, lawn, trees, soil |
| `public/house/` | House geometry and baked light (generated, see below) |
| `public/img/` | Original logos and photos; `house/` holds the still pictures |
| `art/` | Blender scripts that model the house and bake its light |
| `scripts/` | Copy checker and still-picture capture |
| `dev/` | Test benches; not part of the site |

The root `.html` files are empty stubs filled in by the plugin in `vite.config.js`.

## Changing the house

The house is modelled and lit in `art/house.py`, the cars in `art/car.py` (Blender 4.5 as the `bpy` Python module, plus `scipy` and `pillow`):

```bash
python art/car.py export
python art/house.py bake 2048 36
```

```bash
for a in ext in1 in2 in3 ground; do python art/denoise.py $a; done
```

```bash
python art/install.py
```

`install.py` copies the results into `public/house/` and `src/three/`. Then refresh the still pictures with `scripts/capture-stills.cjs`.

## Turns and menu

- `turn` in `src/three/views.js` is the number of seconds a full turn takes at that place; `box` is the space the camera must stay inside. Leave `turn` out for a place that should not turn by itself.
- `open` makes the outside walls that face the camera dissolve, so the whole house can be seen into from every side.
- The menu is one block, `controls()` in `src/site/render.js`: services along the bottom edge, rooms in a small drawing of the house. On phones both become one strip that swipes.

## Words over the picture

- Turning, zooming or pressing 360° clears every word from the picture. A tap on the house, the text button, Escape or choosing another place brings them back. Pressing the text button keeps them away until it is pressed again.
- A service shows its name; the plus button unfolds the explanation.

## When 3D is not available

- No WebGL 2, or a device too slow even at reduced quality: the same interface runs over still pictures.
- Reduced motion turned on: no unattended tour, no drifting camera, cuts instead of flights.
- While the 3D loads, the still picture is already there.
- The graphics chip fails, draws nothing or runs out of memory: still pictures take over.
- The browser is too old for the main script, or scripts are off: each page reads as a normal document.

Add `?stills` to an address to see the still-picture version.

## Contact form

Messages are delivered by [FormSubmit](https://formsubmit.co) to the address in `FORM_TO` (`src/site/render.js`). No account or key is needed, but the inbox has to be activated once:

1. Open the Contact page of the published site and send a test message.
2. In that inbox, open the email from FormSubmit (check spam) and click its activation link.
3. Send a second test message. It should arrive, and the page should say "Thank you!".

Test again after changing `FORM_TO` or moving the site to another domain, in case it needs activating there too. Until the inbox is activated, or whenever the service fails, the page says why the message was not sent and offers buttons that open it, already written, in Gmail or the visitor's email app.

To use another service that accepts JSON (Formspree, Basin, your own API), set `VITE_FORM_ENDPOINT` to its URL at build time. It must answer with `success: true` or `ok: true`.

## Hosting

Any static host that serves `/hvac` from `hvac.html` works: Netlify, Cloudflare Pages, GitHub Pages, or Vercel (`vercel.json` is included). Page addresses match the original site.

When someone shares the link in a chat, the app shows `public/img/share.jpg`. That needs the site's full address: set `SITE_URL` at build time (ending in `/`) when the site moves to another domain.

### Preview on GitHub Pages

`.github/workflows/pages.yml` builds and publishes every push to `main`. The preview is marked `noindex` so search engines skip it; remove `SITE_PREVIEW` from the workflow if this ever becomes the real site.

The Google reviews widget (Elfsight) and the Google map load from those services. If Elfsight limits the widget to certain domains, add the new domain in its settings.

## Check the copy against the original

`python3 scripts/verify-content.py <folder of saved original pages>` compares every word, link and title with the built site, and fails if the interface shows any text that is neither original nor a name from the project brief.
