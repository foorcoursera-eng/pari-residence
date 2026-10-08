/* ==========================================================================
   PARI Residence — «Архитектура»: кадр раскрывается из колонки на весь экран (компонент Architecture).
   ========================================================================== */
import { onFrame, progress, desktop, docRect, viewRect } from './ticker.js';
import { smooth } from './smooth.js';

const MOTION = document.documentElement.classList.contains('has-motion');
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- «Архитектура»: кадр раскрывается из колонки на весь экран ---------- */
$$('[data-archi]').forEach((sec) => {
  const frame = $('[data-archi-frame]', sec);
  const word = $('[data-archi-word]', sec);
  const text = $('[data-archi-text]', sec);
  if (!frame) return;
  const img = $('[data-archi-img]', frame);
  /* Кадр всегда во всю ширину, «узкая колонка» — это scaleX кадра, а картинка внутри
     получает обратный масштаб по X и общий масштаб k: на экране то же, что раньше давала
     анимация width (cover-кадр шириной 75→100vw), но без раскладки и перерисовки на каждом кадре. */
  const IW = +(img?.getAttribute('width') || 1920), IH = +(img?.getAttribute('height') || 1080);
  const cover = (w, h) => Math.max(w / IW, h / IH);
  let W = 0, H = 0, box = '', mode = null, geoV = -1;
  /* картинка — в полный cover-размер кадра шириной 100vw (не обрезается своей рамкой),
     со сдвигом как у object-position 50% 30%; масштаб — вокруг той же точки 50% 30% */
  const fit = () => {
    const c = cover(W, H), bw = c * IW, bh = c * IH;
    const key = `${bw.toFixed(1)}x${bh.toFixed(1)}`;
    if (key === box) return;
    box = key;
    Object.assign(img.style, { width: `${bw.toFixed(1)}px`, height: `${bh.toFixed(1)}px`, left: `${((W - bw) / 2).toFixed(1)}px`, top: `${(.3 * (H - bh)).toFixed(1)}px` });
  };
  const open = (s) => {
    frame.style.transform = `translateX(-50%) scaleX(${s.toFixed(4)})`;
    if (img) {
      fit();
      const k = cover(s * W, H) / cover(W, H);
      img.style.transform = `scale(${(k / s).toFixed(4)}, ${k.toFixed(4)})`;
    }
  };
  /* шапка: пока кадр — колонка, знак и пункты лежат на молочных полях (графитовая шапка);
     кадр раскрылся и лёг под них — шапка белая, как над первым экраном (scripts/ui.js читает data-ui) */
  const ui = (v) => { if (sec.dataset.ui !== v) sec.dataset.ui = v; };
  const draw = (p) => {
    const s = .75 + .25 * easeOut(clamp01((p - .08) / .5));
    open(s);
    ui(s > .9 ? 'dark' : 'light');
    frame.style.setProperty('--grad', clamp01((p - .45) / .3).toFixed(3));
    if (word) {
      const w = clamp01((p - .25) / .35);
      word.style.transform = `translate3d(0, ${(-w * 30).toFixed(1)}vh, 0)`;
      word.style.opacity = String(1 - w);
    }
    if (text) text.style.setProperty('--txt', clamp01((p - .62) / .25).toFixed(3));
  };
  const set = smooth((p) => { if (mode === 'scroll') draw(p); }, .35);
  /* раскладки: телефон — кадр в потоке, всё видно (стили из CSS); ПК без движения — кадр открыт; ПК — сцена на скролле */
  const reset = () => {
    box = '';
    ui('light');
    frame.style.transform = ''; frame.style.removeProperty('--grad');
    if (img) img.removeAttribute('style');
    if (word) { word.style.transform = ''; word.style.opacity = ''; }
    if (text) text.style.removeProperty('--txt');
  };
  onFrame('read', () => {
    const want = !desktop() ? 'mobile' : MOTION ? 'scroll' : 'static';
    const r = docRect(sec);
    if (want === mode && r.v === geoV) { if (mode === 'scroll') set(progress(viewRect(sec), 'pin')); return; }
    const turned = want !== mode;
    mode = want; geoV = r.v;
    W = window.innerWidth; H = frame.offsetHeight || window.innerHeight; box = '';
    if (turned) reset();
    if (mode === 'mobile') { if (text) text.style.setProperty('--txt', '1'); return; }
    if (mode === 'static') { open(1); ui('dark'); frame.style.setProperty('--grad', '1'); if (text) text.style.setProperty('--txt', '1'); return; }
    if (turned) set.jump(progress(viewRect(sec), 'pin'));
    else { set.redraw(); set(progress(viewRect(sec), 'pin')); }
  });
});

