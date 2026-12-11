/* ==========================================================================
   PARI Residence — общий интерфейс всех страниц: индикатор прокрутки, цвет шапки по сцене,
   фон подвала, контекст заявки и цели счётчиков, меню телефона, окно записи, переключатель языка.
   Сцены отдельных страниц (слайдеры, горизонтальная глава, генплан, ветки…) подключают свои
   компоненты — на внутренних страницах их код не загружается.
   ========================================================================== */
import { onFrame, docRect, layoutVersion } from './ticker.js';

const root = document.documentElement;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- индикатор прокрутки слева (ERA initScrollBar) ---------- */
{
  const bar = $('[data-scrollbar]');
  if (bar) {
    const fill = $('[data-scrollbar-fill]', bar);
    const num = $('[data-scrollbar-num]', bar);
    let p = 0, h = 0, shown = -1, txt = '', max = 0, v = -1;
    onFrame('read', () => {
      if (layoutVersion() !== v) { v = layoutVersion(); max = document.documentElement.scrollHeight - window.innerHeight; h = bar.offsetHeight; }   /* высота документа — при смене раскладки, не в каждом кадре */
      p = max > 0 ? clamp01(window.scrollY / max) : 0;
    });
    onFrame('write', () => {
      const val = Math.round(p * 2000);                            /* пишем, только когда сдвиг заметен */
      if (val === shown) return;
      shown = val;
      fill.style.transform = `scaleY(${p.toFixed(4)})`;
      num.style.transform = `translate3d(0, ${(p * h).toFixed(1)}px, 0) translateY(-50%)`;
      const t = String(Math.round(p * 100)).padStart(2, '0');
      if (t !== txt) num.textContent = txt = t;
    });
  }
}

/* ---------- цвет шапки по сцене под ней (ERA theme_on-color / theme_on-brand) ---------- */
/* В фазе чтения смотрим, какая сцена с data-ui под шапкой: побеждает последняя по порядку
   (она рисуется поверх, вложенная — важнее родителя); первый экран — всегда тёмная шапка.
   Положение сцен — из кеша (секции неподвижны относительно документа), в кадре только scrollY. */
/* На телефоне кадры-фото внутри светлых сцен помечены data-ui-m="dark": шапка над ними белая. */
{
  const mob = matchMedia('(max-width: 991px)');
  const scenes = $$('[data-ui], [data-ui-m], [data-hero]');
  const Y = 70;
  let light = null, away = false, lastY = window.scrollY, fadeBg = '';
  const fadeEl = $('.header-fade');
  const bgs = new WeakMap();                                         /* цвет фона сцены: тема не меняется — меряем один раз */
  const clear = (c) => /^rgba\(.*,\s*0\)$|transparent/.test(c);
  const sceneBg = (el) => {
    if (!bgs.has(el)) {
      let c = getComputedStyle(el).backgroundColor;
      if (clear(c)) c = el.classList.contains('arch') ? '' : getComputedStyle(document.body).backgroundColor;
      bgs.set(el, clear(c) ? '' : c);
    }
    return bgs.get(el);
  };
  onFrame('read', () => {
    let hit = null, ui = 'dark';
    const y = window.scrollY + Y;
    for (const el of scenes) {
      const v = (mob.matches && el.dataset.uiM) || el.dataset.ui;
      if (!v && !el.hasAttribute('data-hero')) continue;             /* только data-ui-m, а мы на ПК */
      const r = docRect(el);
      if (r.top <= y && r.bottom > y && r.height > 0) { hit = el; ui = v; }   /* позже = поверх / вложенный */
    }
    const on = !!hit && !hit.hasAttribute('data-hero') && ui === 'light';
    if (on !== light) root.classList.toggle('is-light-ui', light = on);
    /* телефон: под шапкой над светлой сценой — растворение её цветом (Header.astro, .header-fade);
       сцена без своего фона (каталог, планировка) — цветом страницы; у арок растворения нет —
       под их краями фото */
    const bg = on && mob.matches ? sceneBg(hit) : '';
    if (bg !== fadeBg) {
      /* цвет — на самой подложке: переменная на <html> наследуется всеми элементами, и её смена заставляла браузер
         пересчитать стили всей страницы (11.10, телефон: до 100 мс на смене сцены — рывок под пальцем) */
      if (bg && fadeEl) fadeEl.style.setProperty('--hdr-bg', bg);
      if (!bg !== !fadeBg) root.classList.toggle('is-hdr-fade', !!bg);
      fadeBg = bg;
    }
    /* телефон: шапка прячется при прокрутке вниз, возвращается при прокрутке вверх и у самого верха */
    if (mob.matches) {
      const sy = window.scrollY, d = sy - lastY;
      if (Math.abs(d) > 6) {
        const want = d > 0 && sy > window.innerHeight * .6 && !root.classList.contains('is-menu-open');
        if (want !== away) root.classList.toggle('is-header-away', away = want);
        lastY = sy;
      }
    } else if (away) root.classList.toggle('is-header-away', away = false);
  });
  /* шапка получила фокус с клавиатуры — возвращаем её на экран */
  $$('[data-header-logo], [data-header-nav]').forEach((el) => el.addEventListener('focusin', () => { if (away) root.classList.toggle('is-header-away', away = false); }));
}

