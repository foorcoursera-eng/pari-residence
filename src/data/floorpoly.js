/* ==========================================================================
   Контур квартиры на плане этажа — для карточек квартир без чертежа планировки
   (угловые башни, подъезды 3 и 7): карточка показывает план этажа с подсвеченной квартирой.
   Данные — public/data/floors/p{подъезд}.json; при сборке, общие для каталога и «Похожих вариантов».
   ========================================================================== */
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { hasFloor } from './flats.js';

const cache = {};
const floorOf = (ent) => {
  if (!cache[ent]) {
    const p = join(process.cwd(), 'public', 'data', 'floors', `p${ent}.json`);
    cache[ent] = existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : { floors: {} };
  }
  return cache[ent];
};

/* { box, d } или null, если плана этажа или контура квартиры нет */
export function flatPoly(f) {
  if (!hasFloor(f.ent, f.floor)) return null;
  const fl = floorOf(f.ent).floors[String(f.floor)];
  const shape = fl && fl.flats.find((x) => x.num === f.num);
  return fl && shape ? { box: fl.box, d: shape.d } : null;
}
