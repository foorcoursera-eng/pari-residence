/* Регрессионные проверки собранного сайта: каждая — по ошибке, найденной при аудите 26.09.2026.
   Заявки не уходят никуда: ответ /api/lead/ подменяется в браузере, сервер тестов на /api/* отвечает 503.
   Счётчики (GA, Метрика) в тестах отключены. */
import { test, expect } from '@playwright/test';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const MOBILE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };

test.beforeEach(async ({ page }) => {
  await page.route(/googletagmanager\.com|google-analytics\.com|mc\.yandex\.ru/, (r) => r.abort());
});

/* страница открыта: загрузочного экрана нет или он убран */
async function open(page, url) {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => {
    const p = document.querySelector('[data-preloader]');
    return !p || p.classList.contains('is-done') || getComputedStyle(p).display === 'none';
  }, null, { timeout: 15_000 });
}
const focused = (page) => page.evaluate(() => {
  const a = document.activeElement;
  return a ? (a.id || a.getAttribute('data-menu-btn') !== null && 'menu-btn' || a.className) : null;
});

test.describe('загрузочный экран', () => {
  test('без JavaScript не закрывает страницу', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto('/', { waitUntil: 'load' });
    await expect(page.locator('[data-preloader]')).toBeHidden();
    await expect(page.locator('main')).toBeVisible();
    await ctx.close();
  });

  test('открывается, даже если скрипты страницы не загрузились', async ({ page }) => {
    await page.route('**/_astro/*.js', (r) => r.abort());
    await page.goto('/apartments/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('[data-preloader]')).toBeHidden({ timeout: 6_000 });
    await expect(page.locator('.apts_h1')).toBeVisible();
  });

  test('в сессии показывается один раз: на следующей странице его нет', async ({ page }) => {
    await open(page, '/');
    await page.goto('/apartments/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveClass(/pre-skip/);
    await expect(page.locator('[data-preloader]')).toBeHidden();
  });
});

test.describe('меню телефона', () => {
  test.use(MOBILE);

  test('страница под меню недоступна, Escape возвращает фокус на «Меню»', async ({ page }) => {
    await open(page, '/');
    const btn = page.locator('[data-menu-btn]');
    await btn.click();
    await expect(btn).toHaveAttribute('aria-expanded', 'true');
    expect(await page.evaluate(() => document.querySelector('main').inert)).toBe(true);
    await page.keyboard.press('Escape');
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
    expect(await page.evaluate(() => document.querySelector('main').inert)).toBe(false);
    expect(await focused(page)).toBe('menu-btn');
  });

  test('окно записи, открытое из меню, после закрытия возвращает фокус на «Меню»', async ({ page }) => {
    await open(page, '/');
    await page.locator('[data-menu-btn]').click();
    await page.locator('.mnav [data-open-dialog]').click();
    await expect(page.locator('[data-dialog]')).toHaveAttribute('open', '');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-dialog]')).not.toHaveAttribute('open', '');
    await expect.poll(() => focused(page)).toBe('menu-btn');
  });
});

