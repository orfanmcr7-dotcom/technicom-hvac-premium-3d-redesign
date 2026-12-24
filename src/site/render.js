/* Page templates. All company copy comes from src/content/content.json, which was
   extracted from the original site by script. Never type or edit company copy here. */
import { readFileSync } from 'node:fs';
const C = JSON.parse(readFileSync(new URL('../content/content.json', import.meta.url), 'utf8'));

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const url = (h) => (h === '/' || h === '/home' ? './' : h.startsWith('/') ? '.' + h : h);
const ext = (h) => (/^https?:/.test(h) ? ' target="_blank" rel="noopener"' : '');
const text = (n) => n.runs.map((r) => r[0]).join('');
const runs = (rs) => rs.map(([t, b, h]) => {
  let o = esc(t).replace(/\n/g, '<br>');
  if (b) o = `<strong>${o}</strong>`;
  return h ? `<a href="${esc(url(h))}"${ext(h)}>${o}</a>` : o;
}).join('');
const plain = (rs) => rs.map(([t, , h]) => (h ? `<a href="${esc(url(h))}"${ext(h)}>${esc(t)}</a>` : esc(t))).join('');

const arrow = '<svg class="arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
const btn = (n, cls = '') => `<a class="btn ${cls}" href="${esc(url(n.href))}"><span>${esc(n.text)}</span>${arrow}</a>`;
const more = (t, href, label) => `<a class="more" href="${esc(url(href))}" aria-label="${esc(t)}: ${esc(label)}"><span>${esc(t)}</span>${arrow}</a>`;
const rise = (i = 0) => ` data-rise style="--i:${i}"`;

/* Art direction per destination */
const ART = {
  '/hvac': { model: 'rooftopUnit', img: 'unit-hvac', icon: 'HVAC' },
  '/refrigeration': { model: 'refrigerationRack', img: 'unit-refrigeration', icon: 'Ice' },
  '/maintenance': { model: 'serviceUnit', img: 'unit-maintenance', icon: 'Maintenance' },
  '/commercial': { img: 'market-commercial', icon: 'skyline', pos: '62% 88%' },
  '/residential': { img: 'market-residential', icon: 'country-house', pos: '56% 50%' },
  '/new-construction': { img: 'market-new-construction', icon: 'New-Construction', pos: '50% 50%' },
  '/food-beverage': { img: 'market-food-beverage', icon: 'restaurant', pos: '70% 50%' },
};
const picture = (name, sizes, { eager = false, pos = '50% 50%', alt = '' } = {}) =>
  `<img src="./img/${name}-1760.webp" srcset="./img/${name}-880.webp 880w, ./img/${name}-1760.webp 1760w" sizes="${sizes}" alt="${esc(alt)}" width="1760" height="1100" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" style="object-position:${pos}">`;
