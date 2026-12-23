/* Окошко предзаказа. Наведение открывает, клик по кнопке закрепляет, Esc и клик мимо закрывают.
   Пока в окошке печатают или почта начата, оно само не уходит.
   На любой элемент можно повесить data-order="test": откроет то же окошко с отмеченной галочкой. */
(() => {
  const SEND_TO = '';   // адрес, куда отправлять {email, test}. ПОКА ПУСТО: письма никуда не уходят, показываем только «Заявка принята.»
  const root = document.querySelector('.preorder'), cta = root.querySelector('.cta'), box = root.querySelector('.order');
  const form = box.querySelector('form'), mail = form.elements.email, test = form.elements.test, done = box.querySelector('.order-done');
  let pinned = false, timer = 0;
  const isOpen = () => root.classList.contains('open');
  const show = on => {
    clearTimeout(timer); if (!on) pinned = false;
    root.classList.toggle('open', on); cta.setAttribute('aria-expanded', on);
  };
  const started = () => mail.value.trim() && !box.classList.contains('sent');
  const later = () => {
    clearTimeout(timer);
    timer = setTimeout(() => { if (!pinned && !started() && !box.contains(document.activeElement)) show(false); }, 220);
  };
  const enter = () => {
    if (matchMedia('(pointer:coarse)').matches) return;   // на телефоне клавиатура сама не выскакивает
    (box.classList.contains('sent') ? done : mail).focus({ preventScroll: true }); };

  for (const el of [cta, box]) {
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(true); });
    el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') later(); });
  }
  cta.addEventListener('click', () => { if (pinned) return show(false); show(true); pinned = true; enter(); window.goal?.('order_open'); });
  document.addEventListener('pointerdown', e => { if (isOpen() && !root.contains(e.target)) show(false); });
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !isOpen()) return;
    const inside = box.contains(document.activeElement); show(false); if (inside) cta.focus({ preventScroll: true });
  });
  root.addEventListener('focusout', e => { if (e.relatedTarget && !root.contains(e.relatedTarget)) show(false); });
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-order]')) return;
    e.preventDefault(); test.checked = true; show(true); pinned = true; enter(); window.goal?.('order_open');
  });

  const wrong = on => { box.classList.toggle('wrong', on); mail.setAttribute('aria-invalid', on); };
  mail.addEventListener('input', () => wrong(false));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const email = mail.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { wrong(true); mail.focus(); return; }
    if (SEND_TO) {
      const ok = await fetch(SEND_TO, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, test: test.checked }) }).then(r => r.ok, () => false);
      if (!ok) { box.querySelector('.order-error').textContent = 'Не получилось отправить. Попробуй ещё раз.'; wrong(true); return; }
    }
    box.querySelector('.order-to').textContent = email;   // адрес виден, чтобы заметить опечатку
    window.goal?.('order_send');   // сама почта в Метрику не передаётся
    box.classList.add('sent'); pinned = true; done.focus({ preventScroll: true });
  });
})();
