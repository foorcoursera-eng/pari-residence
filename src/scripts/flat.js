/* ==========================================================================
   PARI Residence — страница планировки (ERA: /apartments/011).
   С 16.11.2026 страница показывает планировку целиком — без выбора квартиры, подъезда
   и этажа (план и диапазон этажей рисуются при сборке). Здесь — только вкладки
   «Инфо / Преимущества».
   ========================================================================== */
import { initTabs } from './tabs.js';

const root = document.querySelector('[data-flat]');
if (root) {
  const tabs = [...root.querySelectorAll('[data-flat-tab]')];
  const panels = tabs.map((tb) => root.querySelector(`[data-flat-panel="${tb.dataset.flatTab}"]`));
  initTabs(tabs, panels, (i) => {
    tabs.forEach((x, k) => x.classList.toggle('is-active', k === i));
    panels.forEach((p, k) => p && p.classList.toggle('is-active', k === i));
  });
}
