/* ==========================================================================
   PARI Residence — разметка карточки квартиры и имиджевой вставки каталога.
   Одна функция и для сервера (ApartmentsView.astro, LayoutView.astro — первые карточки в HTML),
   и для браузера (scripts/apartments.js — фильтры, «Показать ещё», возврат из квартиры):
   разметка, размеры и порядок загрузки картинок совпадают по построению.

   Картинки карточки: чертёж — {план}-480/640/800 (у «800» ширина 900 px, это та же обрезка), план
   этажа (планировки без чертежа) — p{подъезд}-f{этаж}-600 и полный 885 px. sizes — ширина области картинки: телефон — одна
   колонка (79vw), ПК — три колонки (24vw). Первая карточка списка — сразу и с высоким приоритетом
   (на телефоне это единственная карточка первого экрана, её чертёж — LCP), остальные — лениво.
   ========================================================================== */
export const SIZES = '(max-width: 991px) 79vw, 24vw';
/* вставки: перед карточкой с этим номером — вставка с этим номером. На первой странице три
   (ряды 2, 5 и 7 сетки в три колонки: справа, слева, справа — 24 карточки + 3 вставки = 9 полных рядов),
   ещё две — после «Показать ещё» (ряды 10 слева и 12 справа) */
export const SLOTS = { 5: 0, 11: 1, 18: 2, 24: 3, 31: 4 };

export const fill = (str, v) => String(str).replace(/\{(\w+)\}/g, (_, k) => (v[k] ?? ''));
export const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const area = (lang, a) => { const x = (Math.round(a * 100) / 100).toFixed(2); return lang === 'en' ? x : x.replace('.', ','); };

/* i — номер карточки в списке (0 — первая), S — строки языка и размеры чертежей (S.pd[план] = [ширина, высота]) */
export function cardImg(r, i, S) {
  const first = i === 0;
  const load = first ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"';
  if (r.p) {
    const b = `/img/plans2/${r.p}`;
    const [w, h] = (S.pd && S.pd[r.p]) || [900, 900];
    return `<img src="${b}-640.webp" srcset="${b}-480.webp 480w, ${b}-640.webp 640w, ${b}-800.webp ${w}w" sizes="${SIZES}" width="${w}" height="${h}" alt="${esc(fill(S.alt, { type: S.types[r.t], area: area(S.lang, r.a) }))}" ${load} decoding="async" />`;
  }
  if (r.poly) {
    const b = `/img/floors/p${r.e}-f${r.f}`;
    return `<div class="acard_floor"><img src="${b}-600.webp" srcset="${b}-600.webp 600w, ${b}.webp 885w" sizes="${SIZES}" alt="${esc(fill(S.altFloor, { type: S.types[r.t], area: area(S.lang, r.a) }))}" ${load} decoding="async" /><svg viewBox="${r.poly.box}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path d="${r.poly.d}" /></svg></div>`;
  }
  return '<div class="acard_none" aria-hidden="true"></div>';
}

/* этажи планировки: «с 3 по 13 этаж» или «14 этаж» (r.fa, r.fb — data/flats.js floorRange) */
export const floorsText = (S, a, b) => (a === b ? fill(S.floorFmt, { n: a }) : fill(S.floorsFmt, { a, b }));

/* карточка планировки (16.11.2026: одна на планировку — без номера квартиры и подъезда, с диапазоном этажей).
   h — уровень заголовка карточки: h2 в каталоге (под h1 «Квартиры»), h3 в «Похожих вариантах» */
export function cardHTML(r, i, S, h = 'h2') {
  return `<a class="acard" href="${S.base}${r.l}/" data-id="${r.l}">`
    + '<div class="decor" aria-hidden="true"><div class="decor_line"></div><div class="decor_fill"></div></div>'
    + '<div class="acard_shadow" aria-hidden="true"></div>'
    + '<div class="acard_c">'
    + `<div class="acard_t"><${h} class="l2 a-center">${esc(S.types[r.t])}</${h}><div class="u-4"></div><p class="l2 reg a-center">${esc(S.finish)}</p></div>`
    + `<div class="acard_img">${cardImg(r, i, S)}</div>`
    + '<div class="acard_b">'
    + `<p class="acard_data l2 reg"><span>${esc(floorsText(S, r.fa, r.fb))}</span></p>`
    + '<div class="u-16"></div>'
    + `<p class="acard_info h5"><span>${esc(S.roomsShort[r.t])}</span><span class="acard_sl">/</span><span>${area(S.lang, r.a)} ${esc(S.m2)}</span></p>`
    + '</div></div></a>';
}

export function benefitHTML(b) {
  const src = (w) => `/img/scenes/${b.img}-${w}.webp`;
  return `<div class="abenefit theme_on-color"><div class="abenefit_bg"><div class="abenefit_par"><img src="${src(700)}" srcset="${src(700)} 700w, ${src(1100)} 1100w" sizes="(max-width: 991px) 92vw, 28vw" alt="" loading="lazy" decoding="async" width="700" height="1296" /></div><div class="abenefit_grad"></div></div><div class="abenefit_info"><h3 class="h5">${esc(b.title)}</h3><div class="u-12"></div><p class="p1">${esc(b.text)}</p></div></div>`;
}

/* список: вставки на своих местах и карточки; from — номер первой карточки (при «Показать ещё») */
export const listHTML = (items, from, S) => items.map((r, k) => {
  const i = from + k;
  const b = SLOTS[i] !== undefined && S.benefits[SLOTS[i]] ? benefitHTML(S.benefits[SLOTS[i]]) : '';
  return b + cardHTML(r, i, S);
}).join('');
