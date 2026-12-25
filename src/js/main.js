import { VIEWS, TAGS, SPOTS, TOUR } from '../three/views.js';

const root = document.documentElement, body = document.body, $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, wide = matchMedia('(min-width: 1000px)'), mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
window.siteUp = true; clearTimeout(window.siteLate); root.classList.add('js'); root.classList.toggle('calm', calm);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------------- the house ---------------- */
const canvas = $('[data-house]'), still = $('.still'), tagBox = $('.tags');
let world = null, view = body.dataset.view, landed = Promise.resolve(true);
/* The same places as still pictures: shown while the 3D loads, and instead of it where it cannot run. */
let shown = body.dataset.view;
const picture = (k) => { if (k === shown) return; shown = k; const next = still.cloneNode(); next.style.backgroundImage = `url(./img/house/${k}.webp)`; const im = new Image(); im.onload = () => { $('.stage').insertBefore(next, canvas); next.animate([{ opacity: 0 }, { opacity: 1 }], calm ? 1 : 900).finished.then(() => $$('.still').slice(0, -1).forEach((e) => e.remove())); }; im.src = `./img/house/${k}.webp`; };
function fly(k) {
  if (!VIEWS[k]) return landed; if (k === view && world?.view === k) return landed; view = k; clearTags(); mark(); measure();
  if (!world) { picture(k); return (landed = Promise.resolve(true)); }
  landed = world.go(k); landed.then((ok) => ok && view === k && showTags(k)); return landed;
}
const dock = $('[data-dock]'), strip = $('[data-strip]'), place = $('[data-place]'), ROOMY = $$('.rooms [data-go]').map((e) => e.dataset.go).filter((k) => !TAGS[k]?.[0].main);
function mark() {
  $$('[data-go]').forEach((e) => { const on = e.dataset.go === view; e.classList.toggle('is-on', on); if (e.closest('.strip, .rooms')) on ? e.setAttribute('aria-current', 'true') : e.removeAttribute('aria-current'); });
  const inside = !!VIEWS[view].in; $$('.modes button').forEach((b) => b.setAttribute('aria-pressed', (b.dataset.go === 'interior') === inside)); root.classList.toggle('is-inside', inside);
  title(); const on = $('.services .is-on, .rooms .is-on'); if (on && !wide.matches) dock.scrollTo({ left: on.getBoundingClientRect().left + dock.scrollLeft - innerWidth / 2 + on.offsetWidth / 2, behavior: calm ? 'auto' : 'smooth' }); beam();
}
/* the light that slides along the strip to the chosen service */
function beam() { const on = $('.services .is-on'); strip.classList.toggle('has-on', !!on); if (on) strip.style.setProperty('--x', `${on.offsetLeft + on.offsetWidth / 2}px`); }
/* rooms are named in large type where a service would have its text */
function title() {
  const c = root.classList, show = !c.contains('has-card') && !c.contains('has-sheet') && !c.contains('has-intro') && (ROOMY.includes(view) || view === 'exterior' || view === 'interior');
  if (show) place.textContent = nameOf(view); c.toggle('has-place', show); clearTimeout(naming);
  if (show) { const k = view; landed.then(() => { if (world && view === k) naming = setTimeout(() => c.remove('has-place'), 3200); }); } // a room says its name on arrival, then leaves the view free
}
let naming = 0;
/* Looking around: as soon as someone turns or zooms the house, every word over the picture leaves, and stays away
   until they tap the house, press the text button or choose another place. Pressing the button keeps words away for good. */
