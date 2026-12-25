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
const btn = (n, cls = '') => `<a class="btn ${cls}" href="${esc(url(n.href))}"><span>${esc(n.text)}</span><i>${arrow}</i></a>`;
const more = (t, href, label) => `<a class="more" href="${esc(url(href))}" aria-label="${esc(t)}: ${esc(label)}"><span>${esc(t)}</span>${arrow}</a>`;

const photo = (name, alt, r = [1920, 1280], cls = '') =>
  `<img class="photo ${cls}" src="./img/${name}-900.webp" srcset="./img/${name}-900.webp 900w, ./img/${name}-1920.webp 1920w" sizes="(min-width: 1400px) 1300px, 100vw" alt="${esc(alt)}" width="${r[0]}" height="${r[1]}" loading="lazy" decoding="async">`;

/* Client and brand marks: original artwork, optically balanced with --k */
const LOGO = {
  amazon: ['Amazon Fresh', 1], CMX: ['CMX Cinemas', .82], 'Jim-Coleman': ['Jim Coleman', 1.12], Cubesmart: ['CubeSmart self storage', .72],
  'Smoothie-King': ['Smoothie King', .66], Screenshot: ['Lark Brewing Co.', .7, 'Lark'], outback: ['Outback Steakhouse', .9], cinnabon: ['Cinnabon', .95],
  'Glory-Days': ['Glory Days', .8], 'burger-king': ['Burger King', .5], Lifetime: ['Life Time', 1], 'Club-Studio': ['Club Studio', 1.12],
  Trane: ['Trane', .95], daikin: ['Daikin', 1], amana: ['Amana', .95], carrier: ['Carrier', .85], mitsubishi: ['Mitsubishi Electric', .95],
  honeywell: ['Honeywell', 1], york: ['York', .95], lennox: ['Lennox', .98],
};
const logoWall = (imgs, cls = '') => `<ul class="logos ${cls}">${imgs.map((n) => {
  const f = n.src.split('/').pop(), k = Object.keys(LOGO).find((x) => f.startsWith(x)), [alt, s, file] = LOGO[k];
  return `<li><a href="${esc(n.href)}" target="_blank" rel="noopener"><img src="./img/logos/${file || k}.webp" alt="${esc(alt)}" loading="lazy" decoding="async" style="--k:${s}"></a></li>`;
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
<header class="head" data-head>
  <a class="brand" href="./"><img src="./img/logo-white.webp" alt="Technicom Inc." width="720" height="149"></a>
  <nav id="nav" class="nav"><ul class="nav-list">
    ${group('Services', 'menu-services')}
    ${group('Markets', 'menu-markets')}
    <li${cur === '/about' ? ' class="is-current"' : ''}><a class="nav-link" href="./about"${here('/about')}>About Us</a></li>
    <li${cur === '/contact' ? ' class="is-current"' : ''}><a class="nav-link" href="./contact"${here('/contact')}>Contact</a></li>
    <li class="nav-call" data-extra><a class="nav-link" href="tel:7034339445">(703)-433-9445</a></li>
    <li class="nav-social"><a class="nav-link" href="${FB}" target="_blank" rel="noopener" aria-label="Facebook">${fbIcon}</a></li>
  </ul></nav>
  <a class="talk" href="./contact" data-talk><span>CONTACT TECHNICOM</span></a>
  <button class="hush hush-top" type="button" data-hush aria-pressed="false" aria-label="Hide text"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 12S6.500 6.500 12 6.500 20.500 12 20.500 12 17.500 17.500 12 17.500 3.500 12 3.500 12zM12 14.600a2.600 2.600 0 1 0 0-5.200 2.600 2.600 0 0 0 0 5.200z"/></svg></button>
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
function footer(withMap = true) {
  const [, info, lic, frame, copy] = C._footer.length === 1 ? C._footer[0] : C._footer;
  return `<footer class="foot dark" data-dark>
  <div class="foot-top"><a class="foot-logo" href="./"><img src="./img/logo-white.webp" alt="Technicom Inc." width="720" height="149" loading="lazy"></a>
  <div class="foot-grid"><div>${lines(info.runs)}</div><div>${lines(lic.runs)}</div></div></div>
  ${withMap ? map(frame.src, 'Map') : ''}
  <p class="copy">${esc(text(copy))}</p>
