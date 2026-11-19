/* ==========================================================================
   Тематические страницы для поиска (20.11.2026, владелец: «в поисковиках вообще не выходит по тэгам,
   если не писать PARI Residence»). Каждая страница отвечает на общий запрос, по которому ищут квартиру
   в Самарканде без названия комплекса: «новостройки Самарканда», «квартиры в рассрочку», «ипотека»,
   «квартиры у вокзала / Залиния». Языки — русский и узбекский (по ним ищут в Самарканде).

   Факты — только подтверждённые, те же, что на сайте (i18n/ru.js, uz.js; шахматка CRM — data/flats.js;
   ТЗ лендинга 09.11: рассрочка от застройщика и ипотека через банк-партнёр Agrobank).
   Условия рассрочки (PAY) — из рекламных баннеров и постов, которые прислал владелец 20.11.2026: рассрочка до 60 месяцев,
   первый взнос по комнатности, примеры платежей студии и евро-2. Цен квартир, ставок ипотеки и размера скидки нет.
   Число квартир по комнатности и площади считаются из шахматки при сборке, расстояния — по координатам.
   ========================================================================== */
import { allFlats, typeKey, TYPES, FLOOR_FROM } from './flats.js';
import { home, places } from '../i18n/ru.js';
import { plural } from '../i18n/index.js';

/* ── цифры из шахматки ── */
const FLATS = allFlats();
const byType = Object.fromEntries(TYPES.map((k) => {
  const a = FLATS.filter((f) => typeKey(f) === k).map((f) => f.area);
  return [k, { n: a.length, from: Math.min(...a), to: Math.max(...a) }];
}));
const AREA_MIN = Math.min(...FLATS.map((f) => f.area));
const AREA_MAX = Math.max(...FLATS.map((f) => f.area));
const comma = (x) => (Math.round(x * 100) / 100).toFixed(2).replace(/0$/, '').replace(/\.0?$/, '').replace('.', ',');
const area = (k) => (byType[k].from === byType[k].to ? comma(byType[k].from) : `${comma(byType[k].from)}–${comma(byType[k].to)}`);