let quiet = false; const words = $('[data-words]'), looking = () => root.classList.contains('is-looking');
function explore(on) {
  if (on && body.dataset.page === 'contact') return; if (on === looking()) return;
  root.classList.toggle('is-looking', on); words.setAttribute('aria-pressed', on); words.setAttribute('aria-label', on ? 'Show text' : 'Hide text');
  for (const e of $$('.card.is-on, .sheet.is-on, .intro')) e.inert = on || (e.matches('.intro') && !root.classList.contains('has-intro')); measure();
}
words.addEventListener('click', () => { quiet = !looking(); explore(quiet); });
/* A service starts as its name; its explanation unfolds when asked for, and the next services follow suit. */
let unfolded = false;
function fold() { $$('.card').forEach((c) => { const on = unfolded && c.classList.contains('is-on'); c.classList.toggle('is-open', on); $('.card-more', c).inert = !on; $('[data-unfold]', c).setAttribute('aria-expanded', on); }); root.classList.toggle('has-text', root.classList.contains('has-intro') || (unfolded && root.classList.contains('has-card'))); }
document.addEventListener('click', (e) => { if (!e.target.closest('[data-unfold], .card h2')) return; unfolded = !unfolded; fold(); measure(); setTimeout(measure, 700); });
/* tell the camera which part of the window is free */
function measure() {
  requestAnimationFrame(() => {
    // where the words come to rest, not where they are while sliding in
    const card = $('.card.is-on'), small = card && !unfolded && wide.matches, e = looking() || small ? null : card || $('.sheet.is-on') || (root.classList.contains('has-intro') && $('.intro')), main = e && { right: e.offsetLeft + e.offsetWidth, top: e.offsetTop }, head = $('.site-head').getBoundingClientRect().height, W = innerWidth, H = innerHeight;
    const low = (wide.matches ? strip : $('.modes')).getBoundingClientRect().top, f = wide.matches ? { l: main ? main.right : 0, r: ROOMY.includes(view) ? 0 : $('.house').getBoundingClientRect().width * .8, t: head * .7, b: H - low } : { l: 0, r: 0, t: head, b: H - Math.min(main ? main.top : H, low) };
    if (f.l > W * .62) f.l = W * .4; else if (main && wide.matches && !root.classList.contains('has-sheet')) f.l *= .78; // text without a panel may sit a little over the picture
    world?.space(f); free = { ...f, text: wide.matches && main ? main.right : 0, map: wide.matches ? $('.house').getBoundingClientRect() : null, head: small ? { top: card.offsetTop, right: card.offsetLeft + $('.card-top', card).offsetWidth } : null }; beam();
  });
}
let free = { l: 0, r: 0, t: 0, b: 0 };