test.describe('заявка', () => {
  async function openForm(page, url = '/') {
    await open(page, url);
    await page.locator('.header-nav [data-open-dialog]').click();
    await expect(page.locator('#lead-name')).toBeFocused();
  }
  const fill = async (page) => {
    await page.fill('#lead-name', 'Тест');
    await page.fill('#lead-phone', '901234567');
    await page.check('#lead-consent');
  };

  test('ошибки связаны с полями, фокус — на первое неверное поле', async ({ page }) => {
    await openForm(page);
    await page.locator('[data-submit]').click();
    await expect(page.locator('#lead-name')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#lead-phone')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#lead-consent')).toHaveAttribute('aria-describedby', 'lead-consent-err');
    await expect(page.locator('#lead-consent-err')).toBeVisible();
    await expect(page.locator('#lead-name')).toBeFocused();
  });

  test('«Спасибо» — только после ответа сервера 200, при ошибке данные остаются', async ({ page }) => {
    let status = 502;
    await page.route('**/api/lead/', (r) => r.fulfill({ status, contentType: 'application/json', body: status === 200 ? '{"ok":true}' : '{"ok":false}' }));
    await openForm(page);
    const st = page.locator('[data-status]');
    await fill(page);
    await page.locator('[data-submit]').click();
    await expect(st).toHaveText(await st.getAttribute('data-fail'));
    await expect(page.locator('#lead-name')).toHaveValue('Тест');
    status = 200;
    await page.locator('[data-submit]').click();
    await expect(st).toHaveText(await st.getAttribute('data-ok'));
  });

  test('сервер не отвечает — через 15 с ошибка, кнопка снова доступна', async ({ page }) => {
    await page.route('**/api/lead/', () => { /* ответа нет */ });
    await openForm(page);
    await fill(page);
    await page.clock.install();
    await page.locator('[data-submit]').click();
    const st = page.locator('[data-status]');
    await expect(st).toHaveText(await st.getAttribute('data-sending'));
    await expect(page.locator('[data-submit]')).toBeDisabled();
    await page.clock.runFor(15_500);
    await expect(st).toHaveText(await st.getAttribute('data-fail'));
    await expect(page.locator('[data-submit]')).toBeEnabled();
  });

  /* 01.10: поле-ловушка звалось company и было лишь визуально скрыто — автозаполнение (Safari «Контакт»,
     профиль Chrome с организацией) вписывало туда компанию, и форма молча ничего не отправляла */
  test('ловушка для ботов не отрисована, заявка уходит и при заполненной ловушке — решает сервер', async ({ page }) => {
    const bodies = [];
    await page.route('**/api/lead/', async (r) => { bodies.push(JSON.parse(r.request().postData())); await r.fulfill({ status: 200, body: '{"ok":true}' }); });
    await openForm(page);
    const hp = page.locator('[data-lead-form] input[name="pari_hp"]');
    await expect(hp).toBeHidden();
    expect(await page.locator('[data-lead-form] input[name="company"]').count()).toBe(0);
    await fill(page);
    await hp.evaluate((el) => { el.value = 'ООО Ромашка'; });
    await page.locator('[data-submit]').click();
    const st = page.locator('[data-status]');
    await expect(st).toHaveText(await st.getAttribute('data-ok'));
    expect(bodies.map((b) => b.company)).toEqual(['ООО Ромашка']);
  });

  /* 09.10: с телефона «невозможно оставить заявку»: клавиатура закрывала визитку, номер принимался только узбекский,
     страницы «Спасибо» не было. Клавиатура — уменьшением видимой высоты (так делает Chrome на Android) */
  test('телефон: визитка целиком над клавиатурой, номер любой страны, после отправки — страница «Спасибо»', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await page.route(/googletagmanager\.com|google-analytics\.com|mc\.yandex\.ru/, (r) => r.abort());
    const bodies = [];
    await page.route('**/api/lead/', (r) => { bodies.push(r.request().postDataJSON()); r.fulfill({ status: 200, body: '{"ok":true}' }); });
    await open(page, '/');
    await page.locator('[data-menu-btn]').click();
    await page.locator('.mnav [data-open-dialog]').click();
    await page.locator('#lead-name').tap();
    await page.setViewportSize({ width: 375, height: 360 });
    await expect(page.locator('[data-dialog]')).toHaveClass(/is-kb/);
    await page.keyboard.type('Тест');
    for (const sel of ['#lead-name', '#lead-phone', '#lead-consent', '[data-submit]']) {
      await expect.poll(() => page.locator(sel).evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= visualViewport.height; }), sel).toBe(true);
    }
    await page.locator('#lead-phone').tap();
    await page.keyboard.type('+7 916 123 45 67');
    await page.setViewportSize({ width: 375, height: 667 });
    await page.locator('#lead-consent').check();
    await page.locator('[data-submit]').click();
    await page.waitForURL(/\/thanks\/$/);
    expect(bodies.map((b) => b.phone)).toEqual(['79161234567']);
    await expect(page.locator('h1')).toHaveText('Спасибо!');
    await ctx.close();
  });

  test('невысокий телефон: ответ под кнопкой прокручивается в поле зрения, в покое у карточки нет 3D', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 553 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await page.route(/googletagmanager\.com|google-analytics\.com|mc\.yandex\.ru/, (r) => r.abort());
    await page.route('**/api/lead/', (r) => r.fulfill({ status: 200, body: '{"ok":true}' }));
    await open(page, '/');
    await page.locator('[data-menu-btn]').click();
    await page.locator('.mnav [data-open-dialog]').click();
    /* 09.10: на сенсорном экране курсор в поле сам не ставится — иначе клавиатура закрывала визитку ещё до того,
       как человек её увидел */
    await expect(page.locator('[data-dialog]')).toHaveAttribute('open', '');
    await expect(page.locator('#lead-name')).not.toBeFocused();
    await expect.poll(() => page.locator('[data-dialog-card]').evaluate((el) => getComputedStyle(el).transform)).toBe('none');
    await page.locator('[data-submit]').click();                       /* пусто — под полями ошибки, карточка выше экрана */
    await fill(page);
    await page.locator('[data-submit]').click();
    const st = page.locator('[data-status]');
    await expect(st).toHaveText(await st.getAttribute('data-ok'));
    await expect.poll(() => st.evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight)).toBe(true);
    await ctx.close();
  });

  /* 16.11.2026: квартиру не выбирают — уходят планировка и её этажи */
  test('со страницы планировки уходят тип, площадь и этажи (не текст разметки)', async ({ page }) => {
    let body = null;
    await page.route('**/api/lead/', async (r) => { body = JSON.parse(r.request().postData()); await r.fulfill({ status: 200, body: '{"ok":true}' }); });
    await open(page, '/apartments/2-6708/?flat=4-45');
    await page.locator('.apt_info [data-open-dialog]').click();
    await fill(page);
    await page.locator('[data-submit]').click();
    await expect.poll(() => body && body.flat).toBe('2-комнатная, 67,08 м² — с 3 по 13 этаж');
  });
});