</footer>`;
}

/* ---------- one stop of the camera ----------
   A screenful of the page behind which the house stands. When it comes into view the camera flies to data-view. */
const scene = (view, body, { lay = 'side', cls = '' } = {}) => `<section class="scene lay-${lay} ${cls}" data-scene data-view="${view}" data-lay="${lay}"><div class="pin"><div class="words" data-words>${body}</div></div></section>`;
/* One stop for several places: their names stand in a column and one of them is open with its words (on phones the names are
   the row of buttons under the house). Opening another flies the camera there, so nothing has to be scrolled through.
   With `view` the stop begins with nothing open and shows that view; without it the first place is open. */
const set = (parts, { id = '', view = '', extra = false } = {}) => `<section class="scene lay-side set${view ? ' is-shut' : ''}"${id ? ` id="${id}"` : ''}${extra ? ' data-extra' : ''} data-scene data-view="${view || parts[0].view}" data-lay="side"><div class="pin"><div class="words" data-words>
${parts.map((p, i) => { const on = !view && !i; return `<article class="part${on ? ' is-on' : ''}"${p.id ? ` data-name="${p.id}"` : ''} data-part data-view="${p.view}"><h2><button type="button" data-step="${i}" aria-expanded="${on}">${p.name}</button></h2><div class="part-body"><div>${p.body}</div></div></article>`; }).join('\n')}
</div></div></section>`;

/* ---------- the services around the house ----------
   Names and labels come from the owner's brief. Every explanation is looked up in content.json by its opening words. */
const sayings = Object.values(C).flatMap((p) => (p.sections || []).flat()).filter((n) => n.runs && n.t !== 'h1').map((n) => ({ t: text(n).trim(), n }));
function cite(start, sentences = 1) {
  const hit = sayings.find((s) => s.t.startsWith(start)) || sayings.find((s) => s.t.includes(start)); if (!hit) throw new Error(`Not in the original copy: ${start}`);
  const rest = hit.t.slice(hit.t.indexOf(start)); if (hit.n.t === 'li') return rest;
  return rest.match(/[^.!?]+(?:\.(?=\d)[^.!?]+)*[.!?]+(?:\s|$)/g).slice(0, sentences).join('').trim();
}
const under = (page, h) => { const b = blocks(C[page].sections[1]).out.find((x) => text(x.h) === h); return b.body.map(text); };
export const SERVICES = [
  { id: 'cooling', name: 'Air Conditioning', list: () => under('hvac', 'Air Conditioning'), to: '/hvac', d: 'M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5M4 11l3.4-.9L6.5 6.700M20 13l-3.4.9.9 3.400M20 11l-3.4-.9.9-3.400M4 13l3.4.9-.9 3.4' },
  { id: 'heating', name: 'Heating', list: () => under('hvac', 'Heating'), to: '/hvac', d: 'M12 21c-3.9 0-6.5-2.6-6.5-6.1 0-3.1 2-4.7 3.2-6.6.8-1.3 1-3 .7-5.3 3.7 1.5 5.4 4.4 5.3 7.3.9-.5 1.4-1.3 1.6-2.3 1.5 1.8 2.2 4 2.2 6.200C18.5 18.2 15.9 21 12 21zM12 21c-1.7 0-2.8-1.2-2.8-2.8 0-1.9 1.7-2.7 2.5-4.7 1.9 1.1 3.1 2.8 3.1 4.7 0 1.6-1.1 2.8-2.8 2.800z' },
  { id: 'install', name: 'HVAC Installation', list: () => [cite('High-efficiency system installation'), cite('Expert design and installation'), cite('Backed by a 1-year workmanship')], to: '/hvac', d: 'M3.5 11.5 12 4l8.5 7.500M6 9.500V20h12V9.500M12 11.500v5M9.5 14h5' },
  { id: 'repair', name: 'HVAC Repair', say: () => cite('Small HVAC issues', 2), list: () => [cite('Fast, reliable A/C repair'), cite('Heating system repair')], to: '/hvac', d: 'M14.7 6.300a4.2 4.2 0 0 1 5.3-1.100l-3 3 .3 1.9 1.9.3 1.6-1.700a4.3 4.3 0 0 1-5.7 4.700L8.3 20.200a2.1 2.1 0 0 1-3-3l6.9-6.800a4.3 4.3 0 0 1 2.5-4.100z' },
  { id: 'maintenance', name: 'Maintenance', say: () => text(C.maintenance.sections[0].find((n) => n.t === 'p')), to: '/maintenance', d: 'M9 5H6.500v15h11V5H15M9 3.500h6V7H9zM9.3 13.600l2 2 3.7-4' },
  { id: 'ducts', name: 'Ductwork', list: () => [cite('Ventilation, ductwork'), cite('Duct balancing'), cite('Ductwork fabrication')], to: '/hvac', d: 'M3 6h9.500A5.5 5.5 0 0 1 18 11.500V21M3 12h8a1 1 0 0 1 1 1v8M6.5 6v6M12 17h6M10.5 21h9' },
  { id: 'filter', name: 'Indoor Air Quality', list: () => [cite('Energy-efficient systems to improve'), cite('Thermostat replacement and air')], say: () => cite('Your air matters'), to: '/residential', d: 'M3 9h10.500a2.5 2.5 0 1 0-2.4-3.200M3 13h15a2.7 2.7 0 1 1-2.6 3.500M3 17h7.500a2 2 0 1 1-1.9 2.6' },
  { id: 'ventilation', name: 'Ventilation', list: () => under('hvac', 'Ventilation'), to: '/hvac', d: 'M12 13.500a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM12 10.500C9.5 8.5 9.3 3.8 12.3 3.500c3-.2 3.2 4 1 7.300M13.3 12.700c3.1-.9 7 1.7 5.8 4.4-1.3 2.7-4.9.5-6.5-3.200M10.8 13c-.7 3.1-4.9 5.3-6.6 2.9-1.7-2.5 2-4.4 6.3-3.8' },
  { id: 'thermostat', name: 'Thermostats', list: () => [cite('Thermostat and humidifier'), cite('Thermostat replacement and air'), cite('Controls & zoning')], to: '/hvac', d: 'M12 20.500a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM12 16.500a4.5 4.5 0 1 0-4.5-4.500M12 12l3-3' },
  { id: 'water', name: 'Water Heaters', list: () => under('hvac', 'Water Heaters'), to: '/hvac', extra: true, d: 'M12 3.500c3.100 3.700 5.700 6.600 5.700 10a5.700 5.700 0 0 1-11.400 0c0-3.400 2.600-6.300 5.700-10zM9.300 14.200a2.700 2.700 0 0 0 2.700 2.700' },
];
/* all ten in one stop: first the whole house from inside, then whichever is picked */
const services = () => { const book = C.hvac.sections[0].find((n) => n.t === 'btn'), read = C.home.sections[2].find((n) => n.t === 'p' && n.runs[0][2]).runs[0][0];
  return set(ORDER.map((k) => SERVICES.find((s) => s.id === k)).map((s) => ({ id: s.id, view: s.id, name: esc(s.name), body: `<div class="say">${s.say ? `<p>${esc(s.say())}</p>` : ''}${s.list ? `<ul class="spec">${s.list().map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}</div><div class="act">${btn(book)}${more(read, s.to, s.name)}</div>` })), { id: 'inside', view: 'interior', extra: true }); };
