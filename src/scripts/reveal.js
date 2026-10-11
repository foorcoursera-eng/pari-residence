/* ==========================================================================
   PARI Residence — появление элементов, перенос системы era-residence.com
   (их функции animateTextH / animateTextA / animateTextP / animateCtn /
   animateLine / animateSlide, параметры сняты из публичного скрипта ERA):
     h     заголовки по буквам: opacity 0→1, yPercent 50→0, rotateY 90→0,
           1.2 с, буквы через .05 с (вся волна ≤ 2,2 с — только у очень длинных фраз шаг меньше)
     a     каллиграфия по буквам: opacity 0→1, rotateX 90→0, x 10rem→0,
           ось — низ буквы, буквы через .1 с
     p     абзацы построчно из-под маски: yPercent 110→0, строки через .1 с
     ctn   блоки: opacity 0→1, y 3.333rem→0 (на телефоне 11.54rem)
     line  линии: clip-path сверху вниз
     slide фото: клип-полигон «косой шторкой» + картинка scale 1.5→1, xPercent 25→0
   Запуск — когда верх элемента касается низа экрана, один раз; задержка .3 с
   плюс .1 с на каждый следующий элемент в группе [data-reveal-w].

   Подготовка (разбивка на буквы и строки, исходные состояния) — не вся разом при
   старте, а по группам, когда группа подходит к экрану (IntersectionObserver с запасом
   в экран): нет длинной задачи в момент раскрытия загрузочного экрана, строки режутся
   по текущей ширине. Правило: то, что человек уже видит, не прячется. Если к моменту
   подготовки группа на экране, а загрузочный экран её не закрывает (переход внутри
   сессии, медленная сеть, прыжок по якорю), она остаётся как есть, без анимации.
   В горизонтальной ленте элементы въезжают в кадр сдвигом ленты: IntersectionObserver
   учитывает transform, поэтому отдельный покадровый замер ленты не нужен.
   Если скрипт не выполнился, ничего не спрятано: исходные состояния ставит только он.
   ========================================================================== */
import { animate, cubicBezier } from 'motion';
import { onFrame, wake, desktop } from './ticker.js';

const root = document.documentElement;
const MOTION = root.classList.contains('has-motion');
const DUR_L = 1.2, STEP = .1, DELAY = .3;
/* волна букв: шаг ERA (.05 с на букву заголовка, .1 — каллиграфии) без сжатия — слово раскрывается
   слева направо, как у ERA; потолок 2,2 с только для очень длинных фраз (09.10: было .6 с — заголовок
   вспыхивал почти разом, владелец: «у ERA заголовки плавно раскрываются, у нас нет») */
const WAVE = 2.2;
const OUT = [.25, 1, .5, 1];
const INOUT = [.75, 0, .25, 1];
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* загрузочный экран ещё закрывает страницу — можно ставить исходные состояния невидимо */
const veiled = () => !!document.querySelector('[data-preloader]') && !root.classList.contains('is-revealed') && !root.classList.contains('pre-skip');
/* шрифты страницы: строки режутся по реальной ширине слов; дольше 3 с не ждём */
const fontsReady = () => {
  const f = document.fonts;
  if (!f || !f.load) return Promise.resolve();
  const sample = root.lang === 'ru' ? 'Aa Жж' : 'Aa';                /* наборы знаков по unicode-range: кириллица — отдельным файлом */
  const all = Promise.all([f.load('500 1em "Cormorant Garamond"', sample), f.load('400 1em Inter', sample), f.load('600 1em Inter', sample)]).then(() => f.ready);
  return Promise.race([all, new Promise((r) => setTimeout(r, 3000))]).catch(() => {});
};
const FONTS = fontsReady();

/* ---------- разбиение текста ----------
   Буквы — отдельные inline-block, слова не рвутся. Текст для экранных дикторов —
   скрытой копией (aria-label на обычном блоке читается не везде), буквы от них спрятаны. */