const photo = (name, sizes, alt, eager = false, r = [1920, 1280]) =>
  `<img src="./img/${name}-1920.webp" srcset="./img/${name}-900.webp 900w, ./img/${name}-1920.webp 1920w" sizes="${sizes}" alt="${esc(alt)}" width="${r[0]}" height="${r[1]}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;

/* Client and brand marks: original artwork, optically balanced with --k */
const LOGO = {
  amazon: ['Amazon Fresh', 1], CMX: ['CMX Cinemas', .82], 'Jim-Coleman': ['Jim Coleman', 1.12], Cubesmart: ['CubeSmart self storage', .72],
  'Smoothie-King': ['Smoothie King', .66], Screenshot: ['Lark Brewing Co.', .7, 'Lark'], outback: ['Outback Steakhouse', .9], cinnabon: ['Cinnabon', .95],
  'Glory-Days': ['Glory Days', .8], 'burger-king': ['Burger King', .5], Lifetime: ['Life Time', 1], 'Club-Studio': ['Club Studio', 1.12],
  Trane: ['Trane', .95], daikin: ['Daikin', 1], amana: ['Amana', .95], carrier: ['Carrier', .85], mitsubishi: ['Mitsubishi Electric', .95],
  honeywell: ['Honeywell', 1], york: ['York', .95], lennox: ['Lennox', .98],
};
const logoWall = (imgs, cls = '') => `<ul class="logos ${cls}">${imgs.map((n, i) => {
  const f = n.src.split('/').pop(), k = Object.keys(LOGO).find((x) => f.startsWith(x)), [alt, s, file] = LOGO[k];
  return `<li${rise(i % 4)}><a href="${esc(n.href)}" target="_blank" rel="noopener"><img src="./img/logos/${file || k}.webp" alt="${esc(alt)}" loading="lazy" decoding="async" style="--k:${s}"></a></li>`;
}).join('')}</ul>`;

/* ---------- chrome ---------- */
const NAV = {
  Services: [['HVAC', '/hvac'], ['Commercial Refrigeration', '/refrigeration'], ['Maintenance', '/maintenance']],
  Markets: [['Commercial Services', '/commercial'], ['Residential Services', '/residential'], ['Food & Beverage Facilities', '/food-beverage'], ['New Construction', '/new-construction']],
};
const FB = 'https://www.facebook.com/technicommechanical/';
const fbIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.6 21v-8.1h2.8l.4-3.2h-3.2V7.6c0-.9.3-1.6 1.6-1.6h1.7V3.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.4H7.4v3.2h2.8V21z"/></svg>';
function header(cur) {
  const here = (h) => (h === cur ? ' aria-current="page"' : '');
  const group = (k, id) => {
    const on = NAV[k].some(([, h]) => h === cur);
    return `<li class="has-menu${on ? ' is-current' : ''}"><button class="nav-link" type="button" aria-expanded="false" aria-controls="${id}">${k}<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg></button>
      <div class="menu" id="${id}"><ul>${NAV[k].map(([t, h], i) => `<li style="--i:${i}"><a href="${url(h)}"${here(h)}>${esc(t)}</a></li>`).join('')}</ul></div></li>`;
  };
  return `<a class="skip" href="#page">Skip to Content</a>
<header class="site-head" data-head>
  <a class="brand" href="./"><img src="./img/logo-white.webp" alt="Technicom Inc." width="720" height="149"></a>
  <button class="burger" type="button" aria-expanded="false" aria-controls="nav" aria-label="Open Menu" data-open="Open Menu" data-close="Close Menu"><i></i><i></i></button>
  <nav id="nav" class="nav"><ul class="nav-list">
    ${group('Services', 'menu-services')}
    ${group('Markets', 'menu-markets')}
    <li${cur === '/about' ? ' class="is-current"' : ''}><a class="nav-link" href="./about"${here('/about')}>About Us</a></li>
    <li${cur === '/contact' ? ' class="is-current"' : ''}><a class="nav-link" href="./contact"${here('/contact')}>Contact</a></li>
    <li class="nav-social"><a class="nav-link" href="${FB}" target="_blank" rel="noopener" aria-label="Facebook">${fbIcon}</a></li>
  </ul><span class="nav-ink" aria-hidden="true"></span></nav>
