(function () {
  'use strict';

  var SHOW_AFTER = 400;

  var button = document.createElement('button');
  button.type = 'button';
  button.className = 'back-to-top';
  button.setAttribute('aria-label', '\u041d\u0430\u0432\u0435\u0440\u0445');
  button.setAttribute('title', '\u041d\u0430\u0432\u0435\u0440\u0445');
  button.textContent = '\u2191';
  document.body.appendChild(button);

  // кнопка видна только после прокрутки вниз
  function update() {
    button.classList.toggle('back-to-top--visible', window.scrollY > SHOW_AFTER);
  }

  window.addEventListener('scroll', update, { passive: true });
  update();

  // плавная прокрутка, если пользователь не отключил анимации
  button.addEventListener('click', function () {
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  });
})();