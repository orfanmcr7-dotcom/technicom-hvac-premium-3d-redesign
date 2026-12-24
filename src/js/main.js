import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText);
const root = document.documentElement, $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
const gl = (() => { try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch { return false; } })();
root.classList.toggle('calm', calm); root.classList.toggle('no-gl', !gl || calm);

/* ---- smooth scrolling (wheel only; touch stays native) ---- */
let lenis = null;
if (!calm) {
  lenis = new Lenis({ lerp: .1, anchors: true }); lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
}
const goTo = (y) => (lenis ? lenis.scrollTo(y, { duration: 1.6 }) : scrollTo(0, y));

/* ---- header and menus ---- */
const head = $('[data-head]'), burger = $('.burger'), nav = $('#nav'), wide = matchMedia('(min-width: 900px)');
const onScroll = () => root.classList.toggle('is-scrolled', scrollY > 40); addEventListener('scroll', onScroll, { passive: true }); onScroll();
const groups = $$('.has-menu', nav);
const setMenu = (g, on) => { g.classList.toggle('is-open', on); $('button', g).setAttribute('aria-expanded', on); };
const closeMenus = (but) => groups.forEach((g) => g !== but && setMenu(g, false));
groups.forEach((g) => {
  const b = $('button', g); let t;
  b.addEventListener('click', (e) => { const hoverOpened = wide.matches && mouse && e.detail > 0; closeMenus(g); setMenu(g, hoverOpened ? true : !g.classList.contains('is-open')); });
  g.addEventListener('pointerenter', (e) => { if (wide.matches && e.pointerType === 'mouse') { clearTimeout(t); closeMenus(g); setMenu(g, true); } });
  g.addEventListener('pointerleave', (e) => { if (wide.matches && e.pointerType === 'mouse') t = setTimeout(() => setMenu(g, false), 160); });
  g.addEventListener('focusout', (e) => { if (wide.matches && !g.contains(e.relatedTarget)) setMenu(g, false); });
});
const setNav = (on) => {
  root.classList.toggle('nav-open', on); burger.setAttribute('aria-expanded', on); burger.setAttribute('aria-label', on ? burger.dataset.close : burger.dataset.open);
  on ? lenis?.stop() : lenis?.start(); document.body.style.overflow = on ? 'hidden' : '';
  $$('main, .foot').forEach((e) => { e.inert = on; });
};
burger.addEventListener('click', () => setNav(!root.classList.contains('nav-open')));
wide.addEventListener('change', () => { setNav(false); closeMenus(); });
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (root.classList.contains('nav-open')) { setNav(false); burger.focus(); return; }
  const g = groups.find((x) => x.classList.contains('is-open')); if (g) { const inside = g.contains(document.activeElement); setMenu(g, false); if (inside) $('button', g).focus(); }
});
document.addEventListener('pointerdown', (e) => { if (wide.matches && !e.target.closest('.has-menu')) closeMenus(); });
const ink = $('.nav-ink'), current = $('.is-current > .nav-link', nav);
const moveInk = (el) => { if (!wide.matches || !el) { ink.style.opacity = 0; return; } const a = el.getBoundingClientRect(), n = nav.getBoundingClientRect(); ink.style.bottom = `${n.bottom - a.bottom + 4}px`; ink.style.transform = `translateX(${a.left - n.left}px) scaleX(${a.width})`; ink.style.opacity = 1; };
$$('.nav-link', nav).forEach((l) => l.addEventListener('pointerenter', () => moveInk(l))); nav.addEventListener('pointerleave', () => moveInk(current)); document.fonts.ready.then(() => moveInk(current)); addEventListener('resize', () => moveInk(current));

/* ---- reveals ---- */
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
$$('[data-rise]').forEach((e) => io.observe(e));
if (calm) $$('[data-split]').forEach((e) => e.classList.add('set'));
else document.fonts.ready.then(() => $$('[data-split]').forEach((el) => {
  SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'sl', autoSplit: true, onSplit: (s) => {
    const first = !el.classList.contains('set'); el.classList.add('set'); if (!first) return undefined;
    return gsap.from(s.lines, { yPercent: 125, duration: 1.25, stagger: .09, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  } });
}));

