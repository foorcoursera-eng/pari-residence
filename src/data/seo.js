/* ==========================================================================
   Структурированные данные (schema.org, JSON-LD) — только то, что видно на странице и подтверждено:
     WebSite       — название сайта для выдачи (главные страницы);
     Organization  — название, логотип, телефон, офис продаж и ссылки из подвала (главные страницы);
     BreadcrumbList — «хлебные крошки», которые показаны слева на каталоге, планировках и «Контактах»;
     FAQPage       — вопросы и ответы, показанные на тематических страницах (data/topics.js).
   Цен, наличия, рейтингов, отзывов и сроков здесь нет и быть не должно: этих данных на сайте нет.
   Разметка не обещает расширенный сниппет — решение за поисковой системой.
   ========================================================================== */
import { t, href } from '../i18n/index.js';

export const ORIGIN = 'https://pari-residence.uz';
const abs = (p) => new URL(p, ORIGIN).href;

/* «хлебные крошки»: последняя — текущая страница (её адрес — канонический) */
export function breadcrumbLd(crumbs, path, lang) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.t,
      item: abs(c.href || href(lang, path)),
    })),
  };
}

export function homeLd(lang) {
  const d = t(lang);
  const c = d.contacts;
  const [city, ...street] = c.address.split(', ');
  const site = abs('/');
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      '@id': site + '#website',
      name: 'PARI Residence',
      url: site,
      inLanguage: ['ru', 'uz', 'en', 'fr'],
      publisher: { '@id': site + '#organization' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      '@id': site + '#organization',
      name: 'PARI Residence',
      url: site,
      logo: abs('/img/pari-logo-vector.png'),                    /* утверждённый знак PARI SAMARKAND, 1860×1030 */
      telephone: c.tel,
      address: { '@type': 'PostalAddress', streetAddress: street.join(', '), addressLocality: city, addressCountry: 'UZ' },
      contactPoint: { '@type': 'ContactPoint', telephone: c.tel, contactType: 'sales', areaServed: 'UZ' },
      sameAs: [c.telegram, c.instagram, c.facebook],
    },
  ];
}

/* страница «Контакты»: та же организация (тот же @id) с тем, что на этой странице видно, — почта, офис продаж
   и ссылки на соцсети; плюс «хлебные крошки» */
export function contactLd(lang, crumbs) {
  const d = t(lang);
  const c = d.contacts;
  const [city, ...street] = c.address.split(', ');
  const site = abs('/');
  return [
    breadcrumbLd(crumbs, '/contacts/', lang),
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      '@id': site + '#organization',
      name: 'PARI Residence',
      url: site,
      telephone: c.tel,
      email: c.email,
      address: { '@type': 'PostalAddress', streetAddress: street.join(', '), addressLocality: city, addressCountry: 'UZ' },
      contactPoint: { '@type': 'ContactPoint', telephone: c.tel, email: c.email, contactType: 'sales', areaServed: 'UZ' },
      sameAs: [c.telegram, c.instagram, c.facebook],
    },
  ];
}

/* тематические страницы для поиска (data/topics.js): «хлебные крошки» + вопросы и ответы, которые видны на странице */
export function topicLd(lang, crumbs, path, faq) {
  return [
    breadcrumbLd(crumbs, path, lang),
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    },
  ];
}
