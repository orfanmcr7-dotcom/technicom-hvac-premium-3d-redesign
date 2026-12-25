import { VIEWS, TAGS, SPOTS, TOUR } from '../three/views.js';

/* The page is a walk round one house. Every [data-scene] is a stretch of the page behind which the camera stands at
   data-view; scrolling on carries it to the next. Everything after [data-after] is an ordinary page that covers the house. */
const root = document.documentElement, body = document.body, $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, wide = matchMedia('(min-width: 1000px)'), mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
window.siteUp = true; clearTimeout(window.siteLate); root.classList.add('js'); root.classList.toggle('calm', calm); history.scrollRestoration = 'manual';
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (t) => t * t * (3 - 2 * t), range = (v, a, b) => ease(clamp((v - a) / (b - a)));

/* ---------------- the house ---------------- */
const canvas = $('[data-house]'), tagBox = $('.tags'), stage = $('.stage');
let world = null, view = body.dataset.view, landed = Promise.resolve(true);
/* The same places as still pictures: shown while the 3D loads, and instead of it where it cannot run. */
let shown = view;
const picture = (k) => { if (k === shown) return; shown = k; const next = document.createElement('div'); next.className = 'still'; next.style.backgroundImage = `url(./img/house/${k}.webp)`; const im = new Image(); im.onload = () => { if (shown !== k) return; stage.insertBefore(next, canvas); next.animate([{ opacity: 0 }, { opacity: 1 }], calm ? 1 : 900).finished.then(() => { while (next.previousElementSibling?.matches('.still')) next.previousElementSibling.remove(); }); }; im.src = `./img/house/${k}.webp`; };
function fly(k) {
  if (!VIEWS[k]) return landed; if (k === view && (!world || world.view === k)) return landed; view = k; clearTags(); mark(); measure();
  if (!world) { picture(k); return (landed = Promise.resolve(true)); }
  landed = world.go(k); landed.then((ok) => ok && view === k && showTags(k)); return landed;
}
const place = $('[data-place]'), panel = $('[data-pick]'), strip = $('[data-strip]'), SEE = JSON.parse(panel.dataset.names);
/* the house in levels, as the chooser shows it: { view, rooms } */
const LEVELS = $$('[data-level]', panel).map((b, i) => ({ view: b.dataset.view, button: b, shelf: $(`[data-shelf="${i}"]`, panel), rooms: $$(`[data-shelf="${i}"] [data-go]`, panel).map((e) => e.dataset.go) }));
const WHOLE = [...LEVELS[0].rooms.filter((k) => !TAGS[k]), 'interior'], ROOMS = LEVELS.slice(1).flatMap((l) => l.rooms).filter((k) => TAGS[k] && !TAGS[k][0].main), levelOf = (k) => Math.max(0, LEVELS.findIndex((l, i) => i && (l.view === k || l.rooms.includes(k))));
function mark() {
  $$('[data-go]').forEach((e) => { const on = e.dataset.go === view; e.classList.toggle('is-on', on); on ? e.setAttribute('aria-current', 'true') : e.removeAttribute('aria-current'); }); title(); chips();
}
/* a short row under the picture of the house: all sides and floors, the rooms of the floor on show, or (on phones) the places of a stop */
let rowed = '';
function row(id, list, mine) {
  if (id !== rowed) { rowed = id; strip.replaceChildren(...list.map(({ text, last, ...data }) => { const b = document.createElement('button'); b.type = 'button'; Object.assign(b.dataset, data); b.textContent = text; if (last) b.className = 'last'; return b; })); strip.scrollLeft = 0; }
  $$('button', strip).forEach((b) => { const me = mine(b); b.classList.toggle('is-on', me); if (me) { b.setAttribute('aria-current', 'true'); strip.scrollTo({ left: b.offsetLeft - (strip.clientWidth - b.offsetWidth) / 2, behavior: calm ? 'instant' : 'smooth' }); } else b.removeAttribute('aria-current'); });
}
function chips() {
  const k = free, set = !k && settled && !wide.matches ? now : null; root.classList.toggle('has-strip', !!(k || set)); root.classList.toggle('is-whole', !!k && (WHOLE.includes(k) || LEVELS.some((l) => l.view === k)));
  if (set) return row(`set ${here}`, [...(set.whole ? [{ step: -1, text: SEE[set.whole], last: true }] : []), ...set.parts.map((p, i) => ({ step: i, text: p.name }))], (b) => +b.dataset.step === set.at);
  if (!k) return; const i = levelOf(k), L = LEVELS[i], same = i && L.rooms.some((r) => SEE[r] === SEE[L.view]), list = i ? ['interior', ...(same ? [] : [L.view]), ...L.rooms] : /* attic and basement are a floor and a room in one */ [...WHOLE, ...LEVELS.slice(1).map((l) => l.view)];
  row(list.join(), list.map((v, n) => ({ go: v, text: SEE[v], last: i ? n === +!same : n === WHOLE.length - 1 })), (b) => b.dataset.go === view || (same && L.view === view && SEE[b.dataset.go] === SEE[view]));
}