/* ---- scroll-linked depth ---- */
if (!calm) {
  $$('[data-parallax]').forEach((w) => gsap.fromTo($('img', w), { yPercent: -13 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: w, start: 'top bottom', end: 'bottom top', scrub: true } }));
  $$('[data-grow]').forEach((w) => {
    gsap.fromTo(w, { '--in': '14%' }, { '--in': '0%', ease: 'none', scrollTrigger: { trigger: w, start: 'top 95%', end: 'top 15%', scrub: .4 } });
    gsap.fromTo($('img', w), { yPercent: -14, scale: 1.12 }, { yPercent: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: w, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  $$('.market').forEach((m) => gsap.fromTo(m, { '--py': '-1.6%' }, { '--py': '1.6%', ease: 'none', scrollTrigger: { trigger: m, start: 'top bottom', end: 'bottom top', scrub: true } }));
}

/* ---- markets ---- */
const wall = $$('.markets .market');
wall.forEach((m) => { const open = () => wall.forEach((x) => x.classList.toggle('is-open', x === m)); m.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && open()); m.addEventListener('focusin', open); });
if (mouse) $$('.market, .hero-scene').forEach((m) => (m.closest('.hero') || m).addEventListener('pointermove', (e) => { const r = m.getBoundingClientRect(); m.style.setProperty('--mx', `${e.clientX - r.left}px`); m.style.setProperty('--my', `${e.clientY - r.top}px`); }));

/* ---- pointer ring over equipment ---- */
if (mouse && !calm && $('[data-grab]')) {
  const ring = document.createElement('div'); ring.className = 'ring'; ring.setAttribute('aria-hidden', 'true'); ring.innerHTML = '<svg viewBox="0 0 40 16"><path d="M9 3 4 8l5 5M31 3l5 5-5 5"/></svg>'; document.body.append(ring);
  const x = gsap.quickTo(ring, 'x', { duration: .35, ease: 'power3' }), y = gsap.quickTo(ring, 'y', { duration: .35, ease: 'power3' });
  addEventListener('pointermove', (e) => { x(e.clientX); y(e.clientY); ring.classList.toggle('on', !!e.target.closest?.('[data-grab]')); }, { passive: true });
  addEventListener('pointerdown', () => ring.classList.add('down')); addEventListener('pointerup', () => ring.classList.remove('down')); addEventListener('scroll', () => ring.classList.remove('on'), { passive: true });
}

/* ---- hero ---- */
const near = (el, fn, margin = '120% 0px') => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); fn(); } }, { rootMargin: margin }); o.observe(el); };
const failed = (e) => { console.warn('3D unavailable, showing stills.', e); root.classList.add('no-gl'); ScrollTrigger.refresh(); };
const ready = () => root.classList.add('is-ready');
const hero = $('[data-hero]');
if (hero) {
  const state = { p: 0, mx: 0, my: 0 }, lines = $$('.ln > span', hero), rest = [$('.hero-sub', hero), ...$('.hero-act', hero).children], loader = $('.loader');
  const seen = sessionStorage.getItem('seen'); if (seen) loader?.remove(); sessionStorage.setItem('seen', '1');
  if (calm) ready();
  else {
    gsap.set(lines, { yPercent: 125 }); gsap.set(rest, { opacity: 0, y: 28 });
    const copyIn = (at) => gsap.timeline({ delay: at }).to(lines, { yPercent: 0, duration: 1.5, stagger: .13, ease: 'expo.out' }).to(rest, { opacity: 1, y: 0, duration: 1.1, stagger: .12, ease: 'expo.out' }, .45);
    const copy = $('.hero-copy', hero), claims = $$('.claims li', hero), shade = $('.hero-shade', hero);
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom bottom', scrub: .7 } });
    tl.to(state, { p: 1, duration: 1 }, 0).fromTo(copy, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: () => -innerHeight * .16, duration: .12, ease: 'power1.in' }, .05).to(shade, { '--shade': .55, duration: .14 }, .06);
    [[.23, .44], [.48, .69], [.74, .95]].forEach(([a, b], i) => { tl.fromTo(claims[i], { opacity: 0, y: 70 }, { opacity: 1, y: 0, duration: .05, ease: 'power2.out' }, a).to(claims[i], { opacity: 0, y: -50, duration: .045, ease: 'power2.in' }, b - .045); });
    if (mouse) addEventListener('pointermove', (e) => { state.mx = e.clientX / innerWidth * 2 - 1; state.my = 1 - e.clientY / innerHeight * 2; }, { passive: true });
    let started = false; const start = (play) => { if (started) return play?.(); started = true; ready(); play?.(); copyIn(seen ? .15 : .75); };
    const slow = setTimeout(() => start(), 4500); // never hold the headline hostage to the 3D
    loader?.style.setProperty('--p', .45);
    if (gl) import('../three/hero.js').then(({ initHero }) => { loader?.style.setProperty('--p', .8); return initHero($('[data-hero-canvas]'), state); }).then((h) => { clearTimeout(slow); loader?.style.setProperty('--p', 1); setTimeout(() => start(h.play), seen ? 0 : 450); }).catch((e) => { clearTimeout(slow); failed(e); start(); });
    else { clearTimeout(slow); start(); }
  }
}

