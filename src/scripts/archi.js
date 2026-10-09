/* ==========================================================================
   PARI Residence — «Архитектура» (компонент Architecture), как ERA arch-scroll-area.
   Прогресс сцены p (0…1, пока сцена закреплена):
     0–.16   два окна в молочном поле выравниваются: левое поднимается, правое опускается;
     .16–.22 зазор между окнами закрывается — одна картинка;
     .22–.5  проём растёт ×1,84 от центра экрана до размеров экрана, кадр под ним 0,75 → 1
             (кривая ERA InOut .75,0,.25,1); розы уходят в стороны, укрупняются ×1,84 и гаснут;
     .5      рендер раскрыт целиком — слово «Архитектура» проявляется по буквам (как ERA: animateTextH на 30 %
             сцены; до этого слова нет), при прокрутке назад буквы уходят вверх;
     .62–.85 слово уходит вверх вместе с фасадом и гаснет, под текстом проступает тень;
     .78–.98 появляется текст; после .55 фасад медленно опускается (ERA archBg yPercent).
   Окна — clip-path: path() на обёртке в пикселях экрана (два прямоугольника одним путём).
   ========================================================================== */
import { cubicBezier } from 'motion';
import { onFrame, progress, desktop, docRect, viewRect } from './ticker.js';
import { smooth } from './smooth.js';
import { textH } from './reveal.js';

