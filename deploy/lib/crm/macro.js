/* ==========================================================================
   MacroCRM (API 2.0) — адаптер.

   Документация: https://api.macroserver.ru/docs/api/v2/
   Метод: POST /v2/estateBuy/create, JSON, авторизация Bearer.
   Сервер — узбекский api.macroserver.uz (аккаунт PARI там, 10.10.2026 подсказал владелец):
   на api.macroserver.ru ключ этого аккаунта отвечал 401 «Unauthorized request».

   Переменные окружения (задаются в настройках проекта на Vercel, не в коде):
     MACRO_APP_SECRET  — API-ключ вида macro-<номер>-<значение> (обязательно)
     MACRO_API_URL     — адрес метода, по умолчанию https://api.macroserver.uz/v2/estateBuy/create
     MACRO_DOMAIN      — сайт из «Компания → Интеграции» (по умолчанию pari-residence.uz; влияет на распределение)
     MACRO_TAGS        — теги заявки через запятую (по умолчанию «Сайт pari-residence.uz»)

   Без MACRO_APP_SECRET адаптер молча пропускается.
   ========================================================================== */

'use strict';

const DEFAULT_URL = 'https://api.macroserver.uz/v2/estateBuy/create';

const isConfigured = () => Boolean(process.env.MACRO_APP_SECRET);

/* В переменную могли вставить строку целиком: «Authorization: Bearer macro-…» */
const cleanKey = (raw) => String(raw || '').trim().replace(/^authorization:\s*/i, '').replace(/^bearer\s+/i, '');

const SITE = 'pari-residence.uz';
const LANGS = { ru: 'русский', uz: 'узбекский', en: 'английский', fr: 'французский' };
const DEVICES = { mobile: 'телефон', desktop: 'компьютер' };
const LINE = '——————';