/* ---------------- the walk ---------------- */
let scenes = [], film = null, after = null, now = null, y = 0, H = innerHeight, W0 = innerWidth, afterTop = 1e9, papers = [], frames = [];
/* free: a place chosen by hand, away from the page's own order; the next real scroll goes back to the page. */
let free = '', freeY = 0, settled = false; // settled: a stop with several places fills the screen
function survey() {
  H = innerHeight; W0 = innerWidth; const top = (e) => { let t = 0; for (; e; e = e.offsetParent) t += e.offsetTop; return t; }; after = $('[data-after]'); film = null;
  scenes = $$('[data-scene]').map((el) => {
    const words = $('[data-words]', el), parts = $$('[data-part]', el).map((e) => ({ el: e, view: e.dataset.view, button: $('[data-step]', e), name: $('[data-step]', e).textContent })), whole = parts.length && el.dataset.view !== parts[0].view ? el.dataset.view : '', at = parts.findIndex((p) => p.el.classList.contains('is-on'));
    const s = { el, words, parts, whole, at, view: parts[at]?.view || el.dataset.view, lay: el.dataset.lay }; if (words) el.classList.toggle('is-long', s.lay !== 'form' && !parts.length && wide.matches && words.offsetHeight > H - 190); s.top = top(el); s.h = el.offsetHeight;
    if (s.lay === 'film') film = Object.assign(s, { title: $$('h1 > span', el), lead: $('.film-top .lead', el), end: $('.film-end', el) }); return s; });
  if (now) now = scenes.find((s) => s.el === now.el) || scenes[0];
  /* where everything lies, read once: scrolling itself never has to ask */
  const box = (e) => { const t = top(e); return { el: e, a: t, b: t + e.offsetHeight }; }; afterTop = after ? top(after) : 1e9; papers = $$('[data-paper]').map(box); frames = calm ? [] : $$('[data-frame]').map(box);
}
let aiming = 0;
function paint() {
  painting = 0; y = scrollY; if (!scenes.length) return; const mid = y + H * (wide.matches ? .5 : .42); let s = scenes[0]; for (const x of scenes) if (x.top <= mid) s = x;
  if (free && Math.abs(y - freeY) > H * .16) { free = ''; root.classList.remove('is-free'); aim(0, true); chips(); }
  if (looking() && !quiet && Math.abs(y - lookY) > H * .1) explore(false);
  if (s !== now) { now = s; title(); chips(); measure(); aim(130); }
  const rest = !!s.parts?.length && y > s.top - H * .15 && y < s.top + s.h - H * .85; if (rest !== settled) { settled = rest; chips(); measure(); rest ? show(s) : hold(); }
  const cover = afterTop - y; root.classList.toggle('is-past', cover < H - 60); root.classList.toggle('under', !!s.words && s.lay !== 'film' && (s.lay === 'form' || !wide.matches || s.el.classList.contains('is-long')) && s.words.getBoundingClientRect().top < 66); world?.pause(cover < -2); if (panel.dataset.on && Math.abs(y - pickY) > H * .12) setPick('');
  if (film && !opening) walk(clamp((y - film.top) / Math.max(1, film.h - H)));
  if (wide.matches) for (const x of scenes) { if (!x.words || x.lay === 'form') continue; const long = x.el.classList.contains('is-long'), a = range(y, x.top - H * .62, x.top - H * .06), b = 1 - range(y, x.top + x.h - H * (long ? .5 : .98), x.top + x.h - H * (long ? .1 : .5)), v = x.el.classList.contains('scene-first') ? b : Math.min(a, b); if (v === x.v) continue; x.v = v; x.words.style.opacity = v; x.words.style.visibility = v < .01 ? 'hidden' : ''; }
  const under = y + 44, sec = papers.some((r) => r.a <= under && r.b > under); root.classList.toggle('on-paper', sec);
  for (const f of frames) if (f.a - y < H * 1.1 && f.b - y > -50) f.el.style.setProperty('--f', clamp(1 - (f.a - y) / H, 0, 1).toFixed(4));
}
let painting = 0; const repaint = () => { if (!painting) painting = requestAnimationFrame(paint); };
/* Arriving: the name parts like the gates, and the way in waits at the front door. */
function walk(p) {
  if (film.p === p) return; film.p = p; if (!world && root.classList.contains('flat') && view === 'home') picture(p > .72 ? 'door' : 'home'); world?.glide(p, !world.power || calm); stage.style.setProperty('--p', p.toFixed(4)); const out = range(p, .06, .42), f = film;
  f.el.style.setProperty('--gone', out.toFixed(4)); f.title.forEach((t, i) => { t.style.transform = calm ? '' : `translate3d(${((i ? 1 : -1) * out * (wide.matches ? 26 : 60)).toFixed(2)}vw, 0, 0)`; t.style.opacity = 1 - range(p, .14, .4); }); f.lead.style.opacity = 1 - range(p, .03, .2);
  const e = range(p, .62, .88); f.end.style.opacity = e; f.end.style.visibility = e ? 'visible' : 'hidden'; f.end.style.transform = calm ? '' : `translate3d(0, ${((1 - e) * 2).toFixed(3)}rem, 0)`;
}
/* fly to where the page is, once the scrolling has settled on a scene */
function aim(ms = 0, force = false) { clearTimeout(aiming); const run = () => { if (free && !force) return; const k = now?.view; if (k && !free) fly(k); }; ms ? (aiming = setTimeout(run, ms)) : run(); }
/* go to a stretch of the page; far ones directly, because the camera makes the journey */
function jump(s, how) { free = ''; root.classList.remove('is-free'); const to = Math.round(s.top + (s.lay === 'film' ? 0 : wide.matches && !s.el.classList.contains('is-long') ? 3 : 1)), far = Math.abs(to - scrollY) > H * .9; scrollTo({ top: to, behavior: how || (far || calm ? 'instant' : 'smooth') }); if (s.view === view) aim(0); }

