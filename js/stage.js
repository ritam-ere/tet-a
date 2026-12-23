/* Переходы на месте. В сцене окно закреплено, один жест прокрутки = один переход, он доигрывает сам.
   Скролл не подменяется: положение на странице настоящее, полоса прокрутки и клавиши работают.
   Стоит первым среди скриптов: остальные меряют уже готовую раскладку. */
// телефон или вертикальный планшет: раскладка из css/phone.css. unit() — сколько пикселей в одном px макета
window.phone = matchMedia(document.querySelector('link[data-phone]').media);
window.low = matchMedia('(orientation:landscape) and (max-height:500px)');
window.unit = () => phone.matches ? (low.matches ? 1 : Math.min(innerWidth / 390, 1.4)) : innerWidth / 1280;
(() => {
  const HOLD = .7;            // длина одной остановки, в высотах окна (содержимое на ней неподвижно)
  const LOCK = 950;           // мс: пока идёт переход, новые жесты не принимаются
  const root = document.documentElement, q = new URLSearchParams(location.search);
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const film = document.querySelector('.film-text');
  const stages = [...document.querySelectorAll('.stage')].map((el, n) => ({
    el, first: n === 0, pin: el.querySelector('.stage-pin'), layers: [...el.querySelectorAll('.layer')], now: -1, start: 0, end: 0, stops: [],
  }));
  const keys = stages[1];
  let on = false, guard = null, lock = 0, wheelAt = 0, last = 0;

  const measure = () => {
    on = !q.has('plain') && !calm.matches && !phone.matches && innerWidth > innerHeight;
    root.classList.toggle('staged', on);
    const u = innerWidth / 1280, hold = Math.round(innerHeight * HOLD);
    for (const s of stages) {
      if (!on) { s.el.style.height = ''; s.now = -1; s.layers.forEach(l => l.classList.remove('before', 'on', 'after')); continue; }
      // в невысоком окне сцена с ключами закрепляется, когда виден её низ
      const pin = s === keys ? Math.min(0, Math.round(innerHeight - 780 * u)) : 0;
      s.pin.style.setProperty('--pin', pin + 'px');
      const lead = s.first ? 0 : hold / 2, zone = Math.round(lead + hold * (s.layers.length - 1) + hold / 2);
      s.el.style.height = s.pin.offsetHeight + zone + 'px';
      s.start = Math.round(s.el.getBoundingClientRect().top + scrollY) - pin; s.end = s.start + zone;
      s.stops = s.layers.map((_, i) => Math.round(s.start + lead + hold * i));
    }
    if (!on) film.style.translate = '';
    paint();
  };
  const near = (s, y) => s.stops.reduce((b, v, i) => Math.abs(v - y) < Math.abs(s.stops[b] - y) ? i : b, 0);
  const paint = () => {
    if (!on) { film.classList.remove('gone'); return; }
    for (const s of stages) {
      const i = near(s, scrollY); if (i === s.now) continue; s.now = i;
      s.layers.forEach((l, k) => { l.classList.toggle('before', k > i); l.classList.toggle('on', k === i); l.classList.toggle('after', k < i); });
    }
    // хвост текста о девайсе заходит на экран с ключами: стоит вместе с ним и вместе с ним уходит
    film.style.translate = `0 ${Math.min(keys.end - keys.start, Math.max(0, scrollY - keys.start))}px`;
    film.classList.toggle('gone', keys.now > 0);
  };
  const jump = y => { scrollTo({ top: y, behavior: 'instant' }); last = scrollY; paint(); };
  window.stageJump = y => { guard = null; wheelAt = 0; jump(y); };      // переход из меню (js/nav.js)
  const inside = y => stages.find(s => y < s.end && (s.first ? y >= s.start : y > s.start));
  // один шаг внутри сцены; false — сцена кончилась, дальше обычный скролл
  const move = (s, dir) => {
    const i = near(s, scrollY) + dir;
    if (i >= 0 && i < s.stops.length) { guard = s.stops[i]; lock = performance.now() + LOCK; jump(guard); return true; }
    guard = null;
    if (dir > 0 || !s.first) jump(dir > 0 ? s.end : s.start);
    return false;
  };

  // новый жест или хвост инерции: инерция затухает, новый толчок её перебивает, колёсико мыши крутит ровно
  let trail = [];
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  const fresh = (d, dir, now) => {
    if (now - wheelAt > 160 || (trail.length && trail[0].dir !== dir)) trail = [];
    trail.push({ d, dir }); if (trail.length > 8) trail.shift();
    if (trail.length === 1) return true;
    if (trail.length < 8) return false;
    const v = trail.map(t => t.d);
    return d > 6 && mean(v.slice(4)) > mean(v.slice(0, 4)) * 1.25 || d >= 40 && v.every(x => x === v[0]);
  };
  addEventListener('wheel', e => {
    if (!on || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
    const now = performance.now(), dir = Math.sign(e.deltaY), d = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 20 : e.deltaMode === 2 ? innerHeight : 1);
    const start = fresh(d, dir, now); wheelAt = now;
    const s = inside(scrollY); if (!s) { guard = null; return; }
    if (now < lock || !start) { if (guard === null) guard = s.stops[near(s, scrollY)]; if (e.cancelable) e.preventDefault(); return; }
    if (move(s, dir)) { if (e.cancelable) e.preventDefault(); trail = [{ d, dir }]; }
  }, { passive: false });

  addEventListener('scroll', () => {
    if (!on) return;
    const y = scrollY, now = performance.now();
    if (now - wheelAt < 400) {
      // въехали в сцену по инерции: встаём на её крайний экран
      if (guard === null) for (const s of stages) {
        if (!s.first && last <= s.start && y > s.start && y < s.end) guard = s.stops[0];
        if (last >= s.end && y < s.end && y > s.start) guard = s.stops[s.stops.length - 1];
      }
      // инерцию, которую браузер не даёт отменить, гасим здесь: внутри сцены это не видно
      if (guard !== null && y !== guard) { if (now > lock) lock = now + 250; jump(guard); return; }
    } else guard = null;
    last = y; paint();
  }, { passive: true });

  addEventListener('keydown', e => {
    if (!on || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
    const dir = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (!dir || (e.key === ' ' && e.target.closest('button,a,input,textarea')) || e.target.closest('input,textarea')) return;
    const s = inside(scrollY); if (!s) return;
    if (performance.now() < lock || move(s, dir)) e.preventDefault();
    guard = null;
  });

  // экраны лежат друг на друге, поэтому обычный якорь на них не сработает
  const goTo = l => { const s = stages.find(x => x.layers.includes(l)); if (!on || !s) return false; guard = null; jump(s.stops[s.layers.indexOf(l)]); return true; };
  stages.forEach(s => s.layers.forEach((l, i) => {
    l.stopAt = () => on ? s.stops[i] : null;
    l.addEventListener('focusin', () => { if (on && s.now !== i) goTo(l); });
  }));
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'), l = a && document.getElementById(a.hash.slice(1));
    if (l && l.classList.contains('layer') && goTo(l)) e.preventDefault();
  });

  addEventListener('resize', measure); calm.addEventListener('change', measure); phone.addEventListener('change', measure);
  addEventListener('load', () => { measure(); last = scrollY; });
  measure(); last = scrollY;
  // первая расстановка без анимации
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('moving-ready')));
})();