const MOTION = document.documentElement.classList.contains('has-motion');
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ph = (p, a, b) => clamp01((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const inOut = cubicBezier(.75, 0, .25, 1);          /* ERA 'InOut' */
const ease = cubicBezier(.25, .1, .25, 1);          /* ERA 'Ease' */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const f1 = (v) => v.toFixed(1);
const box = (x1, y1, x2, y2) => `M${f1(x1)} ${f1(y1)}H${f1(x2)}V${f1(y2)}H${f1(x1)}Z`;

$$('[data-archi]').forEach((sec) => {
  const win = $('[data-archi-win]', sec);
  const frame = $('[data-archi-frame]', sec);
  if (!win || !frame) return;
  const img = $('[data-archi-img]', frame);
  const word = $('[data-archi-word]', sec);
  const text = $('[data-archi-text]', sec);
  const fls = $$('[data-archi-fl]', sec).map((el) => ({ el, side: el.dataset.archiFl, fl: $('[data-flower]', el), w: 0 }));
  const IW = +(img?.getAttribute('width') || 1920), IH = +(img?.getAttribute('height') || 1080);
  let W = 0, H = 0, mode = null, geoV = -1, warm = false, lastClip = '', lastImg = '', panMax = 0, wordOn = null;
  const WORD_AT = .5;                                  /* рост проёма закончен — рендер раскрыт целиком */

  /* картинка — cover-размер полного кадра, прижата к верху (крыша — в окнах и под словом); запас по высоте —
     путь проезда фасада вниз (раз на размер окна) */
  const fit = () => {
    if (!img) return;
    const c = Math.max(W / IW, H / IH), bw = c * IW, bh = c * IH;
    panMax = Math.max(0, bh - H);
    Object.assign(img.style, { width: `${f1(bw)}px`, height: `${f1(bh)}px`, left: `${f1((W - bw) / 2)}px`, top: '0px' });
  };
  /* розы стоят в нижних углах экрана (повёрнутый квадрат, components/Flower.astro): центр масштаба — сам угол;
     ширина квадрата — для сдвига в сторону */
  const measure = () => fls.forEach((F) => {
    if (!F.fl) return;
    F.w = F.fl.offsetWidth;
    F.el.style.transformOrigin = F.side === 'l' ? '0% 100%' : '100% 100%';
  });
  const clip = (v) => { if (v !== lastClip) { win.style.clipPath = v; lastClip = v; } };
  const ui = (v) => { if (sec.dataset.ui !== v) sec.dataset.ui = v; };

  const draw = (p) => {
    const a = ease(ph(p, 0, .16)), m = ease(ph(p, .16, .22)), z = inOut(ph(p, .22, .5));
    /* окна ERA: ширина 27,2 % экрана, зазор 1,1 %, высота 63 %; левое 36,1 % → 18,5 %, правое 0,9 % → 18,5 % сверху */
    const cw = .272 * W, g = .011 * W, x0 = (W - 2 * cw - g) / 2, x3 = x0 + 2 * cw + g, h = .63 * H, yA = .185 * H;
    if (z <= 0 && m < 1) {
      const yL = lerp(.361 * H, yA, a), yR = lerp(.009 * H, yA, a);
      clip(`path('${box(x0, yL, x0 + cw + m * g / 2, yL + h)}${box(x0 + cw + g - m * g / 2, yR, x3, yR + h)}')`);
    } else if (z < 1) {
      const k = 1 + .84 * z, cx = W / 2, cy = H / 2;
      clip(`path('${box(Math.max(-2, cx + (x0 - cx) * k), Math.max(-2, cy + (yA - cy) * k), Math.min(W + 2, cx + (x3 - cx) * k), Math.min(H + 2, cy + (yA + h - cy) * k))}')`);
    } else clip('none');
    frame.style.transform = `scale(${(.75 + .25 * z).toFixed(4)})`;
    ui(z > .9 ? 'dark' : 'light');
    /* розы (09.10, по просьбе владельца — «как у ERA: цветы стоят, потом плавно уходят за кадр»):
       пока окна сходятся — на месте; на росте проёма оба куста уходят в стороны (±60 % своей ширины), крупнеют ×1,84
       и гаснут к концу роста — над раскрытым фасадом цветов нет */
    fls.forEach((F) => {
      const dir = F.side === 'l' ? -1 : 1;
      F.el.style.transform = `translate3d(${f1(dir * .6 * F.w * z)}px, 0, 0) scale(${(1 + .84 * z).toFixed(4)})`;
      F.el.style.opacity = String(1 - ph(p, .34, .5));
    });
    /* фасад после раскрытия проезжает сверху до самого низа (ERA archBg): слово «Архитектура» — над крышей,
       уезжает вверх вместе с ней; текст появляется к концу проезда */
    const pan = ease(ph(p, .5, .96)) * panMax;
    if (img) {
      const t = `translate3d(0, ${f1(-pan)}px, 0)`;
      if (t !== lastImg) { img.style.transform = t; lastImg = t; }
    }
    frame.style.setProperty('--grad', ph(p, .7, .9).toFixed(3));
    if (word) {
      const on = p >= WORD_AT;
      if (on !== wordOn) { textH(word, on ? 'reveal' : 'hide'); wordOn = on; }
      word.style.transform = `translate3d(0, ${f1(-pan)}px, 0)`;
      word.style.opacity = String(1 - ph(p, .62, .8));
    }
    if (text) text.style.setProperty('--txt', ph(p, .8, .97).toFixed(3));
  };
  const set = smooth((p) => { if (mode === 'scroll') draw(p); }, .35);

  /* раскладки: телефон — кадр в потоке, всё видно (стили из CSS); ПК без движения — кадр открыт; ПК — сцена на скролле */
  const reset = () => {
    lastClip = lastImg = '';
    ui('light');
    win.style.clipPath = ''; frame.style.transform = ''; frame.style.removeProperty('--grad');
    if (img) img.removeAttribute('style');
    fls.forEach((F) => { F.el.style.transform = F.el.style.transformOrigin = F.el.style.opacity = ''; });
    if (word) { word.style.transform = ''; word.style.opacity = ''; textH(word, 'show'); wordOn = null; }
    if (text) text.style.removeProperty('--txt');
  };
  const open = () => {
    clip('none'); frame.style.transform = 'none'; ui('dark');
    frame.style.setProperty('--grad', '1');
    fls.forEach((F) => { if (F.side === 'l') F.el.style.opacity = '0'; });
    if (text) text.style.setProperty('--txt', '1');
  };
  onFrame('read', () => {
    const r = docRect(sec);
    /* фасад подгружаем заранее — за пять экранов до сцены: при быстрой прокрутке ленивая загрузка
       браузера (≈1,5 экрана) не успевала, и сцена открывалась серым градиентом без фотографии */
    if (!warm && img && r.top - window.scrollY < 5 * window.innerHeight) { warm = true; img.loading = 'eager'; }
    const want = !desktop() ? 'mobile' : MOTION ? 'scroll' : 'static';
    if (want === mode && r.v === geoV) { if (mode === 'scroll') set(progress(viewRect(sec), 'pin')); return; }
    const turned = want !== mode;
    mode = want; geoV = r.v;
    W = window.innerWidth; H = window.innerHeight;
    if (turned) reset();
    if (mode === 'mobile') { if (text) text.style.setProperty('--txt', '1'); return; }
    fit(); measure();
    if (mode === 'static') { open(); return; }
    if (turned) {
      /* слово сразу в своём состоянии, без анимации: раскрыт ли уже рендер к моменту входа в сцену */
      const p0 = progress(viewRect(sec), 'pin');
      wordOn = p0 >= WORD_AT;
      if (word) textH(word, wordOn ? 'show' : 'initial');
      set.jump(p0);
    }
    else { lastClip = ''; set.redraw(); set(progress(viewRect(sec), 'pin')); }
  });
});
