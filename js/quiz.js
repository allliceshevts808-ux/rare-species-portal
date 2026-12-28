/* Викторина: восемь вопросов, собранных из данных портала и справочника МСОП.
   Результат показывается в модальном окне, лучший результат хранится в localStorage. */

(function () {
  'use strict';

  var RedList = window.RedList;
  var body = document.querySelector('[data-quiz-body]');
  var progress = document.querySelector('[data-quiz-progress]');
  if (!body || !progress || !RedList) {
    return;
  }

  var TOTAL = 8;
  var BEST_KEY = 'redlist:quiz-best';
  var CATEGORY_CODES = ['CR', 'EN', 'VU', 'NT'];
  var TREND_CODES = ['decreasing', 'stable', 'increasing', 'unknown'];

  var STATIC_QUESTIONS = [
    {
      text: 'Какая категория означает самый высокий риск исчезновения среди ныне живущих видов?',
      options: CATEGORY_CODES.map(function (c) { return { value: c, label: c + ' — ' + RedList.categoryInfo(c).ru }; }),
      correct: 'CR',
      explanation: 'CR (Critically Endangered) — «находящиеся на грани полного исчезновения»: это самая высокая категория риска среди живущих видов.'
    },
    {
      text: 'Что означает категория DD в Красном списке МСОП?',
      options: [
        { value: 'a', label: 'Недостаточно данных для оценки' },
        { value: 'b', label: 'Вид благополучен' },
        { value: 'c', label: 'Вид вымер' },
        { value: 'd', label: 'Вид живёт только в неволе' }
      ],
      correct: 'a',
      explanation: 'DD (Data Deficient) означает, что сведений недостаточно для оценки риска. Это признание неопределённости, а не благополучный статус.'
    },
    {
      text: 'Какая организация ведёт Красный список?',
      options: [
        { value: 'a', label: 'ЮНЕСКО' },
        { value: 'b', label: 'Международный союз охраны природы (МСОП)' },
        { value: 'c', label: 'Всемирная организация здравоохранения' },
        { value: 'd', label: 'Международный олимпийский комитет' }
      ],
      correct: 'b',
      explanation: 'Красный список ведёт Международный союз охраны природы (МСОП, IUCN).'
    },
    {
      text: 'Какие категории на этом портале считаются «редкими» видами?',
      options: [
        { value: 'a', label: 'CR, EN и VU' },
        { value: 'b', label: 'Только CR' },
        { value: 'c', label: 'LC и NT' },
        { value: 'd', label: 'Все категории шкалы' }
      ],
      correct: 'a',
      explanation: 'Слово «редкий» не является категорией МСОП. На портале редкими считаются виды из категорий CR, EN и VU.'
    }
  ];

  var state = { species: [], questions: [], index: 0, score: 0 };

  function shuffle(list) {
    var copy = list.slice();
    for (var i = copy.length - 1; i > 0; i -= 1) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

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

  function quoted(species) {
    return '«' + species.ru_name + '»';
  }

  function buildQuestions(species) {
    var pool = shuffle(species);
    var classes = [];
    species.forEach(function (item) {
      if (classes.indexOf(item.class_ru) === -1) {
        classes.push(item.class_ru);
      }
    });

    var categoryQuestions = pool.slice(0, 3).map(function (item) {
      return {
        text: 'К какой категории угрозы МСОП относится вид ' + quoted(item) + '?',
        species: item,
        options: CATEGORY_CODES.map(function (c) {
          return { value: c, label: c + ' — ' + RedList.categoryInfo(c).ru };
        }),
        correct: item.category,
        explanation: quoted(item) + ' относится к категории ' + item.category + ' (' +
          RedList.categoryInfo(item.category).ru + ').'
      };
    });

    var classQuestions = pool.slice(3, 5).map(function (item) {
      return {
        text: 'К какому классу животных относится вид ' + quoted(item) + '?',
        species: item,
        options: shuffle(classes).map(function (name) { return { value: name, label: name }; }),
        correct: item.class_ru,
        explanation: quoted(item) + ' относится к классу «' + item.class_ru + '», отряд — ' + (item.order_ru || 'нет данных') + '.'
      };
    });

    var growing = species.filter(function (item) { return item.trend === 'increasing'; });
    var trendSource = growing.length ? growing : species.filter(function (item) { return item.trend !== 'unknown'; });
    var trendSpecies = shuffle(trendSource)[0];
    var trendQuestions = trendSpecies ? [{
      text: 'Какая тенденция численности указана в данных для вида ' + quoted(trendSpecies) + '?',
      species: trendSpecies,
      options: TREND_CODES.map(function (c) { return { value: c, label: RedList.trendInfo(c).ru }; }),
      correct: trendSpecies.trend,
      explanation: 'Для вида ' + quoted(trendSpecies) + ' указана тенденция «' +
        RedList.trendInfo(trendSpecies.trend).ru.toLowerCase() + '», при этом вид остаётся в категории ' +
        trendSpecies.category + '.'
    }] : [];

    var rest = TOTAL - categoryQuestions.length - classQuestions.length - trendQuestions.length;
    var staticQuestions = shuffle(STATIC_QUESTIONS).slice(0, Math.max(rest, 0));

    return shuffle(categoryQuestions.concat(classQuestions, trendQuestions, staticQuestions));
  }

  /* ---------- Лучший результат ---------- */

  function getBest() {
    try {
      var value = parseInt(window.localStorage.getItem(BEST_KEY), 10);
      return isNaN(value) ? null : value;
    } catch (error) {
      return null;
    }
  }

  function saveBest(score) {
    var best = getBest();
    if (best === null || score > best) {
      try {
        window.localStorage.setItem(BEST_KEY, String(score));
      } catch (error) {
        /* localStorage может быть недоступен — тогда лучший результат просто не сохраняется */
      }
      return score;
    }
    return best;
  }

  /* ---------- Вывод вопроса ---------- */

  function renderQuestion(moveFocus) {
    var question = state.questions[state.index];
    var answered = false;

    progress.textContent = 'Вопрос ' + (state.index + 1) + ' из ' + state.questions.length +
      ' · правильных ответов: ' + state.score;
    body.textContent = '';

    var form = el('form', 'quiz__form');
    form.setAttribute('novalidate', '');
    var fieldset = el('fieldset', 'quiz__fieldset');
    var legend = el('legend', 'quiz__question', question.text);
    legend.tabIndex = -1;
    fieldset.appendChild(legend);

    if (question.species && question.species.photo && question.species.photo.file) {
      var figure = el('figure', 'quiz__figure');
      var img = el('img', 'quiz__photo');
      img.alt = question.species.photo.alt || ('Фотография: ' + question.species.ru_name);
      RedList.applyPhoto(img, question.species.photo, '(min-width: 768px) 700px, 92vw');
      figure.appendChild(img);
      var credit = RedList.photoCredit(question.species.photo);
      if (credit) {
        figure.appendChild(credit);
      }
      fieldset.appendChild(figure);
    }

    var list = el('ul', 'quiz__options');
    question.options.forEach(function (option, i) {
      var item = el('li');
      var label = el('label', 'quiz__option');
      var input = el('input', 'quiz__input');
      input.type = 'radio';
      input.name = 'quiz-answer';
      input.value = option.value;
      input.id = 'quiz-option-' + i;
      var text = el('span', 'quiz__label', option.label);
      var mark = el('span', 'quiz__mark');
      mark.setAttribute('aria-hidden', 'true');
      label.appendChild(input);
      label.appendChild(text);
      label.appendChild(mark);
      item.appendChild(label);
      list.appendChild(item);
    });
    fieldset.appendChild(list);

    var hint = el('p', 'quiz__hint');
    hint.setAttribute('role', 'alert');
    var feedback = el('div', 'quiz__feedback');
    feedback.setAttribute('role', 'status');
    feedback.hidden = true;
    fieldset.appendChild(hint);
    fieldset.appendChild(feedback);

    var actions = el('div', 'quiz__actions');
    var submit = el('button', 'button', 'Ответить');
    submit.type = 'submit';
    actions.appendChild(submit);

    form.appendChild(fieldset);
    form.appendChild(actions);
    body.appendChild(form);
    if (moveFocus) {
      legend.focus();
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (answered) {
        goNext();
        return;
      }
      var checked = form.querySelector('input[name="quiz-answer"]:checked');
      if (!checked) {
        hint.textContent = 'Выберите вариант ответа.';
        return;
      }
      hint.textContent = '';
      answered = true;
      var right = checked.value === question.correct;
      if (right) {
        state.score += 1;
      }
      Array.prototype.forEach.call(form.querySelectorAll('.quiz__option'), function (label) {
        var input = label.querySelector('input');
        var mark = label.querySelector('.quiz__mark');
        input.disabled = true;
        if (input.value === question.correct) {
          label.classList.add('quiz__option_state_correct');
          mark.textContent = '✓ верно';
        } else if (input === checked) {
          label.classList.add('quiz__option_state_wrong');
          mark.textContent = '✗ неверно';
        }
      });
      feedback.hidden = false;
      feedback.className = 'quiz__feedback quiz__feedback_state_' + (right ? 'correct' : 'wrong');
      feedback.textContent = (right ? 'Верно. ' : 'Неверно. ') + question.explanation;
      progress.textContent = 'Вопрос ' + (state.index + 1) + ' из ' + state.questions.length +
        ' · правильных ответов: ' + state.score;
      submit.textContent = state.index + 1 < state.questions.length ? 'Следующий вопрос' : 'Показать результат';
      submit.focus();
    });
  }

  function goNext() {
    state.index += 1;
    if (state.index < state.questions.length) {
      renderQuestion(true);
    } else {
      finish();
    }
  }

  /* ---------- Результат ---------- */

  function verdict(score, total) {
    var share = score / total;
    if (share === 1) {
      return 'Отлично! Вы уверенно ориентируетесь в шкале МСОП и в данных портала.';
    }
    if (share >= 0.75) {
      return 'Хороший результат. Немного практики, и вы запомните шкалу категорий полностью.';
    }
    if (share >= 0.5) {
      return 'Неплохо. Загляните на страницу «Категории угрозы» и пройдите викторину ещё раз.';
    }
    return 'Начало положено. Изучите шкалу категорий и тенденции численности, затем попробуйте снова.';
  }

  function finish() {
    var total = state.questions.length;
    var best = saveBest(state.score);
    progress.textContent = 'Викторина завершена · правильных ответов: ' + state.score + ' из ' + total;

    var message = verdict(state.score, total);
    body.textContent = '';
    var summary = el('div', 'quiz__summary');
    summary.appendChild(el('p', 'quiz__score', state.score + ' из ' + total));
    summary.appendChild(el('p', 'quiz__verdict', message));
    summary.appendChild(el('p', 'quiz__verdict', 'Лучший результат в этом браузере: ' + best + ' из ' + total + '.'));
    var again = el('button', 'button', 'Пройти ещё раз');
    again.type = 'button';
    again.setAttribute('data-quiz-restart', '');
    summary.appendChild(again);
    body.appendChild(summary);

    RedList.openModal(
      '<h2 class="modal__title" id="modal-title">Результат викторины</h2>' +
      '<p class="quiz__score">' + state.score + ' из ' + total + '</p>' +
      '<p class="modal__text">' + message + '</p>' +
      '<p class="modal__text">Лучший результат в этом браузере: ' + best + ' из ' + total + '.</p>' +
      '<p class="modal__text"><button class="button" type="button" data-quiz-restart>Пройти ещё раз</button> ' +
      '<a class="modal__link" href="categories.html">Повторить шкалу категорий</a></p>'
    );
  }

  function start(moveFocus) {
    state.questions = buildQuestions(state.species);
    state.index = 0;
    state.score = 0;
    renderQuestion(moveFocus);
  }

  document.addEventListener('click', function (event) {
    if (event.target.closest && event.target.closest('[data-quiz-restart]')) {
      RedList.closeModal();
      start(true);
    }
  });

  RedList.loadSpecies()
    .then(function (list) {
      state.species = list;
      start(false);
    })
    .catch(function (error) {
      RedList.reportError(error, progress);
    });
})();
