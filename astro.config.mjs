// @ts-check
import { defineConfig } from 'astro/config';
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/* Скрипты страницы — модули: Base.js сам импортирует общий кусок animate.js, и браузер
   узнаёт о нём только после загрузки Base.js (на медленной сети +1,2 с до DOMContentLoaded).
   После сборки дописываем в <head> каждой страницы <link rel="modulepreload"> на всю цепочку
   её модулей — все куски грузятся параллельно. */
const modulePreload = () => ({
  name: 'pari-modulepreload',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const root = fileURLToPath(dir);
      const deps = (file, seen = new Set()) => {
        if (seen.has(file)) return seen;
        seen.add(file);
        let js = '';
        try { js = readFileSync(join(root, '_astro', file), 'utf8'); } catch { return seen; }
        for (const m of js.matchAll(/(?:from|import)\s*"\.\/([^"]+\.js)"/g)) deps(m[1], seen);
        return seen;
      };
      const walk = (d) => readdirSync(d).forEach((n) => {
        const p = join(d, n);
        if (statSync(p).isDirectory()) return walk(p);
        if (!n.endsWith('.html')) return;
        let html = readFileSync(p, 'utf8');
        const all = new Set();
        for (const m of html.matchAll(/<script type="module" src="\/_astro\/([^"]+\.js)"/g)) deps(m[1]).forEach((f) => all.add(f));
        if (!all.size) return;
        const links = [...all].map((f) => `<link rel="modulepreload" href="/_astro/${f}">`).join('');
        html = html.replace('</head>', `${links}</head>`);
        writeFileSync(p, html);
      });
      walk(root);
      writeSitemap(root);
    },
  },
});

/* sitemap.xml для pari-residence.uz: все страницы, у каждой — альтернативы на других языках.
   lastmod — дата последнего изменения содержания страницы, а не дата сборки (дата сборки у всех адресов
   сообщала бы, что на каждом деплое изменился весь сайт, и поисковики перестают доверять такому lastmod).
   Содержание — заголовок, описание, канонический адрес и альтернативы, структурированные данные, видимый
   текст <main> и картинки с подписями; скрипты, стили и хеши сборки не учитываются. Отпечаток и дата каждой
   страницы хранятся в src/data/lastmod.json: изменилось содержание — дата сборки становится новой датой.
   Файл обновляется сборкой, его нужно коммитить вместе с изменениями страниц. */
const ORIGIN = 'https://pari-residence.uz';
const LANGS = ['ru', 'uz', 'en', 'fr'];
const LASTMOD = fileURLToPath(new URL('./src/data/lastmod.json', import.meta.url));
const signature = (html) => {
  const pick = (re) => (html.match(re) || [])[1] || '';
  const head = [pick(/<title>([\s\S]*?)<\/title>/), pick(/name="description" content="([^"]*)"/), pick(/rel="canonical" href="([^"]*)"/)].join('|');
  const alts = [...html.matchAll(/hreflang="([^"]*)" href="([^"]*)"/g)].map((m) => m[1] + m[2]).join(',');
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('');
  const main = ((html.match(/<main[\s\S]*<\/main>/) || [''])[0]).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
  const imgs = [...main.matchAll(/<img[^>]*>/g)].map((m) => ((m[0].match(/\ssrc="([^"]*)"/) || [])[1] || '') + '#' + ((m[0].match(/\salt="([^"]*)"/) || [])[1] || '')).join(',');
  /* год в копирайте подвала — не изменение содержания (Google: такие правки lastmod не меняют) */
  const text = main.replace(/<[^>]+>/g, ' ').replace(/©\s*\d{4}/g, '©').replace(/\s+/g, ' ').trim();
  return createHash('sha1').update([head, alts, ld, imgs, text].join('\n')).digest('hex').slice(0, 16);
};
function writeSitemap(root) {
  const pages = [];
  const sig = {};
  const walk = (d) => readdirSync(d).forEach((n) => {
    const p = join(d, n);
    if (statSync(p).isDirectory()) return walk(p);
    if (n !== 'index.html') return;
    const rel = '/' + p.slice(root.length).split(/[\\/]+/).filter(Boolean).join('/').replace(/index\.html$/, '');
    if (rel.startsWith('/404')) return;
    /* в карте — только индексируемые страницы, канонический адрес которых — они сами */
    const html = readFileSync(p, 'utf8');
    if (/<meta name="robots" content="[^"]*noindex/.test(html)) return;
    if (!html.includes(`<link rel="canonical" href="${ORIGIN}${rel}"`)) return;
    pages.push(rel);
    sig[rel] = signature(html);
  });
  walk(root);
  /* даты изменения содержания */
  let state = {};
  try { state = JSON.parse(readFileSync(LASTMOD, 'utf8')); } catch { /* первая сборка */ }
  const today = new Date().toISOString().slice(0, 10);
  const next = {};
  pages.sort().forEach((u) => { next[u] = state[u] && state[u].h === sig[u] ? state[u] : { h: sig[u], d: today }; });
  const out = JSON.stringify(next, null, 1) + '\n';
  if (JSON.stringify(state, null, 1) + '\n' !== out) writeFileSync(LASTMOD, out);
  const split = (u) => { const m = u.match(/^\/(uz|en|fr)(\/.*)$/); return m ? [m[1], m[2]] : ['ru', u]; };
  const byBase = new Map();
  pages.forEach((u) => { const [l, b] = split(u); if (!byBase.has(b)) byBase.set(b, {}); byBase.get(b)[l] = u; });
  const NL = '\n';
  const urls = [];
  byBase.forEach((alts, base) => {
    const prio = base === '/' ? '1.0' : base === '/apartments/' ? '0.9' : '0.6';
    Object.values(alts).forEach((u) => {
      const links = LANGS.filter((l) => alts[l]).map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${ORIGIN}${alts[l]}"/>`);
      if (alts.ru) links.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${ORIGIN}${alts.ru}"/>`);
      urls.push(['  <url>', `    <loc>${ORIGIN}${u}</loc>`, `    <lastmod>${next[u].d}</lastmod>`, ...links, `    <priority>${prio}</priority>`, '  </url>'].join(NL));
    });
  });
  writeFileSync(join(root, 'sitemap.xml'), ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">', ...urls, '</urlset>', ''].join(NL));
}

// https://astro.build/config
export default defineConfig({
  /* CSS сайта — прямо в HTML: первая отрисовка не ждёт отдельных файлов стилей
     (на медленной мобильной сети это секунды белого экрана); ~12 КБ в сжатом виде */
  build: { inlineStylesheets: 'always' },
  integrations: [modulePreload()],
  /* ядро, которое нужно общему коду всех страниц (цикл кадров, появление, догоняние, Motion), — одним файлом:
     иначе оно дробилось на полдюжины файлов по 0,3–9 КБ, по запросу на каждый */
  vite: {
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (/[\\/]src[\\/]scripts[\\/](ticker|smooth|reveal)\.js$/.test(id) || /[\\/]node_modules[\\/](motion|motion-dom|motion-utils|framer-motion)[\\/]/.test(id)) return 'core';
          },
        },
      },
    },
  },
});
