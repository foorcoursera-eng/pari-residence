/* ==========================================================================
   PARI Residence — переход «финальный кадр → подвал» на главной, как у ERA (initTranistionFlow, footerW):
   подвал заходит на кадр сверху (Footer.astro, scene), и пока его верх идёт от 30 % экрана до положения,
   когда подвал целиком на экране, кадр [data-footer-clip] сжимается в рамку inset(8% 22%) (телефон —
   4% 32%), содержимое подвала проявляется из масштаба .75 → 1 (ERA scrub .5). Верх подвала пересёк 30 % —
   знак, телефон, адрес и строки появляются (ERA onEnter, задержка .1); вернулись выше — уходят (onLeaveBack).
   09.10.2026, владелец: «у ERA каждый блок с анимацией… почему у нас не так».
   ========================================================================== */
import { onFrame, desktop, viewRect } from './ticker.js';
import { smooth } from './smooth.js';
import { sceneText } from './reveal.js';

const MOTION = document.documentElement.classList.contains('has-motion');
const clipEl = document.querySelector('[data-footer-clip]');
const foot = document.querySelector('[data-footer-scene]');
const inner = foot && foot.querySelector('.footer_in');

if (MOTION && clipEl && foot && inner) {
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  let shown = false, lastClip = '', lastIn = '';
  sceneText(inner, 'initial');
  const draw = (t) => {
    const [v, h] = desktop() ? [8, 22] : [4, 32];
    const c = t <= 0 ? '' : `inset(${(v * t).toFixed(3)}% ${(h * t).toFixed(3)}%)`;
    if (c !== lastClip) clipEl.style.clipPath = lastClip = c;
    const tr = `scale(${(.75 + .25 * t).toFixed(4)})`;
    if (tr !== lastIn) { inner.style.transform = lastIn = tr; inner.style.opacity = t.toFixed(3); }
  };
  const set = smooth(draw, .35);
  set.jump(0);
  onFrame('read', () => {
    /* положение — из общего кеша (viewRect), не getBoundingClientRect: живой замер в каждом кадре заставлял браузер
       заново раскладывать страницу (11.10, телефон, процессор ×4: 1,7 с из 5,5 с работы скриптов за прокрутку главной) */
    const r = viewRect(foot), H = window.innerHeight;
    if (r.top > H * 1.2) { if (shown) { shown = false; sceneText(inner, 'hide'); } set(0); return; }   /* далеко — ничего не меряем */
    const start = H * .3, end = H - r.height;                      /* верх подвала: 30 % экрана → подвал целиком на экране */
    set(clamp01((start - r.top) / Math.max(1, start - end)));
    const on = r.top < start;
    if (on !== shown) { shown = on; sceneText(inner, on ? 'reveal' : 'hide', on ? .1 : 0); }
  });
}
