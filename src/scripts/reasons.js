/* ==========================================================================
   PARI Residence — «Три причины выбрать PARI» на дуге (компонент Reasons), как ERA benefits-intro-w
   [data-circle-text]: пока дуга проезжает экран (верх сцены у низа экрана → низ у верха), слова
   расходятся по окружности — word-spacing 0 → 11em, линейно, без своего сглаживания (ERA scrub: true,
   wordSpacing 0 → 10rem). При «меньше движения» — прежний постоянный промежуток из стилей.
   ========================================================================== */
import { onFrame, progress, viewRect, desktop } from './ticker.js';

const MOTION = document.documentElement.classList.contains('has-motion');
const sec = document.querySelector('[data-reasons-arch]');
const text = sec && sec.querySelector('[data-reasons-arc]');
if (MOTION && text) {
  let shown = '';
  onFrame('read', () => {
    /* телефон: видна только середина дуги — слова расходятся до 1,1 em, иначе уходят за края экрана */
    const v = `${(progress(viewRect(sec), 'enter') * (desktop() ? 11 : .8) + (desktop() ? 0 : .3)).toFixed(2)}em`;
    if (v !== shown) { text.style.wordSpacing = shown = v; }
  });
}