/* ---- services showcase ---- */
const svc = $('[data-services]');
if (svc && gl && !calm) {
  const state = { p: 0 }, items = $$('.svc', svc), mark = [.12, .5, .9]; let on = -1;
  const pick = (p) => { const i = p < .33 ? 0 : p < .67 ? 1 : 2; if (i !== on) { on = i; items.forEach((e, k) => e.classList.toggle('is-on', k === i)); } }; pick(0);
  gsap.to(state, { p: 1, ease: 'none', scrollTrigger: { trigger: svc, start: 'top top', end: 'bottom bottom', scrub: .6 }, onUpdate: () => pick(state.p) });
  const jump = (i) => goTo(svc.offsetTop + (svc.offsetHeight - innerHeight) * mark[i]); items.forEach((e, i) => { $('h3', e).addEventListener('click', () => jump(i)); e.addEventListener('focusin', () => { if (i !== on) jump(i); }); });
  near(svc, () => import('../three/services.js').then(({ initServices }) => initServices($('[data-services-canvas]'), state)).catch(failed));
}
const prod = $('[data-product]');
if (prod && gl && !calm) {
  const state = { p: 0 }; gsap.to(state, { p: 1, ease: 'none', scrollTrigger: { trigger: prod.closest('.ph'), start: 'top top', end: 'bottom top', scrub: .6 } });
  import('../three/services.js').then(({ initProduct }) => initProduct(prod, prod.dataset.product, state)).catch(failed);
}

/* ---- Google reviews widget from the original site ---- */
const rev = $('[data-reviews]');
if (rev) near(rev.parentElement, () => {
  const w = document.createElement('div'); w.className = rev.dataset.reviews; rev.append(w);
  const s = document.createElement('script'); s.src = 'https://elfsightcdn.com/platform.js'; s.async = true; s.onerror = () => { rev.replaceChildren(); ScrollTrigger.refresh(); }; document.head.append(s);
  new ResizeObserver(() => ScrollTrigger.refresh()).observe(rev);
  setTimeout(() => { if (!w.childElementCount) rev.replaceChildren(); }, 12000);
}, '60% 0px');

/* ---- accordions and form ---- */
$$('details').forEach((d) => d.addEventListener('toggle', () => setTimeout(() => ScrollTrigger.refresh(), 650)));
const form = $('[data-form]');
form?.addEventListener('submit', async (e) => {
  e.preventDefault(); let bad = null;
  $$('input, textarea', form).forEach((f) => { const ok = f.checkValidity(); ok ? f.removeAttribute('aria-invalid') : f.setAttribute('aria-invalid', 'true'); if (!ok) bad ??= f; });
  if (bad) { bad.focus(); bad.reportValidity(); return; }
  const d = Object.fromEntries(new FormData(form)), endpoint = import.meta.env.VITE_FORM_ENDPOINT;
  if (endpoint) {
    const b = $('[type=submit]', form); b.disabled = true;
    try { const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(d) }); if (!r.ok) throw new Error(r.status); $('.sent', form).hidden = false; form.reset(); return; } catch (err) { console.error('Form service failed, using email instead.', err); } finally { b.disabled = false; }
  }
  // No form service configured: open the visitor's email app with the message filled in.
  const body = `${d.Message}\n\n${d['First Name']} ${d['Last Name']}\n${d.Email}${d['Sign up for news and updates'] ? '\nSign up for news and updates: Yes' : ''}`;
  location.href = `mailto:${form.dataset.to}?subject=${encodeURIComponent(d.Subject)}&body=${encodeURIComponent(body)}`;
});
form?.addEventListener('input', (e) => e.target.checkValidity() && e.target.removeAttribute('aria-invalid'));
addEventListener('load', () => ScrollTrigger.refresh());