/* время по Самарканду: так его видит отдел продаж */
const local = (iso) => {
  const d = new Date(iso);
  if (!iso || Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('ru-RU', { timeZone: 'Asia/Tashkent', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(d).replace(',', '');
};

/* откуда пришёл человек, если меток рекламы нет: по странице перехода */
function sourceOf(lead) {
  if (lead.source && lead.source !== 'direct') return `реклама — ${[lead.source, lead.medium].filter(Boolean).join(' / ')}`;
  if (lead.gclid) return 'реклама — Google Ads';
  if (lead.yclid) return 'реклама — Яндекс Директ';
  if (lead.fbclid) return 'Facebook / Instagram';
  let host = '';
  try { host = new URL(lead.referrer).hostname.replace(/^www\./, ''); } catch (e) { /* перехода не было */ }
  if (!host || host.endsWith(SITE)) return 'прямой заход';
  if (/(^|\.)(google|yandex|bing|mail|duckduckgo)\./.test(host)) return `поиск — ${host}`;
  if (/(instagram|facebook|fb)\.|t\.me|telegram|tiktok|youtube|vk\.com|ok\.ru/.test(host)) return `соцсети — ${host}`;
  return `переход с сайта — ${host}`;
}

/* +998 93 352 00 44 — как набирают в Узбекистане; другие номера — как есть */
const phoneOf = (p) => {
  const d = String(p || '').replace(/\D/g, '');
  return d.length === 12 && d.startsWith('998') ? `+998 ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}` : p;
};

/* модель устройства из строки браузера — без библиотек, только то, что видно сразу */
function deviceOf(lead) {
  const ua = lead.userAgent || '';
  const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android'
    : /Windows/.test(ua) ? 'Windows' : /Mac OS X|Macintosh/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : '';
  const br = /YaBrowser/.test(ua) ? 'Яндекс Браузер' : /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera'
    : /Instagram/.test(ua) ? 'Instagram' : /FBAN|FBAV/.test(ua) ? 'Facebook' : /Telegram/.test(ua) ? 'Telegram'
    : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : /Firefox\//.test(ua) ? 'Firefox' : '';
  const kind = DEVICES[lead.device] || lead.device || '';
  return [kind, [os, br].filter(Boolean).join(', ')].filter(Boolean).join(' — ');
}

/* сколько был на сайте до заявки: «12 мин», «1 ч 05 мин» */
function stayOf(lead) {
  const a = Date.parse(lead.visitAt), b = Date.parse(lead.createdAt);
  if (!a || !b || b < a) return '';
  const m = Math.round((b - a) / 60000);
  if (m < 1) return 'меньше минуты';
  return m < 60 ? `${m} мин` : `${Math.floor(m / 60)} ч ${String(m % 60).padStart(2, '0')} мин`;
}

/* Текст в ленте событий заявки — как у заявок с рекламных форм (www / форма / страница / ответы / кампания):
   менеджер сразу видит, кто, когда, откуда, что смотрел и чем заинтересовался. CRM сама ставит впереди «www: ». */
function noteOf(lead) {
  const pageUrl = `https://${SITE}${lead.page || '/'}`;
  const lang = LANGS[lead.language] || lead.language;
  const stay = stayOf(lead);
  const place = [lead.city, lead.country].filter(Boolean).join(', ');
  const parts = [
    [
      SITE,
      `Форма: запись на встречу${lead.cta ? ` — кнопка «${lead.cta}»` : ''}${lead.block ? `, блок «${lead.block}»` : ''}`,
      `Страница заявки: ${pageUrl}${lead.title ? ` (${lead.title})` : ''}`,
    ],
    [
      `Имя: ${lead.name || '—'}`,
      `Телефон: ${phoneOf(lead.phone)}`,
      lang && `Язык: ${lang}${lead.browserLang ? ` (браузер ${lead.browserLang})` : ''}`,
      `Оставил заявку: ${local(lead.createdAt)} по Самарканду`,
    ],
    [lead.flat && `Квартира: ${lead.flat}`, lead.rooms && `Интересует: ${lead.rooms}`],
    [
      `Источник: ${sourceOf(lead)}`,
      lead.campaign && `Кампания: ${lead.campaign}`,
      lead.content && `Объявление: ${lead.content}`,
      lead.term && `Ключевое слово: ${lead.term}`,
      lead.referrer && `Пришёл с: ${lead.referrer}`,
      lead.landingPage && `Первая страница: https://${SITE}${lead.landingPage}`,
      lead.visitAt && `Зашёл на сайт: ${local(lead.visitAt)}${stay ? ` — пробыл ${stay}` : ''}`,
      lead.pagesCount > 0 && `Посмотрел страниц: ${lead.pagesCount}`,
      lead.pages && `Путь по сайту: ${lead.pages}`,
    ],
    [
      deviceOf(lead) && `Устройство: ${deviceOf(lead)}`,
      place && `Город по IP: ${place}`,
    ],
  ];
  return parts.map((p) => p.filter(Boolean).join('\n')).filter(Boolean).join(`\n${LINE}\n`);
}

/**
 * Создать заявку в MacroCRM.
 * @param {import('./normalize').Lead} lead
 * @returns {Promise<{skipped: boolean, id?: string}>}
 */
async function createLead(lead) {
  if (!isConfigured()) { return { skipped: true }; }

  const url = process.env.MACRO_API_URL || DEFAULT_URL;
  /* сайт из «Компания → Интеграции»: по его настройкам CRM распределяет заявку (как заявки с форм) */
  const domain = (process.env.MACRO_DOMAIN || SITE).trim();
  const tags = (process.env.MACRO_TAGS || `Сайт ${SITE}`).split(',').map((t) => t.trim()).filter(Boolean);

  /* канал «WWW (pari-residence.uz)», метки рекламы, отметки клика, адрес и браузер посетителя */
  const utm = { channel_type: 'www', channel_medium: 'website', channel_name: SITE };
  if (lead.source && lead.source !== 'direct') { utm.utm_source = lead.source; }
  if (lead.medium) { utm.utm_medium = lead.medium; }
  if (lead.campaign) { utm.utm_campaign = lead.campaign; }
  if (lead.content) { utm.utm_content = lead.content; }
  if (lead.term) { utm.utm_term = lead.term; }
  if (lead.gclid) { utm.google_gclid = lead.gclid; }
  if (lead.yclid) { utm.yandex_yclid = lead.yclid; }
  if (lead.fbclid) { utm.facebook_fbclid = lead.fbclid; }
  if (lead.ip) { utm.ip = lead.ip; }
  if (lead.userAgent) { utm.user_agent = lead.userAgent; }

  /* action 'lead' — тихая заявка без писем и без автозвонка клиенту */
  const base = {
    action: 'lead',
    name: lead.name || undefined,
    phones: [lead.phone],
    message: noteOf(lead),
    is_allow_personal_data: 1,
    utm,
  };
  const full = { ...base, domain, tags };

  const send = (payload) => fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cleanKey(process.env.MACRO_APP_SECRET)}`,
    },
    body: JSON.stringify(payload),
  });

  let res = await send(full);
  let text = await res.text();
  /* необязательные поля (сайт не заведён в интеграциях, тег не принят) не должны стоить заявки:
     при отказе 400/422 — кроме повтора того же клиента за минуту — шлём ещё раз без них */
  if ((res.status === 400 || res.status === 422) && !/duplicate/i.test(text)) {
    console.warn(`crm: macro отклонил полную заявку (${res.status}: ${text.slice(0, 200)}) — повтор без domain/tags`);
    res = await send(base);
    text = await res.text();
  }
  if (!res.ok) {
    throw new Error(`MacroCRM ${res.status}: ${text.slice(0, 300)}`);
  }

  let id;
  try {
    const data = JSON.parse(text);
    if (data && data.error) { throw new Error(`MacroCRM: ${String(data.message || '').slice(0, 300)}`); }
    id = data && data.estate && data.estate.id;
  } catch (e) {
    if (/^MacroCRM/.test(e.message)) { throw e; }
  }
  return { skipped: false, id: id ? String(id) : undefined };
}

module.exports = { createLead, isConfigured };
