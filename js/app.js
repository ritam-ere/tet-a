/* Лента приложения: едет сама справа налево и замыкается. Под курсором не останавливается,
   мышью и тачпадом её можно листать в обе стороны. Стоит, только пока её держат или выбрали с клавиатуры. Все числа в px макета. */
(() => {
  const SPEED = 36;                 // px макета в секунду
  const START = phone.matches ? 16 : -42.75;   // положение первой карточки: на телефоне от левого поля
  const row = document.querySelector('.app-row'), set = row.querySelector('.app-set');
  const STEP = 347, LOOP = STEP * set.children.length;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches || new URLSearchParams(location.search).has('check');

  const track = document.createElement('div'); track.className = 'app-track';
  row.append(track); track.append(set);
  // второй ряд закрывает хвост первого, третий нужен, когда тянут вправо
  for (let i = 0; i < 2; i++) { const c = set.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.inert = true; track.append(c); }

  let x = START, v = still ? 0 : -SPEED, push = 0, grab = null, last = 0, raf = 0;
  const paint = () => {
    x = ((x % LOOP) - LOOP) % LOOP;                   // всегда от −LOOP до 0
    track.style.transform = `translate3d(${x * unit()}px,0,0)`;
  };
  const tick = t => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
    if (grab) return;
    const want = still || row.matches(':focus-visible') ? 0 : -SPEED;
    v += (want - v) * Math.min(1, dt * 5);
    push *= Math.exp(-dt * 3.5); if (Math.abs(push) < 1) push = 0;
    x += (v + push) * dt; paint();
  };

  row.addEventListener('pointerdown', e => {
    if (e.button) return;
    grab = { x: e.clientX, from: x, px: e.clientX, t: e.timeStamp }; push = 0; v = 0; row.classList.add('drag');
  });
  addEventListener('pointermove', e => {
    if (!grab) return;
    push = (e.clientX - grab.px) / unit() / Math.max(1, e.timeStamp - grab.t) * 1000; grab.px = e.clientX; grab.t = e.timeStamp;
    x = grab.from + (e.clientX - grab.x) / unit(); paint();
  });
  const drop = e => {
    if (!grab) return;
    if (e.timeStamp - grab.t > 80) push = 0;          // подержали и отпустили — без броска
    push = Math.max(-1800, Math.min(1800, push)); grab = null; row.classList.remove('drag');
  };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  row.addEventListener('wheel', e => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault(); x -= e.deltaX / unit(); push = 0; paint();
  }, { passive: false });
  row.addEventListener('keydown', e => {
    const d = { ArrowRight: -1, ArrowLeft: 1 }[e.key];
    if (d) { e.preventDefault(); push = d * STEP * 3.5; }   // бросок примерно на одну карточку
  });

  paint(); addEventListener('resize', paint);
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf); raf = 0;
    if (e.isIntersecting) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }).observe(row);
})();