/* ---------------- one stop, several places ---------------- */
const placeOf = (id) => { for (const s of scenes) { const i = s.parts.findIndex((p) => p.el.dataset.name === id); if (i >= 0) return [s, i]; } };
/* open one of its places (-1: none, the whole house); the camera goes there */
function turnTo(s, i) {
  if (i < 0 && !s.whole) i = 0; if (i === s.at) return; s.at = i; s.view = s.parts[i]?.view || s.whole; s.el.classList.toggle('is-shut', i < 0);
  s.parts.forEach((p, n) => { p.el.classList.toggle('is-on', n === i); p.button.setAttribute('aria-expanded', n === i); }); chips(); measure(); if (s === now && !free) aim(0);
}
const goTo = ([s, i], how) => { const away = free; s.el.dataset.used = 1; hold(); free = ''; root.classList.remove('is-free'); turnTo(s, i); if (how || !settled || now !== s) jump(s, how); if (away && now === s) { aim(0); title(); chips(); } };
/* Left alone, the first page shows its places one after another, each for as long as its words take to read. Any touch or key ends that for good. */
let turns = 0; const hold = () => { turns++; root.classList.remove('is-showing'); };
async function show({ el, whole }) {
  if (calm || !whole || el.dataset.used) return; const me = ++turns, on = () => now?.el === el && settled && !free && !panel.dataset.on && !looking() && !document.hidden && !/is-touring|nav-open/.test(root.className);
  while (me === turns) {
    await landed; const i = now.at, stay = i < 0 ? 3800 : 3500 + now.parts[i].el.textContent.length * 26; if (me !== turns) return; root.style.setProperty('--stay', `${stay}ms`); root.classList.toggle('is-showing', i >= 0);
    await wait(stay); while (me === turns && !on()) await wait(400); if (me === turns) { root.classList.remove('is-showing'); turnTo(now, i + 1 < now.parts.length ? i + 1 : -1); }
  }
}
['pointerdown', 'keydown'].forEach((n) => addEventListener(n, () => { if (now?.whole && settled) { now.el.dataset.used = 1; hold(); } }, { passive: true, capture: true }));

/* rooms and whole views are named in large type on arrival; the name then leaves the picture free */
let naming = 0, named = 0;
function title() {
  const c = root.classList, k = free, on = !!k && view === k; clearTimeout(naming); if (on) place.textContent = nameOf(k); c.toggle('has-place', on);
  const me = ++named; if (on) landed.then(() => { if (me === named) naming = setTimeout(() => c.remove('has-place'), 3400); });
}
/* Looking around: as soon as someone turns the house by hand, every word over it leaves, and comes back with a tap or
   with the next scroll. The eye button keeps the words away for good, and lets a finger turn the house in every direction. */