</header>`;
}
/* Contact lines keep their original "> " markers. */
function lines(rs) {
  const out = [[]];
  rs.forEach(([t, b, h]) => t.split('\n').forEach((s, i) => { if (i) out.push([]); if (s) out[out.length - 1].push([s, b, h]); }));
  return `<ul class="lines">${out.filter((l) => l.length).map((l) => {
    const whole = l.map((r) => r[0]).join(''), m = whole.match(/^>\s*/);
    let cut = m ? m[0].length : 0;
    const rest = l.map(([t, b, h]) => { const d = Math.min(cut, t.length); cut -= d; return [t.slice(d), b, h]; }).filter((r) => r[0]);
    return `<li>${m ? '<span class="chev">&gt; </span>' : ''}<span>${plain(rest)}</span></li>`;
  }).join('')}</ul>`;
}
const map = (src, title) => `<div class="map"><iframe src="${esc(src)}" title="${title}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></div>`;
function footer() {
  const [logo, info, lic, frame, copy] = C._footer.length === 1 ? C._footer[0] : C._footer;
  return `<footer class="foot">
  <div class="foot-grid wrap">
    <a class="foot-logo" href="./"><img src="./img/logo-white.webp" alt="Technicom Inc." width="720" height="149" loading="lazy"></a>
    <div class="foot-info">${lines(info.runs)}</div>
    <div class="foot-lic">${lines(lic.runs)}</div>
    ${map(frame.src, 'Map')}
  </div>
  <p class="copy wrap">${esc(text(copy))}</p>
</footer>`;
}

/* ---------- home ---------- */
function home() {
  const [hero, claims, svc, years, who] = C.home.sections;
  const h1 = hero.filter((n) => n.t === 'h1'), sub = hero.find((n) => n.t === 'p'), links = hero.find((n) => n.t === 'h4').runs.filter((r) => r[2]), book = hero.find((n) => n.t === 'btn');
  const items = []; svc.slice(1).forEach((n) => { if (n.t === 'img') items.push({}); const o = items[items.length - 1]; if (n.t === 'h4') o.title = text(n); if (n.t === 'p') { if (n.runs[0][2]) o.link = n.runs[0]; else o.desc = text(n); } });
  const services = items.slice(0, 3), markets = items.slice(3);
  const years_ = { h: years.find((n) => n.t === 'h1'), p: years.find((n) => n.t === 'p'), b: years.find((n) => n.t === 'btn') };
  return `
<section class="hero" data-hero>
  <div class="hero-pin">
    <div class="hero-scene" aria-hidden="true"><img class="poster" src="./img/unit-hvac-1760.webp" srcset="./img/unit-hvac-880.webp 880w, ./img/unit-hvac-1760.webp 1760w" sizes="100vw" alt=""><canvas data-hero-canvas></canvas><div class="hero-shade"></div><div class="hero-base"></div></div>
    <div class="hero-copy wrap">
      <h1><span class="ln"><span>${esc(text(h1[0]))}</span></span> <span class="ln"><span>${esc(text(h1[1]))}</span></span></h1>
      <p class="hero-sub">${esc(text(sub))}</p>
      <div class="hero-act">
        <ul class="hero-links">${links.map(([t, , h]) => `<li><a href="${url(h)}"><span class="chev">&gt;</span>${esc(t.slice(1))}</a></li>`).join('')}</ul>
        ${btn(book, 'btn-solid')}
      </div>
    </div>
    <ul class="claims wrap">${claims.map((n) => `<li><span class="tick">${esc(n.runs[0][0].trim())}</span> <span>${esc(n.runs[1][0])}</span></li>`).join('')}</ul>
  </div>
</section>
<section class="field" aria-label="Technicom Inc.">
  <div class="field-photo" data-parallax>${photo('technician', '100vw', 'A Technicom technician servicing outdoor condensing units', false, [1920, 1440])}</div>
  <div class="reviews wrap" data-reviews="elfsight-app-cf32cc44-e9e7-48db-9465-284d55c5bf34"></div>
</section>
<section class="services" data-services aria-labelledby="our-services">
  <div class="services-pin">
    <div class="services-scene" aria-hidden="true"><canvas data-services-canvas data-grab></canvas></div>
    <div class="services-copy wrap">
      <h2 id="our-services" class="label">${esc(text(svc[0]))}</h2>
      <ol class="svc-list">${services.map((s, i) => `<li class="svc" data-svc="${i}"><div class="svc-still" aria-hidden="true">${picture(ART[s.link[2]].img, '100vw')}</div><h3><img src="./img/icons/${ART[s.link[2]].icon}.webp" alt="" width="40" height="40" loading="lazy">${esc(s.title)}</h3><div class="svc-more"><div>${more(s.link[0], s.link[2], s.title)}</div></div></li>`).join('')}</ol>
    </div>
  </div>
</section>
<section class="markets" aria-label="Markets">
  ${markets.map((m, i) => { const a = ART[m.link[2]]; return `<article class="market${i ? '' : ' is-open'}" data-market>
    <div class="market-img">${picture(a.img, '(min-width: 900px) 60vw, 100vw', { pos: a.pos })}</div>
    <div class="market-copy"><img class="ico" src="./img/icons/${a.icon}.webp" alt="" width="44" height="44" loading="lazy">
      <h3>${esc(m.title)}</h3><div class="market-more"><div><p>${esc(m.desc)}</p>${more(m.link[0], m.link[2], m.title)}</div></div></div>
    <a class="cover" href="${url(m.link[2])}" tabindex="-1" aria-hidden="true"></a>
  </article>`; }).join('')}
</section>
<section class="years" data-years>
  <div class="wrap years-top"><h2 data-split>${esc(text(years_.h))}</h2>
    <div class="years-side"><p${rise()}>${esc(text(years_.p))}</p><div${rise(1)}>${btn(years_.b)}</div></div></div>
  <div class="years-photo" data-grow><div>${photo('fleet', '100vw', 'Technicom Inc. service trucks and vans', false, [1920, 1226])}</div><span class="sweep" aria-hidden="true"></span></div>
</section>
<section class="clients paper">
  <div class="wrap"><h2 class="h-sec" data-split>${esc(text(who[0]))}</h2>${logoWall(who.filter((n) => n.t === 'img'))}</div>
</section>`;
}

