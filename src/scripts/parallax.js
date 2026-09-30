/* ==========================================================================
   PARI Residence — параллакс кадров (ERA initAllParallax; на телефоне выключен).
   Кадры с data-parallax есть на всех страницах (финальная панорама), поэтому код общий.
   ========================================================================== */
import { onFrame, progress, desktop, viewRect } from './ticker.js';
import { smooth } from './smooth.js';

if (document.documentElement.classList.contains('has-motion')) {
  document.querySelectorAll('[data-parallax]').forEach((el) => {
    const amt = parseFloat(el.dataset.parallax) || 10;
    const box = el.parentElement;
    let on = null;
    const set = smooth((p) => { if (on) el.style.transform = `translate3d(0, ${((p * 2 - 1) * amt).toFixed(2)}%, 0)`; }, .5);
    onFrame('read', () => {
      const d = desktop();
      if (d !== on) { on = d; if (!d) el.style.transform = ''; else set.jump(progress(viewRect(box), 'pass')); }
      if (!on) return;
      const r = viewRect(box);
      if (r.bottom < -window.innerHeight || r.top > 2 * window.innerHeight) return;   /* далеко от экрана — не трогаем */
      set(progress(r, 'pass'));
    });
  });
}