let quiet = false, lookY = 0; const hushes = $$('[data-hush]'), looking = () => root.classList.contains('is-looking');
function explore(on) {
  lookY = scrollY; if (on && now?.lay === 'form') return; if (on !== looking()) { root.classList.toggle('is-looking', on); hushes.forEach((b) => { b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Show text' : 'Hide text'); }); measure(); }
  root.classList.toggle('is-hushed', on && quiet); if (world) world.grab = on && quiet && !mouse;
}
hushes.forEach((b) => b.addEventListener('click', () => { quiet = !looking(); explore(quiet); }));
$$('[data-zoom]').forEach((b) => b.addEventListener('click', () => { explore(true); world?.zoom(+b.dataset.zoom); }));

/* tell the camera which part of the window is free */
let gap = { l: 0, r: 0, t: 0, b: 0 };
function measure() {
  requestAnimationFrame(() => {
    const open = panel.dataset.on; root.dataset.lay = free || looking() || open ? '' : now?.lay || ''; const s = free || looking() || open ? null : now, W = innerWidth, h = innerHeight, w = s && (wide.matches || !s.parts.length || s.at >= 0) ? s.words : null, head = 84, bar = wide.matches ? 88 : root.classList.contains('has-strip') ? 128 : 76, side = w && (s.lay === 'side' || s.lay === 'form');
    const right = side ? w.offsetLeft + w.offsetWidth : 0, foot = w && !wide.matches ? (s.lay === 'form' ? h * .46 : clamp(w.offsetHeight - 40, h * .3, h * .62)) : 0; gap = wide.matches ? { l: Math.min(right * .86, W * .5), r: side ? 40 : 0, t: s?.lay === 'wide' ? head * .5 : head * .7, b: s?.lay === 'wide' && w ? w.offsetHeight + bar * .9 : bar * .5, text: right, low: s?.lay === 'wide' && w ? h - w.offsetHeight - bar : h - 24 } : { l: 0, r: 0, t: head, b: foot || bar, text: 0, low: h - (foot + 8 || bar) };
    if (open) { const r = panel.getBoundingClientRect(); if (wide.matches || panel.offsetWidth < W * .8) { gap.r = panel.offsetWidth + (wide.matches ? 40 : 0); gap.l = 0; } else { gap.t = 64; gap.b = r.height + 68; gap.low = h - gap.b - 8; } }
    gap.map = open && wide.matches ? { left: W - gap.r, top: 0 } : null; world?.space({ l: gap.l, r: gap.r, t: gap.t, b: gap.b, menu: !!open });
  });
}

/* labels with leader lines, pinned to the equipment */
let tags = [], spots = [];
const NS = 'http://www.w3.org/2000/svg', lines = document.createElementNS(NS, 'svg'); tagBox.append(lines);
const nameOf = (k) => SEE[k] || TAGS[k]?.[0].t || '';
function clearTags() { for (const t of [...tags, ...spots]) { t.el.classList.remove('is-on'); t.path?.classList.remove('is-on'); setTimeout(() => { t.el.remove(); t.path?.remove(); }, 350); } tags = []; spots = []; }
function showTags(k) {
  clearTags(); if (k === 'home') return; const named = !free && now?.words && now.view === k, on = (e) => requestAnimationFrame(() => requestAnimationFrame(() => e.forEach((x) => x.classList.add('is-on'))));
  if (!ROOMS.includes(k)) (TAGS[k] || []).filter((t) => !(t.main && (named || free))).forEach((t, i) => { // its name is already on screen
    if (!wide.matches && i > 2) return; const el = document.createElement('span'), path = document.createElementNS(NS, 'path'); el.className = 'tag'; el.textContent = t.t; path.setAttribute('pathLength', 1); for (const e of [el, path]) e.style.setProperty('--i', i); lines.append(path); tagBox.append(el); tags.push({ ...t, el, path, w: el.offsetWidth, a: {} }); on([el, path]); });
  if (ROOMS.includes(k)) return;
  (SPOTS[k] || []).filter(([id]) => id !== k).forEach(([id, p], i) => { const el = document.createElement('button'); el.type = 'button'; el.tabIndex = -1; el.className = 'spot'; el.dataset.go = id; el.style.setProperty('--i', i); el.innerHTML = '<i></i><span></span>'; el.lastChild.textContent = nameOf(id); tagBox.append(el); spots.push({ el, p, a: {} }); on([el]); });
}
function pin() {
  const W = innerWidth, s = wide.matches ? Math.min(1, innerHeight / 860) : .5, L = (gap.text || 0) + 16, R = W - 14, T = gap.t + 34, B = gap.low;
  const wall = (yy) => (gap.map && yy > gap.map.top - 12 ? Math.min(R, gap.map.left - 14) : R);
  for (const t of tags) { const a = world.project(t.p, t.a), off = !a.on || a.x < 8 || a.x > W - 8 || a.y < 8 || a.y > innerHeight - 8 || world.turning > 0; if (off !== t.off) { t.off = off; t.el.classList.toggle('is-off', off); t.path.classList.toggle('is-off', off); } const left = t.d[0] < 0, yy = Math.max(T, Math.min(B, a.y + t.d[1] * s)), E = wall(yy), x = left ? Math.max(L + t.w, Math.min(E, a.x + t.d[0] * s)) : Math.min(E - t.w, Math.max(L, a.x + t.d[0] * s)); t.el.style.transform = `translate(${(left ? x - t.w : x).toFixed(1)}px, ${yy.toFixed(1)}px) translateY(-100%)`; t.path.setAttribute('d', `M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${x.toFixed(1)} ${yy.toFixed(1)}H${(left ? x - t.w : x + t.w).toFixed(1)}`); }
  for (const t of spots) { const a = world.project(t.p, t.a); t.on = a.on && a.x > 12 && a.x < wall(a.y) && a.y > 60 && a.y < innerHeight - 76 && !(t.p[1] < -.5 && world.state.cut < .4); t.el.classList.toggle('is-off', !t.on); t.el.style.transform = `translate(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px)`; }
  /* every name takes a side where it covers no other dot and no other name; with no room on either side it waits for the pointer */
  const taken = []; for (const t of spots) { if (!t.on) continue; const { x, y: v } = t.a, w = t.w ??= t.el.lastChild.offsetWidth, low = t.el.classList.contains('spot-room'), side = (f) => (f ? [x - w - 18, x - 18] : [x + 18, x + w + 18]), open = (f) => { const [l, r] = side(f); return l > 8 && r < wall(v) - 4 && !spots.some((o) => o !== t && o.on && o.a.x > l - 12 && o.a.x < r + 12 && Math.abs(o.a.y - v) < 26) && !taken.some((k) => k[0] < r + 6 && k[1] > l - 6 && Math.abs(k[2] - v) < 32); }, first = x > R - 130 ? 1 : t.f || 0, f = [first, 1 - first].find(open); t.f = f ?? first; if (f !== undefined && !low) taken.push([...side(f), v]); t.el.classList.toggle('flip', !!t.f); t.el.classList.toggle('mute', f === undefined); }
}

/* ---------------- pages: one house, many addresses ---------------- */
const KNOWN = ['', 'index', 'home', 'hvac', 'refrigeration', 'maintenance', 'commercial', 'residential', 'food-beverage', 'new-construction', 'about', 'contact', 'services', 'markets'], ALIAS = { index: '', home: '', services: 'hvac', markets: 'commercial' }, dir = location.pathname.replace(/[^/]*$/, ''), cache = new Map();
const route = (href) => { const u = new URL(href, location.href); if (u.origin !== location.origin || !u.pathname.startsWith(dir)) return null; const f = u.pathname.slice(dir.length).replace(/\.html$/, ''); return KNOWN.includes(f) ? ALIAS[f] ?? f : null; };
let here = route(location.href) ?? '';
const snapshot = (d) => ({ main: $('#page', d).innerHTML, title: d.title, page: d.body.dataset.page, view: d.body.dataset.view });
cache.set(here, snapshot(document));
const load = async (r) => { if (!cache.has(r)) { const q = await fetch(`./${r}`); if (!q.ok) throw new Error(q.status); cache.set(r, snapshot(new DOMParser().parseFromString(await q.text(), 'text/html'))); } return cache.get(r); };
/* have a page ready by the time its link is pressed */
if (mouse) document.addEventListener('pointerover', (e) => { const a = e.target.closest?.('a[href]'); if (!a || a.target === '_blank') return; const r = route(a.href); if (r !== null && !cache.has(r)) load(r).catch(() => {}); }, { passive: true });

/* what to come back to: how far down, and which place was open */
const spot = () => ({ y: scrollY, open: scenes.find((s) => s.parts.length)?.at ?? -1 }), reopen = (i) => { const s = scenes.find((x) => x.parts.length); if (s && i >= 0) { s.el.dataset.used = 1; turnTo(s, i); } };
async function visit(href, { push = true, focus = true, at = 0, part = -1 } = {}) {
  const r = route(href), u = new URL(href, location.href), hash = decodeURIComponent(u.hash.slice(1)); stopTour();
  if (r !== here) {
    let p; try { p = await load(r); } catch { location.href = href; return; }
    if (push) { history.replaceState(spot(), ''); history.pushState({ y: 0 }, '', u.pathname === location.pathname && !r ? dir : `${dir}${r}${u.hash}`); }
    $('#page').innerHTML = p.main; document.title = p.title; body.dataset.page = p.page; body.dataset.view = p.view; here = r; quiet = false; explore(false); now = null; free = ''; root.classList.remove('is-free'); scrollTo({ top: 0, behavior: 'instant' });
    $$('.nav a, .bar a').forEach((a) => { route(a.href) === here ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); }); $$('.has-menu').forEach((g) => g.classList.toggle('is-current', !!$('[aria-current]', g)));
    open(); if (!calm) $('#page').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: 'cubic-bezier(.16,1,.3,1)' }); if (focus) { const h = $('#page h1'); h.tabIndex = -1; h.focus({ preventScroll: true }); }
    reopen(part); if (at) scrollTo({ top: at, behavior: 'instant' });
  } else { if (push && u.href !== location.href) { history.replaceState(spot(), ''); history.pushState({ y: 0 }, '', u.hash || `${dir}${here}`); } if (!hash) scrollTo({ top: at, behavior: push && Math.abs(scrollY) < H * 2.4 && !calm ? 'smooth' : 'instant' }); }
  if (hash) seek(hash, focus); repaint();
}
/* what the address asks for: one service of the walk, or a part of the page below it */
function seek(id, focus) { const at = placeOf(id); if (at) return goTo(at, 'instant'); const t = document.getElementById(id); if (!t) return; const s = scenes.find((x) => x.el === t); if (s) jump(s); else scrollTo({ top: t.getBoundingClientRect().top + scrollY - 36, behavior: 'instant' }); if (focus) { t.tabIndex = -1; t.focus({ preventScroll: true }); } }
/* a page has just been put in place */
function open() { root.classList.remove('is-past', 'on-paper'); survey(); watch.disconnect(); watch.observe($('#page')); $$('.big, .row-text, .grid li, .logos li').forEach((e) => near.observe(e)); const r = $('[data-reviews]'); if (r) soon.observe(r); paint(); clearTimeout(aiming); aim(0); }
const watch = new ResizeObserver(() => { survey(); repaint(); measure(); });
const near = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('is-seen'); near.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' }), soon = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) { soon.unobserve(e.target); reviews(); } }), { rootMargin: '600px 0px' });
/* go to a place on the house without leaving the page */
function look(k, keep) { touched = true; stopOpening(); if (!keep) setPick(''); clearTimeout(aiming); if (scrollY > afterTop - H) scrollTo({ top: film ? film.top + film.h - H : 0, behavior: 'instant' }); free = k; freeY = pickY = scrollY; paint(); root.classList.add('is-free'); if (!quiet) explore(false); const at = fly(k); title(); chips(); measure(); return at; }

