/* Общие помощники портала «Редкие виды».
   Загрузка JSON, справочники категорий МСОП и тенденций, форматирование,
   избранное в localStorage (до 10 видов), фабрика карточек и модальное окно.
   Публичный объект: window.RedList */

window.RedList = (function () {
  'use strict';

  var DATA = {
    species: 'data/species.json',
    categories: 'data/categories.json',
    trends: 'data/trends.json'
  };

  /* Цвета совпадают с CSS-переменными --cat-* (css/base/variables.css),
     чтобы бейджи и сегменты диаграмм выглядели одинаково на всех страницах. */
  var CATEGORIES = {
    EX: { ru: 'Вымершие', color: '#1a1a1a' },
    EW: { ru: 'Вымершие в дикой природе', color: '#542344' },
    CR: { ru: 'На грани исчезновения', color: '#b3261e' },
    EN: { ru: 'Под угрозой исчезновения', color: '#e4572e' },
    VU: { ru: 'Уязвимые', color: '#d9a441' },
    NT: { ru: 'Близкие к уязвимому положению', color: '#7ca982' },
    LC: { ru: 'Вызывающие наименьшие опасения', color: '#4f7a5b' },
    DD: { ru: 'Недостаточно данных', color: '#9aa0a6' }
  };

  var TRENDS = {
    decreasing: { ru: 'Сокращается', color: '#e4572e' },
    stable: { ru: 'Стабильна', color: '#7ca982' },
    increasing: { ru: 'Растёт', color: '#2f5d3a' },
    unknown: { ru: 'Неизвестно', color: '#9aa0a6' }
  };

  var CATEGORY_ORDER = { CR: 0, EN: 1, VU: 2, NT: 3, LC: 4, DD: 5, EW: 6, EX: 7 };

  /* Пояснения к категориям МСОП для модального окна «Расшифровка категории».
     short — одно предложение для общего списка, text — полное пояснение. */
  var CATEGORY_DETAILS = {
    CR: {
      en: 'Critically Endangered',
      ru: 'Находящиеся на грани полного исчезновения',
      short: 'Чрезвычайно высокий риск исчезновения в дикой природе.',
      text: 'Вид сталкивается с чрезвычайно высоким риском исчезновения в дикой природе. ' +
        'Типичные признаки: сокращение численности не менее чем на 80 % за 10 лет или три поколения, ' +
        'очень малая популяция или вероятность исчезновения не менее 50 % за 10 лет (три поколения).'
    },
    EN: {
      en: 'Endangered',
      ru: 'Находящиеся под угрозой исчезновения',
      short: 'Очень высокий риск исчезновения в дикой природе.',
      text: 'Вид сталкивается с очень высоким риском исчезновения в дикой природе. ' +
        'Типичные признаки: сокращение численности не менее чем на 50 % за 10 лет или три поколения, ' +
        'малая популяция или вероятность исчезновения не менее 20 % за 20 лет (пять поколений).'
    },
    VU: {
      en: 'Vulnerable',
      ru: 'Уязвимые',
      short: 'Высокий риск исчезновения в дикой природе.',
      text: 'Вид сталкивается с высоким риском исчезновения в дикой природе. ' +
        'Типичные признаки: сокращение численности не менее чем на 30 % за 10 лет или три поколения, ' +
        'ограниченная популяция или вероятность исчезновения не менее 10 % за 100 лет.'
    },
    NT: {
      en: 'Near Threatened',
      ru: 'Близкие к уязвимому положению',
      short: 'Пока не угрожаемый, но близок к порогам уязвимости.',
      text: 'Вид не отвечает критериям угрожаемых категорий (CR, EN, VU), но близок к ним ' +
        'или может попасть в них в ближайшем будущем, если меры охраны прекратятся.'
    },
    LC: {
      en: 'Least Concern',
      ru: 'Вызывающие наименьшие опасения',
      short: 'Вид оценён, риск исчезновения низкий.',
      text: 'Вид оценён и не отвечает критериям угрожаемых категорий. ' +
        'Как правило, это широко распространённые и многочисленные виды.'
    },
    DD: {
      en: 'Data Deficient',
      ru: 'Недостаточно данных',
      short: 'Информации не хватает, чтобы оценить риск.',
      text: 'Сведений о численности и ареале недостаточно, чтобы оценить риск исчезновения. ' +
        'Это не означает, что вид благополучен: при появлении данных его могут отнести к любой категории.'
    },
    EW: {
      en: 'Extinct in the Wild',
      ru: 'Вымершие в дикой природе',
      short: 'Остались только особи в неволе или вне природного ареала.',
      text: 'Известны лишь особи, живущие в неволе, в культуре или как интродуцированная популяция ' +
        'за пределами естественного ареала.'
    },
    EX: {
      en: 'Extinct',
      ru: 'Вымершие',
      short: 'Не осталось сомнений, что последняя особь погибла.',
      text: 'Тщательные обследования показали, что в природе не осталось ни одной особи вида.'
    }
  };

  var CRITERIA_TEXT = 'Категорию угрозы (CR, EN, VU) МСОП присваивает по пяти критериям: ' +
    'A — сокращение численности, B — ограниченный ареал, C — малая и сокращающаяся популяция, ' +
    'D — очень малая популяция или очень малый ареал, E — количественная оценка вероятности исчезновения. ' +
    'Для категории достаточно выполнить один критерий.';

  var TREND_DETAILS = [
    { code: 'decreasing', text: 'Общая численность вида уменьшается: особей становится меньше от оценки к оценке.' },
    { code: 'stable', text: 'Численность в целом не меняется, существенных колебаний в одну или другую сторону нет.' },
    { code: 'increasing', text: 'Численность растёт, например благодаря охране или программам восстановления. Это не снимает угрозу: вид остаётся редким.' },
    { code: 'unknown', text: 'Данных для вывода недостаточно или тенденция не оценена. Такие виды не входят в расчёт долей.' }
  ];

  /* ---------- Загрузка данных ---------- */

  /* Индикатор загрузки: одна плашка на страницу, пока идёт хотя бы один запрос.
     При ошибке плашка превращается в сообщение об ошибке. */
  var pendingRequests = 0;
  var loader = null;

  function ensureLoader() {
    if (loader) {
      return loader;
    }
    loader = document.createElement('div');
    loader.className = 'loader';
    loader.setAttribute('role', 'status');
    loader.setAttribute('aria-live', 'polite');
    loader.innerHTML =
      '<span class="loader__spinner" aria-hidden="true"></span>' +
      '<span class="loader__text">Загрузка данных…</span>';
    document.body.appendChild(loader);
    return loader;
  }

  function showLoader() {
    pendingRequests += 1;
    var el = ensureLoader();
    el.classList.remove('loader_error');
    el.setAttribute('role', 'status');
    el.querySelector('.loader__text').textContent = 'Загрузка данных…';
    el.querySelector('.loader__spinner').hidden = false;
    el.hidden = false;
  }

  function hideLoader(failed) {
    pendingRequests = Math.max(0, pendingRequests - 1);
    var el = ensureLoader();
    if (failed) {
      el.classList.add('loader_error');
      el.setAttribute('role', 'alert');
      el.querySelector('.loader__spinner').hidden = true;
      el.querySelector('.loader__text').textContent =
        'Не удалось загрузить данные. Проверьте соединение и обновите страницу.';
      el.hidden = false;
    } else if (pendingRequests === 0 && !el.classList.contains('loader_error')) {
      el.hidden = true;
    }
  }

  function fetchJSON(url) {
    showLoader();
    return fetch(url)
      .then(function (response) {
        if (!response.ok) {
          throw new Error('Не удалось загрузить ' + url + ' (код ' + response.status + ')');
        }
        return response.json();
      })
      .then(function (data) {
        hideLoader(false);
        return data;
      }, function (error) {
        hideLoader(true);
        throw error;
      });
  }

  function loadSpecies() {
    return fetchJSON(DATA.species).then(function (data) {
      return Array.isArray(data) ? data : data.species;
    });
  }

  function loadCategories() {
    return fetchJSON(DATA.categories);
  }

  function loadTrends() {
    return fetchJSON(DATA.trends);
  }

  /* ---------- Форматирование ---------- */

  function formatNumber(value) {
    return new Intl.NumberFormat('ru-RU').format(value);
  }

  function formatPercent(value, digits) {
    return new Intl.NumberFormat('ru-RU', {
      style: 'percent',
      maximumFractionDigits: digits == null ? 1 : digits
    }).format(value);
  }

  /* ---------- Справочники ---------- */

  function categoryInfo(code) {
    return CATEGORIES[code] || { ru: code || 'нет данных', color: '#9aa0a6' };
  }

  function trendInfo(code) {
    return TRENDS[code] || TRENDS.unknown;
  }

  function categorySortValue(code) {
    return CATEGORY_ORDER[code] == null ? 99 : CATEGORY_ORDER[code];
  }

  function lower(value) {
    return String(value || '').toLowerCase();
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* Атрибуция фотографии: автор, лицензия и ссылка на источник рядом с изображением.
     Для заглушек возвращает null. */
  function photoCredit(photo, options) {
    if (!photo || !photo.file || photo.status !== 'commons') {
      return null;
    }
    var wrap = document.createElement('p');
    wrap.className = 'photo-credit';
    var parts = [];
    if (photo.author && photo.author !== '—') {
      parts.push('Фото: ' + photo.author);
    }
    if (photo.license && photo.license !== '—') {
      parts.push(photo.license);
    }
    if (parts.length) {
      wrap.appendChild(document.createTextNode(parts.join(' · ')));
    }
    if (photo.source) {
      if (parts.length) {
        wrap.appendChild(document.createTextNode(' · '));
      }
      var link = document.createElement('a');
      link.className = 'photo-credit__link';
      link.href = photo.source;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = 'источник';
      wrap.appendChild(link);
    }
    if (options && options.licenseModal) {
      wrap.appendChild(document.createTextNode(' · '));
      var more = document.createElement('button');
      more.className = 'button button_view_link photo-credit__more';
      more.type = 'button';
      more.textContent = 'о лицензии';
      more.addEventListener('click', function () {
        openLicenseModal(photo, options.title);
      });
      wrap.appendChild(more);
    }
    return wrap;
  }

  /* Атрибуты srcset/sizes для строковой разметки (модальное окно). */
  function srcsetAttrs(photo, sizes) {
    if (!photo || !photo.fileSmall || !photo.file) {
      return '';
    }
    var hint = sizes || '(min-width: 1280px) 360px, (min-width: 768px) 45vw, 92vw';
    return ' srcset="' + escapeHtml(photo.fileSmall) + ' 400w, ' + escapeHtml(photo.file) + ' 800w"' +
      ' sizes="' + escapeHtml(hint) + '"';
  }

  /* Прописывает источник и, при наличии двух размеров, srcset/sizes у элемента img. */
  function applyPhoto(img, photo, sizes) {
    img.src = photo.file;
    if (photo.fileSmall && photo.file) {
      img.srcset = photo.fileSmall + ' 400w, ' + photo.file + ' 800w';
      img.sizes = sizes || '(min-width: 1280px) 360px, (min-width: 768px) 45vw, 92vw';
    }
    return img;
  }

  /* ---------- Избранное (localStorage, до 10 видов) ---------- */

  var FAVORITES_KEY = 'redlist:favorites';
  var FAVORITES_MAX = 10;

  function getFavorites() {
    try {
      var raw = window.localStorage.getItem(FAVORITES_KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (error) {
      return [];
    }
  }

  function isFavorite(id) {
    return getFavorites().indexOf(id) !== -1;
  }

  function toggleFavorite(id) {
    var list = getFavorites();
    var index = list.indexOf(id);
    if (index !== -1) {
      list.splice(index, 1);
    } else {
      if (list.length >= FAVORITES_MAX) {
        return { changed: false, full: true, list: list };
      }
      list.push(id);
    }
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(list));
    return { changed: true, full: false, added: index === -1, list: list };
  }

  /* ---------- Карточка вида ---------- */

  function createCard(species) {
    var href = 'animal.html?id=' + encodeURIComponent(species.id);

    var card = document.createElement('article');
    card.className = 'card';

    var mediaLink = document.createElement('a');
    mediaLink.className = 'card__media-link';
    mediaLink.href = href;

    var img = document.createElement('img');
    img.className = 'card__media';
    img.alt = species.photo.alt || species.ru_name;
    img.loading = 'lazy';
    applyPhoto(img, species.photo);
    mediaLink.appendChild(img);
    card.appendChild(mediaLink);

    var credit = photoCredit(species.photo);
    if (credit) {
      card.appendChild(credit);
    }

    var badge = document.createElement('span');
    badge.className = 'card__badge card__badge_code_' + lower(species.category);
    badge.textContent = species.category;
    card.appendChild(badge);

    var title = document.createElement('h3');
    title.className = 'card__title';
    var titleLink = document.createElement('a');
    titleLink.className = 'card__title-link';
    titleLink.href = href;
    titleLink.textContent = species.ru_name;
    title.appendChild(titleLink);
    card.appendChild(title);

    var latin = document.createElement('p');
    latin.className = 'card__latin';
    var latinWord = document.createElement('i');
    latinWord.className = 'latin';
    latinWord.setAttribute('lang', 'la');
    latinWord.textContent = species.scientific_name;
    latin.appendChild(latinWord);
    card.appendChild(latin);

    var meta = document.createElement('p');
    meta.className = 'card__meta';
    meta.textContent = species.class_ru + ' · ' + trendInfo(species.trend).ru;
    card.appendChild(meta);

    var quick = document.createElement('button');
    quick.className = 'card__quick';
    quick.type = 'button';
    quick.textContent = 'Быстрый просмотр';
    quick.addEventListener('click', function () {
      openSpeciesModal(species);
    });
    card.appendChild(quick);

    return card;
  }

  /* ---------- Модальное окно ---------- */

  var modal = null;
  var lastFocused = null;

  function ensureModal() {
    if (modal) {
      return modal;
    }
    modal = document.createElement('div');
    modal.className = 'modal';
    modal.setAttribute('hidden', '');
    modal.innerHTML =
      '<div class="modal__backdrop" data-modal-close></div>' +
      '<div class="modal__dialog" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
      '<button class="modal__close" type="button" aria-label="Закрыть окно" data-modal-close>&times;</button>' +
      '<div class="modal__content" data-modal-content></div>' +
      '</div>';
    document.body.appendChild(modal);

    modal.addEventListener('click', function (event) {
      if (event.target.hasAttribute('data-modal-close')) {
        closeModal();
      }
    });
    document.addEventListener('keydown', function (event) {
      if (modal.hasAttribute('hidden')) {
        return;
      }
      if (event.key === 'Escape') {
        closeModal();
        return;
      }
      if (event.key === 'Tab') {
        trapFocus(event);
      }
    });
    return modal;
  }

  /* Фокус остаётся внутри открытого окна: Tab с последнего элемента идёт на первый и наоборот. */
  function trapFocus(event) {
    var items = modal.querySelectorAll('a[href], button:not([disabled])');
    if (!items.length) {
      return;
    }
    var first = items[0];
    var last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    } else if (!modal.contains(document.activeElement)) {
      event.preventDefault();
      first.focus();
    }
  }

  function openModal(html) {
    var instance = ensureModal();
    instance.querySelector('[data-modal-content]').innerHTML = html;
    if (instance.hasAttribute('hidden')) {
      lastFocused = document.activeElement;
    }
    instance.removeAttribute('hidden');
    document.body.classList.add('root_locked');
    var closeButton = instance.querySelector('.modal__close');
    if (closeButton) {
      closeButton.focus();
    }
  }

  function closeModal() {
    if (!modal || modal.hasAttribute('hidden')) {
      return;
    }
    modal.setAttribute('hidden', '');
    document.body.classList.remove('root_locked');
    if (lastFocused && lastFocused.focus) {
      lastFocused.focus();
    }
  }

  function factRow(label, value) {
    return '<div class="facts__row"><dt>' + escapeHtml(label) + '</dt><dd>' + escapeHtml(value) + '</dd></div>';
  }

  function openSpeciesModal(species) {
    var info = categoryInfo(species.category);
    var countries = (species.countries && species.countries.length)
      ? species.countries.join(', ')
      : 'нет данных';
    var html =
      '<img class="modal__photo" src="' + escapeHtml(species.photo.file) + '"' + srcsetAttrs(species.photo) + ' alt="' + escapeHtml(species.photo.alt || species.ru_name) + '">' +
      '<p class="modal__tags"><span class="card__badge card__badge_code_' + lower(species.category) + '">' + escapeHtml(species.category) + '</span>' +
      '<span class="modal__category">' + escapeHtml(info.ru) + '</span></p>' +
      '<h2 class="modal__title" id="modal-title">' + escapeHtml(species.ru_name) + '</h2>' +
      '<p class="modal__latin"><i class="latin" lang="la">' + escapeHtml(species.scientific_name) + '</i></p>' +
      '<dl class="modal__facts">' +
      factRow('Класс', species.class_ru) +
      factRow('Отряд', species.order_ru) +
      factRow('Семейство', species.family || 'нет данных') +
      factRow('Тенденция', trendInfo(species.trend).ru) +
      factRow('Страны', countries) +
      '</dl>' +
      '<p><a class="button" href="animal.html?id=' + encodeURIComponent(species.id) + '">Открыть полную карточку</a></p>';
    openModal(html);
    var content = modal.querySelector('[data-modal-content]');
    var credit = photoCredit(species.photo);
    var modalPhoto = content ? content.querySelector('.modal__photo') : null;
    if (credit && modalPhoto) {
      modalPhoto.insertAdjacentElement('afterend', credit);
    }
  }

  /* ---------- Окно «Расшифровка категории» ---------- */

  function openCategoryModal(code) {
    var key = code && CATEGORY_DETAILS[code] ? code : null;
    var html;
    if (key) {
      var d = CATEGORY_DETAILS[key];
      html =
        '<p class="modal__tags"><span class="card__badge card__badge_code_' + key.toLowerCase() + '">' + key + '</span>' +
        '<span class="modal__category">' + escapeHtml(d.en) + '</span></p>' +
        '<h2 class="modal__title" id="modal-title">' + escapeHtml(d.ru) + '</h2>' +
        '<p class="modal__text">' + escapeHtml(d.text) + '</p>' +
        ((key === 'CR' || key === 'EN' || key === 'VU')
          ? '<p class="modal__text">' + escapeHtml(CRITERIA_TEXT) + '</p>'
          : '') +
        '<p class="modal__text"><button class="button button_view_link" type="button" data-open-category>Показать все категории</button></p>';
    } else {
      var items = Object.keys(CATEGORY_ORDER).map(function (c) {
        var info = CATEGORY_DETAILS[c];
        return '<li class="modal__list-item"><span class="card__badge card__badge_code_' + c.toLowerCase() + '">' + c + '</span>' +
          '<span><strong>' + escapeHtml(info.ru) + '.</strong> ' + escapeHtml(info.short) + '</span></li>';
      }).join('');
      html =
        '<h2 class="modal__title" id="modal-title">Категории Красного списка МСОП</h2>' +
        '<ul class="modal__list">' + items + '</ul>' +
        '<p class="modal__text">' + escapeHtml(CRITERIA_TEXT) + '</p>';
    }
    openModal(html);
  }

  /* ---------- Окно «Как читать тенденцию численности» ---------- */

  function openTrendModal() {
    var items = TREND_DETAILS.map(function (t) {
      return '<li class="modal__list-item"><span class="modal__dot" style="background-color:' + TRENDS[t.code].color + '" aria-hidden="true"></span>' +
        '<span><strong>' + escapeHtml(TRENDS[t.code].ru) + '.</strong> ' + escapeHtml(t.text) + '</span></li>';
    }).join('');
    openModal(
      '<h2 class="modal__title" id="modal-title">Как читать тенденцию численности</h2>' +
      '<ul class="modal__list">' + items + '</ul>' +
      '<p class="modal__text">Тенденция описывает вид целиком, а не отдельную страну или популяцию. ' +
      'Доли на сайте считаются только среди видов с известной тенденцией.</p>'
    );
  }

  /* ---------- Окно «Лицензия фотографии» ---------- */

  function licenseUrl(name) {
    var m = /^CC BY(-SA)? (\d\.\d)$/.exec(name || '');
    if (m) {
      return 'https://creativecommons.org/licenses/' + (m[1] ? 'by-sa' : 'by') + '/' + m[2] + '/';
    }
    return name === 'CC0' ? 'https://creativecommons.org/publicdomain/zero/1.0/' : null;
  }

  function licenseTerms(name) {
    if (/^CC BY-SA/.test(name || '')) {
      return 'Фото можно использовать, указав автора и лицензию; переработки распространяются на тех же условиях.';
    }
    if (/^CC BY/.test(name || '')) {
      return 'Фото можно использовать, указав автора и лицензию.';
    }
    return 'Авторские ограничения на использование не установлены; автор и источник указаны для полноты.';
  }

  function openLicenseModal(photo, title) {
    var url = licenseUrl(photo.license);
    var license = url
      ? '<a class="modal__link" href="' + escapeHtml(url) + '" target="_blank" rel="noopener">' + escapeHtml(photo.license) + '</a>'
      : escapeHtml(photo.license || 'нет данных');
    var source = photo.source
      ? '<a class="modal__link" href="' + escapeHtml(photo.source) + '" target="_blank" rel="noopener">Страница файла на Wikimedia Commons</a>'
      : 'нет данных';
    openModal(
      '<h2 class="modal__title" id="modal-title">Лицензия фотографии</h2>' +
      (title ? '<p class="modal__latin">' + escapeHtml(title) + '</p>' : '') +
      '<dl class="modal__facts">' +
      '<div class="facts__row"><dt>Автор</dt><dd>' + escapeHtml(photo.author || 'нет данных') + '</dd></div>' +
      '<div class="facts__row"><dt>Лицензия</dt><dd>' + license + '</dd></div>' +
      '<div class="facts__row"><dt>Оригинал</dt><dd>' + source + '</dd></div>' +
      '</dl>' +
      '<p class="modal__text">' + escapeHtml(licenseTerms(photo.license)) + '</p>'
    );
  }

  /* Кнопки в разметке: data-open-category="CR" (без значения — общий список) и data-open-trend */
  document.addEventListener('click', function (event) {
    if (!event.target.closest) {
      return;
    }
    var cat = event.target.closest('[data-open-category]');
    if (cat) {
      openCategoryModal(cat.getAttribute('data-open-category'));
      return;
    }
    if (event.target.closest('[data-open-trend]')) {
      openTrendModal();
    }
  });

  /* ---------- Обработка ошибок ---------- */

  function reportError(error, element) {
    if (window.console && window.console.error) {
      window.console.error(error);
    }
    if (element) {
      element.textContent = 'Не удалось загрузить данные. Обновите страницу позже.';
    }
  }

  return {
    loadSpecies: loadSpecies,
    loadCategories: loadCategories,
    loadTrends: loadTrends,
    formatNumber: formatNumber,
    formatPercent: formatPercent,
    categoryInfo: categoryInfo,
    trendInfo: trendInfo,
    categorySortValue: categorySortValue,
    createCard: createCard,
    photoCredit: photoCredit,
    applyPhoto: applyPhoto,
    openModal: openModal,
    closeModal: closeModal,
    openSpeciesModal: openSpeciesModal,
    openCategoryModal: openCategoryModal,
    openTrendModal: openTrendModal,
    openLicenseModal: openLicenseModal,
    getFavorites: getFavorites,
    isFavorite: isFavorite,
    toggleFavorite: toggleFavorite,
    reportError: reportError
  };
})();