/* labels with leader lines, pinned to the equipment */
let tags = [], spots = [];
const NS = 'http://www.w3.org/2000/svg', lines = document.createElementNS(NS, 'svg'); tagBox.append(lines);
const nameOf = (k) => ($(`[data-go="${k}"] span`) || $(`[data-go="${k}"]`) || $(`#${k} h2`))?.textContent || TAGS[k]?.[0].t || '';
function clearTags() { for (const t of [...tags, ...spots]) { t.el.classList.remove('is-on'); t.path?.classList.remove('is-on'); setTimeout(() => { t.el.remove(); t.path?.remove(); }, 350); } tags = []; spots = []; }
function showTags(k) {
  clearTags(); const named = root.classList.contains('has-card'); (ROOMY.includes(k) ? [] : TAGS[k] || []).filter((t) => !(t.main && named)).forEach((t, i) => { // the service's own name is already on screen
    if (!wide.matches && !t.main && i > 2) return; const el = document.createElement('span'), path = document.createElementNS(NS, 'path'); el.className = `tag${t.main ? ' tag-main' : ''}`; el.textContent = t.t; path.setAttribute('pathLength', 1); el.style.setProperty('--i', i); path.style.setProperty('--i', i); if (t.main) path.classList.add('main'); lines.append(path); tagBox.append(el); const o = { ...t, el, path, w: el.offsetWidth, a: {} }; tags.push(o); requestAnimationFrame(() => requestAnimationFrame(() => { el.classList.add('is-on'); path.classList.add('is-on'); })); });
  if (ROOMY.includes(k)) return;
  (SPOTS[k] || []).forEach(([id, p], i) => { const el = document.createElement('button'); el.type = 'button'; el.tabIndex = -1; el.className = `spot${TAGS[id]?.[0].main ? '' : ' spot-room'}`; el.dataset.go = id; el.style.setProperty('--i', i); el.innerHTML = `<i></i><span>${nameOf(id)}</span>`; tagBox.append(el); spots.push({ el, p, a: {} }); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-on'))); });
}
/* On phones, labels on the right start below the round buttons. */
function pin() {
  const W = innerWidth, s = wide.matches ? Math.min(1, innerHeight / 860) : .5, L = Math.max(free.l, free.text || 0) + 12, R = W - free.r - 12, T = free.t + 26, B = innerHeight - free.b - 12;
  for (const t of tags) { const a = world.project(t.p, t.a), off = !a.on || a.x < 8 || a.x > W - 8 || a.y < 8 || a.y > innerHeight - 8 || world.turning > 0; if (off !== t.off) { t.off = off; t.el.classList.toggle('is-off', off); t.path.classList.toggle('is-off', off); } const left = t.d[0] < 0, y = Math.max(!wide.matches && !left ? T + 172 : T, Math.min(B, a.y + t.d[1] * s)), E = free.map && y > free.map.top ? Math.min(R, free.map.left - 10) : R, S = free.head && y > free.head.top - 8 ? free.head.right + 14 : L, x = left ? Math.max(S + t.w, Math.min(E, a.x + t.d[0] * s)) : Math.min(E - t.w, Math.max(S, a.x + t.d[0] * s)); t.el.style.transform = `translate(${(left ? x - t.w : x).toFixed(1)}px, ${y.toFixed(1)}px) translateY(-100%)`; t.path.setAttribute('d', `M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}H${(left ? x - t.w : x + t.w).toFixed(1)}`); }
  for (const t of spots) { const a = world.project(t.p, t.a), m = free.map, under = a.y > innerHeight - free.b - 14 || (m && a.x > m.left - 14 && a.y > m.top - 14); t.on = a.on && !under && !(t.p[1] < -.5 && world.state.cut < .4); t.el.classList.toggle('is-off', !t.on); t.el.style.transform = `translate(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px)`; }
  /* every name takes a side where it covers no other dot and no other name; with no room on either side it waits for the pointer */
  const taken = []; for (const t of spots) { if (!t.on) continue; const { x, y } = t.a, w = t.w ??= t.el.lastChild.offsetWidth, quiet = t.el.classList.contains('spot-room'), side = (f) => (f ? [x - w - 18, x - 18] : [x + 18, x + w + 18]), open = (f) => { const [l, r] = side(f); return l > 8 && r < W - 8 && !spots.some((o) => o !== t && o.on && o.a.x > l - 12 && o.a.x < r + 12 && Math.abs(o.a.y - y) < 26) && !taken.some((k) => k[0] < r + 6 && k[1] > l - 6 && Math.abs(k[2] - y) < 32); }, first = x > R - 130 ? 1 : t.f || 0, f = [first, 1 - first].find(open); t.f = f ?? first; if (f !== undefined && !quiet) taken.push([...side(f), y]); t.el.classList.toggle('flip', !!t.f); t.el.classList.toggle('mute', f === undefined); }
}

/* ---------------- pages: one house, many addresses ---------------- */
const KNOWN = ['', 'index', 'home', 'hvac', 'refrigeration', 'maintenance', 'commercial', 'residential', 'food-beverage', 'new-construction', 'about', 'contact', 'services', 'markets'], ALIAS = { index: '', home: '', services: 'hvac', markets: 'commercial' }, dir = location.pathname.replace(/[^/]*$/, ''), cache = new Map();
const route = (href) => { const u = new URL(href, location.href); if (u.origin !== location.origin || !u.pathname.startsWith(dir)) return null; const f = u.pathname.slice(dir.length).replace(/\.html$/, ''); return KNOWN.includes(f) ? ALIAS[f] ?? f : null; };
let here = route(location.href) ?? '', back = null;
const snapshot = (d) => ({ main: $('#page', d).innerHTML, title: d.title, page: d.body.dataset.page, view: d.body.dataset.view });
cache.set(here, snapshot(document));
const load = async (r) => { if (!cache.has(r)) { const q = await fetch(`./${r}`); if (!q.ok) throw new Error(q.status); cache.set(r, snapshot(new DOMParser().parseFromString(await q.text(), 'text/html'))); } return cache.get(r); };

async function visit(href, { push = true, focus = true } = {}) {
  const r = route(href), u = new URL(href, location.href); stopTour();
  if (r !== here) {
    let p; try { p = await load(r); } catch { location.href = href; return; }
    if (push) { if (r === 'contact') back = location.href; history.pushState(null, '', u.pathname === location.pathname && !r ? dir : `${dir}${r}${u.hash}`); }
    $('#page').innerHTML = p.main; document.title = p.title; body.dataset.page = p.page; body.dataset.view = p.view; here = r;
    $$('.nav a').forEach((a) => { route(a.href) === here ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); }); $$('.has-menu').forEach((g) => g.classList.toggle('is-current', !!$('[aria-current]', g)));
  } else if (push && u.href !== location.href) history.pushState(null, '', u.hash ? u.hash : `${dir}${here}`);
  arrange(focus);
}
/* show what the address asks for: a page, one service, or a part of the home panel */
function arrange(focus = false) {
  const id = decodeURIComponent(location.hash.slice(1)), t = id ? document.getElementById(id) : null, card = t?.matches('.card') ? t : null, sheet = card ? null : t ? t.closest('.sheet') : here ? $('.sheet') : null;
  explore(quiet && !sheet); open(card, sheet); if (looking()) $$('.card.is-on').forEach((e) => { e.inert = true; }); if (t && sheet && t !== sheet) $('.sheet-in', sheet).scrollTop = t.offsetTop - 24; else if (sheet) $('.sheet-in', sheet).scrollTop = 0;
  if (sheet?.id === 'more') reviews(); fly(card ? id : body.dataset.view); if (focus) (card || (sheet && $('.sheet-in', sheet)) || canvas).focus?.({ preventScroll: true });
}
function open(card, sheet) {
  $$('.card, .sheet').forEach((e) => { const on = e === card || e === sheet; e.classList.toggle('is-on', on); e.inert = !on; if (on) e.tabIndex = -1; }); const intro = $('.intro'), first = !card && !sheet && here === '' && !free3d; if (intro) intro.inert = !first;
  root.classList.toggle('has-card', !!card); root.classList.toggle('has-sheet', !!sheet); root.classList.toggle('has-intro', first); fold(); title(); measure();
}
let free3d = false; // looking around the house with no text in the way
/* go to a place on the house without leaving the page */
function look(k) { stopTour(); touched = true; free3d = here === ''; if (here === '') { if (location.hash) history.replaceState(null, '', dir); open(null, null); } explore(quiet || (here !== '' && looking())); fly(k); } // a page moved aside stays aside

document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const go = e.target.closest('button[data-go]'), a = e.target.closest('a[href]');
  if (go) { const k = go.dataset.go; if ($(`.cards #${k}`)) { free3d = false; visit(`./#${k}`); } else if (here !== '' && TAGS[k]?.[0].main && k !== 'exterior' && k !== 'interior') visit(`./#${k}`); else look(k); return; }
  if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
  if (a.classList.contains('skip')) return; const r = route(a.href); if (r === null) return; e.preventDefault(); setNav(false); closeMenus(); free3d = false;
  if (a.hasAttribute('data-close') && here === 'contact' && back) { const b = back; back = null; visit(b); return; } visit(a.href);
});
addEventListener('popstate', () => { free3d = false; visit(location.href, { push: false }); });
document.addEventListener('toggle', (e) => { const d = e.target; if (!d.matches?.('.fold')) return; if (d.open) { if (d.dataset.view) { stopTour(); fly(d.dataset.view); } } else if (d.dataset.view && !$('.fold[open][data-view]')) fly(body.dataset.view); }, true);

