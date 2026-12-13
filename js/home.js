/* Главная страница: показатели из categories.json и три карточки из species.json. */

(function () {
  'use strict';

  var RedList = window.RedList;

  function setText(selector, value) {
    var el = document.querySelector(selector);
    if (el) {
      el.textContent = value;
    }
  }

  function pickFeatured(species) {
    var picks = [];
    var usedClasses = {};
    ['CR', 'EN', 'VU'].forEach(function (category) {
      var byCategory = species.filter(function (item) {
        return item.category === category;
      });
      var candidate = byCategory.filter(function (item) {
        return !usedClasses[item.class];
      })[0] || byCategory[0];
      if (candidate) {
        usedClasses[candidate.class] = true;
        picks.push(candidate);
      }
    });
    return picks;
  }

  Promise.all([RedList.loadCategories(), RedList.loadSpecies()])
    .then(function (results) {
      var categories = results[0];
      var species = results[1];

      setText('[data-metric="animalTotal"]', RedList.formatNumber(categories.animalSpeciesTotal));
      setText('[data-metric="threatenedTotal"]', RedList.formatNumber(categories.threatened.total));
      setText('[data-metric="threatenedShare"]', RedList.formatPercent(categories.threatened.share));
      setText('[data-metric="catCR"]', RedList.formatNumber(categories.threatened.CR));
      setText('[data-metric="catEN"]', RedList.formatNumber(categories.threatened.EN));
      setText('[data-metric="catVU"]', RedList.formatNumber(categories.threatened.VU));

      var grid = document.querySelector('[data-featured]');
      if (grid) {
        grid.textContent = '';
        pickFeatured(species).forEach(function (item) {
          grid.appendChild(RedList.createCard(item));
        });
      }
    })
    .catch(function (error) {
      RedList.reportError(error);
    });
})();
