/* ==========================================================================
   PARI Residence — горизонтальная глава о месте и линия пути (компонент Concept, главная).
   ========================================================================== */
import { cubicBezier } from 'motion';
import { onFrame, progress, hold, release, desktop, docRect, viewRect } from './ticker.js';
import { smooth } from './smooth.js';

const MOTION = document.documentElement.classList.contains('has-motion');
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- горизонтальная глава о месте (ERA horScroll) ----------
   Ширина ленты и положение секции меряются при смене раскладки, в кадре — только scrollY. */
$$('[data-hscroll]').forEach((sec) => {
  const track = $('[data-hscroll-track]', sec);
  if (!track) return;
  const START = .18;
  let dist = 0, distV = -1, on = null;
  const set = smooth((t) => {
    if (!on) return;
    track.style.transform = `translate3d(${(-dist * t).toFixed(1)}px,0,0)`;
  }, MOTION ? .25 : .001);
  onFrame('read', () => {
    const d = desktop();
    const turned = d !== on;
    if (turned) {
      on = d;
      if (!d) { track.style.transform = ''; return; }
    }
    if (!on) return;
    const r = docRect(sec);
    const remeasure = distV !== r.v;
    if (remeasure) { distV = r.v; dist = Math.max(0, track.scrollWidth - window.innerWidth); }   /* ширину ленты — только при смене раскладки */
    const t = clamp01((progress(viewRect(sec), 'pin') - START) / (1 - START));
    if (turned) set.jump(t);
    else { if (remeasure) set.redraw(); set(t); }
  });
});

/* ---------- линия пути с местами вокруг квартала (ERA .img.loc-path) ----------
   Как у ERA: когда линия въезжает в кадр, через .8 с она прорисовывается слева направо
   за 2.4 с (ease-out). Точки, знак PARI и подписи появляются, когда линия до них доходит,
   пояснение про расстояния — в конце. Раньше линию рисовала прокрутка в самом конце ленты,
   а точки и подписи стояли сразу. Исходные состояния ставит только скрипт: без него всё видно. */
const easeOutEra = cubicBezier(.25, 1, .5, 1);
$$('[data-path]').forEach((path) => {
  if (!MOTION) return;
  const map = $('.concept-path_map', path) || path;
  const stops = $$('[data-stop]', path).map((el) => ({ el, x: parseFloat(el.dataset.stop) || 0, on: false }));
  const key = {};
  path.classList.add('is-armed');
  path.style.setProperty('--draw', '100%');
  let t0 = null, done = false;
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    t0 = performance.now() + 800;
    hold(key);
  });
  io.observe(map);
  onFrame('write', (now) => {
    if (t0 === null || done) return;
    const k = clamp01((now - t0) / 2400);
    const e = easeOutEra(k);
    path.style.setProperty('--draw', `${((1 - e) * 100).toFixed(2)}%`);
    stops.forEach((s) => { if (!s.on && e >= s.x) { s.on = true; s.el.classList.add('is-on'); } });
    if (k >= 1) { done = true; path.classList.add('is-drawn'); release(key); }
  });
});

