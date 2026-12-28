/* Категории угрозы: шкала МСОП, столбчатая диаграмма «категории по классам»
   и текстовый вывод под диаграммой. */

(function () {
  'use strict';

  var RedList = window.RedList;
  var CATEGORY_KEYS = ['EX', 'EW', 'CR', 'EN', 'VU', 'NT', 'LC', 'DD'];

  RedList.loadCategories()
    .then(render)
    .catch(function (error) {
      RedList.reportError(error);
    });

  function render(data) {
    renderScale(data.scale);
    renderChart(data);
    renderCaption(data);
  }

  function renderScale(scale) {
    var list = document.querySelector('[data-scale]');
    if (!list || !scale) {
      return;
    }
    list.textContent = '';
    scale.forEach(function (item) {
      if (item.code.indexOf('LR') === 0) {
        return;
      }
      var li = document.createElement('li');
      li.className = 'scale__item scale__item_code_' + item.code.toLowerCase();

      var code = document.createElement('span');
      code.className = 'scale__code';
      code.textContent = item.code;

      var label = document.createElement('span');
      label.className = 'scale__label';
      label.textContent = item.ru;

      var count = document.createElement('span');
      count.className = 'scale__count';
      count.textContent = RedList.formatNumber(item.count) + ' видов';

      var info = document.createElement('button');
      info.className = 'scale__info';
      info.type = 'button';
      info.textContent = '?';
      info.setAttribute('aria-label', 'Расшифровка категории ' + item.code);
      info.setAttribute('data-open-category', item.code);

      li.appendChild(code);
      li.appendChild(label);
      li.appendChild(count);
      li.appendChild(info);
      list.appendChild(li);
    });
  }

  function renderChart(data) {
    var canvas = document.querySelector('[data-chart="categoriesByClass"]');
    if (!canvas || !window.Chart) {
      return;
    }

    var datasets = CATEGORY_KEYS.map(function (key) {
      return {
        label: key,
        data: data.byClass.map(function (row) { return row[key] || 0; }),
        backgroundColor: RedList.categoryInfo(key).color
      };
    });

    new window.Chart(canvas, {
      type: 'bar',
      data: {
        labels: data.byClass.map(function (row) { return row.ru; }),
        datasets: datasets
      },
      options: {
        responsive: true,
        scales: {
          x: { stacked: true },
          y: { stacked: true, beginAtZero: true }
        },
        plugins: {
          legend: { position: 'bottom' },
          tooltip: {
            callbacks: {
              label: function (context) {
                return context.dataset.label + ': ' + RedList.formatNumber(context.parsed.y);
              }
            }
          }
        }
      }
    });
  }

  function renderCaption(data) {
    var caption = document.querySelector('[data-chart-caption="categoriesByClass"]');
    if (!caption) {
      return;
    }
    var threatened = data.threatened;
    caption.textContent =
      'Диаграмма показывает, как категории угрозы распределяются по пяти классам животных. ' +
      'Больше всего видов, вызывающих наименьшие опасения, — среди рыб, рептилий и птиц. ' +
      'При этом под угрозой исчезновения (CR, EN и VU) в наборе находятся ' +
      RedList.formatNumber(threatened.total) + ' вида, или ' +
      RedList.formatPercent(threatened.share) + ' всех оценённых видов животных. ' +
      'Самые высокие доли исчезающих и уязвимых видов характерны для амфибий и рептилий.';
  }
})();