const ORDER = ['cooling', 'heating', 'thermostat', 'filter', 'ducts', 'ventilation', 'install', 'repair', 'maintenance', 'water'];
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
/* The chooser. The house stands in it as it is built: sides, attic, floors, basement; every level lists what can be seen there. */
const SEE = { front: 'Front', door: 'Front Door', roof: 'Roof', back: 'Back', exterior: 'All Around', interior: 'Interior', top: 'Attic', second: 'Second Floor', first: 'First Floor', under: 'Basement', attic: 'Attic', bedroom: 'Bedroom', bathroom: 'Bathroom', lounge: 'Lounge', living: 'Living Room', kitchen: 'Kitchen', dining: 'Dining Room', garage: 'Garage', basement: 'Basement', ...Object.fromEntries(SERVICES.map((s) => [s.id, s.name])) };
const LEVELS = [['front', 'Exterior', ['front', 'door', 'roof', 'back', 'exterior', 'cooling']], ['top', 'Attic', ['attic', 'ventilation']], ['second', 'Second Floor', ['bedroom', 'bathroom', 'lounge']], ['first', 'First Floor', ['living', 'kitchen', 'dining', 'garage', 'thermostat', 'filter']], ['under', 'Basement', ['basement', 'heating', 'water']]];
const ICON = {
  house: 'M4 11.500 12 4.500l8 7M6 10v9.500h12V10M10 19.500v-5.500h4v5.500', services: 'M5 5.500h5v5H5zM14 5.500h5v5h-5zM5 14.500h5v5H5zM14 14.500h5v5h-5z', contact: 'M4.500 6.500h15v11h-15zM4.500 7.500l7.500 5.500 7.500-5.500', menu: 'M4.500 8h15M4.500 12h15M4.500 16h15', close: 'M7 7l10 10M17 7 7 17',
  eye: 'M3.500 12S6.500 6.500 12 6.500 20.500 12 20.500 12 17.500 17.500 12 17.500 3.500 12 3.500 12zM12 14.600a2.600 2.600 0 1 0 0-5.200 2.600 2.600 0 0 0 0 5.200z',
};
const tour = '<button class="tour" type="button" data-tour aria-pressed="false" aria-label="Play"><svg viewBox="0 0 24 24" aria-hidden="true"><circle class="ring" cx="12" cy="12" r="11.200" pathLength="1"/><path class="i-play" d="M9 7v10l8-5z"/><path class="i-pause" d="M8.500 7.500h2.400v9H8.500zM13.100 7.500h2.400v9h-2.400z"/></svg></button>';
const spin = '<button class="spin" type="button" data-spin aria-label="Rotate 360°"><svg viewBox="0 0 24 24" aria-hidden="true"><circle class="ring" cx="12" cy="12" r="11.200" pathLength="1"/></svg><b aria-hidden="true">360°</b></button>';
const hush = `<button class="hush" type="button" data-hush aria-pressed="false" aria-label="Hide text">${svg(ICON.eye)}</button>`;
const tile = (k) => `<li><button type="button" data-go="${k}"><img src="./img/house/t/${k}.webp" alt="" width="320" height="200" loading="lazy" decoding="async"><span>${esc(SEE[k])}</span></button></li>`;
const chooser = () => `<section class="pick" id="pick" data-pick data-names="${esc(JSON.stringify(SEE))}" aria-label="House" inert>
<div class="pick-top"><div class="tabs" role="group"><button type="button" data-tab="house" aria-pressed="true">House</button><button type="button" data-tab="services" aria-pressed="false">Services</button></div>${tour}<button class="shut" type="button" data-shut aria-label="Close">${svg(ICON.close)}</button></div>
<div class="pick-house"><ul class="levels">${LEVELS.map(([k, t], i) => `<li><button type="button" data-level="${i}" data-view="${k}" aria-pressed="${!i}"><span>${esc(t)}</span></button></li>`).join('')}</ul>
<div class="shelves">${LEVELS.map(([, , list], i) => `<ul class="tiles${i ? '' : ' is-on'}" data-shelf="${i}">${list.map(tile).join('')}</ul>`).join('')}</div></div>
<ul class="pick-services">${ORDER.map((k) => SERVICES.find((s) => s.id === k)).map((s) => `<li><button type="button" data-go="${s.id}">${svg(s.d)}<span>${esc(s.name)}</span></button></li>`).join('')}</ul></section>`;
const controls = () => `<div class="dock" data-dock><div class="do">${tour}${spin}${hush}<button class="near" type="button" data-zoom=".82" aria-label="Zoom in">${svg('M12 6v12M6 12h12')}</button><button class="near" type="button" data-zoom="1.22" aria-label="Zoom out">${svg('M6 12h12')}</button></div></div>
<button class="enter" type="button" data-open="house" aria-expanded="false" aria-controls="pick">${svg(ICON.house)}<span>House</span></button>
<div class="strip" data-strip aria-label="House" role="group"></div>
${chooser()}
<div class="bar"><button type="button" data-open="house" aria-expanded="false" aria-controls="pick">${svg(ICON.house)}<span>House</span></button><button type="button" data-open="services" aria-expanded="false" aria-controls="pick">${svg(ICON.services)}<span>Services</span></button>${spin}<a href="./contact">${svg(ICON.contact)}<span>Contact</span></a><button class="burger" type="button" aria-expanded="false" aria-controls="nav" aria-label="Open Menu" data-open-label="Open Menu" data-close-label="Close Menu">${svg(ICON.menu)}${svg(ICON.close)}<span aria-hidden="true">Menu</span></button></div>`;