/* ---------- фон подвала грузится, только когда подвал в двух экранах от видимой части ---------- */
$$('footer.footer').forEach((f) => {
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { f.classList.add('is-near'); io.disconnect(); } }, { rootMargin: '200% 0px' });
  io.observe(f);
});

/* ---------- контекст заявки: откуда пришёл человек и что смотрел ----------
   Метки utm_*, первая страница визита и переход с — запоминаются на время сессии
   при первом заходе; планировка — со страницы планировки (тип, площадь, этажи). */
{
  try {
    if (!sessionStorage.getItem('pari-visit')) {
      const q = new URLSearchParams(location.search);
      const v = { landing_page: location.pathname + location.search, referrer: document.referrer.slice(0, 200), visit_at: new Date().toISOString() };
      /* метки рекламы и отметки клика (Google gclid, Директ yclid, Facebook/Instagram fbclid) — для CRM */
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'yclid', 'fbclid'].forEach((k) => { if (q.get(k)) v[k] = q.get(k); });
      sessionStorage.setItem('pari-visit', JSON.stringify(v));
    }
    /* путь по сайту за визит (последние 15 страниц) — менеджер видит, что человек смотрел */
    const path = location.pathname + location.search;
    const pages = JSON.parse(sessionStorage.getItem('pari-pages') || '[]');
    if (pages[pages.length - 1] !== path) { pages.push(path); sessionStorage.setItem('pari-pages', JSON.stringify(pages.slice(-15))); }
  } catch (e) { /* приватный режим — без меток */ }
}
/* цели Метрики и GA — те же имена, что на прежнем сайте: отчёты и конверсии не ломаются */
const send = (event, { metrikaGoal, ...data }) => {
  try {
    (window.dataLayer = window.dataLayer || []).push({ event, ...data });
    const id = window.PARI_ANALYTICS && window.PARI_ANALYTICS.metrika;
    if (id && typeof window.ym === 'function') window.ym(id, 'reachGoal', metrikaGoal || event, data);
    if (typeof window.gtag === 'function') window.gtag('event', event, data);
  } catch (e) { /* счётчик заблокирован — заявка работает и без него */ }
};
/* цель по нажатию уходит сразу после ближайшей отрисовки: окно или меню открываются, не дожидаясь
   работы счётчиков (под замедлением ×4 обработка целей занимала десятки мс внутри нажатия).
   Скрытая страница кадров не рисует — тогда просто следующей задачей. */
function track(event, params = {}) {
  const data = { page: location.pathname, ...params };
  if (document.hidden) { setTimeout(() => send(event, data)); return; }
  requestAnimationFrame(() => setTimeout(() => send(event, data)));
}
/* итог отправки заявки — сразу: он приходит с ответом сервера, а не внутри нажатия */
const trackNow = (event, params = {}) => send(event, { page: location.pathname, ...params });
window.pariTrack = track;

