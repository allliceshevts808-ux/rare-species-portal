/* Каталог видов: поиск, фильтры (класс, категория, тенденция), сортировка,
   пагинация, карточки и список избранного. */

(function () {
  'use strict';

  var RedList = window.RedList;
  var PAGE_SIZE = 9;

  var els = {
    form: document.querySelector('[data-search-form]'),
    input: document.querySelector('[data-search-input]'),
    filters: document.querySelector('[data-filters]'),
    grid: document.querySelector('[data-catalog]'),
    status: document.querySelector('[data-catalog-status]'),
    empty: document.querySelector('[data-catalog-empty]'),
    pagination: document.querySelector('[data-pagination]'),
    favorites: document.querySelector('[data-favorites]'),
    favoritesHint: document.querySelector('[data-favorites-hint]')
  };

  var state = {
    all: [],
    filtered: [],
    query: '',
    classValue: '',
    categoryValue: '',
    trendValue: '',
    sort: 'name',
    page: 1
  };

  RedList.loadSpecies()
    .then(function (species) {
      state.all = species;
      buildFilters(species);
      bindEvents();
      renderFavorites();
      applyFilters();
    })
    .catch(function (error) {
      RedList.reportError(error, els.status);
    });

  function unique(values) {
    return values.filter(function (value, index) {
      return value && values.indexOf(value) === index;
    });
  }

  function byRu(a, b) {
    return a.localeCompare(b, 'ru');
  }

  function createSelect(name, label, options) {
    var wrap = document.createElement('div');
    wrap.className = 'filter';

    var id = 'filter-' + name;
    var labelEl = document.createElement('label');
    labelEl.className = 'filter__label';
    labelEl.setAttribute('for', id);
    labelEl.textContent = label;

    var select = document.createElement('select');
    select.className = 'filter__control';
    select.id = id;
    select.setAttribute('data-filter', name);

    options.forEach(function (pair) {
      var option = document.createElement('option');
      option.value = pair[0];
      option.textContent = pair[1];
      select.appendChild(option);
    });

    wrap.appendChild(labelEl);
    wrap.appendChild(select);
    return wrap;
  }

  function buildFilters(species) {
    if (!els.filters) {
      return;
    }

    var classes = unique(species.map(function (s) { return s.class_ru; })).sort(byRu);
    var categories = unique(species.map(function (s) { return s.category; }));
    var trends = unique(species.map(function (s) { return s.trend; }));

    els.filters.textContent = '';
    els.filters.appendChild(createSelect('class', 'Класс',
      [['', 'Все классы']].concat(classes.map(function (c) { return [c, c]; }))));
    els.filters.appendChild(createSelect('category', 'Категория угрозы',
      [['', 'Все категории']].concat(categories.map(function (c) {
        return [c, c + ' — ' + RedList.categoryInfo(c).ru];
      }))));
    els.filters.appendChild(createSelect('trend', 'Тенденция',
      [['', 'Все тенденции']].concat(trends.map(function (t) {
        return [t, RedList.trendInfo(t).ru];
      }))));
    els.filters.appendChild(createSelect('sort', 'Сортировка', [
      ['name', 'Название (А–Я)'],
      ['category', 'Категория (сначала исчезающие)'],
      ['class', 'Класс']
    ]));
  }

  function bindEvents() {
    if (els.form) {
      els.form.addEventListener('submit', function (event) {
        event.preventDefault();
        state.query = els.input ? els.input.value.trim() : '';
        state.page = 1;
        applyFilters();
      });
    }

    if (els.input) {
      els.input.addEventListener('input', function () {
        state.query = els.input.value.trim();
        state.page = 1;
        applyFilters();
      });
    }

    if (els.filters) {
      els.filters.addEventListener('change', function (event) {
        var control = event.target.closest('[data-filter]');
        if (!control) {
          return;
        }
        var name = control.getAttribute('data-filter');
        if (name === 'class') {
          state.classValue = control.value;
        } else if (name === 'category') {
          state.categoryValue = control.value;
        } else if (name === 'trend') {
          state.trendValue = control.value;
        } else if (name === 'sort') {
          state.sort = control.value;
        }
        state.page = 1;
        applyFilters();
      });
    }

    if (els.favorites) {
      els.favorites.addEventListener('click', function (event) {
        var button = event.target.closest('[data-remove-favorite]');
        if (!button) {
          return;
        }
        RedList.toggleFavorite(button.getAttribute('data-remove-favorite'));
        renderFavorites();
      });
    }
  }

  function applyFilters() {
    var query = state.query.toLowerCase();

    var items = state.all.filter(function (item) {
      if (state.classValue && item.class_ru !== state.classValue) {
        return false;
      }
      if (state.categoryValue && item.category !== state.categoryValue) {
        return false;
      }
      if (state.trendValue && item.trend !== state.trendValue) {
        return false;
      }
      if (query) {
        var haystack = (item.ru_name + ' ' + item.scientific_name).toLowerCase();
        if (haystack.indexOf(query) === -1) {
          return false;
        }
      }
      return true;
    });

    items.sort(function (a, b) {
      if (state.sort === 'category') {
        return RedList.categorySortValue(a.category) - RedList.categorySortValue(b.category) || byRu(a.ru_name, b.ru_name);
      }
      if (state.sort === 'class') {
        return byRu(a.class_ru, b.class_ru) || byRu(a.ru_name, b.ru_name);
      }
      return byRu(a.ru_name, b.ru_name);
    });

    state.filtered = items;
    renderCatalog();
  }

  function renderCatalog() {
    var total = state.filtered.length;
    var pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    if (state.page > pages) {
      state.page = pages;
    }

    if (els.status) {
      els.status.textContent = total ? 'Найдено видов: ' + RedList.formatNumber(total) + '.' : '';
    }
    if (els.empty) {
      els.empty.hidden = total !== 0;
    }
    if (els.grid) {
      els.grid.textContent = '';
      var start = (state.page - 1) * PAGE_SIZE;
      state.filtered.slice(start, start + PAGE_SIZE).forEach(function (item) {
        els.grid.appendChild(RedList.createCard(item));
      });
    }

    renderPagination(pages);
  }

  function renderPagination(pages) {
    if (!els.pagination) {
      return;
    }
    els.pagination.textContent = '';
    if (pages <= 1) {
      return;
    }

    function onSelect(pageNumber) {
      state.page = pageNumber;
      renderCatalog();
      var catalog = document.querySelector('.catalog');
      if (catalog && catalog.scrollIntoView) {
        catalog.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }

    for (var i = 1; i <= pages; i++) {
      (function (pageNumber) {
        var link = document.createElement('a');
        link.className = 'pagination__link';
        link.href = '#';
        link.textContent = String(pageNumber);
        if (pageNumber === state.page) {
          link.classList.add('pagination__link--current');
          link.setAttribute('aria-current', 'page');
        }
        link.addEventListener('click', function (event) {
          event.preventDefault();
          onSelect(pageNumber);
        });
        els.pagination.appendChild(link);
      })(i);
    }
  }

  function renderFavorites() {
    if (!els.favorites) {
      return;
    }
    var favorites = RedList.getFavorites();
    els.favorites.textContent = '';

    if (els.favoritesHint) {
      els.favoritesHint.hidden = favorites.length > 0;
    }

    favorites.forEach(function (id) {
      var species = state.all.filter(function (s) { return s.id === id; })[0];
      if (!species) {
        return;
      }

      var item = document.createElement('li');
      item.className = 'favorites__item';

      var link = document.createElement('a');
      link.className = 'favorites__link';
      link.href = 'animal.html?id=' + encodeURIComponent(species.id);
      link.textContent = species.ru_name;
      item.appendChild(link);

      var remove = document.createElement('button');
      remove.className = 'favorites__remove';
      remove.type = 'button';
      remove.setAttribute('data-remove-favorite', species.id);
      remove.setAttribute('aria-label', 'Убрать из избранного: ' + species.ru_name);
      remove.textContent = '\u00d7';
      item.appendChild(remove);

      els.favorites.appendChild(item);
    });
  }
})();