/* ---------------- unattended tour ---------------- */
const play = $('[data-tour]'); let run = 0, touched = false, toured = false;
function stopTour() { run++; if (root.classList.contains('is-touring')) { root.classList.remove('is-touring'); play.setAttribute('aria-pressed', 'false'); play.setAttribute('aria-label', 'Play'); } }
async function tour() {
  stopTour(); const me = ++run; if (here !== '') { await visit('./', { focus: false }); run = me; } root.classList.add('is-touring'); play.setAttribute('aria-pressed', 'true'); play.setAttribute('aria-label', 'Pause'); let i = Math.max(0, TOUR.findIndex(([k]) => k === view));
  for (;; i = (i + 1) % TOUR.length) {
    const [k, stay] = TOUR[i], card = $(`.cards #${k}`), whole = world && !calm ? VIEWS[k].turn || 0 : 0; free3d = !card && k !== 'home'; explore(quiet); open(card, null); const arrive = fly(k); play.style.setProperty('--stay', `${stay + whole + 5}s`); play.classList.remove('tick'); void play.offsetWidth; play.classList.add('tick');
    await arrive; if (me !== run) return; while (world?.turning) { await wait(150); if (me !== run) return; } await wait((stay + (world ? 0 : 3)) * 1000); if (me !== run) return; while (document.hidden) { await wait(500); if (me !== run) return; }
  }
}
/* one more turn all the way round, whenever it is wanted */
const spin = $('[data-spin]'); spin.addEventListener('click', () => { stopTour(); explore(true); world?.turn(); });
play.addEventListener('click', () => { touched = true; root.classList.contains('is-touring') ? stopTour() : tour(); });
['pointerdown', 'keydown', 'wheel'].forEach((n) => addEventListener(n, (e) => { touched = true; if (e.type === 'pointerdown') toured = root.classList.contains('is-touring'); if (!e.target.closest?.('[data-tour]')) stopTour(); }, { passive: true, capture: true }));

