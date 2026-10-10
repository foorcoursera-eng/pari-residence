/* ==========================================================================
   Приведение заявки к единому виду перед отправкой в CRM.
   ========================================================================== */

'use strict';

/**
 * Узбекский номер к виду +998XXXXXXXXX.
 * «90 123 45 67», «+998 90 123 45 67», «998901234567» → +998901234567.
 * Если формат непонятен — возвращаем исходную строку с плюсом, ничего не выдумывая.
 * @param {string} raw
 * @returns {string}
 */
function normalizePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 9) { return '+998' + digits; }
  if (digits.length === 12 && digits.startsWith('998')) { return '+' + digits; }
  if (digits.length === 13 && digits.startsWith('9998')) { return '+' + digits.slice(1); }
  return digits ? '+' + digits : '';
}

/**
 * @typedef {Object} Lead
 * @property {string} name
 * @property {string} phone            нормализованный, +998XXXXXXXXX
 * @property {string} phoneRaw         как ввёл человек
 * @property {string} rooms            интересующая комнатность, если выбрал
 * @property {string} flat             квартира, выбранная на генплане (корпус, этаж, номер)
 * @property {string} source           utm_source или 'direct'
 * @property {string} medium
 * @property {string} campaign
 * @property {string} content
 * @property {string} term
 * @property {string} landingPage      первая страница визита
 * @property {string} page             страница, с которой отправлена форма
 * @property {string} referrer
 * @property {string} device
 * @property {string} language
 * @property {string} site             с какого сайта заявка (новый дизайн — «pari-redesign»)
 * @property {string} cta              кнопка, которой открыли окно заявки («Записаться на встречу», «Выбрать квартиру»…)
 * @property {string} block            блок страницы, где была кнопка (заголовок секции)
 * @property {string} title            заголовок страницы
 * @property {string} visitAt          начало визита, ISO-8601 (из браузера)
 * @property {string} gclid            отметка клика Google Ads
 * @property {string} yclid            отметка клика Яндекс Директа
 * @property {string} fbclid           отметка клика Facebook / Instagram
 * @property {string} pages            путь по сайту за визит: «/ → /apartments/ → …»
 * @property {number} pagesCount       сколько страниц посмотрел
 * @property {string} browserLang      язык браузера (ru-RU, uz-UZ…)
 * @property {string} city             город по IP (Vercel)
 * @property {string} country          страна по IP, код (UZ, RU…)
 * @property {string} ip               адрес посетителя (из заголовков запроса, не из формы)
 * @property {string} userAgent        браузер посетителя (из заголовков запроса)
 * @property {string} createdAt        ISO-8601
 */

const clip = (v, n) => String(v == null ? '' : v).trim().slice(0, n);

/**
 * @param {Object} body тело запроса
 * @param {{ip?: string, userAgent?: string, city?: string, country?: string}} [meta] сведения из самого запроса — их форма не присылает
 * @returns {Lead}
 */
function toLead(body, meta = {}) {
  return {
    name: clip(body.name, 120),
    phone: normalizePhone(body.phone),
    phoneRaw: clip(body.phone, 40),
    rooms: clip(body.rooms, 40),
    flat: clip(body.flat, 160),
    source: clip(body.utm_source, 120) || 'direct',
    medium: clip(body.utm_medium, 120),
    campaign: clip(body.utm_campaign, 120),
    content: clip(body.utm_content, 120),
    term: clip(body.utm_term, 120),
    landingPage: clip(body.landing_page, 200),
    page: clip(body.page, 200),
    referrer: clip(body.referrer, 200),
    device: clip(body.device, 20),
    language: clip(body.language, 5),
    site: clip(body.site, 60),
    cta: clip(body.cta, 80),
    block: clip(body.block, 120),
    title: clip(body.title, 160),
    visitAt: clip(body.visit_at, 40),
    gclid: clip(body.gclid, 200),
    yclid: clip(body.yclid, 200),
    fbclid: clip(body.fbclid, 300),
    pages: clip(body.pages, 900),
    pagesCount: Math.max(0, Math.min(999, parseInt(body.pages_count, 10) || 0)),
    browserLang: clip(body.browser_lang, 20),
    city: clip(meta.city, 80),
    country: clip(meta.country, 4),
    ip: clip(meta.ip, 64),
    userAgent: clip(meta.userAgent, 300),
    createdAt: new Date().toISOString(),
  };
}

module.exports = { normalizePhone, toLead };