function splitChars(el) {
  if (el._chars) return el._chars;
  const sr = document.createElement('span');
  sr.className = 'visually-hidden';
  sr.textContent = el.textContent.replace(/\s+/g, ' ').trim();
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/([ \t\n\r]+)/).forEach((part) => {
          if (!part) return;
          if (/^[ \t\n\r]+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span');
          w.className = 'split-word';
          w.setAttribute('aria-hidden', 'true');
          w.style.cssText = 'display:inline-block;white-space:nowrap';
          [...part].forEach((ch) => {
            const c = document.createElement('span');
            c.className = 'split-char';
            c.textContent = ch;
            c.style.display = 'inline-block';
            w.appendChild(c);
          });
          frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR' && !n.classList.contains('a1') && !n.classList.contains('a2')) {
        if (n.matches('sup')) { n.setAttribute('aria-hidden', 'true'); return; }
        walk(n);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') {
        n.setAttribute('aria-hidden', 'true');                     /* каллиграфия внутри заголовка есть в скрытой копии */
      }
    });
  };
  walk(el);
  el.prepend(sr);
  el._chars = $$('.split-char', el);
  return el._chars;
}

/* строки: слова в спанах → группировка по offsetTop → маска на каждую строку.
   После появления исходная разметка возвращается, чтобы текст переносился заново.
   Три прохода на всю группу (запись — чтение — запись): одна раскладка вместо одной на абзац.
   Неразрывные пробелы (U+00A0) остаются внутри слова: строка режется там же, где в тексте. */
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
function splitLinesBatch(els) {
  const jobs = els.map((el) => {
    const html = el.innerHTML;
    const words = el.textContent.trim().split(/[ \t\n\r]+/);
    el.innerHTML = words.map((w) => `<span class="split-word" style="display:inline-block">${esc(w)}</span>`).join(' ');
    return { el, html };
  });
  jobs.forEach((j) => {
    const rows = [];
    let top = null;
    $$('.split-word', j.el).forEach((s) => {
      const t = s.offsetTop;
      if (top === null || Math.abs(t - top) > 2) { rows.push([]); top = t; }
      rows[rows.length - 1].push(s.textContent);
    });
    j.rows = rows;
  });
  jobs.forEach((j) => {
    j.el.innerHTML = j.rows.map((r) => `<span class="split-line-mask" style="display:block;overflow:clip;padding-bottom:.08em;margin-bottom:-.08em"><span class="split-line" style="display:block">${esc(r.join(' '))}</span></span>`).join('');
    /* возвращает разметку только своя разбивка: абзац могли разбить заново (смена слайда во время появления) */
    const L = { lines: $$('.split-line', j.el), restore: () => { if (j.el._lines !== L) return; j.el.innerHTML = j.html; j.el._lines = null; } };
    j.el._lines = L;
  });
}

/* ---------- буквы и строки: лёгкий твин в общем кадре ----------
   Раньше буквы анимировались через WAAPI с rotateY / rotateX и перспективой: на время
   появления каждая буква становилась отдельным 3D-слоем видеокарты, и при прокрутке
   через заголовки кадр проседал в 2–3 раза. Теперь поворот задан его плоской проекцией
   (rotateY θ на экране — это scaleX cos θ, rotateX θ — scaleY cos θ; искажение перспективы
   1000px на букве — доли процента), а значения пишутся в общей фазе записи
   (scripts/ticker.js): без слоёв, одна перерисовка текста за кадр. Тайминг прежний:
   1.2 с на букву, ease-out (0.25, 1, 0.5, 1). */
const ease = cubicBezier(...OUT);
const easeIn = cubicBezier(.5, 0, .75, 0);                       /* ERA 'In' — уход заголовка */
const Q = Math.PI / 2;
const FX = {
  h(c, e) { c.style.opacity = e.toFixed(3); c.style.transform = `translateY(${(50 * (1 - e)).toFixed(2)}%) scaleX(${Math.cos(Q * (1 - e)).toFixed(4)})`; },
  a(c, e) { c.style.opacity = e.toFixed(3); c.style.transform = `translateX(${(10 * (1 - e)).toFixed(3)}rem) scaleY(${Math.cos(Q * (1 - e)).toFixed(4)})`; },
  p(l, e) { l.style.transform = `translateY(${(110 * (1 - e)).toFixed(2)}%)`; },
  /* уход заголовка (ERA animateTextH 'hide'): вверх и поворотом в другую сторону */
  hOut(c, e) { c.style.opacity = (1 - e).toFixed(3); c.style.transform = `translateY(${(-50 * e).toFixed(2)}%) scaleX(${Math.cos(Q * e).toFixed(4)})`; },
};
const tweens = new Set();
function tween(els, delay, step, apply, dur = DUR_L, ez = ease) {
  const tw = { els, apply, dur, ez, t0: performance.now() + delay * 1000, step: step * 1000, k: els.map(() => -1) };
  tw.done = new Promise((res) => { tw.res = res; });
  tweens.add(tw);
  wake();
  return tw;
}
onFrame('write', (now) => {
  if (!tweens.size) return;
  tweens.forEach((tw) => {
    let left = 0;
    tw.els.forEach((el, i) => {
      const k = Math.min(1, Math.max(0, (now - tw.t0 - i * tw.step) / (tw.dur * 1000)));
      if (k < 1) left++;
      if (k === tw.k[i]) return;                                   /* ждёт своей задержки или уже на месте */
      tw.k[i] = k;
      tw.apply(el, tw.ez(k));
    });
    if (!left) { tweens.delete(tw); tw.res(); }
  });
  if (tweens.size) wake();                                         /* пока буквы идут — следующий кадр нужен */
});
/* по окончании снимаем инлайн-стили: буквы снова обычный текст */
const clear = (list) => list.forEach((c) => { c.style.transform = ''; c.style.opacity = ''; });
const charStep = (n, step) => Math.min(step, WAVE / Math.max(1, n));

