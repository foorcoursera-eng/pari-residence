/* ==========================================================================
   PARI Residence — глубина цветов и слоёв на прокрутке, как у ERA (xPercent/yPercent):
   кусты на переднем плане едут быстрее ленты / страницы, за фото и барельеф — медленнее
   (только ≥992, на телефоне параллакс выключен по требованиям «Этапа 1»).
   Движение самих цветов — в видео (scripts/rose.js).
   Раньше здесь же гнулись ветки от прокрутки и падали лепестки в «Характере PARI» — сняты
   по просьбе владельца 09.10.2026 («зачем там листья падают»).
   ========================================================================== */
import { onFrame, desktop, viewRect } from './ticker.js';

const MOTION = document.documentElement.classList.contains('has-motion');
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

if (MOTION) {
  const layers = $$('[data-flower], [data-depth]').filter((el, i, a) => a.indexOf(el) === i).map((el) => ({
    el,
    depth: parseFloat(el.dataset.depth || (el.hasAttribute('data-flower') ? '-0.12' : '0')),
    track: el.closest('[data-hscroll-track]'),
    tx: 0, ty: 0, near: false, shown: '',
  }));

  /* ---------- фаза чтения: все замеры кадра разом (общий цикл, scripts/ticker.js) ---------- */
  onFrame('read', () => {
    const W = window.innerWidth, H = window.innerHeight;
    const DESKTOP = desktop();
    const tracks = new Map();
    layers.forEach((L) => {
      L.tx = 0; L.ty = 0; L.near = false;
      if (L.track) {
        if (!tracks.has(L.track)) tracks.set(L.track, L.track.getBoundingClientRect());
        const tr = tracks.get(L.track);
        const cx = tr.left + L.el.offsetLeft + L.el.offsetWidth / 2;
        L.near = cx > -W && cx < 2 * W && tr.bottom > 0 && tr.top < H;
        if (DESKTOP && L.depth && L.near) {
          const home = Math.min(L.el.offsetLeft + L.el.offsetWidth / 2, W / 2);   /* где элемент стоит по макету */
          L.tx = -(cx - home) * L.depth;
        }
      } else if (L.el.offsetParent) {
        const pr = viewRect(L.el.offsetParent);                   /* секция неподвижна относительно документа — из кеша */
        const cy = pr.top + L.el.offsetTop + L.el.offsetHeight / 2;
        L.near = cy > -H && cy < 2 * H;
        if (DESKTOP && L.depth && L.near) L.ty = -(cy - H / 2) * L.depth;
      }
    });
  });

  /* ---------- фаза записи: сдвиг по глубине; вдали от экрана стиль не трогаем ---------- */
  onFrame('write', () => {
    const DESKTOP = desktop();
    layers.forEach((L) => {
      if (!(DESKTOP && L.depth)) { if (L.shown) L.el.style.transform = L.shown = ''; return; }   /* телефон: глубины нет, сдвиг снят */
      if (!L.near) return;
      const tr = `translate3d(${L.tx.toFixed(1)}px,${L.ty.toFixed(1)}px,0)`;
      if (tr !== L.shown) L.el.style.transform = L.shown = tr;
    });
  });
}
