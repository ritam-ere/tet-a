/* Второй абзац и замочек чернеют вслед за скроллом: пока экран стоит как в макете, они светлые */
(() => {
  const FROM = 30, RUN = 200;               // px макета: когда начинать и сколько скролла занимает переход
  const box = document.querySelector('#privacy');
  let queued = false;
  const paint = () => {
    queued = false;
    if (phone.matches) {   // на телефоне: пока абзац идёт от низа окна к середине
      const p = (innerHeight * .82 - box.querySelector('.privacy-more').getBoundingClientRect().top) / (innerHeight * .36);
      return box.style.setProperty('--p', Math.min(1, Math.max(0, p)).toFixed(3));
    }
    const p = (-box.getBoundingClientRect().top / (box.offsetWidth / 1280) - FROM) / RUN;
    box.style.setProperty('--p', Math.min(1, Math.max(0, p)).toFixed(3));
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
  paint();
})();
