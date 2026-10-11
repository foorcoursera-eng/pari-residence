/* ==========================================================================
   PARI Residence — движение каскадов сакуры на прокрутке, как у цветов ERA (components/Bloom.astro).
   Замерено на era-residence.com 10.10.2026 (сдвиг .flower в % своего размера):
     down   — почти все кусты: yPercent −10 → 10, пока куст проходит экран (верх на 125 % экрана → низ на −25 %);
     up     — куст над фото «Пространства» (ERA interior, data-parallax="ctn-up"): 10 → −10;
     hs-x   — куст главы «Район» (ERA loc-intro): xPercent 0 → −25 за всю горизонтальную главу;
     exit-y — куст у линии пути (ERA loc-path): yPercent 0 → 25, пока низ главы уходит с экрана;
     none   — двигает сама сцена («Архитектура», scripts/archi.js).
   Только ПК: на телефоне параллакс выключен («Этап 1»), куст стоит.
   ========================================================================== */
import { onFrame, desktop, viewRect, progress } from './ticker.js';

const MOTION = document.documentElement.classList.contains('has-motion');
const clamp01 = (v) => Math.min(1, Math.max(0, v));

if (MOTION) {
  const items = [...document.querySelectorAll('[data-bloom]')]
    .filter((el) => el.dataset.bloom !== 'none')
    .map((el) => ({ el, mode: el.dataset.bloom, sec: el.closest('section'), x: 0, y: 0, shown: '' }));

  onFrame('read', () => {
    const H = window.innerHeight;
    const D = desktop();
    items.forEach((it) => {
      it.x = 0; it.y = 0;
      if (!D || !it.el.offsetWidth) return;                       /* телефон или куст скрыт на этой ширине */
      if (it.mode === 'down' || it.mode === 'up') {
        const top = it.el.offsetParent.getBoundingClientRect().top + it.el.offsetTop;
        const p = clamp01((1.25 * H - top) / (1.5 * H + it.el.offsetHeight));
        it.y = it.mode === 'down' ? -10 + 20 * p : 10 - 20 * p;
      } else if (it.mode === 'hs-x') {
        it.x = -25 * progress(viewRect(it.sec), 'pin');
      } else if (it.mode === 'exit-y') {
        it.y = 25 * clamp01((H - viewRect(it.sec).bottom) / H);
      }
    });
  });

  onFrame('write', () => items.forEach((it) => {
    const t = it.x || it.y ? `translate3d(${it.x.toFixed(2)}%,${it.y.toFixed(2)}%,0)` : '';
    if (t !== it.shown) it.el.style.transform = it.shown = t;
  }));
}
