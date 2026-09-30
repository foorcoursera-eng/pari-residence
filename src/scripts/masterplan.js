/* ==========================================================================
   PARI Residence — генплан: кадр перетаскивается, облака (scripts/clouds.js) расходятся на скролле.
   Компонент Masterplan, главная.
   ========================================================================== */
import { onLayout } from './ticker.js';
import './clouds.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- генплан: облака расходятся на скролле, кадр перетаскивается ---------- */
$$('[data-masterplan]').forEach((sec) => {
  const drag = $('[data-drag]', sec);
  const cursor = $('[data-drag-cursor]', sec);
  /* облака — scripts/clouds.js (видео + WebGL) */
  if (!drag) return;
  let x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0, down = false;
  const bounds = () => {
    const r = sec.getBoundingClientRect();
    return {
      minX: r.width - drag.offsetWidth - drag.offsetLeft, maxX: -drag.offsetLeft,
      minY: r.height - drag.offsetHeight - drag.offsetTop, maxY: -drag.offsetTop,
    };
  };
  let touch = false;
  sec.addEventListener('pointerdown', (e) => {
    touch = e.pointerType === 'touch';
    down = true; sx = e.clientX; sy = e.clientY; px = x; py = y;
    sec.classList.add('is-dragging');
    sec.setPointerCapture(e.pointerId);
  });
  sec.addEventListener('pointermove', (e) => {
    if (cursor && !touch) { const r = sec.getBoundingClientRect(); cursor.style.left = `${e.clientX - r.left}px`; cursor.style.top = `${e.clientY - r.top}px`; }
    if (!down) return;
    const b = bounds();
    x = Math.min(b.maxX, Math.max(b.minX, px + (e.clientX - sx)));
    if (!touch) y = Math.min(b.maxY, Math.max(b.minY, py + (e.clientY - sy)));
    drag.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  });
  const up = () => { down = false; sec.classList.remove('is-dragging'); };
  sec.addEventListener('pointerup', up);
  sec.addEventListener('pointercancel', up);
  /* смена раскладки: кадр возвращается в исходное положение, границы у него другие */
  onLayout(() => { x = y = 0; drag.style.transform = ''; });
});