/* ---------- inner pages ---------- */
function pageHero(sec, cur) {
  const eye = sec.find((n) => n.t === 'h4'), h = sec.find((n) => n.t === 'h1'), p = sec.find((n) => n.t === 'p'), b = sec.find((n) => n.t === 'btn'), a = ART[cur] || {};
  const copy = `<p class="label">${esc(text(eye))}</p><h1 data-split>${esc(text(h))}</h1>`;
  const side = p && cur !== '/contact' ? `<div class="ph-side"><p class="lead"${rise(1)}>${esc(text(p))}</p>${b ? `<div${rise(2)}>${btn(b, 'btn-solid')}</div>` : ''}</div>` : '';
  if (a.model) return `<section class="ph ph-model"><div class="ph-scene" aria-hidden="true"><img class="poster" src="./img/${a.img}-1760.webp" srcset="./img/${a.img}-880.webp 880w, ./img/${a.img}-1760.webp 1760w" sizes="100vw" alt=""><canvas data-product="${a.model}" data-grab></canvas></div><div class="wrap ph-copy">${copy}${side}</div></section>`;
  const im = a.img ? picture(a.img, '100vw', { eager: true, pos: a.pos }) : photo('rooftop', '100vw', '', true, [1920, 1200]);
  return `<section class="ph ph-image${side ? '' : ' ph-short'}"><div class="wrap ph-copy">${copy}${side}</div><div class="ph-photo${a.img ? '' : ' mono'}" data-parallax>${im}</div></section>`;
}
/* Split a flat node list into h3-led blocks. */
function blocks(sec) {
  const out = []; let cta = null, brands = null;
  for (let i = 0; i < sec.length; i++) {
    const n = sec[i];
    if (n.t === 'h3') out.push({ h: n, body: [] });
    else if (n.t === 'h4') { cta = { h: n, b: sec[i + 1] }; i++; }
    else if (n.t === 'h2') { brands = { h: n, imgs: sec.slice(i + 1).filter((x) => x.t === 'img') }; break; }
    else out[out.length - 1].body.push(n);
  }
  return { out, cta, brands };
}
/* Same text, set as a real ordered or bulleted list where the original typed one. */
function flow(body) {
  let o = '', mode = '';
  const to = (m) => { if (m !== mode) { if (mode) o += `</ul>`; if (m) o += `<ul class="${m}">`; mode = m; } };
  let k = 0;
  body.forEach((n) => {
    if (n.t === 'li') { to('spec'); o += `<li${rise(k++ % 6)}>${runs(n.runs)}</li>`; return; }
    const m = text(n).match(/^(\d+\.)\s*/);
    if (m) { to('num'); const r = n.runs.map((x) => [...x]); r[0][0] = r[0][0].slice(Math.min(m[0].length, r[0][0].length)); o += `<li><span class="n">${m[1]} </span><span>${runs(r.filter((x) => x[0]))}</span></li>`; return; }
    to(''); const solo = n.runs.length === 1 && n.runs[0][1] && text(n).endsWith(':');
    o += solo ? `<h4>${esc(text(n))}</h4>` : `<p>${runs(n.runs)}</p>`;
  });
  to(''); return o;
}
const row = (b) => `<div class="row"><h2 data-split>${runs(b.h.runs)}</h2><div class="row-body">${flow(b.body)}</div></div>`;
function others(sec) {
  const items = []; sec.slice(1).forEach((n) => { if (n.t === 'img') items.push({}); const o = items[items.length - 1]; if (n.t === 'h4') o.title = text(n); if (n.t === 'p') o.link = n.runs[0]; });
  return `<section class="others"><div class="wrap"><h2 class="h-sec" data-split>${esc(text(sec[0]))}</h2></div>
  <div class="others-grid n${items.length}">${items.map((m) => { const a = ART[m.link[2]]; return `<article class="market is-open" data-market><div class="market-img">${picture(a.img, `(min-width: 900px) ${100 / items.length | 0}vw, 100vw`, { pos: a.pos })}</div>
    <div class="market-copy"><img class="ico" src="./img/icons/${a.icon}.webp" alt="" width="44" height="44" loading="lazy"><h3>${esc(m.title)}</h3><div class="market-more"><div>${more(m.link[0], m.link[2], m.title)}</div></div></div><a class="cover" href="${url(m.link[2])}" tabindex="-1" aria-hidden="true"></a></article>`; }).join('')}</div></section>`;
}
function inner(key) {
  const [hero, body, other] = C[key].sections, { out, cta, brands } = blocks(body);
  return `${pageHero(hero, '/' + key)}
<section class="paper body"><div class="wrap">${out.map(row).join('')}
${cta ? `<div class="cta"><p class="cta-h" data-split>${esc(text(cta.h))}</p>${btn(cta.b, 'btn-solid')}</div>` : ''}
${brands ? `<div class="brands"><h2 class="h-sec" data-split>${esc(text(brands.h))}</h2>${logoWall(brands.imgs, 'four')}</div>` : ''}</div></section>
${others(other)}`;
}
const fold = (title, body, open = false) => `<details class="fold"${open ? ' open' : ''}><summary><span>${esc(title)}</span><i aria-hidden="true"></i></summary><div class="fold-body">${body}</div></details>`;
function folds(list) { const f = []; list.forEach((n) => { if (n.t === 'toggle') f.push({ title: n.text, body: [] }); else f[f.length - 1].body.push(n); }); return f; }
function about() {
  const [hero, body, why] = C.about.sections, m = blocks([body[0], body[1]]).out[0], jobs = body.slice(3), visit = jobs.pop();
  return `${pageHero(hero, '/about')}
<section class="paper body"><div class="wrap">
  <div class="mission"><h2 class="label">${esc(text(m.h))}</h2><p data-split>${esc(text(m.body[0]))}</p></div>
  <div class="row"><h2 data-split>${esc(text(body[2]))}</h2><div class="row-body">${folds(jobs).map((f) => fold(f.title, flow(f.body).replace(/ data-rise style="--i:\d"/g, ''))).join('')}<p class="visit">${runs(visit.runs)}</p></div></div>
</div></section>
<section class="why"><div class="wrap why-grid"><h2 class="h-sec" data-split>${esc(text(why[0]))}</h2><div>${folds(why.slice(1)).map((f, i) => fold(f.title, f.body.map((n) => `<p>${runs(n.runs)}</p>`).join(''), !i)).join('')}</div></div></section>`;
}
function contact() {
  const s = C.contact.sections[0], h2 = s.find((n) => n.t === 'h2'), info = s.find((n) => n.t === 'p'), frame = s.find((n) => n.t === 'iframe');
  const req = '<span class="req">(required)</span>';
  return `${pageHero(s, '/contact')}
<section class="paper body contact"><div class="wrap contact-grid">
  <form class="form" data-form data-to="info@technicommechanical.com" novalidate>
    <fieldset><legend>Name ${req}</legend><div class="two"><label><span>First Name</span><input name="First Name" autocomplete="given-name" required></label><label><span>Last Name</span><input name="Last Name" autocomplete="family-name" required></label></div></fieldset>
    <label><span>Email ${req}</span><input name="Email" type="email" autocomplete="email" required></label>
    <label class="check"><input name="Sign up for news and updates" type="checkbox" value="Yes"><span>Sign up for news and updates</span></label>
    <label><span>Subject ${req}</span><input name="Subject" required></label>
    <label><span>Message ${req}</span><textarea name="Message" rows="6" required></textarea></label>
    <button class="btn btn-solid" type="submit"><span>Submit</span>${arrow}</button>
    <p class="sent" role="status" hidden>Thank you!</p>
  </form>
  <div class="visit-us"><h2 data-split>${esc(text(h2))}</h2>${lines(info.runs)}</div>
</div>${map(frame.src, 'Technicom Inc. location')}</section>`;
}

