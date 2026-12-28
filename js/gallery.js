/* Фотогалерея видов с лайтбоксом: фильтр по классу, просмотр крупного кадра,
   листание стрелками, закрытие по Esc и клику на фон, возврат фокуса на миниатюру. */

(function () {
  'use strict';

  var RedList = window.RedList;
  var grid = document.querySelector('[data-gallery]');
  if (!grid || !RedList) {
    return;
  }
  var filtersEl = document.querySelector('[data-gallery-filters]');
  var countEl = document.querySelector('[data-gallery-count]');

  var all = [];
  var shown = [];
  var current = 0;
  var opener = null;
  var box = null;

  RedList.loadSpecies()
    .then(function (list) {
      all = list.filter(function (item) { return item.photo && item.photo.status === 'commons' && item.photo.file; });
      buildFilters();
      render('');
    })
    .catch(function (error) {
      RedList.reportError(error, countEl);
    });

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (text != null) {
      node.textContent = text;
    }
    return node;
  }

  /* ---------- Фильтр по классу ---------- */

  function buildFilters() {
    if (!filtersEl) {
      return;
    }
    var classes = [];
    all.forEach(function (item) {
      if (classes.indexOf(item.class_ru) === -1) {
        classes.push(item.class_ru);
      }
    });
    filtersEl.textContent = '';
    [''].concat(classes).forEach(function (name) {
      var button = el('button', 'gallery__filter', name || 'Все классы');
      button.type = 'button';
      button.setAttribute('data-class', name);
      button.setAttribute('aria-pressed', name === '' ? 'true' : 'false');
      filtersEl.appendChild(button);
    });
    filtersEl.addEventListener('click', function (event) {
      var button = event.target.closest('[data-class]');
      if (!button) {
        return;
      }
      Array.prototype.forEach.call(filtersEl.querySelectorAll('[data-class]'), function (item) {
        item.setAttribute('aria-pressed', item === button ? 'true' : 'false');
      });
      render(button.getAttribute('data-class'));
    });
  }

  /* ---------- Сетка миниатюр ---------- */

  function render(className) {
    shown = all.filter(function (item) { return !className || item.class_ru === className; });
    grid.textContent = '';
    shown.forEach(function (item, index) {
      var li = el('li', 'gallery__item');
      var button = el('button', 'gallery__thumb');
      button.type = 'button';
      button.setAttribute('aria-label', 'Открыть фото крупно: ' + item.ru_name);
      button.setAttribute('data-index', String(index));
      var img = el('img', 'gallery__img');
      img.alt = item.photo.alt || ('Фотография: ' + item.ru_name);
      img.loading = 'lazy';
      img.width = 400;
      img.height = 300;
      img.src = item.photo.fileSmall || item.photo.file;
      button.appendChild(img);
      li.appendChild(button);
      li.appendChild(el('p', 'gallery__name', item.ru_name));
      var credit = RedList.photoCredit(item.photo);
      if (credit) {
        li.appendChild(credit);
      }
      grid.appendChild(li);
    });
    if (countEl) {
      countEl.textContent = 'Показано фотографий: ' + shown.length + ' из ' + all.length + '.';
    }
  }

  grid.addEventListener('click', function (event) {
    var button = event.target.closest('[data-index]');
    if (button) {
      opener = button;
      open(parseInt(button.getAttribute('data-index'), 10));
    }
  });

  /* ---------- Лайтбокс ---------- */

  function ensureBox() {
    if (box) {
      return box;
    }
    box = el('div', 'lightbox');
    box.hidden = true;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'lightbox-title');
    box.innerHTML =
      '<div class="lightbox__backdrop" data-lightbox-close></div>' +
      '<div class="lightbox__dialog">' +
      '<button class="lightbox__close" type="button" aria-label="Закрыть просмотр" data-lightbox-close>×</button>' +
      '<figure class="lightbox__figure">' +
      '<div class="lightbox__stage">' +
      '<img class="lightbox__img" alt="">' +
      '<button class="lightbox__nav lightbox__nav_dir_prev" type="button" aria-label="Предыдущее фото" data-lightbox-step="-1">‹</button>' +
      '<button class="lightbox__nav lightbox__nav_dir_next" type="button" aria-label="Следующее фото" data-lightbox-step="1">›</button>' +
      '</div>' +
      '<figcaption class="lightbox__caption">' +
      '<h3 class="lightbox__title" id="lightbox-title"></h3>' +
      '<p class="lightbox__latin"><i lang="la" data-lightbox-latin></i></p>' +
      '<div data-lightbox-credit></div>' +
      '<p class="lightbox__counter" aria-live="polite" data-lightbox-counter></p>' +
      '</figcaption></figure></div>';
    document.body.appendChild(box);

    box.addEventListener('click', function (event) {
      if (event.target.closest('[data-lightbox-close]')) {
        close();
        return;
      }
      var step = event.target.closest('[data-lightbox-step]');
      if (step) {
        show(current + parseInt(step.getAttribute('data-lightbox-step'), 10));
      }
    });
    document.addEventListener('keydown', onKey);
    return box;
  }

  function onKey(event) {
    if (!box || box.hidden) {
      return;
    }
    if (event.key === 'Escape') {
      close();
    } else if (event.key === 'ArrowLeft') {
      show(current - 1);
    } else if (event.key === 'ArrowRight') {
      show(current + 1);
    } else if (event.key === 'Tab') {
      var items = box.querySelectorAll('button, a[href]');
      var first = items[0];
      var last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      } else if (!box.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  function show(index) {
    if (!shown.length) {
      return;
    }
    current = (index + shown.length) % shown.length;
    var item = shown[current];
    var img = box.querySelector('.lightbox__img');
    RedList.applyPhoto(img, item.photo, '(min-width: 960px) 900px, 96vw');
    img.alt = item.photo.alt || ('Фотография: ' + item.ru_name);
    box.querySelector('#lightbox-title').textContent = item.ru_name;
    box.querySelector('[data-lightbox-latin]').textContent = item.scientific_name;
    var creditBox = box.querySelector('[data-lightbox-credit]');
    creditBox.textContent = '';
    var credit = RedList.photoCredit(item.photo);
    if (credit) {
      creditBox.appendChild(credit);
    }
    box.querySelector('[data-lightbox-counter]').textContent = 'Фото ' + (current + 1) + ' из ' + shown.length;
  }

  function open(index) {
    ensureBox();
    show(index);
    box.hidden = false;
    document.body.classList.add('root_locked');
    box.querySelector('.lightbox__close').focus();
  }

  function close() {
    box.hidden = true;
    document.body.classList.remove('root_locked');
    if (opener && opener.focus) {
      opener.focus();
    }
  }
})();