/* кнопка, которой открыли окно заявки: её подпись и блок страницы уходят в CRM («откуда заявка») */
let leadFrom = null;
const textOf = (el) => {
  if (!el) return '';
  const sr = el.querySelector('.visually-hidden');                 /* заголовки разрезаны на буквы — читаем их скрытую копию */
  return (sr ? sr.textContent : el.textContent).replace(/\s+/g, ' ').trim().slice(0, 120);
};
function leadPlace(from) {
  if (!from) return {};
  const cta = (from.getAttribute('aria-label') || textOf(from)).slice(0, 80);
  if (from.closest('[data-mnav]')) return { cta, block: 'меню телефона' };
  if (from.closest('[data-header-nav]')) return { cta, block: 'шапка' };
  const sec = from.closest('section, footer');
  return { cta, block: textOf(sec && sec.querySelector('h1, h2, h3')) };
}

function leadContext() {
  let visit = {}, pages = [];
  try {
    visit = JSON.parse(sessionStorage.getItem('pari-visit') || '{}');
    pages = JSON.parse(sessionStorage.getItem('pari-pages') || '[]');
  } catch (e) { /* нет хранилища */ }
  const flatInfo = document.querySelector('[data-flat]');
  const ctx = {
    ...visit,
    page: location.pathname + location.search,
    language: document.documentElement.lang,
    device: matchMedia('(max-width: 991px)').matches ? 'mobile' : 'desktop',
    site: 'pari-residence.uz',
    title: document.title.slice(0, 160),
    pages: pages.join(' → ').slice(0, 900),
    pages_count: pages.length,
    browser_lang: (navigator.language || '').slice(0, 20),
    ...leadPlace(leadFrom),
  };
  if (flatInfo) {
    /* значения — из data-атрибутов страницы планировки, а не из текста на странице: заголовки режутся
       на буквы и несут скрытую копию для экранных дикторов. С 16.11.2026 квартиры не выбирают —
       уходят планировка и её этажи («2-комнатная, 67,08 м² — с 3 по 13 этаж») */
    const { leadType: type, leadArea: area, leadFloors: floors } = flatInfo.dataset;
    if (type) ctx.flat = `${type}, ${area}${floors ? ' — ' + floors : ''}`;
  }
  const t = new URLSearchParams(location.search).get('type');
  if (t) ctx.rooms = t === 's' ? 'студия' : t + '-комн.';
  return ctx;
}

/* прокрутка страницы на время окна и меню: Lenis стоит, нативная прокрутка закрыта в CSS */
const lockScroll = (on) => { const l = window.__lenis; if (l) { if (on) l.stop(); else l.start(); } };

/* ---------- меню телефона ----------
   Открыто — страница под ним недоступна (inert): Tab ходит только по меню и шапке;
   Escape закрывает и возвращает фокус на кнопку «Меню». */