test.describe('каталог', () => {
  /* 28.09: вставки — «Архитектура», падел-корт и парковка на первой странице, сад и white-box — после «Показать ещё»;
     кадры — вертикальные, из исходников полного разрешения (не растянутые 800×400) */
  test('вставки: падел и парковка на первой странице, всего пять', async ({ page }) => {
    await open(page, '/apartments/');
    await expect(page.locator('.abenefit h3')).toHaveText(['Архитектура', 'Падел-корт', 'Парковка']);
    await expect(page.locator('.abenefit img').first()).toHaveAttribute('srcset', /apt-arch3-1100\.webp 1100w/);
    await page.locator('[data-apts-more]').click();
    await expect(page.locator('.abenefit')).toHaveCount(5);
  });

  test('неверные параметры адреса отбрасываются', async ({ page }) => {
    await open(page, '/apartments/?type=9&ent=99&sort=zzz');
    await expect(page.locator('[data-apts-count]')).toHaveText('62');
    await expect(page).toHaveURL(/\/apartments\/$/);
    await expect(page.locator('.acard')).toHaveCount(24);
  });

  /* 16.11.2026: карточка — планировка: без номера квартиры и подъезда, с этажами; фильтра «Подъезд» нет */
  test('карточки планировок: 62, этажи вместо подъезда, ссылка без ?flat=', async ({ page }) => {
    await open(page, '/apartments/?ent=4');
    await expect(page).toHaveURL(/\/apartments\/$/);
    await expect(page.locator('[data-apts-count]')).toHaveText('62');
    await expect(page.locator('[data-select="ent"]')).toHaveCount(0);
    await expect(page.locator('.acard_data').first()).toHaveText(/^с \d+ по \d+ этаж$|^\d+ этаж$/);
    expect(await page.locator('.acard').evaluateAll((a) => a.every((x) => /^\/apartments\/[s\d]-\d+\/$/.test(x.getAttribute('href'))))).toBe(true);
    expect(await page.locator('.apts_list').textContent()).not.toMatch(/подъезд|№/);
  });

  test('«Показать ещё», переход в квартиру и назад: список и место сохраняются', async ({ page }) => {
    await open(page, '/apartments/');
    await page.locator('[data-apts-more]').click();
    await expect(page.locator('.acard')).toHaveCount(48);
    await page.locator('[data-apts-more]').click();
    await expect(page.locator('.acard')).toHaveCount(62);
    await page.waitForTimeout(1500);                                 /* въезд новых карточек закончился */
    await page.evaluate(() => window.scrollTo(0, Math.round(document.documentElement.scrollHeight * .45)));
    await page.waitForTimeout(600);
    const before = await page.evaluate(() => {
      const c = [...document.querySelectorAll('.acard')].find((a) => a.getBoundingClientRect().top > 120);
      return { y: Math.round(scrollY), id: c.dataset.id, top: Math.round(c.getBoundingClientRect().top) };
    });
    await page.locator(`.acard[data-id="${before.id}"]`).evaluate((el) => el.click());   /* без автопрокрутки Playwright */
    await page.waitForURL(/\/apartments\/[s\d]-\d+\/$/);
    await page.goBack();
    await expect(page.locator('.acard')).toHaveCount(62);
    await expect.poll(() => page.evaluate(() => Math.round(scrollY))).toBe(before.y);
    const top = await page.locator(`.acard[data-id="${before.id}"]`).evaluate((el) => Math.round(el.getBoundingClientRect().top));
    expect(Math.abs(top - before.top)).toBeLessThan(3);
  });

  test.describe('телефон', () => {
    test.use(MOBILE);
    test('счётчик квартир на экране', async ({ page }) => {
      await open(page, '/apartments/');
      await expect(page.locator('[data-apts-count]')).toBeInViewport({ ratio: 1 });
    });

    /* 29.09: сразу и с высоким приоритетом грузится только чертёж первой карточки (на телефоне — единственной
       на первом экране); раньше eager были первые шесть, все по 900 px */
    test('картинки карточек: первая — сразу и с приоритетом, остальные — лениво, размер по ширине', async ({ page }) => {
      await open(page, '/apartments/');
      const imgs = page.locator('.acard_img img');
      await expect(imgs.first()).toHaveAttribute('fetchpriority', 'high');
      await expect(imgs.first()).toHaveAttribute('loading', 'eager');
      expect(await imgs.evaluateAll((a) => a.slice(1).every((i) => i.loading === 'lazy' && !i.hasAttribute('fetchpriority')))).toBe(true);
      const first = await imgs.first().evaluate((i) => ({ src: i.currentSrc, w: i.getBoundingClientRect().width, dpr: devicePixelRatio }));
      expect(first.src).toMatch(/-(480|640|800)\.webp$/);
      expect(first.w).toBeGreaterThan(250);
    });
  });

  /* 29.09: разметка карточек в HTML и после перестройки списка — одна функция (scripts/acard.js) */
  test('карточка после фильтра и сброса — та же разметка, что в HTML', async ({ page }) => {
    await open(page, '/apartments/');
    const ssr = await page.locator('.acard').nth(3).evaluate((a) => a.outerHTML.replace(/\sstyle="[^"]*"|\s?is-in/g, ''));
    await page.locator('[data-select="type"] [data-select-btn]').click();
    await page.locator('[data-select="type"] [data-select-item="2"]').click();
    await expect(page).toHaveURL(/type=2/);
    await page.locator('[data-apts-reset]').click();
    await expect(page.locator('.acard')).toHaveCount(24);
    await expect.poll(() => page.locator('.acard').nth(3).evaluate((a) => a.outerHTML.replace(/\sstyle="[^"]*"|\s?is-in/g, ''))).toBe(ssr);
  });

  /* 29.09: каталог при открытии переписывал адрес без utm_*, yclid, gclid — источник рекламы терялся
     и в заявке, и для счётчиков */
  test('метки рекламы остаются в адресе и попадают в контекст визита', async ({ page }) => {
    await open(page, '/apartments/?utm_source=ya&utm_campaign=test&yclid=123&type=2');
    await expect(page).toHaveURL(/utm_source=ya/);
    await expect(page).toHaveURL(/yclid=123/);
    await page.locator('[data-select="sort"] [data-select-btn]').click();
    await page.locator('[data-select="sort"] [data-select-item="asc"]').click();
    await expect(page).toHaveURL(/sort=asc/);
    await expect(page).toHaveURL(/utm_campaign=test/);
    const visit = await page.evaluate(() => JSON.parse(sessionStorage.getItem('pari-visit')));
    expect(visit.utm_source).toBe('ya');
    expect(visit.landing_page).toContain('yclid=123');
  });
});

test.describe('главная', () => {
  test('знак PARI на линии пути не растянут', async ({ page }) => {
    await open(page, '/');
    const r = await page.evaluate(() => {
      const map = document.querySelector('.concept-path_map > svg').getBoundingClientRect();
      const mark = document.querySelector('.concept-path_map > svg svg').getBoundingClientRect();
      return mark.width / map.width;
    });
    expect(r).toBeLessThan(.1);
  });

  /* 28.09: цикл кадров спит в покое, и часы Lenis получали «прошедшие» секунды разом —
     первый щелчок колеса после паузы перескакивал весь шаг за один кадр */
  test('первый щелчок колеса после паузы доезжает плавно, а не прыгает', async ({ page }) => {
    await open(page, '/');
    await page.mouse.move(700, 450);
    await page.waitForTimeout(2500);
    const y0 = await page.evaluate(() => scrollY);
    await page.mouse.wheel(0, 100);
    await page.waitForTimeout(60);
    const early = await page.evaluate((y0) => scrollY - y0, y0);
    await page.waitForTimeout(1600);
    const full = await page.evaluate((y0) => scrollY - y0, y0);
    expect(full).toBeGreaterThan(0);
    expect(early).toBeLessThan(full * .7);
  });

  /* 28.09: старый кадр сжимался с одной стороны, новый рос с другой — посередине смены открывался пустой фон */
  test('смена вкладки удобств: новый кадр входит по краю старого, без просвета', async ({ page }) => {
    await open(page, '/');
    await page.evaluate(() => { const s = document.querySelector('.amen'); window.scrollTo(0, s.getBoundingClientRect().top + scrollY); });
    await page.waitForTimeout(800);
    await page.locator('[data-tab]').nth(1).click();
    /* по ходу смены верхняя и нижняя строки кадра целиком закрыты хотя бы одним кадром
       (маски кадров — из вычисленного clip-path: polygon у шторки, inset у прежней смены) */
    for (const t of [350, 600, 850]) {
      await page.waitForTimeout(t === 350 ? 350 : 250);
      const holes = await page.evaluate(() => {
        const spans = (el) => {
          const c = getComputedStyle(el).clipPath, w = el.offsetWidth || 1;
          const pc = (v) => (v.endsWith('%') ? parseFloat(v) : parseFloat(v) / w * 100);
          if (c === 'none') return [[0, 100], [0, 100]];
          let m = c.match(/^polygon\((.*)\)$/);
          if (m) {
            const pts = m[1].split(',').map((s) => s.trim().split(/\s+/)).map(([x, y]) => [pc(x), parseFloat(y)]);
            const row = (yy) => { const xs = pts.filter((p) => p[1] === yy).map((p) => p[0]); return xs.length ? [Math.min(...xs), Math.max(...xs)] : [0, 0]; };
            return [row(0), row(100)];
          }
          m = c.match(/^inset\((.*)\)$/);
          if (m) { const v = m[1].split(/\s+/); const r = pc(v[1] ?? v[0]), l = pc(v[3] ?? v[1] ?? v[0]); return [[l, 100 - r], [l, 100 - r]]; }
          return [[0, 100], [0, 100]];
        };
        const all = [...document.querySelectorAll('[data-tab-img]')].map(spans);
        const out = [];
        [0, 1].forEach((row) => [1, 10, 25, 40, 50, 60, 75, 90, 99].forEach((x) => {
          if (!all.some((s) => s[row][0] <= x && x <= s[row][1])) out.push(`${row ? 'низ' : 'верх'} ${x}%`);
        }));
        return out;
      });
      expect(holes, `на ${t} мс без кадра: ${holes}`).toEqual([]);
    }
    await expect(page.locator('[data-tab-text]').nth(1)).toHaveClass(/is-active/);
  });

  /* 28.09: ветка вишни — WebGL; 09.10 — живые розы; с 10.10 — каскады сакуры как цветы ERA (видео с прозрачностью
     в WebGL); без WebGL остаётся картинка */
  test('каскад сакуры оживает: холст вместо неподвижной картинки, размер и место как у ERA', async ({ page }) => {
    await open(page, '/');
    const gl = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl'));
    test.skip(!gl, 'в этом браузере нет WebGL — остаётся картинка');
    /* ERA apart-info: один куст из левого нижнего угла блока, квадрат в половину ширины экрана */
    await page.evaluate(() => { const s = document.querySelector('.statement'); scrollTo(0, s.getBoundingClientRect().bottom + scrollY - innerHeight); });
    const fl = page.locator('.statement .flower');
    await expect(fl).toHaveCount(1);
    await expect(fl).toHaveClass(/is-gl/, { timeout: 10_000 });
    await expect(page.locator('.statement .flower canvas.flower_gl')).toHaveCount(1);
    const box = await fl.evaluate((el) => ({ w: el.offsetWidth, vw: innerWidth, left: el.offsetLeft }));
    expect(Math.abs(box.w - box.vw / 2)).toBeLessThan(2);               /* 800 из 1600 */
    expect(box.left).toBeLessThan(0);                                     /* срез — за левым краем */
  });

  /* 29.09: скрытые в раскладке холсты лепестков (display:none) давали нулевой прямоугольник в 0,0 и считались
     видимыми — лепестки рисовались в пустоту, и цикл кадров главной не засыпал никогда, даже вверху страницы */
  for (const [name, use] of [['ПК', {}], ['телефон', MOBILE]]) {
    test.describe(name, () => {
      test.use(use);
      test('вверху главной в покое кадры не рисуются', async ({ page }) => {
        await page.addInitScript(() => {
          const raf = window.requestAnimationFrame.bind(window);
          window.__frames = 0;
          window.requestAnimationFrame = (cb) => raf((t) => { window.__frames++; cb(t); });
        });
        await open(page, '/');
        await page.waitForTimeout(3500);                              /* появление первого экрана закончилось */
        const n0 = await page.evaluate(() => window.__frames);
        await page.waitForTimeout(1500);
        const n1 = await page.evaluate(() => window.__frames);
        expect(n1 - n0).toBeLessThan(5);
      });
    });
  }

  /* 29.09: каллиграфия — подмножество 10 КБ вместо полного набора 39 КБ; диапазоны файлов не пересекаются,
     иначе Chrome качает оба */
  test('каллиграфия: грузится только подмножество с буквами надписей', async ({ page }) => {
    const fonts = [];
    page.on('request', (r) => { if (/pinyon/.test(r.url())) fonts.push(r.url().split('/').pop()); });
    await open(page, '/');
    await page.waitForTimeout(1500);
    expect(fonts).toEqual(['pinyon-script-site2.woff2']);
  });

  /* 29.09: библиотеки счётчиков загружаются после раскрытия первого экрана, а не в <head> */
  test('счётчики: библиотеки подключаются после раскрытия, очереди команд — сразу', async ({ page }) => {
    const html = await (await page.request.get('/')).text();
    expect(html).not.toMatch(/<script[^>]+src="https:\/\/(www\.googletagmanager\.com|mc\.yandex\.ru)/);
    expect(html).toContain("ym(112092528,'init'");
    await open(page, '/');
    await expect.poll(() => page.evaluate(() => [...document.scripts].filter((s) => /googletagmanager\.com\/gtag\/js|mc\.yandex\.ru\/metrika\/tag\.js/.test(s.src)).length)).toBe(2);
    expect(await page.evaluate(() => typeof window.ym === 'function' && Array.isArray(window.dataLayer))).toBe(true);
  });

  test('вкладки удобств переключаются стрелками', async ({ page }) => {
    await open(page, '/');
    const tabs = page.locator('[data-tab]');
    await tabs.first().focus();
    await page.keyboard.press('ArrowDown');
    await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(tabs.nth(1)).toBeFocused();
    await expect(page.locator('[data-tab-text]').nth(1)).toHaveClass(/is-active/);
  });

  /* 28.09: размеры ленты идут от ширины экрана, и путь, прибитый к верху, уходил за нижний край
     у браузера на весь экран 1920×1080 (окно ~1904×950) — видна была только подпись «Университет» */
  test.describe('широкое невысокое окно', () => {
    test.use({ viewport: { width: 1904, height: 950 } });
    test('линия пути с подписями — целиком на экране и ниже заголовка', async ({ page }) => {
      await open(page, '/');
      await page.evaluate(() => { const s = document.querySelector('.concept'); scrollTo(0, s.getBoundingClientRect().top + scrollY + s.offsetHeight - innerHeight - 40); });
      await expect.poll(() => page.evaluate(() => document.querySelector('[data-path]').classList.contains('is-drawn')), { timeout: 10_000 }).toBe(true);
      const g = await page.evaluate(() => {
        const b = (s) => document.querySelector(s).getBoundingClientRect();
        const lbl = [...document.querySelectorAll('.concept-path_lbl')].map((e) => e.getBoundingClientRect());
        return { vh: innerHeight, title: b('.concept-city').bottom, note: b('.concept-path_note').bottom, top: Math.min(...lbl.map((r) => r.top)), bottom: Math.max(...lbl.map((r) => r.bottom)) };
      });
      expect(g.note).toBeLessThanOrEqual(g.vh);
      expect(g.bottom).toBeLessThanOrEqual(g.vh);
      expect(g.top).toBeGreaterThan(g.title);
    });
  });

  test.describe('планшет', () => {
    test.use({ viewport: { width: 768, height: 1024 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

    test('круглая кнопка не ложится на слоган и «Днём / Вечером»', async ({ page }) => {
      await open(page, '/');
      /* переключатель есть только при паре кадров одной камеры; без него — нижняя граница слогана */
      const tabs = await page.locator('.hero-s_tabs').first().boundingBox();
      const above = tabs || await page.locator('.hero-s_title').first().boundingBox();
      const btn = await page.locator('.btn-circle').first().boundingBox();
      expect(btn.y).toBeGreaterThanOrEqual(above.y + above.height);
    });

    test('поворот в альбом включает горизонтальную главу без перезагрузки', async ({ page }) => {
      await open(page, '/');
      await page.setViewportSize({ width: 1194, height: 834 });
      await page.waitForTimeout(500);
      const top = await page.evaluate(() => document.querySelector('.concept').getBoundingClientRect().top + scrollY);
      const h = await page.evaluate(() => document.querySelector('.concept').offsetHeight);
      await page.evaluate((y) => window.scrollTo(0, y), top + h * .6);
      await expect.poll(() => page.evaluate(() => document.querySelector('[data-hscroll-track]').style.transform)).toMatch(/translate3d\(-[1-9]/);
    });
  });
});

test.describe('страница планировки', () => {
  /* 20.10: просмотр крупно, как lightbox у ERA: чертёж → интерьеры (план этажа убран 16.11), Esc сначала снимает увеличение */
  test('просмотр крупно: открывается, листается, увеличивает, закрывается и возвращает прокрутку', async ({ page }) => {
    await open(page, '/apartments/2-6708/');
    const dlg = page.locator('[data-lbx]');
    await page.locator('.apt_plan img').click();
    await expect(dlg).toBeVisible();
    await expect(page.locator('[data-lbx-i]')).toHaveText('01');
    await expect(page.locator('[data-lbx-n]')).toHaveText('05');           /* 27.11: чертёж + 4 комнаты (гостиная, кухня, спальня, санузел) */
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden');
    await page.locator('.lbx_item').click();
    await expect(dlg).toHaveClass(/is-zoom/);
    await page.keyboard.press('Escape');
    await expect(dlg).not.toHaveClass(/is-zoom/);
    await expect(dlg).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-lbx-i]')).toHaveText('02');
    await expect(page.locator('.lbx_item svg')).toHaveCount(0);             /* второй кадр — интерьер, плана этажа больше нет */
    await page.keyboard.press('Escape');
    await expect(dlg).toBeHidden();
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe('hidden');
  });

  test('лист планировки — с размерами и без кадра-обрезки из каталога в srcset', async ({ page }) => {
    await open(page, '/apartments/2-6708/');
    const img = page.locator('.apt_plan img');
    await expect(img).toHaveAttribute('width', /\d+/);
    await expect(img).toHaveAttribute('height', /\d+/);
    expect(await img.getAttribute('srcset')).not.toContain('-800.webp');
  });

  test('вкладки — стрелками', async ({ page }) => {
    await open(page, '/apartments/2-6708/');
    await page.locator('[data-flat-tab="0"]').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-flat-tab="1"]')).toHaveAttribute('aria-selected', 'true');
  });

  /* 16.11.2026: один вид планировки — без плана этажа, выбора квартиры и подъезда; этажи — диапазоном */
  test('планировка: один вид, этажи «с 3 по 13», без подъезда и номера', async ({ page }) => {
    await open(page, '/apartments/2-6708/');
    await expect(page.locator('.apt_plan img')).toHaveCount(1);
    await expect(page.locator('.apt_floor')).toHaveCount(0);
    await expect(page.locator('.apt_info [data-select]')).toHaveCount(0);
    await expect(page.locator('.apt_params-wide dd')).toContainText('с 3 по 13 этаж');
    expect(await page.locator('.apt_info').textContent()).not.toMatch(/Подъезд|№/);
    /* без чертежа (угловая башня) — один план этажа с подсвеченной квартирой */
    await open(page, '/apartments/s-3155/');
    await expect(page.locator('.apt_plan')).toHaveCount(0);
    await expect(page.locator('.apt_floor img')).toHaveCount(1);
    await expect(page.locator('.apt_floor path.is-cur')).toHaveCount(1);
  });
});

/* 10.10.2026: «Контакты» — отдельная страница, как у ERA (карта, соцсети, кнопка записи) */
test.describe('контакты', () => {
  test('данные, карта с меткой офиса, соцсети, кнопка записи; шапка ведёт сюда', async ({ page }) => {
    await open(page, '/');
    await expect(page.locator('.header-nav_item[href="/contacts/"]')).toHaveCount(1);
    await open(page, '/contacts/');
    await expect(page.locator('h1')).toHaveText('Контакты');
    await expect(page.locator('main a[href="tel:+998557050505"]').first()).toBeVisible();
    await expect(page.locator('main a[href="mailto:info@pariresidence.uz"]')).toHaveCount(1);
    const social = page.locator('.contact_social a');
    await expect(social).toHaveCount(3);
    expect(await social.evaluateAll((as) => as.map((a) => [a.getAttribute('aria-label'), a.target]))).toEqual([['Telegram', '_blank'], ['Instagram', '_blank'], ['Facebook', '_blank']]);
    const map = page.locator('.contact_map_img');
    await map.scrollIntoViewIfNeeded();
    await expect.poll(() => map.evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true);
    await expect(page.locator('.contact_pin_c')).toBeVisible();
    await page.locator('.contact_btn [data-open-dialog]').click();
    await expect(page.locator('[data-dialog]')).toBeVisible();
  });
  test('телефон: без прокрутки вбок, заголовок целиком на экране', async ({ browser }) => {
    const ctx = await browser.newContext(MOBILE);
    const page = await ctx.newPage();
    for (const url of ['/contacts/', '/en/contacts/', '/uz/contacts/', '/fr/contacts/']) {
      await open(page, url);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), url).toBeLessThanOrEqual(390);
      const r = await page.locator('h1').boundingBox();
      expect(r.x, url).toBeGreaterThanOrEqual(0);
      expect(r.x + r.width, url).toBeLessThanOrEqual(390);
      const w = await page.locator('h1').evaluate((h) => h.scrollWidth <= h.clientWidth + 1);
      expect(w, url).toBe(true);
    }
    await ctx.close();
  });
});

/* 21.10: баннер cookie в стиле PARI (как карточка Cookies у ERA): «Отказаться» — счётчики больше не загружаются */
test.describe('cookie', () => {
  test('баннер появляется; «Отказаться» — на следующей странице нет баннера и счётчиков', async ({ page }) => {
    const hits = [];
    await page.route(/googletagmanager\.com|google-analytics\.com|mc\.yandex\.ru/, (r) => { hits.push(r.request().url()); return r.abort(); });
    await open(page, '/contacts/');
    const banner = page.locator('[data-cookies]');
    await expect(banner).toHaveClass(/is-in/, { timeout: 8000 });
    await page.locator('[data-cookies-choice="declined"]').click();
    await expect(banner).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('pari-cookies'))).toBe('declined');
    hits.length = 0;
    await open(page, '/apartments/');
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(4500);
    expect(hits).toEqual([]);
    await expect(page.locator('[data-cookies]')).toHaveCount(0);
  });
});

test.describe('готовые файлы', () => {
  /* та же сборка, что раздаёт сервер тестов (DIST — другая сборка для сравнения) */
  const root = process.env.DIST ? pathToFileURL(process.env.DIST.replace(/\/?$/, '/')) : new URL('../dist/', import.meta.url);
  const dist = (p) => new URL(p, root);
  test('404 не индексируется и не ссылается на несуществующие языковые версии', () => {
    const html = readFileSync(dist('404.html'), 'utf8');
    expect(html).toContain('<meta name="robots" content="noindex">');
    expect(html).not.toMatch(/<link[^>]+rel="canonical"|<link[^>]+rel="alternate"[^>]+hreflang=/);
    /* переключатель языка на 404 — на главные страницы языков, а не на /en/404/ (такой страницы нет) */
    expect(html).not.toMatch(/href="\/(?:uz\/|en\/|fr\/)?404\/"/);
  });
  /* 29.09: lastmod — дата изменения содержания страницы (src/data/lastmod.json), а не дата сборки;
     в карте — только индексируемые страницы с каноническим адресом на себя */
  test('sitemap: канонические адреса и lastmod по изменению содержания', () => {
    const xml = readFileSync(dist('sitemap.xml'), 'utf8');
    const state = JSON.parse(readFileSync(new URL('../src/data/lastmod.json', import.meta.url), 'utf8'));
    const urls = [...xml.matchAll(/<url>\s*<loc>https:\/\/pari-residence\.uz([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)];
    expect(urls.length).toBe((xml.match(/<url>/g) || []).length);
    expect(urls.length).toBe(268);                                 /* 10.10: + «Контакты» на четырёх языках; 20.11: + 4 SEO-страницы на RU и UZ */
    for (const [, path, date] of urls) {
      expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      if (!process.env.DIST) expect(date).toBe(state[path].d);
      const html = readFileSync(dist(path.slice(1) + 'index.html'), 'utf8');
      expect(html).toContain(`<link rel="canonical" href="https://pari-residence.uz${path}"`);
      expect(html).not.toContain('noindex');
    }
  });

  /* 29.09: структурированные данные — только видимое и подтверждённое: без цен, наличия, рейтингов и отзывов */
  test('структурированные данные: разбираются и без выдуманных сведений', () => {
    const ld = (p) => [...readFileSync(dist(p), 'utf8').matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const home = ld('index.html');
    expect(home.map((x) => x['@type'])).toEqual(['WebSite', 'Organization']);
    expect(home[1].telephone).toBe('+998557050505');
    const crumbs = ld('apartments/2-6708/index.html');
    expect(crumbs[0]['@type']).toBe('BreadcrumbList');
    expect(crumbs[0].itemListElement.map((i) => i.item)).toEqual(['https://pari-residence.uz/', 'https://pari-residence.uz/apartments/', 'https://pari-residence.uz/apartments/2-6708/']);
    for (const p of ['index.html', 'en/index.html', 'apartments/index.html', 'fr/apartments/2-6708/index.html']) {
      const s = JSON.stringify(ld(p));
      expect(s).not.toMatch(/offers|price|aggregateRating|review|availability/i);
    }
  });

  test('«Контакты»: в карте сайта на всех языках, организация с почтой и соцсетями', () => {
    const xml = readFileSync(dist('sitemap.xml'), 'utf8');
    for (const l of ['', 'uz/', 'en/', 'fr/']) expect(xml).toContain(`<loc>https://pari-residence.uz/${l}contacts/</loc>`);
    const ld = [...readFileSync(dist('contacts/index.html'), 'utf8').matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    expect(ld.map((x) => x['@type'])).toEqual(['BreadcrumbList', 'Organization']);
    expect(ld[1].email).toBe('info@pariresidence.uz');
    expect(ld[1].sameAs).toContain('https://www.facebook.com/pari.residence/');
    expect(JSON.stringify(ld)).not.toMatch(/offers|price|aggregateRating|review|availability/i);
    expect(existsSync(dist('img/map/pari-map.svg'))).toBe(true);
    /* «Контакты» в шапке и меню — страница, а не якорь подвала */
    expect(readFileSync(dist('index.html'), 'utf8')).not.toContain('href="#contacts"');
  });
  /* 12.10: реалистичная бабочка — три слоя (крылья и тельце), файлы на месте */
  test('бабочка у «Изучить расположение»: крылья и тельце отдельными слоями', () => {
    const html = readFileSync(dist('index.html'), 'utf8');
    const box = html.split('data-butterfly')[1].split('</span></span>')[0];
    const name = JSON.parse(readFileSync(new URL('../src/data/butterfly.json', import.meta.url), 'utf8')).name;
    for (const k of ['l', 'r', 'b']) {
      expect(box).toContain(`/img/brand/bfly-${name}-${k}-400.webp`);
      for (const w of [400, 800]) expect(existsSync(dist(`img/brand/bfly-${name}-${k}-${w}.webp`)), `${k}-${w}`).toBe(true);
    }
    expect(box).toContain('data-wing="l"');
    expect(box).toContain('data-wing="r"');
  });
  /* 10.10: перенаправление прежнего сайта /contacts/ → /#contacts перекрывало новую страницу на сервере */
  test('перенаправления сервера не перекрывают страницы сайта', () => {
    const cfg = JSON.parse(readFileSync(new URL('../deploy/vercel.json', import.meta.url), 'utf8'));
    const hidden = (cfg.redirects || []).map((r) => r.source).filter((src) => !/[:(*]/.test(src) && existsSync(dist(src.replace(/^\//, '') + 'index.html')));
    expect(hidden).toEqual([]);
  });

  /* 29.09: 19 из 62 планировок (почти все 3- и 4-комнатные) были доступны поисковику только через карту сайта */
  test('все страницы планировок достижимы по ссылкам из каталога', () => {
    const links = (p) => {
      const main = (readFileSync(dist(p), 'utf8').match(/<main[\s\S]*<\/main>/) || [''])[0].replace(/<script[\s\S]*?<\/script>/g, '');
      return [...main.matchAll(/href="\/apartments\/([^"?#/]+)\/(?:\?[^"]*)?"/g)].map((m) => m[1]);
    };
    const seen = new Set(links('apartments/index.html'));
    const q = [...seen];
    while (q.length) { for (const v of links(`apartments/${q.shift()}/index.html`)) if (!seen.has(v)) { seen.add(v); q.push(v); } }
    const all = readdirSync(dist('apartments/')).filter((d) => existsSync(dist(`apartments/${d}/index.html`)));
    expect(all.length).toBe(62);
    expect(all.filter((d) => !seen.has(d))).toEqual([]);
  });

  /* 01.10: у планировок без чертежа (подъезды 3 и 7) в «Похожих вариантах» стояла пустая заглушка —
     теперь, как в каталоге, план этажа с подсвеченной квартирой */
  test('«Похожие варианты»: у каждой карточки есть картинка', () => {
    for (const d of readdirSync(dist('apartments/')).filter((x) => existsSync(dist(`apartments/${x}/index.html`)))) {
      const sim = readFileSync(dist(`apartments/${d}/index.html`), 'utf8').split('<div class="apt-sim_list"')[1].split('<div class="apt-sim_btn"')[0];
      expect(sim, d).not.toContain('acard_none');
      expect((sim.match(/<img /g) || []).length, d).toBe(3);
    }
  });

  test('страница планировки: h1 с типом квартиры, заголовок с городом', () => {
    const html = readFileSync(dist('apartments/2-6708/index.html'), 'utf8');
    const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    expect(h1).toBe('67,08 м² 2-комнатная');
    expect(html).toContain('<title>2-комнатная квартира 67,08 м² в Самарканде — PARI Residence</title>');
  });
  test('нет ссылок на страницы, которых нет (политика, согласие)', () => {
    for (const page of ['index.html', 'en/index.html', 'apartments/index.html']) {
      const html = readFileSync(dist(page), 'utf8');
      if (!existsSync(dist('privacy/index.html'))) expect(html).not.toContain('/privacy/');
      if (!existsSync(dist('consent/index.html'))) expect(html).not.toContain('/consent/');
    }
  });
});
