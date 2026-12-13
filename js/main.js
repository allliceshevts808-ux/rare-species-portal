/* Общая логика страниц: мобильное меню, инициализация AOS, год в подвале.
   Функциональность каталога, диаграмм и модальных окон добавляется на этапе 5. */

(function () {
  'use strict';

  // Мобильное меню
  var toggle = document.querySelector('[data-menu-toggle]');
  var menu = document.querySelector('[data-menu]');

  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      var isOpen = menu.classList.toggle('nav--open');
      toggle.setAttribute('aria-expanded', String(isOpen));
    });
  }

  // Плавное появление блоков
  if (window.AOS) {
    window.AOS.init({
      duration: 600,
      once: true
    });
  }

  // Текущий год в подвале
  var yearEls = document.querySelectorAll('[data-year]');
  var year = new Date().getFullYear();
  yearEls.forEach(function (el) {
    el.textContent = year;
  });
})();
