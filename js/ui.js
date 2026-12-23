/* Меню, нижняя панель и (ПРЕДЗАКАЗ) белеют ровно в тех пикселях, где под ними чёрный блок [data-dark] */
(() => {
  const dark = [...document.querySelectorAll('[data-dark]')];
  const items = [...document.querySelectorAll('[data-invert]')].map(el => {
    const copy = document.createElement('div');
    copy.className = 'white';
    copy.setAttribute('aria-hidden', 'true');
    copy.inert = true;
    [...el.children].forEach(c => copy.append(c.cloneNode(true)));
    el.append(copy);
    return { el, copy, last: '' };
  });
  const hero = document.getElementById('hero'), logo = document.querySelector('.brand>a');
  const paint = () => {
    queued = false;
    // первый экран кончился, когда его сменил следующий или его край прошёл середину логотипа
    const mark = logo.getBoundingClientRect();
    document.documentElement.classList.toggle('past-hero', hero.matches('.after') || hero.getBoundingClientRect().bottom < (mark.top + mark.bottom) / 2);
    const holes = dark.filter(d => !d.closest('.layer.before,.layer.after')).map(d => d.getBoundingClientRect());
    const boxes = items.map(i => i.el.getBoundingClientRect());
    items.forEach((i, n) => {
      const b = boxes[n];
      const d = holes.filter(h => h.bottom > b.top && h.top < b.bottom && h.right > b.left && h.left < b.right)
        .map(h => `M${h.left - b.left} ${h.top - b.top}H${h.right - b.left}V${h.bottom - b.top}H${h.left - b.left}Z`).join('');
      const clip = d ? `path("${d}")` : '';
      if (clip !== i.last) i.copy.style.clipPath = i.last = clip;
    });
  };
  let queued = false;
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  addEventListener('load', ask);
  paint();
})();
