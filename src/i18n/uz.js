/* ==========================================================================
   PARI Residence — oʻzbekcha (lotin yozuvi). Kalitlar ru.js bilan bir xil;
   faktlar va raqamlar — oʻsha tasdiqlangan maʼlumotlar. Atamalar joriy sayt
   pari-residence.uz/uz bilan bir xil: xonadon, tarh, podyezd, «Zaliniya» mahallasi,
   Goʻroʻgʻli koʻchasi. Oʻnli kasr: 36,84.
   ========================================================================== */
import { home as ruHome, places as ruPlaces, contacts as ruContacts } from './ru.js';

export const refrain = 'Parij nafosati. Samarqand ruhi.';
export const hero = { left: 'Parij nafosati.', right: 'Samarqand ruhi.', script: 'Samarqand' };

export const reasons = {
  arc: 'PARIni tanlaş uçun uçta sabab',
  left: 'Samarqand',
  right: 'Zaliniya',
  items: [
    { title: 'Arxitektura', img: 'reasons-arch5',
      text: 'Tabiiy toş va bezak unsurlari bilan ifodali fasadlar, dizaynerlik kiriş guruhlari, birinçi qavatlar böylab arkadalar.' },
    { title: 'Öz boğingiz', img: 'reasons-yard5',
      text: 'Çinorlar, kaştan va jökalar hovlining yaşil qiyofasini yaratadi. Bu yerda şoşilmasdan sayr qiliş, soyada suhbatlaşiş va işlar orasida qisqa tanaffus uçun joy topiladi.' },
    { title: 'Samarqand', img: 'reasons-city2',
      text: 'PARI Residence Göröğli köçasida joylaşgan. Atrof, odatiy yönalişlar va kundalik hayotingizning bir qismiga aylanadigan joylar bilan tanişing.' },
  ],
  note: 'Yevropaça vazminlik. Samarqand iliqligi.',
};

export const arch = {
  quote: 'Şahar ark ortida qoladi.',
  quoteText: 'Oldinda — hovlingiz, kökalamzor va özingiz uçun vaqt.',
  creditLabel: 'Arxitektura',
  credit: 'SAFRONOVA PROJECT',
};

export const concept = {
  label: 'PARI xarakteri',
  title: 'Yevropaça vazminlik. Samarqand iliqligi.',
  text: 'PARIda qatʼiy meʼmoriy çiziqlar arkalarning yumşoq şakli va nafis naqş bilan uyğunlaşadi. Yoruğlik, tabiiy ranglar va tafsilotlarga eʼtibor uyning taniş qiyofasini yaratadi.',
  country: 'Samarqand',
  place: ['Zaliniya', 'mahallasi'],
  sideTitle: 'Kvartal mahalla bilan birga ösadi',
  sideText: 'Kvartal mahalla bilan birga qurilmoqda: yaqinida boğ, piyodalar xiyobonlari, yangi maktablar, bolalar boğçasi, şahar universiteti va savdo markazi paydo böladi.',
  cta: 'Joylaşuv bilan tanişiş',
  cityTitle: ['Samarqand.', 'Şahardagi örningiz.'],
  cityScript: 'La Ville',
};

export const home = ruHome;
const placeNames = ['Temir yöl vokzali', 'Korzinka', 'Universitet', 'Registon', 'Siyob bozori', 'Aeroport'];
export const places = ruPlaces.map((p, i) => ({ ...p, name: placeNames[i] }));

export const masterplan = {
  label: 'Göröğli köçasi, Samarqand',
  lines: ['«Zaliniya» mahallasi', 'Özbekiston'],
  drag: 'Köriş uçun suring',
};

export const types = [
  { rooms: '1', title: 'Bir xonali', img: 'type-1m', from: '36,84', to: '45,34' },
  { rooms: '2', title: 'Ikki xonali', img: 'type-2m', from: '41,46', to: '74,03' },
  { rooms: '3', title: 'Uç xonali', img: 'type-3m', from: '74,71', to: '95,13' },
];
export const typesText = 'Siz uçun muhim narsadan boşlang: xonalar soni, maydon va qavat. Tarhlarni soliştiring va kuningizni qulay tasavvur qila oladigan xonadonni toping.';
export const typesCta = 'Tarhni köriş';

