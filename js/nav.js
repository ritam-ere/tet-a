/* Меню. Наведение открывает, клик закрепляет, Esc и клик мимо закрывают.
   data-from у ссылки — с какого экрана начинается её раздел (для квадратика «ты здесь»). */
(() => {
  const root = document.documentElement, brand = document.querySelector('.brand'), btn = brand.querySelector('.menu'), nav = brand.querySelector('.nav');
  const links = [...nav.querySelectorAll('a')], calm = matchMedia('(prefers-reduced-motion:reduce)');
  const byId = id => document.getElementById(id);
  // экраны в сценах лежат друг на друге, своё место на странице они знают сами (js/stage.js)
  const yOf = el => Math.max(0, Math.round((el.stopAt?.() ?? el.getBoundingClientRect().top + scrollY) - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0)));
  let pinned = false, timer = 0, held = null;

  const mark = a => { nav.classList.toggle('lit', !!a); if (a) nav.style.setProperty('--row', links.indexOf(a)); };
  const here = () => links.filter(a => yOf(byId(a.dataset.from || a.hash.slice(1))) <= scrollY + innerHeight * .3).pop() || null;
  const isOpen = () => brand.classList.contains('open');
  const show = on => {
    clearTimeout(timer); if (!on) { pinned = false; held = null; }
    if (on && !isOpen()) mark(here());
    brand.classList.toggle('open', on); btn.setAttribute('aria-expanded', on);
  };
  const later = () => { clearTimeout(timer); timer = setTimeout(() => { if (!pinned) show(false); }, 220); };

  for (const el of [btn, nav]) {
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(true); });
    el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') later(); });
  }
  btn.addEventListener('click', e => {
    if (pinned) return show(false);
    show(true); pinned = true; if (!e.detail) (here() || links[0]).focus();      // открыли с клавиатуры — сразу к списку
  });
  links.forEach(a => {
    a.addEventListener('pointerenter', () => mark(held = a)); a.addEventListener('focus', () => mark(held = a));
    a.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault(); e.stopPropagation();
      const to = byId(a.hash.slice(1)), screen = to.closest('section');
      const go = () => {
        (window.stageJump || (y => scrollTo(0, y)))(yOf(to));
        screen.tabIndex = -1; screen.focus({ preventScroll: true });
      };
      show(false);
      if (calm.matches) return go();
      root.classList.add('leaping'); setTimeout(() => { go(); root.classList.remove('leaping'); }, 170);
    });
  });
  // после клика мышью фокус не оставляем: иначе от любой клавиши вокруг логотипа появляется синяя рамка
  brand.addEventListener('click', e => { if (e.detail && brand.contains(document.activeElement)) document.activeElement.blur(); });
  nav.addEventListener('pointerleave', () => { held = null; mark(here()); });
  addEventListener('scroll', () => { if (isOpen() && !held) mark(here()); }, { passive: true });
  document.addEventListener('pointerdown', e => { if (isOpen() && !btn.contains(e.target) && !nav.contains(e.target)) show(false); });
  brand.addEventListener('focusout', e => { if (e.relatedTarget && !brand.contains(e.relatedTarget)) show(false); });
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !isOpen()) return;
    const inside = nav.contains(document.activeElement); show(false); if (inside) btn.focus();
  });
})();
