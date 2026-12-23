/* FAQ: карточка с ответом открывается по наведению, клик её закрепляет */
(() => {
  const items = [...document.querySelectorAll('.faq li')];
  let pinned = null, timer = 0;
  const open = li => {
    clearTimeout(timer);
    items.forEach(i => { i.classList.toggle('open', i === li); i.firstChild.setAttribute('aria-expanded', i === li); });
  };
  // карточка встаёт через 23 px после вопроса, как в макете, и не перекрывает следующий вопрос, если он длиннее
  const fit = () => {
    const ends = items.map(li => { const s = li.querySelector('span'); return s.offsetLeft + s.offsetWidth; });
    items.forEach((li, i) => li.style.setProperty('--at', `calc(${Math.max(ends[i], ends[i + 1] || 0)}px + 23.5 * var(--u))`));
  };
  items.forEach(li => {
    li.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !phone.matches) open(li); });
    li.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !phone.matches) timer = setTimeout(() => open(pinned), 120); });
    li.firstChild.addEventListener('click', () => {
      if (phone.matches) {   // на телефоне ответы открываются независимо, чтобы страница не прыгала под пальцем
        const on = li.classList.toggle('open'); li.firstChild.setAttribute('aria-expanded', on); return;
      }
      pinned = pinned === li ? null : li; open(pinned); });
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') { pinned = null; open(null); } });
  document.addEventListener('pointerdown', e => { if (pinned && !e.target.closest('.faq')) { pinned = null; open(null); } });
  addEventListener('resize', fit); document.fonts.ready.then(fit); fit();
})();