/* ---------- home ---------- */
/* an index of pages: large names, and beside them the part of the house each one is about */
const LOOK = { '/hvac': 'interior', '/refrigeration': 'fridge', '/maintenance': 'maintenance', '/commercial': 'front', '/residential': 'living', '/new-construction': 'install', '/food-beverage': 'kitchen' };
const index = (id, h, items) => `<section class="index paper"${id ? ` id="${id}"` : ''} data-paper><div class="wrap"><h2 class="big">${esc(h)}</h2><ul class="rows">${items.map((m, i) => `<li${i ? '' : ' class="is-on"'} data-row><div class="row-text"><h3>${esc(m.title)}</h3>${m.desc ? `<p>${esc(m.desc)}</p>` : ''}</div>${more(m.link[0], m.link[2], m.title)}<div class="row-img"><img src="./img/house/${LOOK[m.link[2]]}.webp" alt="" width="1600" height="900" loading="lazy" decoding="async"></div></li>`).join('')}</ul></div></section>`;
function home() {
  const [hero, claims, svc, years, who] = C.home.sections;
  const h1 = hero.filter((n) => n.t === 'h1'), sub = hero.find((n) => n.t === 'p'), links = hero.find((n) => n.t === 'h4').runs.filter((r) => r[2]), book = hero.find((n) => n.t === 'btn');
  const items = []; svc.slice(1).forEach((n) => { if (n.t === 'img') items.push({}); const o = items[items.length - 1]; if (n.t === 'h4') o.title = text(n); if (n.t === 'p') { if (n.runs[0][2]) o.link = n.runs[0]; else o.desc = text(n); } });
  const y = { h: years.find((n) => n.t === 'h1'), p: years.find((n) => n.t === 'p'), b: years.find((n) => n.t === 'btn') };
  return `<section class="film" data-scene data-film data-view="home" data-lay="film"><div class="pin">
  <div class="film-top"><h1><span><b>${esc(text(h1[0]))}</b></span> <span><b>${esc(text(h1[1]))}</b></span></h1><p class="lead">${esc(text(sub))}</p></div>
  <div class="film-end"><ul class="intro-links">${links.map(([t, , h]) => `<li><a href="${url(h)}"><span class="chev">&gt;</span>${esc(t.slice(1))}</a></li>`).join('')}</ul>${btn(book, 'btn-solid')}
  <ul class="claims">${claims.map((n) => `<li><span class="tick">${esc(n.runs[0][0].trim())}</span> <span>${esc(n.runs[1][0])}</span></li>`).join('')}</ul></div>
</div></section>
${services()}
<div class="after" data-after>
${index('our-services', text(svc[0]), items)}
<section class="years dark" id="years" data-dark><div class="wrap"><h2 class="big">${esc(text(y.h))}</h2><div class="years-side"><p class="lead">${esc(text(y.p))}</p>${btn(y.b)}</div>
<div class="pair"><div class="frame" data-frame>${photo('fleet', 'Technicom Inc. service trucks and vans', [1920, 1226])}</div><div class="frame" data-frame>${photo('technician', 'A Technicom technician servicing outdoor condensing units', [1920, 1440])}</div></div></div><div class="reviews" data-reviews="elfsight-app-cf32cc44-e9e7-48db-9465-284d55c5bf34"></div></section>
<section class="clients paper" id="clients" data-paper><div class="wrap"><h2 class="big">${esc(text(who[0]))}</h2>${logoWall(who.filter((n) => n.t === 'img'))}</div></section>
${footer()}</div>`;
}