export const statement = {
  head: 'Maydoni 27 dan 95 m² gaça bölgan 33 ta tarh',
  text: 'Ixçam bir xonalidan oilaviy tört xonaligaça.',
};

export const amenities = [
  { name: 'Boğ-hovli', img: 'amen-yard6',
    head: 'Çinorlar, kaştan va jökalar hovlining yaşil qiyofasini yaratadi.',
    text: 'Bu yerda şoşilmasdan sayr qiliş va işlar orasida qisqa tanaffus uçun joy topiladi.' },
  { name: 'Sayr', img: 'amen-walk6',
    head: 'Uydan şoşilmay çiqiş.',
    text: 'Arkalar ostidan ötiş, yaşil hovli yonida töxtaş va öz yölingizni tanlaş.' },
  { name: 'Uçraşuvlar', img: 'amen-meet6',
    head: 'Suhbat uçun vaqt topiş.',
    text: 'Uy yonida qoliş va kun sizga tegişli ekanini his qiliş.' },
  { name: 'Qaytiş', img: 'amen-home6',
    head: 'Taniş kiriş joyi, yumşoq yoruğlik va öz joyingizda ekanligingiz hissi.',
    text: '' },
  { name: 'Avtoturargoh', img: 'amen-parking4',
    head: '377 örinli yer osti avtoturargohi.',
    text: 'Majmuaning yer osti qavatida törtta avtoturargoh zonasi.' },
];

export const space = {
  title: ['Hayotingiz', 'uçun', 'makon'],
  script: 'Votre espace',
  statement: 'Xonadonlar white-box formatida topşiriladi',
  text: 'Tarhlar şaxsiy va umumiy hududlarni ajratişga imkon beradi, panoramali derazalar esa xonalarni yoruğlikka töldiradi.',
  note: 'Pardozni egasi özi tanlaydi.',
  cta: 'Xonadon tanlaş',
  slides: ['sp-1', 'sp-2', 'sp-3', 'sp-4', 'sp-5', 'sp-6', 'tz-m'],   // 25.11.2026: серия «Maison» (renders/make-site-maison-2026-11-25.py) —   // 16.11: 1–6 — «фото квартир» по чертежам планировок 41,46 / 67,08 / 89,11 м² (data/aptPhotos.js), вид во двор PARI и на Самарканд — просьба владельца; 02.11: 1–5 — интерьеры в разных стилях с видом на город (вид на комплекс владелец убрал: «значит он в другом комплексе живёт»); 13.10: 6–8 — настоящие террасы PARI снаружи, кадры застройщика (альбом 23.07.2026: Вид-9, южный фасад); выбор владельца
};

export const architecture = {
  title: 'Arxitektura',
  lead: 'Yoruğ fasadlar, ifodali arkalar va derazalar ritmi PARI xarakterini belgilaydi.',
  text: 'Yirik şakllar kvartalga yaxlit siluet beradi, tafsilotlar esa yaqindan — uyga odatiy sayr paytida oçiladi.',
  credits: [['Arxitektura', 'SAFRONOVA PROJECT'], ['Quruvçi', 'FD MARAKANDA']],
  cta: 'Uçraşuvga yoziliş',
};

export const team = {
  label: 'PARI ortidagi odamlar va qarorlar.',
  rows: [
    ['Quruvçi', 'FD MARAKANDA'],
    ['Arxitektura', 'SAFRONOVA PROJECT'],
    ['Hamkor bank', 'AGROBANK'],
    ['2029', '1-navbat — 2029-yil III çorak, 2-navbat — 2031-yil II çorak. Quriliş maydonida — kotlovan (2026-yil avgust).'],
  ],
};

