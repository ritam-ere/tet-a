/* Яндекс Метрика: цели и уведомление о статистике. Сам счётчик — в <head> index.html.
   order_open — нажали (ПРЕДЗАКАЗ), order_send — отправили заявку. Те же имена заведены целями в кабинете. */
(() => {
  window.goal = name => { if (window.ym) ym(115441866, 'reachGoal', name); };
  const note = document.querySelector('.count-note'), KEY = 'tet-a-count-note';
  try { if (localStorage.getItem(KEY)) return; } catch {}
  note.hidden = false;
  note.querySelector('button').addEventListener('click', () => {
    note.hidden = true;
    try { localStorage.setItem(KEY, '1'); } catch {}
  });
})();