/* ── расстояния по прямой от квартала (как на главной: «Расстояния по прямой от квартала») ── */
const R = 6371;
const rad = (x) => (x * Math.PI) / 180;
const km = (p) => {
  const dLat = rad(p.lat - home.lat), dLon = rad(p.lon - home.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(home.lat)) * Math.cos(rad(p.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
const dist = Object.fromEntries(places.map((p) => [p.name, comma(Math.round(km(p) * 10) / 10)]));
const D = { rail: dist['Ж/д вокзал'], korzinka: dist['Korzinka'], uni: dist['Университет'], registan: dist['Регистан'], siab: dist['Сиабский базар'], airport: dist['Аэропорт'] };

const TOTAL = FLATS.length;          /* 1186 */
const PARKING = 377;                 /* альбом 23.07.2026, стр. 6 */

/* условия рассрочки — рекламные баннеры и посты владельца 20.11.2026 (млн сумов). first — «первый взнос от»;
   2-комнатная — евро-2 36,84 м²; у 4-комнатной взноса в рекламе нет. Примеры — посты «35 oyga boʻlib toʻlang»:
   взнос, платёж в месяц 35 месяцев, остаток 100 млн — в конце срока */
const PAY = {
  months: 60,
  first: { s: 30, 1: 45, 2: 38, 3: 87 },
  minFirst: 30,
  ex: [
    { k: 's', area: '27', first: 30, monthly: '5,1', months: 35, rest: 100 },
    { k: '2', area: '36,84', first: 38, monthly: '7', months: 35, rest: 100 },
  ],
};

/* порядок страниц: в перелинковке внизу каждой страницы и в подвале */
export const TOPICS = ['novostroyki-samarkanda', 'kvartiry-v-rassrochku', 'ipoteka', 'zaliniya'];
export const LANGS_TOPIC = ['ru', 'uz'];

/* ============================== русский ============================== */
const ru = {
  ui: {
    facts: 'Коротко о проекте',
    types: 'Квартиры по числу комнат',
    typeCta: 'Смотреть планировки',
    flatsN: (n) => `${n} ${plural('ru', n, ['квартира', 'квартиры', 'квартир'])}`,
    steps: 'Как купить квартиру',
    faq: 'Частые вопросы',
    more: 'Ещё по теме',
    ctaTitle: 'Подберём квартиру под ваш бюджет',
    ctaText: 'Пришлём планировки, актуальные цены и условия оплаты. Или приходите в офис продаж: Самарканд, ул. Гуругли, 6/1, ежедневно 09:00–20:00.',
    meeting: 'Записаться на встречу',
    all: 'Все планировки',
    m2: 'м²',
    firstFrom: (n) => `Первый взнос от ${n} млн сумов`,
  },
  typeNames: { s: 'Студии', 1: '1-комнатные', 2: '2-комнатные', 3: '3-комнатные', 4: '4-комнатные' },
  facts: [
    [String(TOTAL), 'квартир от студий до 4-комнатных'],
    [`${comma(AREA_MIN)}–${comma(AREA_MAX)}`, 'м² — площади квартир'],
    ['III кв. 2029', 'сдача 1-й очереди'],
    [String(PARKING), 'мест в подземном паркинге'],
  ],
  steps: [
    ['Подбор', 'Присылаем планировки и свободные квартиры, подбираем варианты под бюджет, состав семьи и этаж.'],
    ['Встреча', 'Показываем проект в офисе продаж на ул. Гуругли, 6/1 и отвечаем на вопросы.'],
    ['Условия оплаты', 'Рассчитываем 100 % оплату, рассрочку от застройщика или ипотеку через банк-партнёр Agrobank.'],
    ['Договор', 'Бронируем квартиру и подписываем договор с застройщиком FD Marakanda.'],
  ],
  pages: {
    'novostroyki-samarkanda': {
      crumb: 'Новостройки Самарканда',
      title: 'Новостройки Самарканда — квартиры от застройщика в PARI Residence',
      description: `Новостройка премиум-класса в Самарканде: ${TOTAL} квартир от ${comma(AREA_MIN)} до ${comma(AREA_MAX)} м², студии и 1–4-комнатные. Ул. Гуругли, район Залиния. Рассрочка до ${PAY.months} месяцев, ипотека Agrobank, сдача 1-й очереди — III кв. 2029.`,
      h1: 'Новостройки Самарканда: PARI Residence',
      lead: `Жилой квартал премиум-класса на улице Гуругли, в районе «Залиния». ${TOTAL} квартир от студий до четырёхкомнатных, площадью от ${comma(AREA_MIN)} до ${comma(AREA_MAX)} м². Застройщик — FD Marakanda, архитектура — Safronova Project.`,
      img: { src: 'hero-facade', dir: '', w: [800, 1280, 1600], alt: 'Новостройка PARI Residence в Самарканде: фасады квартала с аркадами первых этажей. Визуализация проекта' },
      sections: [
        { h: 'Квартиры в новостройке от застройщика',
          p: [`В квартале ${TOTAL} квартир в 13 подъездах: ${byType.s.n} студий, ${byType[1].n} однокомнатных, ${byType[2].n} двухкомнатных, ${byType[3].n} трёхкомнатных и ${byType['4'].n} четырёхкомнатных. Квартиры расположены с ${FLOOR_FROM}-го этажа, на первых этажах — коммерция в аркадах.`,
            'Квартиры сдаются в формате white-box: стены и коммуникации готовы, отделку хозяин выбирает сам. Планировки позволяют развести личные и общие зоны, а панорамные окна наполняют комнаты светом.'] },
        { h: 'Что внутри квартала',
          p: ['Двор-сад с чинарами, каштанами и липами. Во дворе — собственный корт для падел-тенниса, места для прогулок и встреч.',
            `Подземный паркинг на ${PARKING} мест в четырёх зонах и открытая парковка вдоль улицы. Фасады — с натуральным камнем, дизайнерские входные группы и аркады вдоль первых этажей.`] },
        { h: 'Сроки строительства',
          p: ['Первая очередь — III квартал 2029 года, вторая — II квартал 2031 года. В августе 2026 года на площадке начат котлован. Банк-партнёр проекта — Agrobank.'] },
      ],
      faq: [
        ['Где находится новостройка PARI Residence?', `В Самарканде, на улице Гуругли, в районе «Залиния». До ж/д вокзала — ${D.rail} км, до Регистана — ${D.registan} км по прямой.`],
        ['Какие квартиры есть в продаже?', `Студии ${area('s')} м², однокомнатные ${area('1')} м², двухкомнатные ${area('2')} м², трёхкомнатные ${area('3')} м² и четырёхкомнатные ${area('4')} м².`],
        ['Когда сдача дома?', 'Первая очередь — III квартал 2029 года, вторая — II квартал 2031 года.'],
        ['С какой отделкой сдаются квартиры?', 'В формате white-box: готовая основа под ремонт, отделку хозяин выбирает сам.'],
        ['Можно купить в рассрочку или ипотеку?', `Да. Застройщик предлагает рассрочку до ${PAY.months} месяцев, первый взнос — от ${PAY.minFirst} млн сумов. Ипотека — через банк-партнёр Agrobank.`],
      ],
    },
    'kvartiry-v-rassrochku': {
      crumb: 'Квартиры в рассрочку',
      title: 'Квартиры в рассрочку в Самарканде от застройщика — PARI Residence',
      description: `Квартиры в рассрочку в Самарканде от застройщика: до ${PAY.months} месяцев, первый взнос от ${PAY.minFirst} млн сумов. PARI Residence — студии и 1–4-комнатные от ${comma(AREA_MIN)} до ${comma(AREA_MAX)} м², ул. Гуругли. Рассчитаем график платежей.`,
      h1: 'Квартиры в рассрочку в Самарканде',
      lead: `Рассрочка от застройщика в новостройке премиум-класса PARI Residence — до ${PAY.months} месяцев, первый взнос от ${PAY.minFirst} млн сумов. График платежей пришлём в Telegram или по телефону.`,
      img: { src: 'apt-b1', dir: 'scenes', w: [700, 1200, 1536], alt: 'Гостиная квартиры в PARI Residence с панорамным окном во двор. Визуализация проекта' },
      sections: [
        { h: 'Рассрочка от застройщика — без банка',
          p: ['Рассрочку даёт сам застройщик FD Marakanda: платежи идут напрямую, без кредита в банке. Квартира бронируется за вами, а оставшуюся сумму вы вносите по графику.',
            `Срок рассрочки — до ${PAY.months} месяцев. Первый взнос: студия — от ${PAY.first.s} млн сумов, двухкомнатная евро-2 — от ${PAY.first[2]} млн, однокомнатная — от ${PAY.first[1]} млн, трёхкомнатная — от ${PAY.first[3]} млн сумов. Точный график платежей рассчитает менеджер.`] },
        { h: 'Примеры платежей',
          list: PAY.ex.map((e) => `${e.k === 's' ? 'Студия' : 'Двухкомнатная евро-2'} ${e.area} м²: первый взнос ${e.first} млн сумов, затем ${e.monthly} млн сумов в месяц ${e.months} месяцев, остаток ${e.rest} млн сумов — в конце срока`),
          p: ['Это примеры из действующих предложений застройщика. Условия для выбранной квартиры уточнит менеджер.'] },
        { h: 'Какие квартиры можно купить в рассрочку',
          p: [`В рассрочку продаются все типы квартир: ${byType.s.n} студий, ${byType[1].n} однокомнатных, ${byType[2].n} двухкомнатных, ${byType[3].n} трёхкомнатных и ${byType['4'].n} четырёхкомнатных — от ${comma(AREA_MIN)} до ${comma(AREA_MAX)} м². Квартиры сдаются в формате white-box.`] },
        { h: 'Если удобнее другой способ',
          p: ['При 100 % оплате застройщик даёт скидку, размер уточнит менеджер. Если нужна ипотека — её оформляет банк-партнёр проекта Agrobank.'] },
      ],
      faq: [
        ['Это рассрочка от застройщика или кредит?', 'Рассрочка от застройщика: вы платите напрямую застройщику по графику, без банковского кредита.'],
        ['Какой срок рассрочки и первый взнос?', `Рассрочка — до ${PAY.months} месяцев. Первый взнос — от ${PAY.first.s} млн сумов за студию, от ${PAY.first[2]} млн за евро-2, от ${PAY.first[1]} млн за однокомнатную и от ${PAY.first[3]} млн сумов за трёхкомнатную.`],
        ['Сколько платить в месяц?', `Например, студия ${PAY.ex[0].area} м²: взнос ${PAY.ex[0].first} млн сумов, ${PAY.ex[0].monthly} млн в месяц ${PAY.ex[0].months} месяцев и ${PAY.ex[0].rest} млн в конце. Евро-2 ${PAY.ex[1].area} м²: взнос ${PAY.ex[1].first} млн, ${PAY.ex[1].monthly} млн в месяц ${PAY.ex[1].months} месяцев и ${PAY.ex[1].rest} млн в конце.`],
        ['Можно ли выбрать любую квартиру?', 'Да, рассрочка доступна на все типы квартир — от студий до четырёхкомнатных.'],
        ['Есть ли скидка при полной оплате?', 'Да, при 100 % оплате застройщик даёт скидку. Её размер уточнит менеджер.'],
        ['Как начать?', 'Оставьте заявку или позвоните по номеру +998 55 705 05 05 — подберём квартиру и рассчитаем платежи.'],
      ],
    },
    ipoteka: {
      crumb: 'Ипотека',
      title: 'Квартира в ипотеку в Самарканде — новостройка PARI Residence, Agrobank',
      description: `Ипотека на квартиру в новостройке Самарканда через банк-партнёр Agrobank. PARI Residence: ${TOTAL} квартир от ${comma(AREA_MIN)} до ${comma(AREA_MAX)} м², ул. Гуругли, район Залиния. Поможем подобрать квартиру и подготовить заявку в банк.`,
      h1: 'Квартира в ипотеку в Самарканде',
      lead: 'Квартиры в новостройке PARI Residence можно купить в ипотеку через банк-партнёр проекта — Agrobank. Подберём квартиру и подскажем, какие документы нужны банку.',
      img: { src: 'apt-c1', dir: 'scenes', w: [700, 1200, 1536], alt: 'Кухня-гостиная квартиры в PARI Residence. Визуализация проекта' },
      sections: [
        { h: 'Ипотека через банк-партнёр Agrobank',
          p: ['Agrobank — банк-партнёр проекта PARI Residence. Решение об ипотеке, ставку и срок кредита определяет банк. Менеджер офиса продаж поможет выбрать квартиру и подготовить документы для заявки.'] },
        { h: 'Какую квартиру выбрать',
          p: [`Студии — ${area('s')} м², однокомнатные — ${area('1')} м², двухкомнатные — ${area('2')} м², трёхкомнатные — ${area('3')} м², четырёхкомнатные — ${area('4')} м². Все квартиры сдаются в формате white-box.`] },
        { h: 'Без ипотеки',
          p: [`Если не хотите брать кредит, застройщик предлагает рассрочку до ${PAY.months} месяцев с первым взносом от ${PAY.minFirst} млн сумов. При 100 % оплате — скидка.`] },
      ],
      faq: [
        ['Какой банк выдаёт ипотеку на квартиры PARI Residence?', 'Банк-партнёр проекта — Agrobank.'],
        ['Какая ставка и первый взнос по ипотеке?', 'Ставку, срок и первый взнос определяет банк. Актуальные условия уточнит менеджер офиса продаж.'],
        ['Можно ли взять ипотеку на квартиру в строящемся доме?', 'Да, через банк-партнёр проекта Agrobank. Сдача первой очереди — III квартал 2029 года.'],
        ['Чем ипотека отличается от рассрочки?', 'Ипотека — кредит банка, рассрочка — платежи напрямую застройщику без банка. Менеджер рассчитает оба варианта.'],
      ],
    },
    zaliniya: {
      crumb: 'Квартиры в Залинии',
      title: 'Квартиры в районе Залиния, Самарканд — у ж/д вокзала, PARI Residence',
      description: `Новостройка в районе Залиния в Самарканде: PARI Residence на ул. Гуругли — ${D.rail} км до ж/д вокзала, ${D.registan} км до Регистана. ${TOTAL} квартир от ${comma(AREA_MIN)} до ${comma(AREA_MAX)} м², рассрочка и ипотека.`,
      h1: 'Квартиры в районе Залиния',
      lead: `PARI Residence стоит на улице Гуругли, в районе «Залиния» — в ${D.rail} км от железнодорожного вокзала Самарканда. Район растёт вместе с кварталом: рядом появятся парк, бульвары, школы, детский сад, университет и торговый центр.`,
      img: { src: 'zaliniya', dir: 'scenes', w: [600, 927], alt: 'Генплан района Залиния: PARI Residence на улице Гуругли, рядом школы, детский сад, университет и торговый центр. Визуализация' },
      sections: [
        { h: 'Что рядом',
          list: [`Ж/д вокзал — ${D.rail} км`, `Korzinka — ${D.korzinka} км`, `Регистан — ${D.registan} км`, `Сиабский базар — ${D.siab} км`, `Аэропорт — ${D.airport} км`, `Университет — ${D.uni} км`],
          p: ['Расстояния — по прямой от квартала.'] },
        { h: 'Район, который растёт',
          p: ['По генплану района вокруг квартала строятся парк, пешеходные бульвары, новые школы, детский сад, городской университет и торговый центр. Квартал строится вместе с районом.'] },
        { h: 'Квартиры в Залинии',
          p: [`${TOTAL} квартир: ${byType.s.n} студий, ${byType[1].n} однокомнатных, ${byType[2].n} двухкомнатных, ${byType[3].n} трёхкомнатных и ${byType['4'].n} четырёхкомнатных. Двор-сад, подземный паркинг на ${PARKING} мест, коммерция в аркадах первых этажей.`] },
      ],
      faq: [
        ['Где находится PARI Residence?', 'Самарканд, улица Гуругли, район «Залиния». Офис продаж — ул. Гуругли, 6/1.'],
        ['Далеко ли до вокзала и центра?', `До ж/д вокзала — ${D.rail} км, до Регистана — ${D.registan} км, до аэропорта — ${D.airport} км по прямой.`],
        ['Что построят в районе?', 'Парк, пешеходные бульвары, новые школы, детский сад, городской университет и торговый центр.'],
        ['Где парковаться?', `В квартале подземный паркинг на ${PARKING} мест и открытая парковка вдоль улицы.`],
      ],
    },
  },
};

/* ============================== oʻzbekcha ============================== */
const uz = {
  ui: {
    facts: 'Loyiha haqida qisqacha',
    types: 'Xonalar soni boʻyicha xonadonlar',
    typeCta: 'Tarhlarni koʻrish',
    flatsN: (n) => `${n} ta xonadon`,
    steps: 'Xonadonni qanday sotib olish mumkin',
    faq: 'Koʻp beriladigan savollar',
    more: 'Mavzu boʻyicha yana',
    ctaTitle: 'Byudjetingizga mos xonadon tanlaymiz',
    ctaText: 'Tarhlar, joriy narxlar va toʻlov shartlarini yuboramiz. Yoki savdo boʻlimiga keling: Samarqand, Goʻroʻgʻli koʻchasi, 6/1, har kuni 09:00–20:00.',
    meeting: 'Uchrashuvga yozilish',
    all: 'Barcha tarhlar',
    m2: 'm²',
    firstFrom: (n) => `Boshlangʻich toʻlov ${n} mln soʻmdan`,
  },
  typeNames: { s: 'Studiyalar', 1: 'Bir xonali', 2: 'Ikki xonali', 3: 'Uch xonali', 4: 'Toʻrt xonali' },
  facts: [
    [String(TOTAL), 'ta xonadon: studiyadan toʻrt xonaligacha'],
    [`${comma(AREA_MIN)}–${comma(AREA_MAX)}`, 'm² — xonadonlar maydoni'],
    ['2029, III chorak', '1-navbat topshiriladi'],
    [String(PARKING), 'oʻrinli yer osti avtoturargohi'],
  ],
  steps: [
    ['Tanlov', 'Tarhlar va boʻsh xonadonlarni yuboramiz, byudjet, oila tarkibi va qavatga qarab variant tanlaymiz.'],
    ['Uchrashuv', 'Goʻroʻgʻli koʻchasi, 6/1 dagi savdo boʻlimida loyihani koʻrsatamiz va savollarga javob beramiz.'],
    ['Toʻlov shartlari', '100 % toʻlov, quruvchidan muddatli toʻlov yoki hamkor bank Agrobank orqali ipoteka hisoblanadi.'],
    ['Shartnoma', 'Xonadonni bron qilamiz va FD Marakanda quruvchisi bilan shartnoma tuzamiz.'],
  ],
  pages: {
    'novostroyki-samarkanda': {
      crumb: 'Samarqanddagi yangi uylar',
      title: 'Samarqanddagi yangi uylar — quruvchidan xonadonlar, PARI Residence',
      description: `Samarqanddagi premium-klass yangi uy: ${TOTAL} ta xonadon, ${comma(AREA_MIN)} dan ${comma(AREA_MAX)} m² gacha, studiya va 1–4 xonali. Goʻroʻgʻli koʻchasi, Zaliniya. ${PAY.months} oygacha muddatli toʻlov, Agrobank ipotekasi, 1-navbat — 2029-yil III chorak.`,
      h1: 'Samarqanddagi yangi uylar: PARI Residence',
      lead: `Goʻroʻgʻli koʻchasida, «Zaliniya» mahallasidagi premium-klass turar-joy kvartali. Studiyadan toʻrt xonaligacha ${TOTAL} ta xonadon, maydoni ${comma(AREA_MIN)} dan ${comma(AREA_MAX)} m² gacha. Quruvchi — FD Marakanda, arxitektura — Safronova Project.`,
      img: { src: 'hero-facade', dir: '', w: [800, 1280, 1600], alt: 'Samarqanddagi PARI Residence yangi uyi: birinchi qavatlari arkadali fasadlar. Loyiha vizualizatsiyasi' },
      sections: [
        { h: 'Quruvchidan yangi uydagi xonadonlar',
          p: [`Kvartalda 13 ta podyezdda ${TOTAL} ta xonadon bor: ${byType.s.n} ta studiya, ${byType[1].n} ta bir xonali, ${byType[2].n} ta ikki xonali, ${byType[3].n} ta uch xonali va ${byType['4'].n} ta toʻrt xonali. Xonadonlar ${FLOOR_FROM}-qavatdan boshlanadi, birinchi qavatlardagi arkadalarda — tijorat joylari.`,
            'Xonadonlar white-box formatida topshiriladi: devorlar va kommunikatsiyalar tayyor, pardozni egasi oʻzi tanlaydi. Tarhlar shaxsiy va umumiy zonalarni ajratish imkonini beradi, panorama derazalar xonalarni yorugʻlikka toʻldiradi.'] },
        { h: 'Kvartal ichida nima bor',
          p: ['Chinorlar, kashtan va joʻkalar oʻsgan hovli-bogʻ. Hovlida — oʻz padel-tennis korti, sayr va uchrashuvlar uchun joylar.',
            `Toʻrt zonali ${PARKING} oʻrinli yer osti avtoturargohi va koʻcha boʻylab ochiq avtoturargoh. Tabiiy toshli fasadlar, dizaynerlik kirish guruhlari va birinchi qavatlar boʻylab arkadalar.`] },
        { h: 'Qurilish muddatlari',
          p: ['1-navbat — 2029-yil III chorak, 2-navbat — 2031-yil II chorak. 2026-yil avgustda qurilish maydonida kotlovan boshlangan. Loyihaning hamkor banki — Agrobank.'] },
      ],
      faq: [
        ['PARI Residence yangi uyi qayerda joylashgan?', `Samarqandda, Goʻroʻgʻli koʻchasida, «Zaliniya» mahallasida. Temir yoʻl vokzaligacha — ${D.rail} km, Registongacha — ${D.registan} km (toʻgʻri chiziq boʻyicha).`],
        ['Qanday xonadonlar sotuvda?', `Studiyalar ${area('s')} m², bir xonali ${area('1')} m², ikki xonali ${area('2')} m², uch xonali ${area('3')} m² va toʻrt xonali ${area('4')} m².`],
        ['Uy qachon topshiriladi?', '1-navbat — 2029-yil III chorak, 2-navbat — 2031-yil II chorak.'],
        ['Xonadonlar qanday pardoz bilan topshiriladi?', 'White-box formatida: taʼmirga tayyor asos, pardozni egasi oʻzi tanlaydi.'],
        ['Muddatli toʻlov yoki ipotekaga olish mumkinmi?', `Ha. Quruvchi ${PAY.months} oygacha muddatli toʻlov taklif qiladi, boshlangʻich toʻlov — ${PAY.minFirst} mln soʻmdan. Ipoteka — hamkor bank Agrobank orqali.`],
      ],
    },
    'kvartiry-v-rassrochku': {
      crumb: 'Muddatli toʻlovga xonadonlar',
      title: 'Samarqandda muddatli toʻlovga xonadonlar quruvchidan — PARI Residence',
      description: `Samarqandda quruvchidan muddatli toʻlovga xonadonlar: ${PAY.months} oygacha, boshlangʻich toʻlov ${PAY.minFirst} mln soʻmdan. PARI Residence — studiya va 1–4 xonali, ${comma(AREA_MIN)} dan ${comma(AREA_MAX)} m² gacha, Goʻroʻgʻli koʻchasi. Toʻlov jadvalini hisoblaymiz.`,
      h1: 'Samarqandda muddatli toʻlovga xonadonlar',
      lead: `PARI Residence premium-klass yangi uyida quruvchidan muddatli toʻlov — ${PAY.months} oygacha, boshlangʻich toʻlov ${PAY.minFirst} mln soʻmdan. Toʻlov jadvalini Telegram yoki telefon orqali yuboramiz.`,
      img: { src: 'apt-b1', dir: 'scenes', w: [700, 1200, 1536], alt: 'PARI Residence xonadonidagi mehmonxona, hovliga qaragan panorama deraza. Loyiha vizualizatsiyasi' },
      sections: [
        { h: 'Quruvchidan muddatli toʻlov — bankisiz',
          p: ['Muddatli toʻlovni quruvchi FD Marakandaning oʻzi beradi: toʻlovlar bank kreditisiz, toʻgʻridan-toʻgʻri amalga oshiriladi. Xonadon siz uchun bron qilinadi, qolgan summani jadval boʻyicha toʻlaysiz.',
            `Muddatli toʻlov — ${PAY.months} oygacha. Boshlangʻich toʻlov: studiya — ${PAY.first.s} mln soʻmdan, yevro ikki xonali — ${PAY.first[2]} mln soʻmdan, bir xonali — ${PAY.first[1]} mln soʻmdan, uch xonali — ${PAY.first[3]} mln soʻmdan. Aniq toʻlov jadvalini menejer hisoblaydi.`] },
        { h: 'Toʻlov misollari',
          list: PAY.ex.map((e) => `${e.k === 's' ? 'Studiya' : 'Yevro ikki xonali'} ${e.area} m²: boshlangʻich toʻlov ${e.first} mln soʻm, keyin ${e.months} oy davomida oyiga ${e.monthly} mln soʻm, qoldiq ${e.rest} mln soʻm — muddat oxirida toʻlanadi`),
          p: ['Bu quruvchining amaldagi takliflaridan misollar. Tanlangan xonadon uchun shartlarni menejer aytadi.'] },
        { h: 'Qaysi xonadonlarni muddatli toʻlovga olish mumkin',
          p: [`Barcha turdagi xonadonlar: ${byType.s.n} ta studiya, ${byType[1].n} ta bir xonali, ${byType[2].n} ta ikki xonali, ${byType[3].n} ta uch xonali va ${byType['4'].n} ta toʻrt xonali — ${comma(AREA_MIN)} dan ${comma(AREA_MAX)} m² gacha. Xonadonlar white-box formatida topshiriladi.`] },
        { h: 'Boshqa usul qulayroq boʻlsa',
          p: ['100 % toʻlovda quruvchi chegirma beradi, uning miqdorini menejer aytadi. Ipoteka kerak boʻlsa — uni loyihaning hamkor banki Agrobank rasmiylashtiradi.'] },
      ],
      faq: [
        ['Bu quruvchidan muddatli toʻlovmi yoki kreditmi?', 'Quruvchidan muddatli toʻlov: bank kreditisiz, quruvchiga jadval boʻyicha toʻgʻridan-toʻgʻri toʻlaysiz.'],
        ['Muddat va boshlangʻich toʻlov qancha?', `Muddatli toʻlov — ${PAY.months} oygacha. Boshlangʻich toʻlov: studiya — ${PAY.first.s} mln soʻmdan, yevro ikki xonali — ${PAY.first[2]} mln, bir xonali — ${PAY.first[1]} mln, uch xonali — ${PAY.first[3]} mln soʻmdan.`],
        ['Oyiga qancha toʻlanadi?', `Masalan, studiya ${PAY.ex[0].area} m²: boshlangʻich ${PAY.ex[0].first} mln soʻm, ${PAY.ex[0].months} oy davomida oyiga ${PAY.ex[0].monthly} mln va oxirida ${PAY.ex[0].rest} mln. Yevro ikki xonali ${PAY.ex[1].area} m²: boshlangʻich ${PAY.ex[1].first} mln, ${PAY.ex[1].months} oy davomida oyiga ${PAY.ex[1].monthly} mln va oxirida ${PAY.ex[1].rest} mln soʻm.`],
        ['Istalgan xonadonni tanlash mumkinmi?', 'Ha, muddatli toʻlov studiyadan toʻrt xonaligacha barcha xonadonlarga amal qiladi.'],
        ['Toʻliq toʻlovda chegirma bormi?', 'Ha, 100 % toʻlovda quruvchi chegirma beradi. Miqdorini menejer aytadi.'],
        ['Qanday boshlash mumkin?', 'Ariza qoldiring yoki +998 55 705 05 05 raqamiga qoʻngʻiroq qiling — xonadon tanlab, toʻlovlarni hisoblaymiz.'],
      ],
    },
    ipoteka: {
      crumb: 'Ipoteka',
      title: 'Samarqandda ipotekaga xonadon — PARI Residence yangi uyi, Agrobank',
      description: `Samarqanddagi yangi uyda hamkor bank Agrobank orqali ipotekaga xonadon. PARI Residence: ${TOTAL} ta xonadon, ${comma(AREA_MIN)} dan ${comma(AREA_MAX)} m² gacha, Goʻroʻgʻli koʻchasi, Zaliniya. Xonadon tanlash va bankka ariza tayyorlashda yordam beramiz.`,
      h1: 'Samarqandda ipotekaga xonadon',
      lead: 'PARI Residence yangi uyidagi xonadonlarni loyihaning hamkor banki — Agrobank orqali ipotekaga olish mumkin. Xonadon tanlaymiz va bank uchun qanday hujjatlar kerakligini aytamiz.',
      img: { src: 'apt-c1', dir: 'scenes', w: [700, 1200, 1536], alt: 'PARI Residence xonadonidagi oshxona-mehmonxona. Loyiha vizualizatsiyasi' },
      sections: [
        { h: 'Hamkor bank Agrobank orqali ipoteka',
          p: ['Agrobank — PARI Residence loyihasining hamkor banki. Ipoteka boʻyicha qaror, kredit stavkasi va muddatini bank belgilaydi. Savdo boʻlimi menejeri xonadon tanlash va ariza uchun hujjatlarni tayyorlashda yordam beradi.'] },
        { h: 'Qaysi xonadonni tanlash kerak',
          p: [`Studiyalar — ${area('s')} m², bir xonali — ${area('1')} m², ikki xonali — ${area('2')} m², uch xonali — ${area('3')} m², toʻrt xonali — ${area('4')} m². Barcha xonadonlar white-box formatida topshiriladi.`] },
        { h: 'Ipotekasiz',
          p: [`Kredit olishni xohlamasangiz, quruvchi ${PAY.months} oygacha muddatli toʻlov taklif qiladi, boshlangʻich toʻlov — ${PAY.minFirst} mln soʻmdan. 100 % toʻlovda — chegirma.`] },
      ],
      faq: [
        ['PARI Residence xonadonlariga qaysi bank ipoteka beradi?', 'Loyihaning hamkor banki — Agrobank.'],
        ['Ipoteka stavkasi va boshlangʻich toʻlov qancha?', 'Stavka, muddat va boshlangʻich toʻlovni bank belgilaydi. Joriy shartlarni savdo boʻlimi menejeri aytadi.'],
        ['Qurilayotgan uydagi xonadonga ipoteka olish mumkinmi?', 'Ha, loyihaning hamkor banki Agrobank orqali. 1-navbat — 2029-yil III chorak.'],
        ['Ipoteka muddatli toʻlovdan nimasi bilan farq qiladi?', 'Ipoteka — bank krediti, muddatli toʻlov — bankisiz, quruvchiga toʻgʻridan-toʻgʻri toʻlov. Menejer ikkala variantni ham hisoblaydi.'],
      ],
    },
    zaliniya: {
      crumb: 'Zaliniyadagi xonadonlar',
      title: 'Samarqand, Zaliniya mahallasida xonadonlar — vokzal yonida, PARI Residence',
      description: `Samarqandning Zaliniya mahallasidagi yangi uy: Goʻroʻgʻli koʻchasidagi PARI Residence — temir yoʻl vokzaligacha ${D.rail} km, Registongacha ${D.registan} km. ${TOTAL} ta xonadon, ${comma(AREA_MIN)} dan ${comma(AREA_MAX)} m² gacha, muddatli toʻlov va ipoteka.`,
      h1: 'Zaliniya mahallasida xonadonlar',
      lead: `PARI Residence Goʻroʻgʻli koʻchasida, «Zaliniya» mahallasida — Samarqand temir yoʻl vokzalidan ${D.rail} km uzoqlikda joylashgan. Mahalla kvartal bilan birga oʻsadi: yaqinida bogʻ, xiyobonlar, maktablar, bolalar bogʻchasi, universitet va savdo markazi paydo boʻladi.`,
      img: { src: 'zaliniya', dir: 'scenes', w: [600, 927], alt: 'Zaliniya mahallasining bosh rejasi: Goʻroʻgʻli koʻchasidagi PARI Residence, yaqinida maktablar, bolalar bogʻchasi, universitet va savdo markazi. Vizualizatsiya' },
      sections: [
        { h: 'Yaqin atrofda',
          list: [`Temir yoʻl vokzali — ${D.rail} km`, `Korzinka — ${D.korzinka} km`, `Registon — ${D.registan} km`, `Siyob bozori — ${D.siab} km`, `Aeroport — ${D.airport} km`, `Universitet — ${D.uni} km`],
          p: ['Masofalar kvartaldan toʻgʻri chiziq boʻyicha.'] },
        { h: 'Oʻsib borayotgan mahalla',
          p: ['Mahalla bosh rejasiga koʻra kvartal atrofida bogʻ, piyodalar xiyobonlari, yangi maktablar, bolalar bogʻchasi, shahar universiteti va savdo markazi qurilmoqda. Kvartal mahalla bilan birga quriladi.'] },
        { h: 'Zaliniyadagi xonadonlar',
          p: [`${TOTAL} ta xonadon: ${byType.s.n} ta studiya, ${byType[1].n} ta bir xonali, ${byType[2].n} ta ikki xonali, ${byType[3].n} ta uch xonali va ${byType['4'].n} ta toʻrt xonali. Hovli-bogʻ, ${PARKING} oʻrinli yer osti avtoturargohi, birinchi qavatlar arkadalarida tijorat joylari.`] },
      ],
      faq: [
        ['PARI Residence qayerda joylashgan?', 'Samarqand, Goʻroʻgʻli koʻchasi, «Zaliniya» mahallasi. Savdo boʻlimi — Goʻroʻgʻli koʻchasi, 6/1.'],
        ['Vokzal va markaz uzoqmi?', `Temir yoʻl vokzaligacha — ${D.rail} km, Registongacha — ${D.registan} km, aeroportgacha — ${D.airport} km (toʻgʻri chiziq boʻyicha).`],
        ['Mahallada nimalar quriladi?', 'Bogʻ, piyodalar xiyobonlari, yangi maktablar, bolalar bogʻchasi, shahar universiteti va savdo markazi.'],
        ['Mashinani qayerga qoʻyish mumkin?', `Kvartalda ${PARKING} oʻrinli yer osti avtoturargohi va koʻcha boʻylab ochiq avtoturargoh bor.`],
      ],
    },
  },
};

export const TOPIC_DICT = { ru, uz };
export const topicTypes = (lang) => ['s', '1', '2', '3', '4'].map((k) => ({ k, name: TOPIC_DICT[lang].typeNames[k], n: byType[k].n, area: area(k), first: PAY.first[k] ? TOPIC_DICT[lang].ui.firstFrom(PAY.first[k]) : null }));
export { PAY };
