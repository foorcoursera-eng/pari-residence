/* ==========================================================================
   PARI Residence — движение. Стек по документу «Этап 1»: Lenis + Motion (MIT).
   Параметры сняты с референса era-residence.com:
   short .4 / medium .8 / long 1.2 с; stagger .1, символы заголовка .05;
   ease-out (0.25,1,0.5,1), in-out (0.76,0,0.24,1); Lenis duration 1.2,
   touchMultiplier 2; hero: контент уходит вверх, фон сдвигается на «хвост»
   картинки, затем масштаб до 2 в точку 50 % 75 %; рамка медальона вращается
   при прокрутке (30°/с + скорость) и в покое возвращается к знаку; магнит с упругим возвратом.
   Загрузочный экран и его раскрытие — components/Preloader.astro (встроенный скрипт):
   здесь только появление первого экрана, когда экран начинает раскрываться.
   ========================================================================== */
import { animate, cubicBezier } from 'motion';
import Lenis from 'lenis';
import { onFrame, progress, wake, desktop, layoutVersion } from './ticker.js';

const root = document.documentElement;
const MOTION = root.classList.contains('has-motion');
const FINE = matchMedia('(pointer: fine)').matches && matchMedia('(hover: hover)').matches;

const DUR = { s: .4, m: .8, l: 1.2 };
const EASE_OUT = [.25, 1, .5, 1];
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

/* ---------- Lenis ---------- */
let scrollVelocity = 0;
let scrollDir = 1; /* направление последней прокрутки: вниз = +1 (по часовой), вверх = −1 */
/* 11.10: Lenis — только для мыши и тачпада. На сенсорном экране страницу ведёт палец (Lenis без syncTouch её
   не сглаживает), а на каждое событие прокрутки Lenis читал её положение и заставлял браузер раскладывать
   страницу заново (телефон, процессор ×4: ~0,8 с за прокрутку главной). Блокировка прокрутки под меню и окном
   записи — в CSS (html.is-menu-open, :has(.mdlg[open])); скорость для медальона — из шага прокрутки за кадр. */
if (MOTION && !FINE) {
  let prevY = window.scrollY;
  onFrame('scroll', () => {
    const y = window.scrollY;
    scrollVelocity = y - prevY;                                         /* как velocity Lenis: путь за кадр */
    if (Math.abs(scrollVelocity) > .05) scrollDir = scrollVelocity > 0 ? 1 : -1;
    prevY = y;
  });
}
if (MOTION && FINE) {
  const lenis = new Lenis({ duration: 1.2, smoothWheel: true, wheelMultiplier: 2, touchMultiplier: 2 }); /* у ERA один щелчок колеса = 2× путь */
  lenis.on('scroll', (e) => {
    scrollVelocity = e.velocity;
    if (Math.abs(e.velocity) > .05) scrollDir = e.velocity > 0 ? 1 : -1;
  });
  /* общий кадр: сначала прокрутка, потом замеры и записи; пока Lenis доводит прокрутку — кадры идут.
     Часы Lenis — свои, из шагов кадра (dt ≤ .05 с): в покое цикл спит, и по времени страницы
     первый щелчок колеса после паузы получал «прошедшие» секунды разом — доводка 1,2 с
     заканчивалась в первом же кадре, страница прыгала на весь шаг. */
  let clock = 1000;                                                      /* не ноль: 0 Lenis считает «времени ещё не было» */
  onFrame('scroll', (t, dt) => { clock += dt * 1000; lenis.raf(clock); if (lenis.isScrolling) wake(); });
  window.__lenis = lenis;                                     /* меню, окно записи и каталог останавливают и двигают прокрутку */

  /* «защёлкивание» секций со слайдерами (ERA initSnapSections, 09.10): на ПК прокрутка затихла (40 мс без событий) —
     если секция [data-snap] видна больше чем наполовину, она доводится ровно на экран за 1,2 с (кривая ERA Ease).
     Секцию выше экрана не трогаем: иначе её низ было бы не дочитать */
  const snaps = [...document.querySelectorAll('[data-snap]')];
  const snapEase = cubicBezier(.25, .1, .25, 1);
  let snapT = 0;
  if (snaps.length) lenis.on('scroll', () => {
    clearTimeout(snapT);
    snapT = setTimeout(() => {
      if (!desktop() || lenis.isStopped) return;
      const vh = window.innerHeight;
      let best = null, bestR = .5;
      snaps.forEach((s) => {
        const r = s.getBoundingClientRect();
        if (r.height > vh * 1.1) return;
        const ratio = (Math.min(r.bottom, vh) - Math.max(r.top, 0)) / Math.min(r.height, vh);
        if (ratio > bestR) { bestR = ratio; best = s; }
      });
      if (best && Math.abs(best.getBoundingClientRect().top) > 1) lenis.scrollTo(best, { duration: DUR.l, easing: snapEase });
    }, 40);
  });
}