export const cta = {
  top: 'PARI Residence bilan tanişişga taklif qilamiz. Loyiha haqida sözlab beramiz, tarhlarni körsatamiz va mos variantlarni soliştirişga yordam beramiz.',
  title: ['Samarqand', 'panoramasi'],
  sub: 'Yuqori qavatlardan',
  button: 'Uçraşuvga yoziliş',
};

export const contacts = { ...ruContacts, office: 'Savdo bölimi', address: 'Samarqand, Göröğli köçasi, 6/1', hours: 'Har kuni, 09:00–20:00' };

export const thanks = {
  meta: 'Rahmat — PARI Residence', title: 'Rahmat!',
  text: 'Arizangizni oldik. Menejer uçraşuv vaqtini kelişiş uçun siz bilan boğlanadi.',
};

/* cookie banneri */
export const cookies = {
  title: 'Cookies', label: 'Cookie-fayllar', aria: 'Cookie-fayllar',
  text: 'Sayt qulay işlaşi va qaysi bölimlar sizga qiziq ekanini bilişimiz uçun cookie-fayllardan foydalanamiz.',
  accept: 'Qabul qiliş', decline: 'Rad etiş',
};

/* «Aloqa» sahifasi (ERA kabi: ustunlar, xarita, ijtimoiy tarmoqlar) */
export const contactPage = {
  meta: { title: 'PARI Residence aloqa — Samarqanddagi savdo bölimi',
    description: 'PARI Residence savdo bölimi: Samarqand, Göröğli köçasi, 6/1, har kuni 09:00–20:00. Telefon +998 55 705 05 05, poçta, Telegram, Instagram va Facebook.' },
  title: 'Aloqa', crumb: 'Aloqa',
  write: 'Bizga yozing', talk: 'Qönğiroq qiling', location: 'Joylaşuv',
  locLines: ['Göröğli köçasi, «Zaliniya» mahallasi', 'Samarqand, Özbekiston'],
  social: 'PARI Residence ijtimoiy tarmoqlarda',
  map: { gurugli: 'Göröğli köç.', gagarin: 'Gagarin köç.', rudaki: 'Rudakiy köç.', rumi: 'Jaloliddin Rumiy boği' },
  mapAlt: 'Hudud sxemasi: Samarqand, Göröğli köçasidagi PARI Residence savdo bölimi',
  osm: '© OpenStreetMap iştirokçilari',
};

export const form = {
  script: 'À bientôt',
  title: 'Hayotingizni şu yerda tasavvur qiling.',
  name: 'Ismingiz', namePh: 'Sizga qanday murojaat qilaylik',
  phone: 'Telefon', phonePh: '+998 …',
  consent: 'Murojaatim böyiça boğlaniş uçun şaxsiy maʼlumotlarimni qayta işlaşga roziman',
  submit: 'Uçraşuvga yoziliş',
  sending: 'Ariza yuborilmoqda…',
  ok: 'Rahmat! Arizangizni oldik. Menejer uçraşuv vaqtini kelişiş uçun siz bilan boğlanadi.',
  fail: 'Arizani yuborib bölmadi. Qayta urinib köring yoki bizga qönğiroq qiling.',
  nameErr: 'Sizga qanday murojaat qilişni yozing',
  phoneErr: 'Telefon raqamini tekşiring',
  consentErr: 'Maʼlumotlarni qayta işlaşga roziligingizni belgilang',
  close: 'Yopiş',
};

export const meta = {
  home: { title: 'PARI Residence — Samarqanddagi premium-klass yangi uy, quruvçidan xonadonlar',
    description: 'Samarqanddagi PARI Residence turar-joy majmuasi: 1186 ta xonadon, 27–95 m², studiya va 1–4 xonali, Göröğli köçasi, Zaliniya. Muddatli tölov, Agrobank ipotekasi, 2029-yil III çorak.' },
  apartments: { title: 'Samarqanddagi xonadonlar, 27–95 m² — PARI Residence',
    description: '1186 ta xonadon, 62 ta tarh: studiyalar, bir, ikki, uç va tört xonali xonadonlar, maydoni 27 dan 95 m² gaça. Xonalar soni va maydon böyiça tarh tanlang.' },
  typesFull: { s: 'Studiya xonadon', 1: 'Bir xonali xonadon', 2: 'Ikki xonali xonadon', 3: 'Uç xonali xonadon', 4: 'Tört xonali xonadon' },
  flat: { title: '{typeFull}, {area} m², Samarqand — PARI Residence',
    description: 'PARI Residence, Samarqand: {area} m² maydonli {type} xonadon — tarh, qavatlar va interyerlar.' },
};

