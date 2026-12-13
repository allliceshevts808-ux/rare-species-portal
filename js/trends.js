/* Тенденции численности: доля видов по тенденции, распределение по классам,
   карточки «Что стоит за этими цифрами» и текстовые выводы под диаграммами. */

(function () {
  'use strict';

  var RedList = window.RedList;
  var TREND_KEYS = ['decreasing', 'stable', 'increasing'];
  var ALL_TREND_KEYS = ['decreasing', 'stable', 'increasing', 'unknown'];

  RedList.loadTrends()
    .then(render)
    .catch(function (error) {
      RedList.reportError(error);
    });

  function render(data) {
    renderShareChart(data);
    renderClassChart(data);
    renderCards(data);
    renderCaptions(data);
  }

  function renderShareChart(data) {
    var canvas = document.querySelector('[data-chart="trendsShare"]');
    if (!canvas || !window.Chart) {
      return;
    }
    var overall = data.overall;

    new window.Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: TREND_KEYS.map(function (key) { return RedList.trendInfo(key).ru; }),
        datasets: [{
          data: TREND_KEYS.map(function (key) { return overall[key] || 0; }),
          backgroundColor: TREND_KEYS.map(function (key) { return RedList.trendInfo(key).color; })
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { position: 'bottom' },
          tooltip: {
            callbacks: {
              label: function (context) {
                var share = overall.known ? context.parsed / overall.known : 0;
                return context.label + ': ' + context.parsed + ' (' + RedList.formatPercent(share, 1) + ')';
              }
            }
          }
        }
      }
    });
  }

  function renderClassChart(data) {
    var canvas = document.querySelector('[data-chart="trendsByClass"]');
    if (!canvas || !window.Chart) {
      return;
    }

    var datasets = ALL_TREND_KEYS.map(function (key) {
      return {
        label: RedList.trendInfo(key).ru,
        data: data.byClass.map(function (row) { return row[key] || 0; }),
        backgroundColor: RedList.trendInfo(key).color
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
          legend: { position: 'bottom' }
        }
      }
    });
  }

  function renderCards(data) {
    var grid = document.querySelector('[data-trend-cards]');
    if (!grid) {
      return;
    }
    var overall = data.overall;
    var cards = [
      {
        title: 'Численность сокращается',
        text: 'У ' + overall.decreasing + ' из ' + overall.known + ' видов с известной тенденцией численность сокращается — это ' +
          RedList.formatPercent(overall.decreasing / overall.known) + '.'
      },
      {
        title: 'Численность растёт',
        text: 'Численность растёт лишь у ' + overall.increasing +
          ' видов — благодаря охранным программам и восстановлению местообитаний.'
      },
      {
        title: 'Данных недостаточно',
        text: 'Ещё для ' + overall.unknown +
          ' видов сведения о тенденции отсутствуют, поэтому их состояние остаётся неопределённым.'
      }
    ];

    grid.textContent = '';
    cards.forEach(function (item) {
      var card = document.createElement('article');
      card.className = 'card';

      var title = document.createElement('h3');
      title.className = 'card__title';
      title.textContent = item.title;

      var text = document.createElement('p');
      text.className = 'card__meta';
      text.textContent = item.text;

      card.appendChild(title);
      card.appendChild(text);
      grid.appendChild(card);
    });
  }

  function renderCaptions(data) {
    var overall = data.overall;

    var shareCaption = document.querySelector('[data-chart-caption="trendsShare"]');
    if (shareCaption) {
      shareCaption.textContent =
        'Кольцевая диаграмма показывает доли видов по тенденции численности. ' +
        'Подавляющее большинство редких видов — ' + RedList.formatPercent(overall.decreasing / overall.known) +
        ' от видов с известной тенденцией — сокращается, и лишь ' +
        overall.increasing + ' демонстрируют рост. Ещё для ' + overall.unknown +
        ' видов данных о тенденции недостаточно, поэтому их состояние остаётся неопределённым.';
    }

    var classCaption = document.querySelector('[data-chart-caption="trendsByClass"]');
    if (classCaption) {
      classCaption.textContent =
        'Диаграмма сравнивает тенденции численности по классам животных. ' +
        'Сокращение численности доминирует во всех пяти классах, особенно среди рыб и рептилий. ' +
        'Рост численности отмечен у отдельных видов птиц и млекопитающих, ' +
        'чьи охранные программы дают измеримый результат.';
    }
  }
})();