/* ---------- элементы ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const hero = $('[data-hero]');
const heroS = $('[data-hero-s]');
const heroW = $('[data-hero-w]');
const heroBg = $('[data-hero-bg]');
const heroImg = $('[data-hero-img]');
const scrollArea = $('[data-hero-scroll]');
const h1Wrap = $('[data-hero-h1]');
const h1Chars = $$('[data-hero-h1] .split-char');
const a2 = $('[data-hero-a2] .a2 span');
const res = $('[data-hero-res]');                            /* RESIDENCE под знаком */
const lines = $$('[data-hero-line] .line');
const btnCircle = $('[data-btn-circle]');
const headerLogo = $('[data-header-logo]');
const headerNav = $('[data-header-nav]');
const ring = $('[data-logo-ring]');

/* ---------- интро первого экрана (как animateTextH / animateTextA / animateTextP референса) ----------
   Играет, только если загрузочный экран ещё закрывает страницу: тогда исходные состояния
   (буквы спрятаны) ставятся невидимо. Если модуль пришёл позже раскрытия (медленная сеть)
   или экрана в этой сессии не было — первый экран остаётся как есть, без мигания. */
const INTRO = MOTION && !!hero && !!$('[data-preloader]') && !root.classList.contains('is-revealed') && !root.classList.contains('pre-skip');
if (INTRO) {
  if (h1Wrap) h1Wrap.style.perspective = '1000px';
  h1Chars.forEach((c) => { c.style.opacity = '0'; c.style.transform = 'translateY(50%) rotateY(90deg)'; });
  if (a2) { a2.style.opacity = '0'; a2.style.transform = 'translateX(10rem) rotateX(90deg)'; }
  if (res) res.style.transform = 'translateY(110%)';
  lines.forEach((l) => { l.style.transform = 'translateY(110%)'; });
  [btnCircle, headerLogo, headerNav].forEach((el) => { if (el) el.style.opacity = '0'; });
}

function heroIntro() {
  /* после появления снимаем с букв transform и перспективу: иначе каждая буква остаётся
     отдельным 3D-слоем и браузер пересобирает сотни слоёв на каждом кадре прокрутки */
  animate(h1Chars, { opacity: [0, 1], transform: ['translateY(50%) rotateY(90deg)', 'translateY(0%) rotateY(0deg)'] },
    { duration: DUR.l, delay: (i) => .15 + i * .05, ease: EASE_OUT })
    .then(() => setTimeout(() => { h1Chars.forEach((c) => { c.style.transform = ''; c.style.opacity = ''; c.style.willChange = 'auto'; }); if (h1Wrap) h1Wrap.style.perspective = ''; }));
  /* RESIDENCE выезжает из-под маски (как строки ERA), когда буквы знака почти встали; за ней — каллиграфия */
  if (res) animate(res, { transform: ['translateY(110%)', 'translateY(0%)'] }, { duration: DUR.l, delay: .45, ease: EASE_OUT })
    .then(() => setTimeout(() => { res.style.transform = ''; res.style.willChange = 'auto'; }));
  if (a2) animate(a2, { opacity: [0, 1], transform: ['translateX(10rem) rotateX(90deg)', 'translateX(0rem) rotateX(0deg)'] },
    { duration: DUR.l, delay: .6, ease: EASE_OUT }).then(() => setTimeout(() => { a2.style.transform = ''; a2.style.opacity = ''; a2.style.willChange = 'auto'; }));
  if (lines.length) animate(lines, { transform: ['translateY(110%)', 'translateY(0%)'] },
    { duration: DUR.l, delay: (i) => .65 + i * .1, ease: EASE_OUT }).then(() => setTimeout(() => lines.forEach((l) => { l.style.transform = ''; l.style.willChange = 'auto'; })));
  [headerLogo, headerNav, btnCircle].forEach((el, i) => {
    if (el) animate(el, { opacity: [0, 1] }, { duration: DUR.m, delay: .75 + i * .1, ease: EASE_OUT }).then(() => { el.style.opacity = ''; });
  });
}
/* раскрытие окном рамки длится 1 с: буквы начинают появляться, когда окно открыло треть экрана */
if (INTRO) Promise.resolve(window.__pariLoader).then(() => setTimeout(heroIntro, 250));

