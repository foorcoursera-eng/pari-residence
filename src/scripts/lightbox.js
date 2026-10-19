/* ==========================================================================
   PARI Residence — просмотр изображений крупно (components/Lightbox.astro), как lightbox у ERA
   (initLightbox + initImageZoom). Картинки — элементы [data-lbx-src] по порядку на странице:
   адрес крупной картинки или "floor" — копия плана этажа вместе с подсветкой квартиры.
   Открытие: фон проявляется (.8 с, Out), картинка вырастает из .5 (ERA). Листание: старая уходит вбок
   на 125 % (.4 с, In), новая приходит с другой стороны (.8 с, Out). Увеличение и сдвиг — в общем кадре
   (scripts/ticker.js), без своих requestAnimationFrame: цель задаёт мышь или пальцы, картинка догоняет плавно.
   20.10.2026, владелец: «что можно ещё подобрать от era-residence».
   ========================================================================== */
import { onFrame, hold, release } from './ticker.js';

const dlg = document.querySelector('[data-lbx]');
const sources = [...document.querySelectorAll('[data-lbx-src]')];
if (dlg && sources.length) {
  const root = document.documentElement;
  const MOTION = root.classList.contains('has-motion');
  const OUT = 'cubic-bezier(.25,1,.5,1)', IN = 'cubic-bezier(.5,0,.75,0)';
  const D = (ms) => (MOTION ? ms : 0);
  const stage = dlg.querySelector('[data-lbx-stage]');
  const pag = dlg.querySelector('[data-lbx-pag]');
  const elI = dlg.querySelector('[data-lbx-i]'), elN = dlg.querySelector('[data-lbx-n]'), fillEl = dlg.querySelector('[data-lbx-fill]');
  const label = dlg.dataset.zoomLabel || '';
  const ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.6"/><path d="M10.4 10.4 14 14M7 5v4M5 7h4"/></svg>';

  let list = [], cur = 0, box = null, opener = null, open = false;
  /* масштаб и сдвиг: текущие (s, x, y) и цель (S, X, Y); пальцы ставят сразу, мышь и отпускание — плавно */
  let s = 1, x = 0, y = 0, S = 1, X = 0, Y = 0, follow = false, mouse = null;

  const visible = (el) => !!(el.offsetWidth || el.offsetHeight) && !el.closest('[hidden]');
  const pad2 = (n) => String(n).padStart(2, '0');

  /* узел для сцены: картинка (чертёж — на белом) или копия плана этажа с подсветкой */
  const build = (el) => {
    const b = document.createElement('div');
    b.className = 'lbx_item';
    let w, h;
    if (el.dataset.lbxSrc === 'floor') {
      const img = el.querySelector('img'), svg = el.querySelector('svg');
      const im = new Image(); im.src = img.currentSrc || img.src; im.alt = img.alt || '';
      b.classList.add('is-sheet');
      b.append(im);
      if (svg) b.append(svg.cloneNode(true));
      w = img.naturalWidth || el.clientWidth; h = img.naturalHeight || el.clientHeight;
    } else {
      const im = new Image(); im.decoding = 'async'; im.alt = el.getAttribute('alt') || '';
      im.src = el.dataset.lbxSrc;
      if (el.closest('.apt_plan')) b.classList.add('is-sheet');
      b.append(im);
      w = el.naturalWidth || +el.getAttribute('width') || el.clientWidth; h = el.naturalHeight || +el.getAttribute('height') || el.clientHeight;
    }
    b._ar = w && h ? w / h : 1.5;
    return b;
  };
  const fit = (b) => {
    const r = stage.getBoundingClientRect();
    let bw = r.width, bh = bw / b._ar;
    if (bh > r.height) { bh = r.height; bw = bh * b._ar; }
    b.style.width = `${bw}px`; b.style.height = `${bh}px`;
    b._w = bw; b._h = bh;
  };
  const counter = () => {
    elI.textContent = pad2(cur + 1); elN.textContent = pad2(list.length);
    fillEl.style.transform = `scaleX(${(cur + 1) / list.length})`;
    pag.classList.toggle('is-one', list.length < 2);
  };
  const reset = (now) => { S = 1; X = 0; Y = 0; if (now) { s = 1; x = 0; y = 0; } dlg.classList.remove('is-zoom'); mouse = null; };
  /* пределы сдвига: увеличенная картинка может выходить за экран ровно настолько, насколько больше него */
  const clamp = () => {
    if (!box) return;
    const mx = Math.max(0, (box._w * S - innerWidth) / 2 + 24), my = Math.max(0, (box._h * S - innerHeight) / 2 + 24);
    X = Math.max(-mx, Math.min(mx, X)); Y = Math.max(-my, Math.min(my, Y));
  };
  const show = (b) => { stage.replaceChildren(b); box = b; fit(b); };

  /* открыть: список — видимые картинки страницы на этот момент (план этажа меняется вместе с квартирой) */
  const openAt = (el, from) => {
    list = sources.filter(visible);
    cur = Math.max(0, list.indexOf(el));
    opener = from || el;
    reset(true);
    if (!dlg.open) dlg.showModal();
    open = true;
    root.classList.add('is-lbx-open');
    if (window.__lenis) window.__lenis.stop();
    show(build(list[cur]));
    counter();
    hold('lbx');
    dlg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: D(800), easing: OUT });
    box.animate([{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: 'scale(1)' }], { duration: D(800), easing: OUT });
    dlg.querySelector('[data-lbx-close]').focus({ preventScroll: true });
  };
  const close = () => {
    if (!open) return;
    open = false;
    const a = dlg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: D(400), easing: IN, fill: 'forwards' });
    a.onfinish = () => {
      a.cancel(); dlg.close(); stage.replaceChildren(); box = null;
      root.classList.remove('is-lbx-open');
      if (window.__lenis) window.__lenis.start();
      release('lbx');
      if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    };
  };
  /* листание: старая — вбок за край (In), новая — с другой стороны (Out) */
  let sliding = false;
  const slide = (dir) => {
    if (sliding || list.length < 2) return;
    sliding = true;
    const old = box;
    reset(true);
    old.style.transform = '';
    const out = old.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${dir > 0 ? -125 : 125}%)` }], { duration: D(400), easing: IN, fill: 'forwards' });
    out.onfinish = () => {
      cur = (cur + dir + list.length) % list.length;
      show(build(list[cur]));
      counter();
      box.animate([{ transform: `translateX(${dir > 0 ? 125 : -125}%)` }, { transform: 'translateX(0)' }], { duration: D(800), easing: OUT });
      sliding = false;
    };
  };

  /* кадр: картинка догоняет цель (мышь и отпускание — плавно, пальцы — сразу) */
  onFrame('write', (now, dt) => {
    if (!open || !box) return;
    const k = follow ? 1 : 1 - Math.pow(.84, dt * 60);
    if (mouse && S > 1) {
      const mx = Math.max(0, (box._w * S - innerWidth) / 2 + 24), my = Math.max(0, (box._h * S - innerHeight) / 2 + 24);
      X = mx * (1 - 2 * mouse.x / innerWidth); Y = my * (1 - 2 * mouse.y / innerHeight);
    }
    s += (S - s) * k; x += (X - x) * k; y += (Y - y) * k;
    if (Math.abs(S - s) < .001) s = S;
    box.style.transform = s === 1 && Math.abs(x) < .1 && Math.abs(y) < .1 ? '' : `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${s.toFixed(4)})`;
  });

  /* мышь: щелчок — увеличить во всю ширину (не меньше ×2) / вернуть; картинка едет за мышью */
  const zoomTo = (sc, px, py) => {
    S = sc;
    if (sc === 1) { reset(); return; }
    dlg.classList.add('is-zoom');
    if (px != null && box) {                                  /* точка под пальцем / мышью остаётся на месте */
      const r = stage.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const qx = (px - cx - x) / s, qy = (py - cy - y) / s;
      X = px - cx - sc * qx; Y = py - cy - sc * qy;
      clamp();
    }
  };
  stage.addEventListener('click', (e) => {
    if (!box || e.pointerType === 'touch' || touchUsed) return;
    if (!box.contains(e.target) && S === 1) { close(); return; }   /* щелчок мимо картинки — закрыть */
    if (S > 1) { reset(); return; }
    mouse = { x: e.clientX, y: e.clientY };
    S = Math.max(2, Math.min(3.2, (innerWidth * .96) / box._w));
    dlg.classList.add('is-zoom');
  });
  dlg.addEventListener('mousemove', (e) => { if (S > 1 && mouse) mouse = { x: e.clientX, y: e.clientY }; });

  /* пальцы: два — масштаб вокруг середины, один — сдвиг увеличенной или смахивание, двойное касание — ×2,5 / обратно */
  const pts = new Map();
  let g = null, lastTap = 0, lastTapX = 0, lastTapY = 0, touchUsed = false;
  stage.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch' || !box) return;
    touchUsed = true;
    stage.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    follow = true;
    const r = stage.getBoundingClientRect();
    const C = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      g = { kind: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, s0: S, q: { x: (mid.x - C.x - X) / S, y: (mid.y - C.y - Y) / S }, C };
      dlg.classList.add('is-zoom');
    } else if (pts.size === 1) {
      g = { kind: S > 1 ? 'pan' : 'swipe', x0: e.clientX, y0: e.clientY, X0: X, Y0: Y, t0: performance.now() };
    }
  });
  stage.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId) || !g) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (g.kind === 'pinch' && pts.size === 2) {
      const [a, b] = [...pts.values()];
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      S = Math.max(1, Math.min(4, g.s0 * Math.hypot(a.x - b.x, a.y - b.y) / g.d0));
      X = mid.x - g.C.x - S * g.q.x; Y = mid.y - g.C.y - S * g.q.y;
    } else if (g.kind === 'pan') {
      X = g.X0 + e.clientX - g.x0; Y = g.Y0 + e.clientY - g.y0;
    } else if (g.kind === 'swipe') {
      X = (e.clientX - g.x0) * .6;                                   /* картинка тянется за пальцем */
    }
  });
  const up = (e) => {
    if (!pts.has(e.pointerId)) return;
    const p = pts.get(e.pointerId);
    pts.delete(e.pointerId);
    follow = false;
    const now = performance.now();
    if (g && g.kind === 'swipe') {
      const dx = p.x - g.x0, dy = p.y - g.y0;
      X = 0;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.2) { g = null; slide(dx < 0 ? 1 : -1); return; }
      if (Math.abs(dy) > 90 && Math.abs(dy) > Math.abs(dx) * 1.5) { g = null; close(); return; }   /* смахнуть вниз/вверх — закрыть */
      const tap = Math.abs(dx) < 10 && Math.abs(dy) < 10 && now - g.t0 < 300;
      if (tap && now - lastTap < 320 && Math.hypot(p.x - lastTapX, p.y - lastTapY) < 40) { lastTap = 0; zoomTo(2.5, p.x, p.y); g = null; return; }
      if (tap) { lastTap = now; lastTapX = p.x; lastTapY = p.y; }
    } else if (g && g.kind === 'pan') {
      const tap = Math.hypot(p.x - g.x0, p.y - g.y0) < 10 && now - g.t0 < 300;
      if (tap && now - lastTap < 320) { lastTap = 0; zoomTo(1); g = null; return; }
      if (tap) { lastTap = now; lastTapX = p.x; lastTapY = p.y; }
    }
    if (pts.size === 1) {                                            /* второй палец отпущен — продолжаем сдвигом */
      const [q] = [...pts.values()];
      g = { kind: S > 1.02 ? 'pan' : 'swipe', x0: q.x, y0: q.y, X0: X, Y0: Y, t0: now };
      follow = true;
      return;
    }
    g = null;
    if (S < 1.03) reset(); else clamp();
  };
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);

  /* кнопки, клавиатура, Esc (сначала — вернуть увеличение) */
  dlg.querySelector('[data-lbx-close]').addEventListener('click', close);
  dlg.querySelector('[data-lbx-prev]').addEventListener('click', () => slide(-1));
  dlg.querySelector('[data-lbx-next]').addEventListener('click', () => slide(1));
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); if (S > 1) reset(); else close(); });
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); slide(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); slide(-1); }
  });
  window.addEventListener('resize', () => { if (open && box) { fit(box); clamp(); } });

  /* на странице: щелчок по картинке и кнопка «открыть крупно» в углу (для клавиатуры и телефона) */
  sources.forEach((el) => {
    const host = el.closest('figure, .apt_img') || el.parentElement;
    host.classList.add('lbx-host');
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'lbx-open'; b.setAttribute('aria-label', label); b.innerHTML = ICON;
    b.addEventListener('click', (e) => { e.stopPropagation(); openAt(el, b); });
    host.appendChild(b);
    el.addEventListener('click', (e) => {
      if (e.target.closest && e.target.closest('[data-go]')) return;   /* квартира той же планировки на плане этажа — переход */
      openAt(el, el);
    });
  });
}