/* ---------- inner pages ---------- */
/* where the camera goes for each page, and for each of its headings */
const PLACE = {
  hvac: ['interior', 'heating', 'cooling', 'ventilation', 'water'], refrigeration: ['fridge', 'kitchen', 'fridge', 'kitchen', 'fridge'], maintenance: ['maintenance', 'maintenance', 'cooling'],
  commercial: ['exterior', 'interior', 'ducts', 'repair', 'maintenance'], residential: ['living', 'interior', 'repair', 'filter', 'water'], 'food-beverage': ['kitchen', 'maintenance', 'fridge', 'repair'],
  'new-construction': ['install', 'install', 'ducts', 'exterior', 'exterior'], about: ['porch', 'exterior'], contact: ['porch'], home: ['home'],
};
function top(sec, extra = '') {
  const eye = sec.find((n) => n.t === 'h4'), h = sec.find((n) => n.t === 'h1'), p = sec.find((n) => n.t === 'p'), b = sec.find((n) => n.t === 'btn');
  return `<p class="label">${esc(text(eye))}</p><h1>${esc(text(h))}</h1>${b ? `<p class="lead">${esc(text(p))}</p><div class="act">${btn(b, 'btn-solid')}</div>` : ''}${extra}`;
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
  const to = (m) => { if (m !== mode) { if (mode) o += '</ul>'; if (m) o += `<ul class="${m}">`; mode = m; } };
  body.forEach((n) => {
    if (n.t === 'li') { to('spec'); o += `<li>${runs(n.runs)}</li>`; return; }
    const m = text(n).match(/^(\d+\.)\s*/);
    if (m) { to('num'); const r = n.runs.map((x) => [...x]); r[0][0] = r[0][0].slice(Math.min(m[0].length, r[0][0].length)); o += `<li><span class="n">${m[1]} </span><span>${runs(r.filter((x) => x[0]))}</span></li>`; return; }
    to(''); const solo = n.runs.length === 1 && n.runs[0][1] && text(n).endsWith(':');
    o += solo ? `<h4>${esc(text(n))}</h4>` : `<p>${runs(n.runs)}</p>`;
  });
  to(''); return o;
}
const fold = (title, body, { open = false, set = 'part' } = {}) => `<details class="fold" name="${set}"${open ? ' open' : ''}><summary><h3>${title}</h3><i aria-hidden="true"></i></summary><div class="fold-body">${body}</div></details>`;
function others(sec) {
  const items = []; sec.slice(1).forEach((n) => { if (n.t === 'img') items.push({}); const o = items[items.length - 1]; if (n.t === 'h4') o.title = text(n); if (n.t === 'p') o.link = n.runs[0]; });
  return index('', text(sec[0]), items);
}
const FIRST = 'scene-first';
function inner(key) {
  const [hero, body, other] = C[key].sections, { out, cta, brands } = blocks(body);
  return `${scene(PLACE[key][0], top(hero), { cls: FIRST })}
${set(out.map((b, i) => ({ view: PLACE[key][i + 1], name: runs(b.h.runs), body: `<div class="say">${flow(b.body)}</div>` })))}
<div class="after" data-after>
${cta ? `<section class="cta dark" data-dark><div class="wrap"><p class="cta-h">${esc(text(cta.h))}</p>${btn(cta.b, 'btn-solid')}</div></section>` : ''}
${brands ? `<section class="clients paper" data-paper><div class="wrap"><h2 class="big">${esc(text(brands.h))}</h2>${logoWall(brands.imgs, 'brands')}</div></section>` : ''}
${others(other)}
${footer()}</div>`;
}
function folds(list) { const f = []; list.forEach((n) => { if (n.t === 'toggle') f.push({ title: n.text, body: [] }); else f[f.length - 1].body.push(n); }); return f; }
function about() {
  const [hero, body, why] = C.about.sections, m = blocks([body[0], body[1]]).out[0], jobs = body.slice(3), visit = jobs.pop();
  return `${scene(PLACE.about[0], top(hero), { cls: FIRST })}
${scene(PLACE.about[1], `<h2 class="label">${esc(text(m.h))}</h2><p class="saying">${esc(text(m.body[0])).replace('HVAC-R ', '<span class="nb">HVAC-R</span> ')}</p>`, { lay: 'wide' })}
<div class="after" data-after>
<section class="jobs dark" data-dark><div class="wrap"><h2 class="big">${esc(text(body[2]))}</h2><div class="folds">${folds(jobs).map((f) => fold(esc(f.title), flow(f.body), { set: 'jobs' })).join('')}<p class="visit">${runs(visit.runs)}</p></div></div></section>
<div class="dark" data-dark><div class="frame" data-frame>${photo('rooftop', '', [1920, 1200])}</div></div>
<section class="why paper" data-paper><div class="wrap"><h2 class="big">${esc(text(why[0]))}</h2><ul class="grid">${folds(why.slice(1)).map((f) => `<li><h3>${esc(f.title)}</h3>${f.body.map((n) => `<p>${runs(n.runs)}</p>`).join('')}</li>`).join('')}</ul></div></section>
${footer()}</div>`;
}
/* Where contact messages are delivered. A new address has to be activated once, see README. */
const FORM_TO = 'info@technicommechanical.com';
function contact() {
  const s =C.contact.sections[0], h2 = s.find((n) => n.t === 'h2'), info = s.find((n) => n.t === 'p'), frame = s.find((n) => n.t === 'iframe');
  const req = '<span class="req">(required)</span>';
  return `<section class="scene lay-side scene-first scene-form" data-scene data-view="${PLACE.contact[0]}" data-lay="form"><div class="pin"><div class="words" data-words>${top(s)}
  <form class="form" data-form data-to="${FORM_TO}" action="https://formsubmit.co/${FORM_TO}" method="post">
    <fieldset><legend>Name ${req}</legend><div class="two"><label><span>First Name</span><input name="First Name" autocomplete="given-name" required></label><label><span>Last Name</span><input name="Last Name" autocomplete="family-name" required></label></div></fieldset>
    <label><span>Email ${req}</span><input name="Email" type="email" autocomplete="email" required></label>
    <label class="check"><input name="Sign up for news and updates" type="checkbox" value="Yes"><span>Sign up for news and updates</span></label>
    <label><span>Subject ${req}</span><input name="Subject" required></label>
    <label><span>Message ${req}</span><textarea name="Message" rows="4" required></textarea></label>
    <input class="honey" name="_honey" tabindex="-1" autocomplete="off" aria-hidden="true">
    <button class="btn btn-solid" type="submit"><span>Submit</span><i>${arrow}</i></button>
    <div class="outcome" role="status"><p class="sent" hidden>Thank you!</p><div class="unsent" hidden><p><strong>Your message was not sent.</strong> <span data-why hidden></span></p><p>Everything you wrote is ready to send here instead:</p><p class="ways"><a class="btn" data-gmail target="_blank" rel="noopener">Gmail</a><a class="btn" data-mail>Email app</a><a class="btn" href="tel:7034339445">(703)-433-9445</a></p></div></div>
  </form></div></div></section>
<div class="after" data-after><section class="visit-us paper" data-paper><div class="wrap"><div><h2 class="big">${esc(text(h2))}</h2>${lines(info.runs)}</div>${map(frame.src, 'Technicom Inc. location')}</div></section>${footer(false)}</div>`;
}

