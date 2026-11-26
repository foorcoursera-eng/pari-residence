/* «Фото квартир» 15–16.11.2026: ремонт по чертежу планировки, вид из окна — двор PARI или Самарканд
   (renders/_generated/apartments-2026-11-15, нарезка — renders/make-apt-photos-site.py → img/scenes/apt-*).
   Квартиры сдаются в white-box, поэтому в подписи всегда «пример ремонта — визуализация».
   Ключ — id планировки (как в адресе /apartments/<id>/).
   27.11.2026: у всех 62 планировок — фото каждой комнаты, ремонт в стиле Pinterest по чертежу (data/aptRooms.js). */
import { ROOMS, ROOM_T } from './aptRooms.js';

const T = {
  a1: { ru: 'Кухня-гостиная в евро-двушке 41,46 м², стиль японди, вид во двор PARI. Визуализация ремонта',
        uz: '41,46 m² evro ikki xonali xonadonda oşxona-mehmonxona, yaponça uslub, PARI hovlisiga köriniş. Taʼmir vizualizatsiyasi',
        en: 'Kitchen-living room in a 41.46 m² 2-room apartment, japandi style, PARI courtyard view. Interior visualisation',
        fr: 'Cuisine-séjour d’un 2 pièces de 41,46 m², style japandi, vue sur la cour de PARI. Visualisation d’aménagement' },
  a2: { ru: 'Спальня в евро-двушке 41,46 м², стиль японди, вид во двор PARI. Визуализация ремонта',
        uz: '41,46 m² evro ikki xonali xonadonda yotoqxona, yaponça uslub, PARI hovlisiga köriniş. Taʼmir vizualizatsiyasi',
        en: 'Bedroom in a 41.46 m² 2-room apartment, japandi style, PARI courtyard view. Interior visualisation',
        fr: 'Chambre d’un 2 pièces de 41,46 m², style japandi, vue sur la cour de PARI. Visualisation d’aménagement' },
  a3: { ru: 'Санузел в евро-двушке 41,46 м², стиль японди. Визуализация ремонта',
        uz: '41,46 m² evro ikki xonali xonadonda hammom, yaponça uslub. Taʼmir vizualizatsiyasi',
        en: 'Bathroom in a 41.46 m² 2-room apartment, japandi style. Interior visualisation',
        fr: 'Salle de bains d’un 2 pièces de 41,46 m², style japandi. Visualisation d’aménagement' },
  b1: { ru: 'Гостиная в двухкомнатной квартире 67,08 м², неоклассика, вид на Самарканд. Визуализация ремонта',
        uz: '67,08 m² ikki xonali xonadonda mehmonxona, neoklassika, Samarqandga köriniş. Taʼmir vizualizatsiyasi',
        en: 'Living room in a 67.08 m² 2-room apartment, neoclassical style, view of Samarkand. Interior visualisation',
        fr: 'Séjour d’un 2 pièces de 67,08 m², style néoclassique, vue sur Samarcande. Visualisation d’aménagement' },
  b2: { ru: 'Кухня в двухкомнатной квартире 67,08 м², неоклассика, вид на Самарканд. Визуализация ремонта',
        uz: '67,08 m² ikki xonali xonadonda oşxona, neoklassika, Samarqandga köriniş. Taʼmir vizualizatsiyasi',
        en: 'Kitchen in a 67.08 m² 2-room apartment, neoclassical style, view of Samarkand. Interior visualisation',
        fr: 'Cuisine d’un 2 pièces de 67,08 m², style néoclassique, vue sur Samarcande. Visualisation d’aménagement' },
  b3: { ru: 'Спальня в двухкомнатной квартире 67,08 м², неоклассика, вид на Самарканд. Визуализация ремонта',
        uz: '67,08 m² ikki xonali xonadonda yotoqxona, neoklassika, Samarqandga köriniş. Taʼmir vizualizatsiyasi',
        en: 'Bedroom in a 67.08 m² 2-room apartment, neoclassical style, view of Samarkand. Interior visualisation',
        fr: 'Chambre d’un 2 pièces de 67,08 m², style néoclassique, vue sur Samarcande. Visualisation d’aménagement' },
  c1: { ru: 'Кухня-гостиная в евро-четырёхкомнатной квартире 89,11 м², восточный модерн, вид во двор PARI. Визуализация ремонта',
        uz: '89,11 m² evro tört xonali xonadonda oşxona-mehmonxona, zamonaviy şarqona uslub, PARI hovlisiga köriniş. Taʼmir vizualizatsiyasi',
        en: 'Kitchen-living room in an 89.11 m² 4-room apartment, modern oriental style, PARI courtyard view. Interior visualisation',
        fr: 'Cuisine-séjour d’un 4 pièces de 89,11 m², style oriental contemporain, vue sur la cour de PARI. Visualisation d’aménagement' },
  c2: { ru: 'Детская в евро-четырёхкомнатной квартире 89,11 м², восточный модерн, вид во двор PARI. Визуализация ремонта',
        uz: '89,11 m² evro tört xonali xonadonda bolalar xonasi, zamonaviy şarqona uslub, PARI hovlisiga köriniş. Taʼmir vizualizatsiyasi',
        en: 'Children’s room in an 89.11 m² 4-room apartment, modern oriental style, PARI courtyard view. Interior visualisation',
        fr: 'Chambre d’enfants d’un 4 pièces de 89,11 m², style oriental contemporain, vue sur la cour de PARI. Visualisation d’aménagement' },
  c3: { ru: 'Спальня в евро-четырёхкомнатной квартире 89,11 м², восточный модерн, вид на Самарканд. Визуализация ремонта',
        uz: '89,11 m² evro tört xonali xonadonda yotoqxona, zamonaviy şarqona uslub, Samarqandga köriniş. Taʼmir vizualizatsiyasi',
        en: 'Bedroom in an 89.11 m² 4-room apartment, modern oriental style, view of Samarkand. Interior visualisation',
        fr: 'Chambre d’un 4 pièces de 89,11 m², style oriental contemporain, vue sur Samarcande. Visualisation d’aménagement' },
};

/* фото на странице планировки — по порядку: кухня-гостиная / гостиная, кухня, спальни, детская, санузел, терраса.
   До 27.11 здесь были 3 планировки (a1–c3, серия 15.11) — их подписи в T остались для слайдера. */
export const aptPhotos = ROOMS;

/* подпись над фото на странице планировки */
export const aptCaption = {
  ru: 'Пример ремонта в этой планировке — визуализация',
  uz: 'Uşbu tarhda taʼmir namunasi — vizualizatsiya',
  en: 'Sample interior for this layout — visualisation',
  fr: 'Exemple d’aménagement de ce plan — visualisation',
};

export const aptImg = (k) => `apt-${k}`;
export const aptAlt = (k, lang) => { const t = T[k] || ROOM_T[k]; return (t && (t[lang] || t.ru)) || ''; };
/* для слайдера «Пространство»: 'apt-b1' → подпись */
export const aptAltByImg = (img, lang) => (img.startsWith('apt-') ? aptAlt(img.slice(4), lang) : '');
