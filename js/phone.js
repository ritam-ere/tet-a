/* Только для телефона: размер (ПРЕДЗАКАЗ), место окошка над клавиатурой, мягкое появление блоков */
(() => {
  const root = document.documentElement, hero = document.getElementById('hero'), main = document.querySelector('main');
  const order = document.querySelector('.preorder'), vv = window.visualViewport;
  let queued = false;
  const paint = () => {
    queued = false;
    if (!phone.matches) { root.classList.remove('cta-small'); order.style.transform = ''; return; }
    // крупная на первом экране и на своём месте в подвале, посередине — маленькая
    const home = main.getBoundingClientRect().bottom - 46 * unit() <= innerHeight + 60 * unit();
    root.classList.toggle('cta-small', hero.getBoundingClientRect().bottom < innerHeight * .72 && !home);
    // клавиатура закрывает низ окна: поднимаем открытое окошко на её высоту
    const key = vv && order.classList.contains('open') ? Math.max(0, innerHeight - vv.height * vv.scale - vv.offsetTop) : 0;
    order.style.transform = key > 80 ? `translateY(${-key}px)` : '';
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); phone.addEventListener('change', ask);
  if (vv) { vv.addEventListener('resize', ask); vv.addEventListener('scroll', ask); }
  new MutationObserver(ask).observe(order, { attributes: true, attributeFilter: ['class'] });
  paint();

  if (!phone.matches || !('IntersectionObserver' in window)) return;
  root.classList.add('reveals');
  const io = new IntersectionObserver(list => list.forEach(e => {
    // уже пройденные блоки не прячем: их увидят, листая назад
    if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.remove('unseen'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.study,#research h2,.film-text>p,.body-stub,.keys,.app-h,.app-row,#privacy h2,#faq .h1').forEach(e => { e.classList.add('unseen'); io.observe(e); });
  phone.addEventListener('change', () => document.querySelectorAll('.unseen').forEach(e => e.classList.remove('unseen')));
})();
