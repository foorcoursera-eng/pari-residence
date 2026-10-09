/* ==========================================================================
   PARI Residence — генплан: кадр перетаскивается; облака плывут лентами (только CSS, компонент
   Masterplan) — здесь лишь пауза лент вдали от экрана; кадр при подъезде отъезжает 1,15 → 1
   (ERA loc-w_bg_img: scale 1.15 от нижнего края, от «верх сцены у низа экрана» до «низ у низа»).
   Компонент Masterplan, главная.
   ========================================================================== */
import { onLayout, onFrame, viewRect } from './ticker.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const MOTION = document.documentElement.classList.contains('has-motion');
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (t) => 1 - Math.pow(1 - t, 2);

/* ---------- генплан: ленты облаков, отъезд кадра, перетаскивание ---------- */
$$('[data-masterplan]').forEach((sec) => {
  const drag = $('[data-drag]', sec);
  const cursor = $('[data-drag-cursor]', sec);
  const img = $('.masterplan_img', sec);
  let near = null, shown = '';
  onFrame('read', () => {
    const r = viewRect(sec), vh = window.innerHeight;
    const n = r.top < 2 * vh && r.bottom > -vh;
    if (n !== near) { near = n; sec.classList.toggle('is-near', n); }
    if (!MOTION || !img || !n) return;
    const s = 1.15 - .15 * ease(clamp01((vh - r.top) / Math.max(1, r.height)));
    const t = `scale(${s.toFixed(4)})`;
    if (t !== shown) { img.style.transform = shown = t; }
  });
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
  const up = () => { down = false; sec.classList.remove('is-dragging'); if (Math.abs(x - px) > 8) sec.classList.add('was-dragged'); };   /* потянули — подсказка гаснет */
  sec.addEventListener('pointerup', up);
  sec.addEventListener('pointercancel', up);
  /* смена раскладки: кадр возвращается в исходное положение, границы у него другие */
  onLayout(() => { x = y = 0; drag.style.transform = ''; });
});