export const ui = {
  lang: 'uz', htmlLang: 'uz', locale: 'uz_UZ', name: 'Özbekça',
  skip: 'Asosiy mazmunga ötiş',
  langLabel: 'Sayt tili',
  crumbs: 'Navigatsiya zanjiri',
  logoLabel: 'PARI Residence — boş sahifa',
  pick: 'Xonadon tanlaş', pickLines: ['Xonadon', 'tanlaş'],
  meeting: 'Uçraşuvga yoziliş',
  contacts: 'Aloqa',
  menu: 'Menyu', openMenu: 'Menyuni oçiş',
  scroll: 'Varaqlang',
  loading: 'Yuklanmoqda',
  home: 'Boş sahifa',
  toTop: 'Yuqoriga',
  zoom: 'Kattaroq oçiş', viewer: 'Rasmlarni köriş',
  render: 'Loyiha vizualizatsiyasi',
  day: 'Kunduzi', night: 'Keçqurun',
  pins: ['Yoruğlik va tekstura', 'Fasadlar ritmi', 'Arkalar va galereyalar'],
  prev: 'Oldingi', next: 'Keyingi',
  km: 'km', m2: 'm²',
  distNote: 'Kvartaldan töğri çiziq böyiça masofalar',
  pathLabel: 'Kvartal yaqinida: töğri çiziq böyiça masofalar',
  rooms: 'Xonalar', area: 'Maydon',
  privacy: 'Maxfiylik siyosati',
  route: 'Yönaliş oliş',
  consentLink: 'rozilik matni',
  lifeLabel: 'Hovli va turmuş tarzi',
  alt: {
    hero: 'PARI Residence — yomğirdan keyin arkada va fasad. Loyiha vizualizatsiyasi',
    cutout: 'PARI Residence — kvartalning köça tomondagi fasadi. Loyiha vizualizatsiyasi',
    relief: 'PARI brend barelyefi: gullagan şox va quş, qöl gulbargga tegmoqda',
    zaliniya: '«Zaliniya» mahallasi boş rejasi: Göröğli köçasidagi PARI Residence, yaqinida maktablar, boğça, universitet va savdo markazi. Vizualizatsiya',
    masterplan: 'PARI Residence yuqoridan: hovli atrofidagi binolar. Loyiha vizualizatsiyasi',
    type: '{type} xonadon: interyer. Loyiha vizualizatsiyasi',
    amen: '{name}: PARI Residence loyiha vizualizatsiyasi',
    garden: 'PARI Residence hovlisi yuqoridan: oç rangli plitkada şiypon soyalari. Loyiha vizualizatsiyasi',
    terrace: 'PARI Residence yuqori qavatlaridagi yaşil terrasalar va minora toji. Loyiha vizualizatsiyasi',
    interior: 'PARI Residence xonadoni interyeri. Loyiha vizualizatsiyasi',
    terraceSlide: 'PARI Residence yuqori qavatlaridagi terrasalar: 12–14-qavat poğonalari va minora toji, loyihadagidek. Quruvçi vizualizatsiyasi',
    architecture: 'PARI Residence — fasad ritmi: derazalar va balkonlar. Loyiha vizualizatsiyasi',
    cta: 'PARI Residence yuqori qavat terrasasidan Samarqand manzarasi. Loyiha vizualizatsiyasi',
    plan: 'Tarh: {type}, {area} m²',
    floor: '{floor}-qavat rejasi, {ent}-podyezd',
    floorFlat: 'Xonadon körsatilgan qavat rejasi: {type}, {area} m²',
  },
  place: { rail: 'Temir yöl vokzali', korzinka: 'Korzinka', uni: 'Universitet', registan: 'Registon', siab: 'Siyob bozori', airport: 'Aeroport' },
};