document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const go = e.target.closest('[data-go]'), step = e.target.closest('[data-step]'), a = e.target.closest('a[href]');
  if (go) { const at = placeOf(go.dataset.go); setPick(''); if (at) { stopOpening(); if (!quiet) explore(false); goTo(at); } else look(go.dataset.go); return; }
  if (step) { const s = scenes.find((x) => x.el.contains(step)) || now, i = +step.dataset.step; setPick(''); if (!quiet) explore(false); goTo([s, i === s.at && s.whole && wide.matches ? -1 : i]); return; } // the open name closes again
  if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
  if (a.classList.contains('skip')) return; const r = route(a.href); if (r === null) return; e.preventDefault(); setNav(false); closeMenus(); setPick(''); stopOpening(); if (!quiet) explore(false); visit(a.href);
});
addEventListener('popstate', (e) => { visit(location.href, { push: false, at: e.state?.y || 0, part: e.state?.open ?? -1 }); });
/* the index of pages: the picture beside it follows the row under the pointer or in the middle of the screen */
document.addEventListener('pointerover', (e) => { const r = mouse && e.target.closest?.('[data-row]'); if (r) pick(r); }, { passive: true }); document.addEventListener('focusin', (e) => { const r = e.target.closest?.('[data-row]'); if (r) pick(r); });
const pick = (r) => { if (r.classList.contains('is-on')) return; $$('[data-row]', r.parentNode).forEach((x) => x.classList.toggle('is-on', x === r)); };
document.addEventListener('click', (e) => { const r = e.target.closest('[data-row]'); if (r && !e.target.closest('a')) $('a', r).click(); });

