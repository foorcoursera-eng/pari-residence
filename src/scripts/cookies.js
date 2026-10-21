/* ==========================================================================
   PARI Residence — баннер cookie (components/CookieBanner.astro), как initCookies у ERA:
   выбор уже сделан — баннера нет; иначе он выезжает снизу через 1,2 с после раскрытия первого экрана.
   «Принять» — запоминаем; «Отказаться» — запоминаем и выключаем сбор на этой странице: Google — запрет
   через consent mode, Метрика — флаг отключения счётчика и удаление её cookie, cookie Google — тоже.
   На следующих страницах при отказе счётчики не загружаются вовсе (Base.astro).
   ========================================================================== */
const KEY = 'pari-cookies';
const el = document.querySelector('[data-cookies]');
if (el) {
  let choice = null;
  try { choice = localStorage.getItem(KEY); } catch (e) { /* приватный режим: спросим, но не запомним */ }
  if (choice) el.remove();
  else {
    const show = () => {
      el.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-in')));
    };
    Promise.resolve(window.__pariLoader).then(() => setTimeout(show, 1200));

    /* cookie счётчиков: _ym_*, _ga, _ga_* — на этом домене и на домене уровнем выше */
    const wipe = () => {
      const host = location.hostname;
      const domains = ['', host, '.' + host, '.' + host.split('.').slice(-2).join('.')];
      document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => /^(_ym|_ga|_gid|_gat|_gcl)/.test(n)).forEach((n) => {
        domains.forEach((d) => { document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d ? '; domain=' + d : ''}`; });
      });
    };
    const decide = (value) => {
      try { localStorage.setItem(KEY, value); } catch (e) { /* не запомнили — спросим на следующей странице */ }
      if (value === 'declined') {
        window.PARI_COOKIES_DECLINED = true;
        const id = window.PARI_ANALYTICS && window.PARI_ANALYTICS.metrika;
        if (id) window['disableYaCounter' + id] = true;
        if (typeof window.gtag === 'function') window.gtag('consent', 'update', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
        wipe();
      }
      el.classList.remove('is-in');
      el.classList.add('is-out');
      setTimeout(() => el.remove(), 900);
    };
    el.querySelectorAll('[data-cookies-choice]').forEach((b) => b.addEventListener('click', () => decide(b.dataset.cookiesChoice)));
  }
}
