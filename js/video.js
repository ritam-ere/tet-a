/* Видео уменьшается ровно вместе со скроллом: из фрейма 5 (1248×734) во фрейм 6 (948×558, верх ушёл за край).
   Стоит перед ui.js, чтобы тот видел уже новый размер. */
(() => {
  const RUN = 500, SMALL = 948 / 1248, DROP = 77;   // путь скролла, масштаб в конце, сдвиг низа — в px макета
  const film = document.querySelector('.film'), box = film.querySelector('.film-box');
  let queued = false;
  const paint = () => {
    queued = false;
    if (phone.matches) {   // на телефоне кадр во всю ширину и лишь чуть отходит от краёв
      const q = Math.min(1, Math.max(0, (innerHeight * .3 - film.getBoundingClientRect().top) / (innerHeight * .5)));
      box.style.transform = `scale(${(1 - 32 * unit() / innerWidth * q).toFixed(5)})`; return;
    }
    const u = film.offsetWidth / 1280;
    const p = Math.min(1, Math.max(0, -film.getBoundingClientRect().top / (RUN * u)));
    box.style.transform = `translate3d(0,${(DROP * u * p).toFixed(2)}px,0) scale(${(1 + (SMALL - 1) * p).toFixed(5)})`;
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  paint();

  // ролик идёт, только пока виден; при «уменьшить движение» остаётся первый кадр
  const video = box.querySelector('video'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  video.muted = true;
  // вертикальный кадр уже ролика: на каждом плане показываем ту часть, где девайс. [начало плана в кадрах, сдвиг в %]
  const AIM = [[0, 42], [84, 53], [146, 62], [216, 50], [276, 55], [350, 50]];
  let loop = 0;
  const aim = () => {
    loop = seen && phone.matches ? requestAnimationFrame(aim) : 0;
    const f = video.currentTime * 24 + .5, x = phone.matches ? AIM.filter(a => a[0] <= f).pop()[1] + '% 50%' : '';
    if (video.style.objectPosition !== x) video.style.objectPosition = x;
  };
  // ролик тяжёлый: начинаем качать, когда до него остаётся полтора экрана, чтобы он не тормозил обложку
  const ahead = new IntersectionObserver(([e]) => { if (e.isIntersecting) { video.preload = 'auto'; ahead.disconnect(); } }, { rootMargin: '150% 0px' });
  ahead.observe(box);
  let seen = false;
  const run = () => { if (seen && !calm.matches) video.play().catch(() => {}); else video.pause(); };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); if (!loop) aim(); }).observe(box);
  calm.addEventListener('change', run);
})();
