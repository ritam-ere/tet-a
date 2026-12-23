/* Первый экран: внизу T E T · A и (ПРЕДЗАКАЗ) сменяются каждые 2,5 секунды, подзаголовок сверху стоит всегда.
   Как только страницу листают, остаётся кнопка.
   ?state=1 или ?state=2 останавливает на нужном состоянии (для сверки) */
(() => {
  const EVERY = 2500;
  const root = document.documentElement;
  const fixed = new URLSearchParams(location.search).get('state');
  const cta = document.querySelector('.preorder .cta');
  // пока открыто окошко предзаказа, кнопка остаётся на месте
  const busy = () => cta.matches(':hover, :focus-visible') || cta.getAttribute('aria-expanded') === 'true';
  let timer, moved = null;
  const plan = () => {
    clearTimeout(timer);
    if (fixed || moved) return;
    timer = setTimeout(() => {
      // кнопка не исчезает из-под курсора и фокуса
      if (!busy()) root.dataset.hero = root.dataset.hero === 'name' ? 'order' : 'name';
      plan();
    }, EVERY);
  };
  const check = () => {
    if (moved === scrollY > 0) return;
    moved = scrollY > 0;
    root.dataset.hero = moved || fixed === '2' || busy() ? 'order' : 'name';
    plan();
  };
  addEventListener('scroll', check, { passive: true });
  check();
})();