/* ---------------- unattended tour ---------------- */
const plays = $$('[data-tour]'), tell = (on) => plays.forEach((b) => { b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Pause' : 'Play'); }); let run = 0, touched = false, toured = false;
function stopTour() { run++; if (root.classList.contains('is-touring')) { root.classList.remove('is-touring'); tell(false); } }
/* the page scrolls itself from one point to another */
const roll = (to, secs, me) => new Promise((done) => { const from = scrollY; let t = 0, last = performance.now(); const step = (n) => { if (me !== run) return done(false); t = Math.min(1, t + Math.min(.05, (n - last) / 1000) / secs); last = n; const e = t < .12 ? t * t / .2112 : t > .88 ? 1 - (1 - t) ** 2 / .2112 : (t - .06) / .88; scrollTo({ top: from + (to - from) * e, behavior: 'instant' }); t < 1 ? requestAnimationFrame(step) : done(true); }; requestAnimationFrame(step); });
async function tour() {
  stopTour(); stopOpening(); setPick(''); let me = ++run; if (here !== '') { await visit('./', { focus: false }); me = ++run; } root.classList.add('is-touring'); tell(true); let i = Math.max(0, TOUR.findIndex(([k]) => k === view));
  for (;; i = (i + 1) % TOUR.length) {
    const [k, stay] = TOUR[i], at = placeOf(k), lap = world && !calm ? VIEWS[k].turn || 0 : 0; if (!quiet) explore(false);
    plays.forEach((b) => { b.style.setProperty('--stay', `${stay + lap + 5}s`); b.classList.remove('tick'); void b.offsetWidth; b.classList.add('tick'); });
    if (k === 'home') { if (scrollY > film.top + film.h - H) jump(film, 'instant'); await landed; if (me !== run) return; await wait(1200); if (!(await roll(film.top + film.h - H - 2, 11, me))) return; await wait(1800); if (me !== run) return; continue; }
    if (at) { goTo(at, 'instant'); paint(); clearTimeout(aiming); aim(0); } else look(k); const arrive = landed;
    await arrive; if (me !== run) return; while (world?.turning) { await wait(150); if (me !== run) return; } await wait((stay + (world ? 0 : 3)) * 1000); if (me !== run) return; while (document.hidden) { await wait(500); if (me !== run) return; }
  }
}
/* one more turn all the way round, whenever it is wanted */
const spins = $$('[data-spin]'); spins.forEach((b) => b.addEventListener('click', () => { stopTour(); stopOpening(); setPick(''); if (!world) return; if (scrollY > afterTop - H) { look('exterior'); return; } if (now?.lay === 'film' && !free) look('exterior').then((ok) => ok && explore(true)); else { explore(true); world.turn().then((whole) => { if (whole && !quiet) explore(false); }); } }));
plays.forEach((b) => b.addEventListener('click', () => { touched = true; root.classList.contains('is-touring') ? stopTour() : tour(); }));
['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach((n) => addEventListener(n, (e) => { touched = true; if (e.type === 'pointerdown') toured = root.classList.contains('is-touring'); if (!e.target.closest?.('[data-tour]')) stopTour(); }, { passive: true, capture: true }));

/* ---------------- menu ---------------- */
const burger = $('.burger'), nav = $('#nav'), groups = $$('.has-menu', nav);
const setMenu = (g, on) => { g.classList.toggle('is-open', on); $('button', g).setAttribute('aria-expanded', on); }, closeMenus = (but) => wide.matches && groups.forEach((g) => g !== but && setMenu(g, false));
groups.forEach((g) => {
  const b = $('button', g); let t; b.addEventListener('click', (e) => { if (!wide.matches) return; const byHover = mouse && e.detail > 0; closeMenus(g); setMenu(g, byHover ? true : !g.classList.contains('is-open')); });
  for (const e of [g, b]) e.addEventListener('pointerenter', (e) => { if (wide.matches && e.pointerType === 'mouse') { clearTimeout(t); closeMenus(g); setMenu(g, true); } }); g.addEventListener('pointerleave', (e) => { if (wide.matches && e.pointerType === 'mouse') t = setTimeout(() => setMenu(g, false), 160); });
  g.addEventListener('focusout', (e) => { if (wide.matches && !g.contains(e.relatedTarget)) setMenu(g, false); });
});
const setNav = (on) => { if (on === root.classList.contains('nav-open')) return; root.classList.toggle('nav-open', on); burger.setAttribute('aria-expanded', on); burger.setAttribute('aria-label', on ? burger.dataset.closeLabel : burger.dataset.openLabel); $$('#page, .dock, .talk, .enter, .strip, .hush-top').forEach((e) => { e.inert = on; }); };
burger.addEventListener('click', () => { stopOpening(); setPick(''); setNav(!root.classList.contains('nav-open')); });
/* on a phone every page is in plain sight: the groups stand open as headings */
const unfold = () => { groups.forEach((g) => { setMenu(g, !wide.matches); $('button', g).tabIndex = wide.matches ? 0 : -1; }); };

/* ---------------- the chooser ---------------- */
let pickY = 0; const openers = $$('[data-open]'), tabs = $$('[data-tab]', panel);
const showLevel = (i) => LEVELS.forEach((l, n) => { l.button.setAttribute('aria-pressed', n === i); l.shelf.classList.toggle('is-on', n === i); });
function setPick(tab) {
  if (tab === (panel.dataset.on || '')) return; if (tab) panel.dataset.on = tab; else delete panel.dataset.on; panel.inert = !tab; root.classList.toggle('pick-open', !!tab); pickY = scrollY;
  openers.forEach((b) => b.setAttribute('aria-expanded', b.dataset.open === tab || (!!tab && b.classList.contains('enter')))); tabs.forEach((b) => b.setAttribute('aria-pressed', b.dataset.tab === tab)); if (tab) { panel.dataset.tab = tab; setNav(false); showLevel(levelOf(view)); if (!quiet) explore(false); } measure();
}
openers.forEach((b) => b.addEventListener('click', () => { stopTour(); stopOpening(); setNav(false); const t = b.dataset.open, same = panel.dataset.on === t || (panel.dataset.on && b.classList.contains('enter')); if (!same && scrollY > afterTop - H) look('front'); setPick(same ? '' : t); }));
tabs.forEach((b) => b.addEventListener('click', () => setPick(b.dataset.tab))); $('[data-shut]', panel).addEventListener('click', () => setPick(''));
/* a level: its rooms are listed and the house opens there, while the chooser stays */
LEVELS.forEach((l, i) => l.button.addEventListener('click', () => { showLevel(i); look(l.view, true); }));
wide.addEventListener('change', () => { setNav(false); setPick(''); unfold(); scenes.forEach((s) => { if (s.words) s.words.style.cssText = ''; }); survey(); chips(); repaint(); measure(); }); document.addEventListener('pointerdown', (e) => { if (wide.matches && !e.target.closest('.has-menu')) closeMenus(); });

/* ---------------- the opening ---------------- */
/* The whole house from far off, then up to the front door; the door opens, and the chooser comes up. A touch on the house hurries it along, a scroll takes over from it. */
let opening = null;
const stopOpening = () => { if (!opening) return; const o = opening; opening = null; root.classList.remove('is-opening'); if (film && o.p > 0 && scrollY < 4) /* unless the page has been moved already */ scrollTo({ top: film.top + o.p * (film.h - H), behavior: 'instant' }); };
async function arrive() {
  const me = opening = { p: 0, fast: 1 }, on = () => opening === me && !!film; root.classList.add('is-opening');
  if (calm) await wait(2200); /* less motion: straight to the open door */ else await new Promise((done) => { let t = 0, last = performance.now(); const HOLD = 2.6, GO = 5.6, step = (n) => { if (!on()) return done(); t += Math.min(.05, (n - last) / 1000) * me.fast; last = n; const u = clamp((t - HOLD) / GO); me.p = u * u * u * (u * (u * 6 - 15) + 10); walk(me.p); t < HOLD + GO + .9 ? requestAnimationFrame(step) : done(); }; requestAnimationFrame(step); });
  if (!on()) return; me.p = 1; stopOpening(); paint(); setPick('house');
}
['wheel', 'touchmove'].forEach((n) => addEventListener(n, () => stopOpening(), { passive: true, capture: true })); addEventListener('keydown', (e) => { if (/^(Arrow|Page|Home|End| )/.test(e.key)) stopOpening(); }, true);

addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (root.classList.contains('nav-open')) { setNav(false); burger.focus(); return; } if (panel.dataset.on) { setPick(''); openers.find((b) => b.getClientRects().length)?.focus(); return; } const g = wide.matches && groups.find((x) => x.classList.contains('is-open')); if (g) { setMenu(g, false); if (g.contains(document.activeElement)) $('button', g).focus(); return; } if (looking()) { quiet = false; explore(false); return; } if (free) { free = ''; root.classList.remove('is-free'); aim(0); title(); chips(); measure(); } return; }
  if (e.target !== canvas || !world) return; const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], '+': [0, 0, .88], '=': [0, 0, .88], '-': [0, 0, 1.14] }[e.key]; if (k) { e.preventDefault(); explore(true); world.nudge(...k); }
});
addEventListener('scroll', () => { if (opening && scrollY > 3) stopOpening(); repaint(); }, { passive: true }); addEventListener('resize', () => { if (!wide.matches && innerWidth === W0 && Math.abs(innerHeight - H) < 160) return; survey(); repaint(); measure(); }); // a phone's address bar sliding away is no reason to move anything
/* a tap on the house hides or brings back the words, as in a photo viewer; the tap that stops the tour does only that */
let down = 0; canvas.addEventListener('pointerdown', (e) => { down = e.timeStamp; });
/* a drag may start on one of the dots: hand it to the house, and open the dot's place only if the finger did not move */
let dot = null; tagBox.addEventListener('pointerdown', (e) => { const s = e.target.closest('.spot'); if (!s || !world) return; dot = s; canvas.dispatchEvent(new PointerEvent('pointerdown', { pointerId: e.pointerId, pointerType: e.pointerType, clientX: e.clientX, clientY: e.clientY, button: e.button, buttons: e.buttons, isPrimary: e.isPrimary })); });
canvas.addEventListener('pointercancel', () => { dot = null; });
document.addEventListener('click', (e) => { if (world || e.target.closest('.pick, .head, a, button, input, textarea, label')) return; if (opening) opening.fast = 4; else setPick(''); }); // the same where the house is a picture
canvas.addEventListener('pointerup', (e) => { const s = dot; dot = null; if (!world || world.dragged) return; if (s) { s.click(); return; } if (opening) { opening.fast = 4; return; } if (panel.dataset.on) { setPick(''); return; } if (toured || e.timeStamp - down > 350) return; const on = !looking(); if (!on) quiet = false; explore(on); });