export const apts = {
  title: 'Xonadonlar',
  crumb: 'Xonadon tanlaş',
  fType: 'Xonalar', fEnt: 'Podyezd', fSort: 'Saralaş',
  all: 'Barçasi',
  types: { s: 'Studiya', 1: 'Bir xonali', 2: 'Ikki xonali', 3: 'Uç xonali', 4: 'Tört xonali' },
  sort: { rel: 'Tavsiya etilgan', asc: 'Kiçik maydon', desc: 'Katta maydon' },
  reset: 'Tozalaş',
  found: 'Topilgan tarhlar: {n}',
  more: 'Yana körsatiş',
  empty: 'Bunday xonadonlar yöq. Filtrlarni özgartiring yoki tozalang.',
  finish: 'Pardoz: white-box',
  noFmt: '№ {n}', entFmt: '{n}-podyezd', floorFmt: '{n}-qavat', floorsFmt: '{a}-qavatdan {b}-qavatgaça',
  roomsShort: { s: 'studiya', 1: '1 xona', 2: '2 xona', 3: '3 xona', 4: '4 xona' },
  same: '+ yana {n} ta şu tarhda',
  benefits: [
    { title: 'Arxitektura', img: 'apt-arch3',
      text: 'Tabiiy toş va bezak unsurlari bilan ifodali fasadlar, dizaynerlik kiriş guruhlari, birinçi qavatlar böylab arkadalar.' },
    { title: 'Padel korti', img: 'apt-padel2',
      text: 'Hovlida — öz padel-tennis kortingiz.' },
    { title: 'Avtoturargoh', img: 'apt-parking2',
      text: 'Köça böylab oçiq avtoturargoh — uyning yonginasida.' },
    { title: 'Öz boğingiz', img: 'apt-garden3',
      text: 'Çinorlar, kaştan va jökalar hovlining yaşil qiyofasini yaratadi. Bu yerda şoşilmasdan sayr qiliş va qisqa tanaffus uçun joy topiladi.' },
    { title: 'White-box', img: 'apt-whitebox2',
      text: 'Xonadonlar white-box formatida topşiriladi. Pardozni egasi özi tanlaydi.' },
  ],
};

export const flat = {
  no: '№',
  rooms: 'Xonalar', area: 'Maydon', floor: 'Qavat', floors: 'Qavatlar', ent: 'Podyezd',
  pick: 'Şu tarhdagi xonadonlar',
  count: 'Şu tarhda {n} ta {flats}',
  flatsForms: ['xonadon'],
  tabs: ['Maʼlumot', 'Afzalliklar'],
  info: 'Tarhlar şaxsiy va umumiy hududlarni ajratişga imkon beradi, panoramali derazalar esa xonalarni yoruğlikka töldiradi. Xonadonlar white-box formatida topşiriladi — pardozni egasi özi tanlaydi.',
  benefits: ['Tabiiy toşli ifodali fasadlar', 'Boğ-hovli: çinorlar, kaştan va jökalar', 'Birinçi qavatlar böylab arkadalar', 'Göröğli köçasi, «Zaliniya» mahallasi'],
  request: 'Uçraşuvga yoziliş',
  pdf: 'PDF yuklab oliş',
  plan: 'Tarh',
  floorPlan: 'Qavat rejasi',
  floorNone: 'Bu qavat rejasi hali arxivda yöq — menejerdan sörang.',
  planNone: 'Bu tarh çizmasi tayyorlanmoqda. Quyida xonadon joylaşuvi körsatilgan qavat rejasi.',
  similar: 'Öxşaş variantlar',
  similarLead: 'Sizga mos kelişi mumkin bölgan boşqa xonadonlar',
  all: 'Barçasini köriş',
};
