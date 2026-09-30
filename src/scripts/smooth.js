/* ==========================================================================
   PARI Residence — мягкое догоняние (аналог scrub у ScrollTrigger: .5 с — параллакс, .25 с — лента).
   Скролл задаёт цель, кадр подтягивается к ней экспоненциально каждый кадр; пока не догнал — просит кадры.
   Общее для параллакса (все страницы), горизонтальной главы и «Архитектуры» (главная).
   ========================================================================== */
import { onFrame, wake } from './ticker.js';

const smoothers = new Set();
export function smooth(apply, lag) {
  const s = { t: null, c: null, apply, lag };
  smoothers.add(s);
  const set = (v) => { if (v !== s.t) wake(); s.t = v; if (s.c === null) { s.c = v; apply(v); } };
  set.jump = (v) => { s.t = s.c = v; apply(v); };                   /* без догоняния: смена раскладки, первый кадр */
  set.redraw = () => { if (s.c !== null) apply(s.c); };             /* то же значение заново: размеры изменились */
  return set;
}
onFrame('write', (now, dt) => {
  let moving = false;
  smoothers.forEach((s) => {
    if (s.t === null || Math.abs(s.t - s.c) < 1e-4) return;
    s.c += (s.t - s.c) * (1 - Math.exp(-dt * (3 / s.lag)));
    if (Math.abs(s.t - s.c) < 1e-4) s.c = s.t;
    s.apply(s.c);
    moving = true;
  });
  if (moving) wake();
});
