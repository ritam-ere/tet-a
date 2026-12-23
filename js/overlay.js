/* Наложение макета. Только для сверки: включается адресом ?check
   M — выкл / макет 50% / разница;  J, K — следующий, предыдущий экран */
(() => {
  const q = new URLSearchParams(location.search);
  if (!q.has('check')) return;
  const base = new URL('../../figma/фреймы/', document.currentScript.src).href;
  const screens = [...document.querySelectorAll('[data-frame]')];
  const imgs = screens.map(s => {
    const i = new Image();
    i.src = base + s.dataset.frame + '.png';
    i.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:999';
    if (s.id === 'hero') i.style.cssText += ';top:auto;bottom:0;height:calc(800 * var(--u))';
    if (s.id === 'privacy' || s.id === 'faq') i.style.cssText += ';height:calc(832 * var(--u))';   // эти экраны короче фрейма
    s.append(i);
    return i;
  });
  const modes = [
    ['выкл', { display: 'none' }],
    ['макет 50%', { display: 'block', opacity: .5, mixBlendMode: 'normal' }],
    ['разница', { display: 'block', opacity: 1, mixBlendMode: 'difference' }],
  ];
  const tag = document.createElement('div');
  tag.style.cssText = 'position:fixed;left:8px;top:8px;z-index:1000;font:12px/1.4 system-ui;background:#0074f9;color:#fff;padding:4px 8px;border-radius:4px;pointer-events:none';
  document.body.append(tag);
  let m = +q.get('check') || 0;
  const paint = () => {
    const k = at();
    imgs.forEach((i, n) => Object.assign(i.style, modes[n === k ? m : 0][1]));
    tag.textContent = `${k + 1}/${screens.length} · фрейм ${screens[k]?.dataset.frame} · ${modes[m][0]} · M J K`;
    tag.hidden = q.has('clean');
  };
  const top = s => s.stopAt?.() ?? s.getBoundingClientRect().top + scrollY;   // у экранов в сцене своё место на странице
  const at = () => { const c = scrollY + innerHeight / 4; let k = 0; screens.forEach((s, n) => { if (top(s) <= c) k = n; }); return k; };
  const go = d => {
    const k = Math.max(0, Math.min(screens.length - 1, at() + d));
    scrollTo(0, top(screens[k]));
  };
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'KeyM') { m = (m + 1) % modes.length; paint(); }
    if (e.code === 'KeyJ') go(1);
    if (e.code === 'KeyK') go(-1);
  });
  addEventListener('scroll', paint, { passive: true });
  paint();
})();
