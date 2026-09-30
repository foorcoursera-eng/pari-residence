/* ==========================================================================
   PARI Residence — слайдеры (причины, типологии, пространство) и вкладки удобств.
   Подключают главная (home.js) и страница планировки (вкладки удобств).
   ========================================================================== */
import { initTabs } from './tabs.js';
import { switcher } from './switch.js';

const MOTION = document.documentElement.classList.contains('has-motion');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
/* догрузка кадров соседних слайдов и вкладок — после раскрытия первого экрана:
   до этого сеть занята фото и шрифтами, которых ждёт загрузочный экран */
const afterReveal = (fn) => Promise.resolve(window.__pariLoader).then(fn);

/* ---------- слайдеры (ERA initSlider: смена кадра и текста — scripts/switch.js) ---------- */
$$('[data-slider]').forEach((box) => {
  const imgs = $$('[data-slide-img]', box);
  const titles = $$('[data-slide-title]', box);
  const texts = $$('[data-slide-text]', box);
  const index = $('[data-slide-index]', box);
  const fill = $('[data-slide-fill]', box);
  const n = Math.max(imgs.length, titles.length, texts.length);
  if (n < 2) return;
  const auto = MOTION ? parseInt(box.dataset.autoplay || '0', 10) : 0;
  const sw = switcher({ frames: imgs, texts: [titles, texts] });
  let cur = 0;
  /* следующий слайд грузим заранее: иначе ленивая картинка под маской появляется с пустой полосой */
  const warm = (i) => { const im = imgs[(i + n) % n]?.querySelector('img'); if (im && im.loading === 'lazy') im.loading = 'eager'; };
  /* автолистание (data-autoplay = мс): линия пагинации растёт, пока идёт отсчёт до следующего кадра.
     Рост линии — анимация transform средствами браузера (WAAPI): ни одного кадра скрипта.
     Пауза при наведении на фото или стрелки и при фокусе, вне экрана и в скрытой вкладке;
     ручное переключение начинает отсчёт заново. При «меньше движения» — выключено. */
  let run = null, visible = false, over = 0, focused = false;
  const shouldRun = () => visible && !over && !focused && !document.hidden;
  const sync = () => { if (run) { if (shouldRun()) run.play(); else run.pause(); } };
  const restart = () => {
    if (!auto || !fill) return;
    if (run) run.cancel();
    run = fill.animate([{ transform: `scaleX(${cur / n})` }, { transform: `scaleX(${(cur + 1) / n})` }], { duration: auto, easing: 'linear', fill: 'forwards' });
    run.onfinish = () => set(cur + 1, true);
    sync();
  };
  function set(i, fromAuto) {
    cur = (i + n) % n;
    titles.forEach((el, k) => el.setAttribute('aria-hidden', k === cur ? 'false' : 'true'));
    sw.go(cur);                                                    /* кадр, заголовок и текст меняются по времени ERA */
    if (index) index.textContent = String(cur + 1);
    if (fill && !auto) fill.style.transform = `scaleX(${(cur + 1) / n})`;
    warm(cur + 1);
    /* «Посмотреть планировку» в типологиях ведёт в каталог с фильтром по комнатам текущего слайда */
    const tl = $('[data-types-link]', box);
    if (tl) tl.href = tl.dataset.typesBase + '?type=' + (cur + 1);
    if (auto) restart();
    else if (!fromAuto && fill) fill.style.transform = `scaleX(${(cur + 1) / n})`;
  }
  /* следующий кадр — когда слайдер в полэкрана от видимой части: до автолистания (5 с) и до нажатия «далее» он успевает */
  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { warm(cur + 1); near.disconnect(); } }, { rootMargin: '50% 0px' });
  afterReveal(() => near.observe(box));
  /* свайп по фото: влево — следующий, вправо — предыдущий (вертикальная прокрутка страницы не мешает) */
  const zone = imgs[0]?.parentElement;
  if (zone) {
    zone.style.touchAction = 'pan-y';
    let sx = null, sy = 0;
    zone.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { sx = e.clientX; sy = e.clientY; } });
    zone.addEventListener('pointerup', (e) => {
      if (sx === null) return;
      const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) set(cur + (dx < 0 ? 1 : -1));
    });
    zone.addEventListener('pointercancel', () => { sx = null; });
  }
  $('[data-slide-prev]', box)?.addEventListener('click', () => set(cur - 1));
  $('[data-slide-next]', box)?.addEventListener('click', () => set(cur + 1));
  if (fill) fill.style.transform = `scaleX(${1 / n})`;         /* линия — transform, а не width: без пересчёта раскладки */
  if (auto && fill) {
    fill.style.transition = 'none';
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }, { threshold: .3 }).observe(box);
    /* пауза — только когда курсор на фото или на стрелках: сцена во весь экран,
       и пауза по всей секции означала бы, что на компьютере слайды почти не листаются */
    [zone, $('.pag', box)].filter(Boolean).forEach((z) => {
      z.addEventListener('mouseenter', () => { over++; sync(); });
      z.addEventListener('mouseleave', () => { over = Math.max(0, over - 1); sync(); });
    });
    box.addEventListener('focusin', () => { focused = true; sync(); });
    box.addEventListener('focusout', (e) => { if (!box.contains(e.relatedTarget)) { focused = false; sync(); } });
    document.addEventListener('visibilitychange', sync);
    restart();
  }
});

