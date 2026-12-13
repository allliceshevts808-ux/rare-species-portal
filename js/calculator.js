/* Калькулятор индекса риска региона:
   индекс = Σ(вес категории × число видов категории) / общее число видов.
   Веса: CR — 4, EN — 3, VU — 2, NT — 1. Числа видов можно взять из каталога
   (по стране или региону) или ввести вручную. */

(function () {
  'use strict';

  var RedList = window.RedList;
  var root = document.querySelector('[data-calculator]');
  if (!root || !RedList) {
    return;
  }

  var WEIGHTS = { CR: 4, EN: 3, VU: 2, NT: 1 };
  var CODES = ['CR', 'EN', 'VU', 'NT'];
  var ALL = 'all';
  var CUSTOM = 'custom';

  var regionSelect = root.querySelector('[data-calc-region]');
  var resultEl = root.querySelector('[data-calc-result]');
  var inputs = {};
  CODES.forEach(function (code) {
    inputs[code] = root.querySelector('[data-calc-input="' + code + '"]');
  });

  var species = [];

  root.addEventListener('submit', function (event) {
    event.preventDefault();
  });

  RedList.loadSpecies()
    .then(function (list) {
      species = list;
      buildRegions();
      fillFromRegion(ALL);
      calculate();
    })
    .catch(function (error) {
      RedList.reportError(error, resultEl);
    });

  function plural(n) {
    var m10 = n % 10;
    var m100 = n % 100;
    if (m10 === 1 && m100 !== 11) {
      return 'вид';
    }
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) {
      return 'вида';
    }
    return 'видов';
  }

  function regionCounts() {
    var counts = {};
    species.forEach(function (item) {
      (item.countries || []).forEach(function (name) {
        counts[name] = (counts[name] || 0) + 1;
      });
    });
    return counts;
  }

  function addOption(value, text) {
    var option = document.createElement('option');
    option.value = value;
    option.textContent = text;
    regionSelect.appendChild(option);
  }

  function buildRegions() {
    var counts = regionCounts();
    var names = Object.keys(counts).sort(function (a, b) {
      return counts[b] - counts[a] || a.localeCompare(b, 'ru');
    });
    regionSelect.textContent = '';
    addOption(ALL, 'Все виды каталога (' + species.length + ')');
    names.forEach(function (name) {
      addOption('region:' + name, name + ' (' + counts[name] + ' ' + plural(counts[name]) + ')');
    });
    addOption(CUSTOM, 'Свои значения');
  }

  function fillFromRegion(value) {
    var counts = { CR: 0, EN: 0, VU: 0, NT: 0 };
    var region = value.indexOf('region:') === 0 ? value.slice(7) : null;
    species.forEach(function (item) {
      if (region && (item.countries || []).indexOf(region) === -1) {
        return;
      }
      if (counts[item.category] != null) {
        counts[item.category] += 1;
      }
    });
    CODES.forEach(function (code) {
      inputs[code].value = counts[code];
    });
  }

  function readValues() {
    var values = {};
    var valid = true;
    CODES.forEach(function (code) {
      var raw = inputs[code].value.trim();
      var number = Number(raw);
      var ok = raw !== '' && isFinite(number) && number >= 0 && Math.floor(number) === number;
      inputs[code].setAttribute('aria-invalid', ok ? 'false' : 'true');
      values[code] = ok ? number : 0;
      valid = valid && ok;
    });
    return { values: values, valid: valid };
  }

  function formatIndex(value) {
    return value.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function meaning(index) {
    var code = index >= 3.5 ? 'CR' : index >= 2.5 ? 'EN' : index >= 1.5 ? 'VU' : 'NT';
    return 'Индекс ближе всего к весу категории ' + code + ' (' + WEIGHTS[code] + '): ' +
      'чем он выше, тем больше в наборе видов с самым высоким риском исчезновения.';
  }

  function message(text, isError) {
    resultEl.textContent = '';
    var p = document.createElement('p');
    p.className = isError ? 'calculator__error' : 'calculator__note';
    p.textContent = text;
    resultEl.appendChild(p);
  }

  function calculate() {
    var data = readValues();
    if (!data.valid) {
      message('Введите целые неотрицательные числа: десятичные дроби и отрицательные значения не подходят.', true);
      return;
    }
    var total = 0;
    var sum = 0;
    var terms = [];
    var rows = '';
    CODES.forEach(function (code) {
      var count = data.values[code];
      total += count;
      sum += WEIGHTS[code] * count;
      if (count > 0) {
        terms.push(WEIGHTS[code] + ' × ' + count);
      }
      rows += '<tr><th scope="row">' + code + '</th><td>' + WEIGHTS[code] + '</td><td>' + count +
        '</td><td>' + (WEIGHTS[code] * count) + '</td></tr>';
    });
    if (total === 0) {
      message('Введите число видов хотя бы в одной категории, чтобы рассчитать индекс.', true);
      return;
    }
    var index = sum / total;
    resultEl.innerHTML =
      '<p class="calculator__label">Индекс риска</p>' +
      '<p class="calculator__index">' + formatIndex(index) + '</p>' +
      '<p class="calculator__note">(' + terms.join(' + ') + ') / ' + total + ' = ' + sum + ' / ' + total +
      ' ≈ ' + formatIndex(index) + '</p>' +
      '<div class="calculator__scroll"><table class="calculator__table">' +
      '<thead><tr><th scope="col">Категория</th><th scope="col">Вес</th><th scope="col">Видов</th><th scope="col">Вклад</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></div>' +
      '<p class="calculator__note">' + meaning(index) + '</p>';
  }

  regionSelect.addEventListener('change', function () {
    if (regionSelect.value !== CUSTOM) {
      fillFromRegion(regionSelect.value);
    }
    calculate();
  });

  CODES.forEach(function (code) {
    inputs[code].addEventListener('input', function () {
      regionSelect.value = CUSTOM;
      calculate();
    });
  });
})();
