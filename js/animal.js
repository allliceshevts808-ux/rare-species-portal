/* Карточка вида: загрузка по параметру адреса ?id=, характеристики,
   похожие виды и добавление в избранное. */

(function () {
  'use strict';

  var RedList = window.RedList;
  var id = new URLSearchParams(window.location.search).get('id');

  var nameEl = document.querySelector('[data-animal-name]');
  var latinEl = document.querySelector('[data-animal-latin]');
  var categoryEl = document.querySelector('[data-animal-category]');
  var photoEl = document.querySelector('[data-animal-photo]');
  var creditEl = document.querySelector('[data-animal-credit]');
  var factsEl = document.querySelector('[data-animal-facts]');
  var similarEl = document.querySelector('[data-similar]');
  var favoriteBtn = document.querySelector('[data-favorite-toggle]');
  var categoryHelp = document.querySelector('[data-animal-category-help]');

  RedList.loadSpecies()
    .then(function (species) {
      var current = species.filter(function (item) { return item.id === id; })[0];
      if (!current) {
        showNotFound();
        return;
      }
      renderHero(current);
      renderFacts(current);
      renderSimilar(species, current);
      setupFavorite(current);
    })
    .catch(function (error) {
      RedList.reportError(error, nameEl);
    });

  function showNotFound() {
    if (nameEl) {
      nameEl.textContent = 'Вид не найден';
    }
    if (latinEl) {
      latinEl.textContent = '';
    }
    if (categoryEl) {
      categoryEl.textContent = 'Проверьте параметр адреса ?id= или вернитесь в каталог видов.';
    }
  }

  function renderHero(species) {
    if (nameEl) {
      nameEl.textContent = species.ru_name;
    }
    if (latinEl) {
      latinEl.textContent = species.scientific_name;
    }
    if (categoryEl) {
      categoryEl.textContent = species.category + ' — ' + RedList.categoryInfo(species.category).ru;
      categoryEl.className = 'animal-hero__category animal-hero__category_code_' + species.category.toLowerCase();
    }
    if (categoryHelp) {
      categoryHelp.setAttribute('data-open-category', species.category);
    }
    if (photoEl) {
      RedList.applyPhoto(photoEl, species.photo, '(min-width: 768px) 50vw, 92vw');
      photoEl.alt = species.photo.alt || ('Фотография: ' + species.ru_name);
    }
    if (creditEl) {
      creditEl.textContent = '';
      var credit = RedList.photoCredit(species.photo, {
        licenseModal: true,
        title: species.ru_name + ' (' + species.scientific_name + ')'
      });
      if (credit) {
        creditEl.appendChild(credit);
      } else {
        creditEl.textContent = 'Иллюстрация-заглушка: фотография и атрибуция добавляются позже.';
      }
    }
    document.title = species.ru_name + ' — Редкие виды';
  }

  function addFact(label, value, helpAttr) {
    var row = document.createElement('div');
    row.className = 'facts__row';
    var dt = document.createElement('dt');
    dt.textContent = label;
    var dd = document.createElement('dd');
    dd.textContent = value;
    if (helpAttr) {
      var help = document.createElement('button');
      help.className = 'button button_view_link facts__help';
      help.type = 'button';
      help.textContent = 'Что это значит?';
      help.setAttribute(helpAttr.name, helpAttr.value);
      dd.appendChild(document.createTextNode(' '));
      dd.appendChild(help);
    }
    row.appendChild(dt);
    row.appendChild(dd);
    factsEl.appendChild(row);
  }

  function renderFacts(species) {
    if (!factsEl) {
      return;
    }
    factsEl.textContent = '';
    addFact('Класс', species.class_ru);
    addFact('Отряд', species.order_ru);
    addFact('Семейство', species.family || 'нет данных');
    addFact('Категория', species.category + ' — ' + RedList.categoryInfo(species.category).ru,
      { name: 'data-open-category', value: species.category });
    addFact('Тенденция', RedList.trendInfo(species.trend).ru,
      { name: 'data-open-trend', value: '' });
    addFact('Страны',
      (species.countries && species.countries.length) ? species.countries.join(', ') : 'нет данных');
  }

  function renderSimilar(species, current) {
    if (!similarEl) {
      return;
    }
    similarEl.textContent = '';
    var items = species.filter(function (item) {
      return item.class === current.class && item.id !== current.id;
    });
    if (items.length < 3) {
      items = items.concat(species.filter(function (item) {
        return item.category === current.category && item.class !== current.class;
      }));
    }
    items.slice(0, 3).forEach(function (item) {
      similarEl.appendChild(RedList.createCard(item));
    });
  }

  function updateFavoriteButton(species) {
    var active = RedList.isFavorite(species.id);
    favoriteBtn.textContent = active ? '\u2713 В избранном' : 'В избранное';
    favoriteBtn.setAttribute('aria-pressed', String(active));
    favoriteBtn.classList.toggle('button_active', active);
  }

  function setupFavorite(species) {
    if (!favoriteBtn) {
      return;
    }
    updateFavoriteButton(species);
    favoriteBtn.addEventListener('click', function () {
      var result = RedList.toggleFavorite(species.id);
      if (result.full) {
        favoriteBtn.textContent = 'В избранном уже 10 видов';
        window.setTimeout(function () { updateFavoriteButton(species); }, 2000);
        return;
      }
      updateFavoriteButton(species);
    });
  }
})();