/* ---------------- menu ---------------- */
const burger = $('.burger'), nav = $('#nav'), groups = $$('.has-menu', nav);
const setMenu = (g, on) => { g.classList.toggle('is-open', on); $('button', g).setAttribute('aria-expanded', on); }, closeMenus = (but) => groups.forEach((g) => g !== but && setMenu(g, false));
groups.forEach((g) => {
  const b = $('button', g); let t; b.addEventListener('click', (e) => { const byHover = wide.matches && mouse && e.detail > 0; closeMenus(g); setMenu(g, byHover ? true : !g.classList.contains('is-open')); });
  g.addEventListener('pointerenter', (e) => { if (wide.matches && e.pointerType === 'mouse') { clearTimeout(t); closeMenus(g); setMenu(g, true); } }); g.addEventListener('pointerleave', (e) => { if (wide.matches && e.pointerType === 'mouse') t = setTimeout(() => setMenu(g, false), 160); });
  g.addEventListener('focusout', (e) => { if (wide.matches && !g.contains(e.relatedTarget)) setMenu(g, false); });
});
const setNav = (on) => { if (on === root.classList.contains('nav-open')) return; root.classList.toggle('nav-open', on); burger.setAttribute('aria-expanded', on); burger.setAttribute('aria-label', on ? burger.dataset.close : burger.dataset.open); $$('#page, .dock, .talk').forEach((e) => { e.inert = on; }); };
burger.addEventListener('click', () => setNav(!root.classList.contains('nav-open'))); wide.addEventListener('change', () => { setNav(false); closeMenus(); measure(); }); document.addEventListener('pointerdown', (e) => { if (wide.matches && !e.target.closest('.has-menu')) closeMenus(); });
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (root.classList.contains('nav-open')) { setNav(false); burger.focus(); return; } const g = groups.find((x) => x.classList.contains('is-open')); if (g) { setMenu(g, false); if (g.contains(document.activeElement)) $('button', g).focus(); return; } if (looking()) { quiet = false; explore(false); return; } const x = $('.card.is-on .x, .sheet.is-on .x'); if (x) x.click(); else if (free3d) { free3d = false; visit('./'); } return; }
  if (e.target !== canvas || !world) return; const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], '+': [0, 0, .88], '=': [0, 0, .88], '-': [0, 0, 1.14] }[e.key]; if (k) { e.preventDefault(); explore(true); world.nudge(...k); }
});
addEventListener('resize', measure);
/* a tap on the house hides or brings back the words, as in a photo viewer; the tap that stops the tour does only that */
let down = 0; canvas.addEventListener('pointerdown', (e) => { down = e.timeStamp; }); canvas.addEventListener('wheel', () => explore(true), { passive: true });
/* a drag may start on one of the dots: hand it to the house, and open the dot's place only if the finger did not move */
let dot = null; tagBox.addEventListener('pointerdown', (e) => { const s = e.target.closest('.spot'); if (!s || !world) return; dot = s; canvas.dispatchEvent(new PointerEvent('pointerdown', { pointerId: e.pointerId, pointerType: e.pointerType, clientX: e.clientX, clientY: e.clientY, button: e.button, buttons: e.buttons, isPrimary: e.isPrimary })); });
canvas.addEventListener('pointerup', (e) => { const s = dot; dot = null; if (!world || world.dragged) return; if (s) { s.click(); return; } if (toured || e.timeStamp - down > 350) return; const on = !looking(); if (!on) quiet = false; explore(on); });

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