/* ---------------- contact form ---------------- */
/* With scripts the page marks missing fields itself; without them the browser does, and the form posts normally. */
document.addEventListener('click', (e) => { const b = e.target.closest('[data-form] [type=submit]'); if (b) b.form.noValidate = true; }, true);

/* Empty when the service says the message went out, otherwise the reason: FormSubmit answers 200 with success "false" until the inbox is activated. */
async function deliver(form, d) {
  const url = import.meta.env.VITE_FORM_ENDPOINT || form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/'), stop = new AbortController(), timer = setTimeout(() => stop.abort(), 15000);
  try {
    const r = await fetch(url, { method: 'POST', signal: stop.signal, headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...d, _subject: d.Subject, _replyto: d.Email, _template: 'table' }) });
    const a = await r.json().catch(() => ({})), said = a.success ?? a.ok; if (r.ok && (said === true || said === 'true')) return '';
    console.error('The form service did not send the message:', r.status, a.message ?? a); if (/activat/i.test(a.message)) return `The inbox ${form.dataset.to} has not been activated yet. Open the email from FormSubmit in that inbox and press its activation button, once.`;
  } catch (err) { console.error('The form service could not be reached:', err); } finally { clearTimeout(timer); }
  return 'The mail service did not answer.';
}
document.addEventListener('submit', async (e) => {
  const form = e.target; if (!form.matches('[data-form]')) return; e.preventDefault(); let bad = null;
  const button = $('[type=submit]', form), sent = $('.sent', form), unsent = $('.unsent', form); if (button.disabled) return;
  $$('input, textarea', form).forEach((f) => { const ok = f.checkValidity(); ok ? f.removeAttribute('aria-invalid') : f.setAttribute('aria-invalid', 'true'); if (!ok) bad ??= f; }); if (bad) { bad.focus(); bad.reportValidity(); return; }
  const d = Object.fromEntries(new FormData(form)); sent.hidden = unsent.hidden = true; button.disabled = true; form.setAttribute('aria-busy', 'true');
  const why = await deliver(form, d); button.disabled = false; form.removeAttribute('aria-busy'); const show = (p) => { p.hidden = false; p.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); }; if (!why) { form.reset(); show(sent); return; }
  // Not delivered: keep what was typed, say why, and offer the same message in Gmail or an email app.
  const text = `${d.Message}\n\n${d['First Name']} ${d['Last Name']}\n${d.Email}${d['Sign up for news and updates'] ? '\nSign up for news and updates: Yes' : ''}`, su = encodeURIComponent(d.Subject), tx = encodeURIComponent(text), reason = $('[data-why]', unsent);
  reason.textContent = why; reason.hidden = false; $('[data-mail]', unsent).href = `mailto:${form.dataset.to}?subject=${su}&body=${tx}`; $('[data-gmail]', unsent).href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(form.dataset.to)}&su=${su}&body=${tx}`; show(unsent);
});
document.addEventListener('input', (e) => e.target.closest('[data-form]') && e.target.checkValidity() && e.target.removeAttribute('aria-invalid'));

/* reviews widget from the original site, fetched only when its place on the page comes near */
function reviews() { const r = $('[data-reviews]'); if (!r || r.firstChild) return; const d = document.createElement('div'); d.className = r.dataset.reviews; r.append(d); if (!$('script[data-elf]')) { const s = document.createElement('script'); s.src = 'https://elfsightcdn.com/platform.js'; s.async = true; s.onerror = () => r.replaceChildren(); s.dataset.elf = ''; document.head.append(s); } }

/* ---------------- start ---------------- */
const flat = () => { if (root.classList.contains('flat')) return; world?.stop(); world = null; clearTags(); root.classList.add('flat', 'is-ready'); picture(view); if (fresh()) arrive(); };
/* only a first arrival at the top of the front page plays the opening */
const fresh = () => here === '' && !location.hash && !history.state?.y && scrollY < 4 && !touched && !opening;
unfold(); open(); mark(); if (location.hash) seek(decodeURIComponent(location.hash.slice(1))); else if (history.state?.y) { reopen(history.state.open ?? -1); scrollTo({ top: history.state.y, behavior: 'instant' }); } addEventListener('pagehide', () => history.replaceState(spot(), '')); document.fonts?.ready.then(() => { survey(); repaint(); });
if (!new URLSearchParams(location.search).has('stills')) (async () => {
  try {
    if (!document.createElement('canvas').getContext('webgl2') || !self.DecompressionStream) throw new Error('no WebGL 2');
    const debug = new URLSearchParams(location.search).has('debug'), { createWorld } = await import('../three/world.js'), bar = $('.load i');
    const w = await createWorld(canvas, { base: './house/', calm, progress: (p) => bar.style.setProperty('--p', p), tooSlow: debug ? null : flat, failed: flat });
    if (root.classList.contains('flat')) { w.stop(); return; } // it failed while loading
    world = w; if (debug) window.W = w; measure(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); if (film) { film.p = -1; w.glide(0, true); } w.begin(view); paint(); if (film) w.glide(film.p, true); const step = () => {}; let was = -1; step.frame = () => {
      pin(); const p = w.turning; if (p !== was) { was = p; spins.forEach((b) => { b.style.setProperty('--p', p); b.classList.toggle('is-on', p > 0); }); }
      if (w.held && w.dragged) explore(true);
    }; w.listen(step); w.start(); root.classList.add('is-ready'); if (fresh()) arrive(); else wait(calm ? 0 : 1900).then(() => showTags(view));
  } catch (err) { console.warn('Showing still pictures instead of live 3D.', err); flat(); }
})(); else flat();