const run = {
  h(el, delay) {
    const chars = splitChars(el);
    if (el._tw) tweens.delete(el._tw);                             /* заголовок слайдера перезапущен */
    const tw = el._tw = tween(chars, delay, charStep(chars.length, STEP * .5), FX.h);
    tw.done.then(() => { if (el._tw === tw) clear(chars); });
    return tw.done;
  },
  a(el, delay) {
    const chars = splitChars(el);
    const tw = tween(chars, delay, charStep(chars.length, STEP), FX.a);
    tw.done.then(() => clear(chars));
    return tw.done;
  },
  p(el, delay) {
    if (!el._lines) return Promise.resolve();
    const { lines, restore } = el._lines;
    const tw = tween(lines, delay, STEP, FX.p);
    tw.done.then(restore);
    return tw.done;
  },
  ctn(el, delay) {
    const y = el._y || '3.333rem';
    const b = el._baseT || '';                                     /* свой transform элемента (центровка −50 %) сохраняем */
    const a = el._ctn = animate(el, { opacity: [0, 1], transform: [`${b} translateY(${y})`, `${b} translateY(0rem)`] }, { duration: DUR_L, delay, ease: OUT });
    /* после того как Motion допишет итог; блок успели показать заново (смена вкладки туда и обратно) — не трогаем */
    a.then(() => setTimeout(() => { if (el._ctn !== a) return; el.style.transform = ''; el.style.opacity = ''; }));
    return a;
  },
  line(el, delay) {
    const a = animate(el, { clipPath: ['inset(0% 0% 100% 0%)', 'inset(0% 0% 0% 0%)'] }, { duration: DUR_L, delay, ease: OUT });
    a.then(() => setTimeout(() => { el.style.clipPath = ''; }));
    return a;
  },
  /* сдвиг, потом масштаб — как xPercent + scale у GSAP: левый край картинки всё время у края шторки */
  slide(el, delay) {
    const inner = el.firstElementChild;
    animate(el, { clipPath: ['polygon(100% 0%, 100% 0%, 101% 100%, 125% 100%)', 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)'] }, { duration: DUR_L, delay, ease: INOUT })
      .then(() => setTimeout(() => { el.style.clipPath = ''; }));
    if (inner) animate(inner, { transform: ['translateX(25%) scale(1.5)', 'translateX(0%) scale(1)'] }, { duration: DUR_L, delay, ease: INOUT })
      .then(() => setTimeout(() => { inner.style.transform = ''; }));
  },
  flower(el, delay) {
    const a = animate(el, { opacity: [0, 1] }, { duration: DUR_L * 1.4, delay, ease: OUT });
    a.then(() => setTimeout(() => { el.style.opacity = ''; }));
    return a;
  },
};

/* исходные состояния: сначала все чтения (свой transform блоков), потом все записи */
function prepare(items) {
  const p = items.filter((it) => it.type === 'p');
  if (p.length) splitLinesBatch(p.map((it) => it.el));
  const ctn = items.filter((it) => it.type === 'ctn');
  const y = desktop() ? '3.333rem' : '11.54rem';
  ctn.forEach((it) => { const t = getComputedStyle(it.el).transform; it.el._baseT = t && t !== 'none' ? t : ''; it.el._y = y; });
  items.forEach(({ el, type }) => {
    if (type === 'h') splitChars(el).forEach((c) => FX.h(c, 0));
    else if (type === 'a') splitChars(el).forEach((c) => { c.style.transformOrigin = 'center bottom'; FX.a(c, 0); });
    else if (type === 'p') { if (el._lines) el._lines.lines.forEach((l) => { l.style.transform = 'translateY(110%)'; }); }
    else if (type === 'ctn') { el.style.opacity = '0'; el.style.transform = `${el._baseT} translateY(${el._y})`; }
    else if (type === 'line') el.style.clipPath = 'inset(0% 0% 100% 0%)';
    else if (type === 'slide') { el.style.clipPath = 'polygon(100% 0%, 100% 0%, 101% 100%, 125% 100%)'; if (el.firstElementChild) el.firstElementChild.style.transform = 'translateX(25%) scale(1.5)'; }
    else if (type === 'flower') el.style.opacity = '0';
  });
}

/* ---------- разметка сцен: какой элемент как появляется ---------- */
const SKIP = '[data-hero], [data-dialog], [data-no-reveal]';
const TEXT_SKIP = '.btn-circle, .pag, .nav-item, .pill, [data-tab], label, .split-char, .fsel, [role="listbox"], .mnav, .acard, .abenefit';
const RULES = [
  ['slide', '.reasons-card, .types_card, .concept-terrace, .concept-relief, .space_garden, .space_terrace, .space_slides'],
  ['line', '.reasons-line, .team_line, .amen_line'],
  ['flower', '[data-flower]'],
  ['ctn', '.btn-circle, .pill, .pag, .reasons-symbol, .concept-symbol, .footer_symbol, .reasons-arc, .concept-path_map, .apt-sim .acard, .contact_col, .contact_social, .contact_map'],
  ['h', '.h1, .h2, .h3, .h4, .h5, .h6, .c1'],                     /* c1 (разрядка) — по буквам, как у ERA (cta-s: h3.c1 data-scroll-reveal="h") */
  ['a', '.a1, .a2'],
  ['p', '.p1, .l1'],
];

function tag() {
  const scopes = $$('main > section, main > footer').filter((s) => !s.matches(SKIP));
  const items = [];
  const seen = new Set();
  const inside = [];
  scopes.forEach((scope) => {
    RULES.forEach(([type, sel]) => {
      $$(sel, scope).forEach((el) => {
        if (seen.has(el) || el.closest(SKIP)) return;
        if ((type === 'h' || type === 'p' || type === 'a') && el.closest(TEXT_SKIP)) return;
        if (type === 'p' && [...el.children].some((c) => c.tagName !== 'BR')) return;   /* только простой текст */
        if (type === 'h' && el.closest('.a1, .a2')) return;
        if (inside.some((s) => s.contains(el))) return;             /* внутри кнопки, пагинации, карты пути — они появляются целиком */
        seen.add(el);
        if (type === 'ctn' && el.matches('.btn-circle, .pag, .pill, .concept-path_map')) inside.push(el);
        items.push({ el, type });
      });
    });
  });
  return items;
}

/* ---------- текст слайда или вкладки при смене (scripts/switch.js) ----------
   Как у ERA после смены кадра (animateTextH / animateTextP / animateCtn): заголовки — по буквам,
   абзацы — строками из-под маски, подписи — снизу с проявлением на .4 с позже. Исходные
   состояния ставятся сразу, пока блок ещё не показан; движение — через delay секунд. */
const H_SEL = '.h1, .h2, .h3, .h4, .h5, .h6';
export function showText(box, delay = 0) {
  if (!MOTION) return;
  const own = (sel) => (box.matches(sel) ? [box] : $$(sel, box));
  const hs = own(H_SEL).filter((el) => !el.closest('.a1, .a2'));
  const ps = own('.p1');
  ps.forEach((p) => { if (p._lines) p._lines.restore(); });       /* абзац ещё в строках от прошлого появления */
  const simple = ps.filter((p) => ![...p.children].some((c) => c.tagName !== 'BR'));
  const cs = own('.l1, .l2').filter((el) => !hs.some((h) => h.contains(el)));
  if (simple.length) splitLinesBatch(simple);
  simple.forEach((p) => p._lines.lines.forEach((l) => FX.p(l, 0)));
  hs.forEach((h) => { if (h._tw) tweens.delete(h._tw); splitChars(h).forEach((c) => FX.h(c, 0)); });
  const y = desktop() ? '3.333rem' : '11.54rem';
  cs.forEach((c) => { c._baseT = ''; c._y = y; c.style.opacity = '0'; c.style.transform = `translateY(${y})`; });
  hs.forEach((h, i) => run.h(h, delay + i * STEP));
  simple.forEach((p, i) => run.p(p, delay + i * STEP));
  cs.forEach((c, i) => run.ctn(c, delay + .4 + i * STEP));
}

/* Заголовок, которым управляет сцена (как ERA animateTextH с data-text="h"): 'initial' — буквы спрятаны,
   'reveal' — появляются по буквам (1,2 с, шаг .05 с), 'hide' — уходят вверх (.4 с, шаг .025 с, кривая In),
   'show' — сразу на месте. Нужен «Архитектуре»: слово проявляется, когда рендер раскрыт целиком (scripts/archi.js) */
export function textH(el, dir) {
  if (!MOTION || !el) return;
  const chars = splitChars(el);
  if (el._tw) { tweens.delete(el._tw); el._tw = null; }
  if (dir === 'initial') chars.forEach((c) => FX.h(c, 0));
  else if (dir === 'show') clear(chars);
  else if (dir === 'reveal') run.h(el, 0);
  else if (dir === 'hide') el._tw = tween(chars, 0, .025, FX.hOut, .4, easeIn);
}

/* Блок текста, которым управляет сцена (как подвал у ERA: data-text h / p / ctn, initialFlow):
   'initial' — всё спрятано; 'reveal' — заголовки по буквам, строки из-под маски (1,2 с, шаг .1), блоки
   [data-scene-ctn] снизу с проявлением; 'hide' — быстрый уход (.4 с, кривая In): буквы и строки вверх,
   блоки гаснут. Повторяется сколько угодно раз — туда и обратно по прокрутке */
export function sceneText(box, dir, delay = 0) {
  if (!MOTION || !box) return;
  if (!box._scene) {
    const hs = $$(H_SEL, box).filter((el) => !el.closest('.a1, .a2'));
    const ps = $$('.p1, .l1, .l2', box).filter((el) => !hs.some((h) => h.contains(el)) && ![...el.children].some((c) => c.tagName !== 'BR'));
    box._scene = { hs, ps, cs: $$('[data-scene-ctn]', box) };
  }
  const { hs, ps, cs } = box._scene;
  const lines = (pp) => { if (!pp._lines) splitLinesBatch([pp]); return pp._lines.lines; };
  const y = desktop() ? '3.333rem' : '11.54rem';
  if (dir === 'initial') {
    hs.forEach((h) => textH(h, 'initial'));
    ps.forEach((pp) => { if (pp._tw) tweens.delete(pp._tw); lines(pp).forEach((l) => FX.p(l, 0)); });
    cs.forEach((c) => { if (c._ctn) c._ctn.cancel(); c.style.opacity = '0'; c.style.transform = `translateY(${y})`; });
  } else if (dir === 'reveal') {
    hs.forEach((h, i) => { if (h._tw) tweens.delete(h._tw); splitChars(h).forEach((c) => FX.h(c, 0)); run.h(h, delay + i * STEP); });
    ps.forEach((pp, i) => {
      if (pp._tw) tweens.delete(pp._tw);
      const ls = lines(pp); ls.forEach((l) => FX.p(l, 0));
      const tw = pp._tw = tween(ls, delay + i * STEP * .5, STEP, FX.p);
      tw.done.then(() => { if (pp._tw === tw && pp._lines) pp._lines.restore(); });
    });
    cs.forEach((c, i) => { c._baseT = ''; c._y = y; run.ctn(c, delay + i * STEP); });
  } else if (dir === 'hide') {
    hs.forEach((h) => textH(h, 'hide'));
    ps.forEach((pp) => {
      if (pp._tw) tweens.delete(pp._tw);
      pp._tw = tween(lines(pp), 0, STEP * .5, (l, e) => { l.style.transform = `translateY(${(-110 * e).toFixed(2)}%)`; }, .4, easeIn);
    });
    cs.forEach((c) => { if (c._ctn) c._ctn.cancel(); c._ctn = animate(c, { opacity: 0 }, { duration: .4, ease: [.5, 0, .75, 0] }); });
  }
}

/* ---------- группы: подготовка на подходе, запуск при входе в кадр ---------- */
const inView = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth; };
const HIDDEN = '[data-slide-text]:not(.is-active), [data-tab-text]:not(.is-active)';
const groups = [];

function playGroup(g) {
  if (g.state !== 'ready') return;
  g.state = 'played';
  /* первый экран под загрузочным экраном — ждём раскрытия, иначе анимация пройдёт за ним */
  Promise.resolve(window.__pariLoader).then(() => {
    let k = 0;
    const lag = window.__pariReveal && performance.now() - window.__pariReveal < 300 ? .25 : 0;
    g.items.forEach((it) => {
      /* неактивные заголовки слайдера ждут своего слайда */
      if (it.el.hasAttribute('data-slide-title') && !it.el.classList.contains('is-active')) return;
      /* тексты скрытых слайдов и вкладок появляются сразу и не отодвигают кнопки на секунды */
      if (it.el.closest(HIDDEN)) { run[it.type](it.el, 0); return; }
      run[it.type](it.el, lag + DELAY + k++ * STEP);
    });
  });
}

function prepGroup(g) {
  if (g.state !== 'idle') return;
  g.state = 'waiting';
  FONTS.then(() => {
    if (!veiled() && inView(g.trigger)) {                          /* уже на виду — не прячем */
      g.state = 'static';
      return;
    }
    prepare(g.items);
    g.state = 'ready';
    if (g.visible) playGroup(g);
  });
}

function start() {
  const map = new Map();
  tag().forEach((it) => {
    const key = it.el.closest('[data-reveal-w]') || it.el;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(it);
  });
  map.forEach((items, trigger) => {
    items.sort((x, y) => (x.el.compareDocumentPosition(y.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    groups.push({ trigger, items, state: 'idle', visible: false });
  });
  const byEl = new Map(groups.map((g) => [g.trigger, g]));
  /* подготовка — за экран до появления (снизу и справа — лента едет справа налево) */
  const prepIO = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    prepIO.unobserve(e.target);
    prepGroup(byEl.get(e.target));
  }), { rootMargin: '0px 100% 100% 0px' });
  /* запуск — когда верх (или левый край в ленте) касается края экрана */
  const playIO = new IntersectionObserver((es) => es.forEach((e) => {
    const g = byEl.get(e.target);
    g.visible = e.isIntersecting;
    if (!e.isIntersecting) return;
    if (g.state === 'idle') prepGroup(g);
    if (g.state === 'ready') { playIO.unobserve(e.target); playGroup(g); }
    else if (g.state === 'played' || g.state === 'static') playIO.unobserve(e.target);
  }), { threshold: 0 });
  groups.forEach((g) => { prepIO.observe(g.trigger); playIO.observe(g.trigger); });

  /* 11.10, владелец: «смотри, чтобы сайт вообще не лагал». Подготовка заранее — в простое: по одной группе,
     ближайшие ниже экрана первыми и только когда страница не прокручивается. Раньше вся подготовка шла по
     prepIO прямо во время прокрутки: разбивка на буквы и строки с замером строк — задачи 30–50 мс на телефоне,
     рывок под пальцем. prepIO остаётся запасным путём (прыжок по якорю, быстрый пролёт). */
  const ric = window.requestIdleCallback || ((fn) => setTimeout(() => fn({ timeRemaining: () => 10 }), 120));
  let scrolledAt = 0;
  window.addEventListener('scroll', () => { scrolledAt = performance.now(); }, { passive: true });
  const nextIdle = () => {
    let best = null, bestD = Infinity;
    const y = window.innerHeight;
    groups.forEach((g) => {
      if (g.state !== 'idle') return;
      const t = g.trigger.getBoundingClientRect().top;
      const d = t >= 0 ? t - y : 1e6 - t;                          /* ниже экрана — по близости; выше — в конце */
      if (d < bestD) { bestD = d; best = g; }
    });
    return best;
  };
  const idle = (dl) => {
    if (performance.now() - scrolledAt < 450 || dl.timeRemaining() < 8) { ric(idle); return; }
    const g = nextIdle();
    if (!g) return;
    prepGroup(g);
    ric(idle);
  };
  Promise.resolve(window.__pariLoader).then(() => FONTS).then(() => setTimeout(() => ric(idle), 1200));

  /* ширина изменилась до появления (поворот телефона, окно): строки подготовленных абзацев режутся заново */
  let w = window.innerWidth, tm = 0;
  window.addEventListener('resize', () => {
    clearTimeout(tm);
    tm = setTimeout(() => {
      if (window.innerWidth === w) return;
      w = window.innerWidth;
      groups.forEach((g) => {
        if (g.state !== 'ready') return;
        const p = g.items.filter((it) => it.type === 'p' && it.el._lines);
        if (!p.length) return;
        p.forEach((it) => it.el._lines.restore());
        splitLinesBatch(p.map((it) => it.el));
        p.forEach((it) => it.el._lines.lines.forEach((l) => { l.style.transform = 'translateY(110%)'; }));
      });
    }, 150);
  });
}

if (MOTION) start();