const menuBtn = $('[data-menu-btn]');
const menuNav = $('[data-mnav]');
const behind = () => $$('main, [data-scrollbar], [data-crumbs], .skip-link');
let toggleMenu = () => {};
if (menuBtn && menuNav) {
  const labels = $$('[data-menu-label]', menuBtn);
  const openLabel = menuBtn.getAttribute('aria-label');
  let tHide = 0;
  toggleMenu = (on, { focusBtn = false } = {}) => {
    if (on === root.classList.contains('is-menu-open')) return;
    menuBtn.setAttribute('aria-expanded', on ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', on ? menuBtn.dataset.labelClose : openLabel);
    labels.forEach((l) => { l.textContent = on ? menuBtn.dataset.labelClose : menuBtn.dataset.labelOpen; });
    root.classList.toggle('is-menu-open', on);
    behind().forEach((el) => { el.inert = on; });
    lockScroll(on);
    clearTimeout(tHide);
    if (on) { menuNav.hidden = false; requestAnimationFrame(() => menuNav.classList.add('is-open')); }
    else { menuNav.classList.remove('is-open'); tHide = setTimeout(() => { if (!menuNav.classList.contains('is-open')) menuNav.hidden = true; }, 400); }
    if (focusBtn) menuBtn.focus();
  };
  menuBtn.addEventListener('click', () => toggleMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  menuNav.addEventListener('click', (e) => { if (e.target.closest('a, button')) toggleMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('is-menu-open')) toggleMenu(false, { focusBtn: true }); });
  matchMedia('(min-width: 992px)').addEventListener('change', (e) => { if (e.matches) toggleMenu(false); });
}

/* ---------- окно «Записаться на встречу» (ERA initModalCta) ---------- */
{
  const dlg = $('[data-dialog]');
  if (dlg) {
    const form = $('[data-lead-form]', dlg);
    const status = $('[data-status]', form);
    const submit = $('[data-submit]', form);
    const card = $('[data-dialog-card]', dlg);
    const over = $('[data-dialog-over]', dlg);
    const MOTION = root.classList.contains('has-motion');
    /* движение — как у ERA (initModalCta) один в один: карточка в перспективе 1000px влетает из
       { scale 0, rotateX −90°, rotate −25°, yPercent −100 } за 1,2 с (Out 0.25,1,0.5,1), затемнение
       0 → 1 так же; уходит к { rotateX 90°, rotate 25°, yPercent 200 } за 0,8 с (In 0.5,0,0.75,0).
       Порядок преобразований — как у GSAP: перспектива, сдвиг, поворот, rotateX, масштаб.
       Средствами браузера (WAAPI), без GSAP. «Меньше движения» — окно открывается и закрывается сразу. */
    const pose = (y, r, rx, s) => `perspective(1000px) translate3d(0,${y}%,0) rotate(${r}deg) rotateX(${rx}deg) scale(${s})`;
    const OUT = 'cubic-bezier(.25,1,.5,1)', IN = 'cubic-bezier(.5,0,.75,0)';
    const sheen = dlg.querySelector('[data-foil-sheen]');
    let opener = null, sending = false, anims = [], closing = false, tSheen = 0;
    const COARSE = matchMedia('(pointer: coarse)').matches;
    /* видимая часть экрана: с клавиатурой на телефоне она меньше окна браузера. Окно заявки занимает ровно её
       (--vvh, --vvt в MeetingDialog.astro), визитка становится компактной (is-kb), поле с курсором — в поле зрения */
    const vv = window.visualViewport;
    let baseH = 0;
    const fitView = () => {
      if (!dlg.open || !vv) return;
      dlg.style.setProperty('--vvh', vv.height.toFixed(1) + 'px');
      dlg.style.setProperty('--vvt', vv.offsetTop.toFixed(1) + 'px');
      const kb = COARSE && vv.height < baseH - 120;
      dlg.classList.toggle('is-kb', kb);
      const a = document.activeElement;
      if (kb && a && card.contains(a) && a.matches('input')) {
        const box = (a.closest('.mdlg_field, .mdlg_consent') || a).getBoundingClientRect(), c = card.getBoundingClientRect();
        if (box.bottom > c.bottom - 8) card.scrollTop += box.bottom - c.bottom + 16;
        else if (box.top < c.top + 8) card.scrollTop -= c.top - box.top + 16;
      }
    };
    if (vv) { vv.addEventListener('resize', fitView); vv.addEventListener('scroll', fitView); }
    dlg.addEventListener('focusin', () => requestAnimationFrame(fitView));
    const stop = () => { anims.forEach((a) => a.cancel()); anims = []; };
    const open = (from) => {
      if (dlg.open && !closing) return;
      closing = false;
      /* открыли из меню телефона: кнопка в меню спрячется, фокус потом вернётся на «Меню» */
      opener = from && from.closest('[data-mnav]') ? menuBtn : from;
      leadFrom = from || null;
      if (!sending) status.textContent = '';                       /* старое «Спасибо» или ошибка — от прошлого раза */
      if (!dlg.open) dlg.showModal();
      root.classList.add('is-dialog-open');                        /* прокрутка страницы закрыта (MeetingDialog.astro) */
      lockScroll(true);
      track('lead_form_open');
      if (MOTION) {
        stop();
        const mine = anims = [
          card.animate([{ transform: pose(-100, -25, -90, 0) }, { transform: pose(0, 0, 0, 1) }], { duration: 1200, easing: OUT, fill: 'both' }),
          over.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1200, easing: OUT, fill: 'both' }),
        ];
        /* легла — снимаем анимации: в покое у карточки нет 3D-преобразования (Safari на iPhone
           с ним ошибается в касаниях и прокрутке внутри), вид тот же — конечная поза единичная */
        Promise.all(mine.map((a) => a.finished)).then(() => { if (anims === mine && !closing) stop(); }, () => {});
        /* карточка почти легла — по золотой фольге знака один раз пробегает блик (SVG, components/MeetingDialog.astro) */
        clearTimeout(tSheen);
        tSheen = setTimeout(() => { if (dlg.open && !closing && sheen && sheen.beginElement) sheen.beginElement(); }, 850);
      }
      /* курсор в поле «Имя» — только с мышью: на телефоне фокус сразу выдвигал клавиатуру, и она закрывала
         поля, согласие и кнопку ещё до того, как человек увидел окно (заказчик 09.10: «форма ломается») */
      if (!COARSE) $('#lead-name', dlg)?.focus();
      baseH = vv ? vv.height : innerHeight;
      fitView();
    };
    const done = () => {
      stop();
      if (dlg.open) dlg.close();
      root.classList.remove('is-dialog-open');
      dlg.classList.remove('is-kb'); dlg.style.removeProperty('--vvh'); dlg.style.removeProperty('--vvt');
      lockScroll(root.classList.contains('is-menu-open'));
      if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    };
    const close = () => {
      if (!dlg.open || closing) return;
      if (!MOTION) { done(); return; }
      closing = true;
      /* уход — от текущего положения (закрыли посреди влёта — продолжает из него, как gsap.to у ERA):
         анимации открытия остаются под новыми, первый кадр берётся из них */
      const prev = anims;
      /* из покоя — от явной позы с той же перспективой 1000px (из «none» перспектива нарастала бы по ходу) */
      const from = prev.length ? [] : [{ transform: pose(0, 0, 0, 1) }];
      anims = [
        card.animate([...from, { transform: pose(200, 25, 90, 1) }], { duration: 800, easing: IN, fill: 'both' }),
        over.animate({ opacity: 0 }, { duration: 800, easing: IN, fill: 'both' }),
      ];
      const mine = anims;
      Promise.all(mine.map((a) => a.finished)).then(() => {
        if (!closing || anims !== mine) return;                    /* пока уходило, окно открыли снова */
        closing = false;
        prev.forEach((a) => a.cancel());
        done();
      }, () => {});
    };
    document.addEventListener('click', (e) => {
      const t = e.target.closest('[data-open-dialog]');
      if (t) { e.preventDefault(); open(t); }
    });
    $('[data-close-dialog]', dlg)?.addEventListener('click', close);
    dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target === over) close(); });
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
    dlg.addEventListener('close', () => root.classList.remove('is-dialog-open'));

    /* ошибки полей: текст под полем связан с ним (aria-describedby), поле помечено aria-invalid */
    const fieldOf = (input) => input.closest('.mdlg_field, .mdlg_consent');
    const setError = (input, bad) => {
      const box = fieldOf(input);
      const err = box.querySelector('.mdlg_err');
      box.classList.toggle('is-error', bad);
      /* текст ошибки связан с полем только пока ошибка есть: скрытый текст иначе читался бы всегда */
      if (bad) { input.setAttribute('aria-invalid', 'true'); if (err) input.setAttribute('aria-describedby', err.id); }
      else { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); }
    };
    /* телефон: узбекский номер — +998 XX XXX XX XX по мере ввода (больше 12 цифр нельзя); без кода страны —
       до 9 цифр (XX XXX XX XX), код +998 сервер добавит сам. Номер другой страны (+7…, +44…) — как ввёл,
       до 15 цифр: раньше окно принимало только узбекские номера, и заявку с другим номером отправить было нельзя */
    const phoneEl = form.elements.phone;
    const fmtPhone = (raw) => {
      let d = raw.replace(/\D/g, '');
      const plus = raw.trim().startsWith('+');
      if ((plus && d && !'998'.startsWith(d.slice(0, 3))) || (!plus && d.length > 9 && !d.startsWith('998'))) {
        return (plus ? '+' : '') + d.slice(0, 15);                  /* другая страна: без маски */
      }
      const intl = d.startsWith('998') || plus;
      if (intl) {
        d = d.slice(0, 12);
        const rest = d.slice(3);
        const g = [rest.slice(0, 2), rest.slice(2, 5), rest.slice(5, 7), rest.slice(7, 9)].filter(Boolean).join(' ');
        return '+' + d.slice(0, Math.min(3, d.length)) + (rest ? ' ' + g : '');
      }
      d = d.slice(0, 9);
      return [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join(' ');
    };
    phoneEl.addEventListener('input', () => { phoneEl.value = fmtPhone(phoneEl.value); setError(phoneEl, false); });
    form.elements.name.addEventListener('input', () => setError(form.elements.name, false));
    form.elements.consent.addEventListener('change', () => setError(form.elements.consent, false));
    /* сообщение под кнопкой («Отправляем…», «Спасибо», ошибка) — в поле зрения: на невысоком телефоне
       карточка прокручивается и текст оказался бы ниже края экрана, будто кнопка ничего не сделала */
    const say = (text) => {
      status.textContent = text;
      if (!text) return;
      const r = status.getBoundingClientRect(), bottom = Math.min(card.getBoundingClientRect().bottom, innerHeight);
      if (r.bottom > bottom) card.scrollBy({ top: r.bottom - bottom + 16, behavior: MOTION ? 'smooth' : 'auto' });
    };
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (sending) return;
      const { name, phone, consent, pari_hp: hp } = form.elements;
      const digits = phone.value.replace(/\D/g, '');
      const okName = name.value.trim().length >= 2;
      const okPhone = digits.length === 9 || (digits.startsWith('998') ? digits.length === 12 : digits.length >= 10 && digits.length <= 15);
      setError(name, !okName);
      setError(phone, !okPhone);
      setError(consent, !consent.checked);
      if (!okName || !okPhone || !consent.checked) {
        status.textContent = '';
        (!okName ? name : !okPhone ? phone : consent).focus();       /* фокус на первое поле с ошибкой: её текст прочтётся */
        track('lead_error', { reason: 'validation' });
        return;
      }
      /* ловушку для ботов проверяет сервер (ответит «принято» и никуда не отправит); здесь молча
         не выходим — иначе при случайном заполнении кнопка «не работала» бы без единого слова */
      sending = true;
      submit.disabled = true;
      form.setAttribute('aria-busy', 'true');
      say(status.dataset.sending);
      /* 12.12: имя lead_form_submit в dataLayer занято контейнером GTM рекламного подрядчика — там это
         «заявка принята сервером» (см. ниже). Нажатие «Отправить» для прежних счётчиков: в Метрике цель
         с прежним именем (ym в dataLayer не пишет), в GA — lead_form_send. */
      track('lead_form_send', { metrikaGoal: 'lead_form_submit' });
      /* сервер не ответил за 15 с — не держим человека: сообщаем об ошибке, можно повторить или позвонить */
      const ctl = 'AbortController' in window ? new AbortController() : null;
      const tm = setTimeout(() => ctl && ctl.abort(), 15000);
      try {
        const res = await fetch('/api/lead/', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: name.value.trim(), phone: digits, company: hp.value, ...leadContext() }),
          signal: ctl ? ctl.signal : undefined,
        });
        if (!res.ok) throw new Error(String(res.status));
        say(status.dataset.ok);                                    /* успех — только по ответу сервера */
        trackNow('lead_success');
        /* GTM: одно событие на принятую заявку, без личных данных → GA4 generate_lead, цель Метрики, Google Ads */
        try { (window.dataLayer = window.dataLayer || []).push({ event: 'lead_form_submit', form_name: 'uchrashuvga_yozilish' }); } catch (e) { /* без счётчиков */ }
        form.reset();
        /* страница «Спасибо» (заказчик 09.10): цели счётчиков успевают уйти, потом переход */
        if (form.dataset.thanks) setTimeout(() => location.assign(form.dataset.thanks), 700);
      } catch (err) {
        say(status.dataset.fail);
        trackNow('lead_error', { reason: err && err.name === 'AbortError' ? 'timeout' : 'network' });
      } finally {
        clearTimeout(tm);
        sending = false;
        submit.disabled = false;
        form.removeAttribute('aria-busy');
      }
    });
  }
}

/* ---------- переключатель языка: та же страница с теми же фильтрами / квартирой ---------- */
$$('[data-lang-link]').forEach((a) => {
  a.addEventListener('click', () => {
    if (location.search) a.href = a.getAttribute('href').split('?')[0] + location.search;
  });
});

/* 21.11.2026: скачивание PDF-листа планировки (кнопка «PDF», как у ERA) — цель plan_pdf */
document.addEventListener('click', (e) => {
  const a = e.target instanceof Element && e.target.closest('[data-pdf]');
  if (a) track('plan_pdf', { layout: location.pathname.split('/').filter(Boolean).pop() });
});
