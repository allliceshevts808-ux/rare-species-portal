/* Панель фильтров на узких экранах сворачивается: кнопка показывает или скрывает её.
   Без JavaScript кнопка скрыта, а панель всегда открыта. На ширине от 768 px
   панель открыта всегда, кнопка не нужна (это решает CSS). */

(function () {
  'use strict';

  var toggle = document.querySelector('[data-filters-toggle]');
  var panel = document.querySelector('[data-filters]');
  if (!toggle || !panel) {
    return;
  }

  var label = toggle.querySelector('[data-filters-toggle-text]');
  var badge = toggle.querySelector('[data-filters-count]');
  var COLLAPSED = 'filters__panel--collapsed';

  function setOpen(open) {
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    panel.classList.toggle(COLLAPSED, !open);
    label.textContent = open ? 'Скрыть фильтры' : 'Показать фильтры';
  }

  /* Считаем выбранные фильтры; сортировка фильтром не считается. */
  function updateCount() {
    var count = 0;
    Array.prototype.forEach.call(panel.querySelectorAll('select[data-filter]'), function (select) {
      if (select.getAttribute('data-filter') !== 'sort' && select.value !== '') {
        count += 1;
      }
    });
    badge.hidden = count === 0;
    badge.textContent = String(count);
    toggle.setAttribute('aria-label', count
      ? label.textContent + ', выбрано фильтров: ' + count
      : label.textContent);
  }

  toggle.hidden = false;
  setOpen(false);
  updateCount();

  toggle.addEventListener('click', function () {
    setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    updateCount();
  });
  panel.addEventListener('change', updateCount);
})();
