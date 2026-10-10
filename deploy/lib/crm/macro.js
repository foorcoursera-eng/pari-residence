/* ==========================================================================
   MacroCRM (API 2.0) — адаптер.

   Документация: https://api.macroserver.ru/docs/api/v2/
   Метод: POST /v2/estateBuy/create, JSON, авторизация Bearer.
   Сервер — узбекский api.macroserver.uz (аккаунт PARI там, 10.10.2026 подсказал владелец):
   на api.macroserver.ru ключ этого аккаунта отвечал 401 «Unauthorized request».

   Переменные окружения (задаются в настройках проекта на Vercel, не в коде):
     MACRO_APP_SECRET  — API-ключ вида macro-<номер>-<значение> (обязательно)
     MACRO_API_URL     — адрес метода, по умолчанию https://api.macroserver.uz/v2/estateBuy/create
     MACRO_DOMAIN      — сайт из «Компания → Интеграции» (необязательно; влияет на распределение заявки)

   Без MACRO_APP_SECRET адаптер молча пропускается.
   ========================================================================== */

'use strict';

const DEFAULT_URL = 'https://api.macroserver.uz/v2/estateBuy/create';

const isConfigured = () => Boolean(process.env.MACRO_APP_SECRET);

/* В переменную могли вставить строку целиком: «Authorization: Bearer macro-…» */
const cleanKey = (raw) => String(raw || '').trim().replace(/^authorization:\s*/i, '').replace(/^bearer\s+/i, '');

/**
 * Создать заявку в MacroCRM.
 * @param {import('./normalize').Lead} lead
 * @returns {Promise<{skipped: boolean, id?: string}>}
 */
async function createLead(lead) {
  if (!isConfigured()) { return { skipped: true }; }

  const url = process.env.MACRO_API_URL || DEFAULT_URL;
  const domain = (process.env.MACRO_DOMAIN || '').trim();

  const message = [
    lead.flat && `Выбрана на генплане: ${lead.flat}`,
    lead.rooms && `Интересует: ${lead.rooms}`,
    lead.page && `Страница: ${lead.page}`,
    lead.device && `Устройство: ${lead.device}`,
  ].filter(Boolean).join('\n');

  const utm = {};
  if (lead.source && lead.source !== 'direct') { utm.utm_source = lead.source; }
  if (lead.medium) { utm.utm_medium = lead.medium; }
  if (lead.campaign) { utm.utm_campaign = lead.campaign; }
  if (lead.content) { utm.utm_content = lead.content; }
  if (lead.term) { utm.utm_term = lead.term; }

  /* action 'lead' — тихая заявка без писем и без автозвонка клиенту */
  const payload = {
    action: 'lead',
    name: lead.name || undefined,
    phones: [lead.phone],
    message: message || undefined,
    is_allow_personal_data: 1,
  };
  if (domain) { payload.domain = domain; }
  if (Object.keys(utm).length) { payload.utm = utm; }

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cleanKey(process.env.MACRO_APP_SECRET)}`,
    },
    body: JSON.stringify(payload),
  });

  const text = await res.text();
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