/* reviews widget from the original site, fetched only when its panel opens */
function reviews() { const r = $('[data-reviews]'); if (!r || r.firstChild) return; const d = document.createElement('div'); d.className = r.dataset.reviews; r.append(d); if (!$('script[data-elf]')) { const s = document.createElement('script'); s.src = 'https://elfsightcdn.com/platform.js'; s.async = true; s.onerror = () => r.replaceChildren(); s.dataset.elf = ''; document.head.append(s); } }

/* ---------------- start ---------------- */
const flat = () => { if (root.classList.contains('flat')) return; world?.stop(); world = null; clearTags(); root.classList.add('flat', 'is-ready'); picture(view); };
arrange(); mark();
if (!new URLSearchParams(location.search).has('stills')) (async () => {
  try {
    if (!document.createElement('canvas').getContext('webgl2') || !self.DecompressionStream) throw new Error('no WebGL 2');
    const debug = new URLSearchParams(location.search).has('debug'), { createWorld } = await import('../three/world.js'), bar = $('.load i');
    const w = await createWorld(canvas, { base: './house/', calm, progress: (p) => bar.style.setProperty('--p', p), tooSlow: debug ? null : flat, failed: flat });
    if (root.classList.contains('flat')) { w.stop(); return; } // it failed while loading
    world = w; if (debug) window.W = w; measure(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); w.begin(view); const step = () => {}; let was = -1; step.frame = () => {
      pin(); const p = w.turning; if (p !== was) { was = p; spin.style.setProperty('--p', p); spin.classList.toggle('is-on', p > 0); }
      if (w.held && w.dragged) explore(true);
    }; w.listen(step); w.start(); root.classList.add('is-ready'); wait(calm ? 0 : 1900).then(() => showTags(view));
    setTimeout(() => { if (!touched && here === '' && !location.hash && !calm) tour(); }, 9000);
  } catch (err) { console.warn('Showing still pictures instead of live 3D.', err); flat(); }
})(); else flat();