const DESC = { home: () => text(C.home.sections[3].find((n) => n.t === 'p')) };
export const PAGES = { index: 'home', hvac: 'hvac', refrigeration: 'refrigeration', maintenance: 'maintenance', commercial: 'commercial', residential: 'residential', 'food-beverage': 'food-beverage', 'new-construction': 'new-construction', about: 'about', contact: 'contact' };
export const REDIRECTS = { services: './hvac', markets: './commercial', home: './' };
/* Full address of the published site: chat apps need it to show the picture when someone shares a link. */
const SITE = process.env.SITE_URL || 'https://orfanmcr7-dotcom.github.io/technicom-hvac-premium-3d-redesign/';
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
<meta property="og:title" content="${esc(page.title)}"><meta property="og:description" content="${desc}"><meta property="og:type" content="website"><meta property="og:url" content="${SITE}${file === 'index' ? '' : file}"><meta property="og:image" content="${SITE}img/share.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#05070c">
<link rel="icon" href="./favicon.png"><link rel="preload" as="image" href="./img/house/${PLACE[key][0]}.webp">
<style>html,body{background:#05070c}</style>
<script>/* If the main script cannot run in this browser, fall back to the plain readable page instead of an empty screen. */
(function(d){d.classList.add('js');function plain(){if(!window.siteUp)d.classList.remove('js')}window.siteLate=setTimeout(plain,6000);addEventListener('error',function(e){if(e.message||(e.target&&e.target.type==='module'))plain()},true)})(document.documentElement)</script>
<link rel="stylesheet" href="./src/css/site.css">
<script type="module" src="./src/js/main.js"></script>
</head>
<body data-page="${key}" data-view="${PLACE[key][0]}">
<div class="stage"><div class="still" style="background-image:url(./img/house/${PLACE[key][0]}.webp)"></div><canvas data-house tabindex="0" role="img" aria-label="Technicom Inc."></canvas><div class="shade" aria-hidden="true"><i class="s-side"></i><i class="s-wide"></i><i class="s-film"></i><i class="s-form"></i></div><div class="tags" aria-hidden="true"></div><div class="load" aria-hidden="true"><i></i></div></div>
${header(cur)}
<main id="page">${main}</main>
<p class="place" data-place aria-live="polite"></p>
${controls()}
</body>
</html>`;
}