/* ---------- скролл первого экрана ----------
   Замер и запись в одном кадре с Lenis: фон и текст не отстают от прокрутки.
   Положение области прокрутки и высоты не меряются каждый кадр: они меняются только
   с размером окна и загрузкой картинки, в кадре остаётся арифметика от scrollY. */
if (MOTION && scrollArea && heroBg && heroS) {
  let geo = null, p = -1, sS = '', sB = '', lastY = NaN;
  const measure = () => {
    geo = {
      top: scrollArea.getBoundingClientRect().top + window.scrollY,
      h: scrollArea.offsetHeight,
      vh: (heroW && heroW.offsetHeight) || window.innerHeight,  /* высота липкого экрана (100svh): не прыгает от адресной строки iOS */
      bgH: heroBg.offsetHeight,
    };
    lastY = NaN;
  };
  window.addEventListener('resize', () => { geo = null; });
  if ('ResizeObserver' in window) new ResizeObserver(() => { geo = null; wake(); }).observe(heroBg);
  onFrame('read', () => {
    if (!geo) measure();
    const y = window.scrollY;
    if (y === lastY) return;
    lastY = y;
    const top = geo.top - y;
    p = top + geo.h < -geo.vh ? 1 : progress({ top, height: geo.h }, 'pin', geo.vh);   /* ушли далеко вниз — кадр стоит в конце */
  });
  onFrame('write', () => {
    if (!geo) return;
    const p1 = easeOut(clamp01(p / .65));
    const tail = Math.max(0, geo.bgH - geo.vh);
    const p2 = clamp01((p - .5) / .5);
    const scale = 1 + p2 * (desktop() ? 1 : .2);
    const tS = `translate3d(0, ${(-0.78 * geo.vh * p1).toFixed(2)}px, 0)`;
    const tB = `translate3d(0, ${(-tail * p1).toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
    if (tS !== sS) { heroS.style.transform = sS = tS; }
    if (tB !== sB) { heroBg.style.transform = sB = tB; }
  });
}

/* круглая кнопка первого экрана не ложится на слоган: в почти квадратном окне ≤991 px места под
   слоганом не хватает — кнопка сдвигается ниже (раскладка без transform: offsetTop, а не прямоугольники) */
{
  const title = $('.hero-s_title');
  const b = $('.hero-s_b');
  if (heroS && heroBg && title && b) {
    let v = -1, shift = 0;
    onFrame('read', () => {
      if (layoutVersion() === v) return;
      v = layoutVersion();
      const btn = b.firstElementChild || b;
      const low = heroS.offsetTop + title.offsetTop + title.offsetHeight + 16;
      const top = heroBg.offsetTop + b.offsetTop + btn.offsetTop;         /* offsetTop не видит transform: сдвиг не мешает замеру */
      const want = Math.max(0, Math.ceil(low - top));
      if (want !== shift) { shift = want; b.style.transform = shift ? `translateY(${shift}px)` : ''; }
    });
  }
}

/* первый экран вне видимости — бесконечный пульс меток ставим на паузу (класс hero-off) */
if (hero) new IntersectionObserver(([e]) => hero.classList.toggle('hero-off', !e.isIntersecting)).observe(hero);

/* ---------- день / вечер (crossfade .8s в CSS) ----------
   Вечерний кадр не грузится вместе с первым экраном: по первому «Вечером» или через
   пару секунд после открытия страницы, когда сеть свободна. */
const loadNight = () => {
  const img = $('[data-night-img]');
  if (!img || img.dataset.loaded) return img;
  img.dataset.loaded = '1';
  $$('source[data-srcset]', img.parentElement).forEach((s) => { s.srcset = s.dataset.srcset; });
  img.srcset = img.dataset.srcset; img.src = img.dataset.src;
  return img;
};
Promise.resolve(window.__pariLoader).then(() => setTimeout(() => (window.requestIdleCallback || setTimeout)(loadNight), 2500));
const themeBtns = $$('[data-theme-btn]');
const setTheme = (btn) => {
  themeBtns.forEach((b) => { const on = b === btn; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
};
themeBtns.forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    const night = btn.dataset.themeBtn === 'night';
    setTheme(btn);
    if (night) {
      const img = loadNight();
      /* кадр ещё грузится — переключаем, когда он готов (без мигания пустоты) */
      if (img && !img.complete) { img.addEventListener('load', () => { if (btn.classList.contains('is-active')) heroImg.classList.add('is-night'); }, { once: true }); return; }
    }
    if (heroImg) heroImg.classList.toggle('is-night', night);
  });
});

/* ---------- медальон: вращение как у референса ----------
   У ERA кольцо идёт 30°/с в сторону последней прокрутки (вниз → по часовой,
   вверх → против) и разгоняется со скоростью Lenis (до ~450°/с). У PARI вращается
   рамка-арабеска: пока страница движется — те же скорости и направление; после
   остановки рамка упруго доходит до ближайшего положения, кратного 180°, где она
   совпадает с утверждённым знаком (рамка симметрична относительно центра).
   В покое кадры не нужны: пока рамка не дошла, она сама просит следующий кадр.
   С 08.10.2026 и на телефоне: там в шапке тот же медальон (как у ERA). */
let lastScrollT = -1e9;
if (MOTION) window.addEventListener('scroll', () => { lastScrollT = performance.now(); }, { passive: true });
if (MOTION && ring) {
  let angle = 0, vel = 0, target = null, shown = '';
  onFrame('write', (now, dt) => {
    if (now - lastScrollT < 180) {
      target = null;
      const boost = Math.max(-450, Math.min(450, scrollVelocity * 26));
      const want = 30 * scrollDir + boost;
      vel += (want - vel) * Math.min(1, dt * 8);
      angle += vel * dt;
      wake();
    } else if (vel !== 0 || target !== null) {
      if (target === null) {
        const ahead = angle + vel * .35;                      /* куда рамка докатится по инерции */
        target = (vel >= 0 ? Math.ceil(ahead / 180) : Math.floor(ahead / 180)) * 180;
      }
      const k = 26, c = 2 * Math.sqrt(k);                     /* критическое затухание: без перелёта */
      vel += (k * (target - angle) - c * vel) * dt;
      angle += vel * dt;
      if (Math.abs(target - angle) < .02 && Math.abs(vel) < .05) { angle = target % 360; vel = 0; target = null; }
      else wake();
    }
    const tr = `rotate(${angle.toFixed(2)}deg)`;
    if (tr !== shown) ring.style.transform = shown = tr;      /* в покое не трогаем стиль — кадр не пересчитывается */
  });
}

/* ---------- магнитная круглая кнопка (только мышь, ≥992) ----------
   Движение мыши копится и применяется раз в кадр: одна анимация на кадр, а не на каждое событие. */
if (MOTION && FINE) {
  $$('[data-magnetic]').forEach((btn) => {
    const inner = $('[data-magnetic-inner]', btn);
    let ev = null;
    btn.addEventListener('mousemove', (e) => { if (desktop()) { ev = e; wake(); } });
    onFrame('write', () => {
      if (!ev) return;
      const e = ev; ev = null;
      const r = btn.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
      const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      animate(btn, { x: dx * r.width * .2, y: dy * r.height * .2 }, { duration: DUR.s, ease: EASE_OUT });
      if (inner) animate(inner, { x: dx * r.width * .1, y: dy * r.height * .1 }, { duration: DUR.s, ease: EASE_OUT });
    });
    btn.addEventListener('mouseleave', () => {
      ev = null;
      animate(btn, { x: 0, y: 0 }, { type: 'spring', stiffness: 150, damping: 9 });
      if (inner) animate(inner, { x: 0, y: 0 }, { type: 'spring', stiffness: 150, damping: 9 });
    });
  });
}

/* появление остальных сцен — scripts/reveal.js (система ERA) */