const DESC = { home: () => text(C.home.sections[3].find((n) => n.t === 'p')) };
export const PAGES = { index: 'home', hvac: 'hvac', refrigeration: 'refrigeration', maintenance: 'maintenance', commercial: 'commercial', residential: 'residential', 'food-beverage': 'food-beverage', 'new-construction': 'new-construction', about: 'about', contact: 'contact' };
export const REDIRECTS = { services: './hvac', markets: './commercial', home: './' };
export function render(file) {
  if (REDIRECTS[file]) return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Technicom Inc.</title><meta http-equiv="refresh" content="0;url=${REDIRECTS[file]}"><meta name="robots" content="noindex"></head><body style="background:#05080f"><a href="${REDIRECTS[file]}">Technicom Inc.</a></body></html>`;
  const key = PAGES[file], page = C[key], cur = key === 'home' ? '/' : '/' + key;
  const p = page.sections[0].find((n) => n.t === 'p'), desc = esc(DESC[key]?.() || (key === 'contact' ? text(C.home.sections[0].find((n) => n.t === 'p')) : text(p)));
  const main = key === 'home' ? home() : key === 'about' ? about() : key === 'contact' ? contact() : inner(key);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(page.title)}</title>
<meta name="description" content="${desc}">
<meta property="og:title" content="${esc(page.title)}"><meta property="og:description" content="${desc}"><meta property="og:type" content="website">
<meta name="theme-color" content="#05080f">
<link rel="icon" href="./favicon.png">
<style>html,body{background:#05080f}</style>
<script>document.documentElement.classList.add('js')</script>
<link rel="stylesheet" href="./src/css/site.css">
<script type="module" src="./src/js/main.js"></script>
</head>
<body class="p-${key}">
${key === 'home' ? '<div class="loader" aria-hidden="true"><img src="./img/logo-white.webp" alt="" width="720" height="149"><i></i></div>' : ''}
${header(cur)}
<main id="page">${main}</main>
${footer()}
</body>
</html>`;
}
