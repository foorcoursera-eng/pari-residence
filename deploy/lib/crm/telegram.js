/* ==========================================================================
   Доставка заявки в Telegram — основной канал, пока не подключена CRM.
   Токен и chat_id живут только в переменных окружения проекта на Vercel.
   Копия из pari-residence (lib/crm/telegram.js) для нового сайта pari-redesign:
   в сообщение добавлена строка «Сайт», чтобы при общем боте было видно, откуда заявка.
   ========================================================================== */

'use strict';

const NAMES = {
  ru: { title: 'Новая заявка — PARI Residence', name: 'Имя', phone: 'Телефон', page: 'Страница',
        source: 'Источник', campaign: 'Кампания', landing: 'Точка входа', referrer: 'Переход с',
        rooms: 'Интересует', flat: 'Квартира',
        device: 'Устройство', lang: 'Язык', site: 'Сайт', cta: 'Кнопка' },
};

/**
 * @param {import('./normalize').Lead} lead
 * @returns {Promise<void>}
 */
async function sendLead(lead) {
  const token = process.env.TG_BOT_TOKEN;
  const chatId = process.env.TG_CHAT_ID;
  if (!token || !chatId) {
    throw new Error('TG_BOT_TOKEN / TG_CHAT_ID не заданы в переменных окружения');
  }

  const L = NAMES.ru;
  const lines = [
    L.title,
    `${L.name}: ${lead.name}`,
    `${L.phone}: ${lead.phone}`,
    `${L.page}: ${lead.page || '/'}`,
  ];
  if (lead.site) { lines.splice(1, 0, `${L.site}: ${lead.site}`); }
  if (lead.rooms) { lines.splice(3, 0, `${L.rooms}: ${lead.rooms}`); }
  if (lead.flat) { lines.splice(3, 0, `${L.flat}: ${lead.flat}`); }
  if (lead.cta) { lines.push(`${L.cta}: «${lead.cta}»${lead.block ? ` — блок «${lead.block}»` : ''}`); }
  const src = [lead.source, lead.medium, lead.campaign].filter(Boolean).join(' / ');
  if (src) { lines.push(`${L.source}: ${src}`); }
  if (lead.content || lead.term) { lines.push(`${L.campaign}: ${[lead.content, lead.term].filter(Boolean).join(' / ')}`); }
  if (lead.landingPage && lead.landingPage !== lead.page) { lines.push(`${L.landing}: ${lead.landingPage}`); }
  if (lead.referrer) { lines.push(`${L.referrer}: ${lead.referrer}`); }
  if (lead.device) { lines.push(`${L.device}: ${lead.device}${lead.language ? ' · ' + lead.language : ''}`); }
  if (lead.city || lead.country) { lines.push(`Город по IP: ${[lead.city, lead.country].filter(Boolean).join(', ')}`); }
  if (lead.pagesCount > 1) { lines.push(`Страниц за визит: ${lead.pagesCount}`); }

  const send = (to) => fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: to, text: lines.join('\n'), disable_web_page_preview: true }),
  });

  let res = await send(chatId);
  if (res.ok) { return; }
  let text = await res.text();

  /* Обычную группу Телеграм может перевести в «супергруппу» (публичная ссылка, темы, история для новых
     участников…) — у неё новый номер, старый перестаёт работать. Новый номер приходит в ответе:
     отправляем туда же, а в лог пишем, на что заменить TG_CHAT_ID. */
  let to = null;
  try { to = JSON.parse(text).parameters.migrate_to_chat_id || null; } catch (e) { /* не JSON */ }
  if (to) {
    console.warn(`telegram: группа ${chatId} стала супергруппой — заявка ушла в ${to}; замените TG_CHAT_ID на ${to}`);
    res = await send(to);
    if (res.ok) { return; }
    text = await res.text();
  }
  throw new Error(`Telegram ${res.status}: ${text.slice(0, 300)}`);
}

module.exports = { sendLead };