/* ---------- вкладки удобств (ERA initTabs + initTabsHilight) ----------
   Вкладка меняется по нажатию, как у ERA: по наведению кадр менялся от каждого проезда мыши
   над списком (например, по пути к меню шапки) и смены шли одна за другой. Кадр и текст —
   scripts/switch.js; метка на линии слева едет к активной вкладке (.8 с, in-out). */
$$('[data-tabs]').forEach((box) => {
  const tabs = $$('[data-tab]', box);
  const imgs = $$('[data-tab-img]', box);
  const texts = $$('[data-tab-text]', box);
  const mark = $('[data-tab-mark]', box);
  const sw = switcher({ frames: imgs, texts: [texts] });
  let at = 0, placed = false;
  const place = () => {
    if (!mark) return;
    const line = mark.parentElement.getBoundingClientRect(), r = tabs[at].getBoundingClientRect();
    if (!line.height) return;
    if (!placed) mark.style.transition = 'none';                   /* первое положение и смена раскладки — без езды */
    mark.style.transform = `translateY(${(r.top - line.top).toFixed(1)}px) scaleY(${r.height.toFixed(1)})`;
    if (!placed) { void mark.offsetWidth; mark.style.transition = ''; placed = true; }
  };
  initTabs(tabs, texts, (i) => {
    at = i;
    tabs.forEach((t, k) => t.classList.toggle('is-active', k === i));
    place();
    sw.go(i);
  }, { orientation: 'vertical' });
  const replace = () => { placed = false; place(); };
  /* метку ставим заново только при смене ширины: на телефоне высота окна меняется при каждом появлении
     адресной строки, и замер с принудительной перерисовкой шёл прямо во время прокрутки */
  let w = window.innerWidth, tRe = 0;
  window.addEventListener('resize', () => {
    if (window.innerWidth === w) return;
    w = window.innerWidth;
    cancelAnimationFrame(tRe);
    tRe = requestAnimationFrame(replace);
  });
  if (document.fonts) document.fonts.ready.then(replace);
  /* кадры всех вкладок — заранее, когда сцена в экране от видимой части: смена не открывает пустую рамку */
  const near = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    near.disconnect();
    imgs.forEach((f) => { const im = f.querySelector('img'); if (im && im.loading === 'lazy') im.loading = 'eager'; });
    replace();
  }, { rootMargin: '100% 0px' });
  afterReveal(() => near.observe(box));
});

