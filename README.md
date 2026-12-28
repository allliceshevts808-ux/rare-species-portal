# Редкие виды животных — информационный веб-портал

Учебный курсовой проект (Тема 10): информационный многостраничный веб-портал
о редких видах животных на основе Красного списка МСОП (IUCN Red List).

## Автор

- **Автор:** Шевцова Алиса
- **Группа:** 301
- **Курсовая работа:** 2026 г.

## Цель ресурса

Показать масштаб проблемы исчезновения видов, дать каталог редких видов с поиском
и фильтрами, наглядно объяснить шкалу категорий МСОП и подсказать, как помочь.

## Стек

- Чистый статический сайт: HTML5, CSS3, JavaScript (без сборщиков и фреймворков).
- Стили — БЭМ, файловая структура Nested; у каждой страницы свой файл в `pages/` с `@import`.
- Данные — статические JSON в папке `data/`, загружаются через `fetch()`.
- Chart.js (диаграммы), AOS (плавное появление блоков).
- Публикация — GitHub Pages, все пути относительные.

## Структура репозитория

```
.
├─ index.html          главная
├─ species.html        каталог видов
├─ animal.html         карточка вида (?id=)
├─ categories.html     категории угрозы
├─ trends.html         тенденции численности
├─ help.html           как помочь
├─ about.html          о данных
├─ blocks/             блоки: block/__element/, _key/ для модификаторов
├─ pages/              CSS-файл каждой страницы
├─ vendor/             сторонние стили (normalize.css)
├─ css/
│  └─ base/            переменные (цвета, шкала отступов), сброс, типографика
├─ js/                 скрипты страниц
├─ data/               species.json, categories.json, trends.json
├─ images/
│  ├─ species/         фотографии видов (WebP)
│  ├─ ui/              схемы шкалы, пиктограммы классов, заглушки
│  └─ screenshots/     скриншоты страниц для этого README
├─ scripts/            подготовка данных и работа с изображениями
├─ notebooks/          ноутбук Google Colab с обработкой данных
├─ README.md
├─ .gitignore
└─ LICENSE
```

## Страницы сайта

| Страница | Главный вопрос пользователя |
| --- | --- |
| `index.html` | Что это за проблема и насколько она велика? |
| `species.html` | Какие конкретно виды редки и как их найти? |
| `animal.html` | Что известно о конкретном виде? |
| `categories.html` | Что означают категории МСОП и как виды по ним распределены? |
| `trends.html` | Как меняется численность видов? |
| `help.html` | Что я могу сделать, чтобы помочь? |
| `about.html` | Откуда данные и как они готовились? |

## Источник данных

- Набор: **threatened-species** — <https://datahub.io/core/threatened-species>
- Источник: Красный список МСОП (IUCN Red List), снапшот **2024-11-03**.
  Исходный CSV (~20 МБ) в репозиторий не кладётся — он скачивается ноутбуком.
- Правило отбора видов каталога и ограничения описаны на странице «О данных»
  (`about.html`) и в разделе «Подготовка данных».

> **Примечание.** В задании источник указан как набор на Kaggle. Прямая ссылка на
> него нестабильна, поэтому используется та же база данных Красного списка МСОП
> (IUCN Red List), опубликованная в открытом зеркале **datahub.io**. Данные
> идентичны по смыслу: это официальные оценки IUCN со сводкой по категориям угрозы.

## Подготовка данных

Все шаги предобработки, фильтрации и агрегации зафиксированы в двух равнозначных
реализациях — скрипте и ноутбуке:

- Node-скрипт: [`scripts/prepare-data.js`](scripts/prepare-data.js) —
  `node scripts/prepare-data.js <путь-к-исходному.csv>`.
- Ноутбук Google Colab: [`notebooks/prepare-data.ipynb`](notebooks/prepare-data.ipynb).
  Открыть в Colab: https://colab.research.google.com/drive/1gS1szj_fx1D1wumaawHmYxPsllcePpHL?authuser=4&hl=ru#scrollTo=1ISkNEWT6uW0

Оба варианта выполняют одно и то же:

1. читают исходный CSV (снапшот 2024-11-03) и разбирают его;
2. оставляют только животных (`kingdom_name = ANIMALIA`) на уровне вида
   (`infra_rank` и `population` пустые), чтобы не считать подвиды дважды;
3. считают сводки по категориям МСОП и классам животных → `data/categories.json`;
4. читают курируемый список [`scripts/species_curated.csv`](scripts/species_curated.csv),
   добавляют русское название, тенденцию и страны → `data/species.json`;
5. считают сводки по тенденциям среди отобранных видов → `data/trends.json`.

Тенденции численности и страны в исходном наборе отсутствуют, поэтому эти поля
курируются вручную в `scripts/species_curated.csv` (это ограничение отмечено
на странице «О данных»).

Фотографии видов добавляются отдельными скриптами:
[`scripts/fetch-photos.js`](scripts/fetch-photos.js) (поиск и загрузка с Wikimedia Commons)
и [`scripts/convert-images.js`](scripts/convert-images.js) (конвертация в WebP через `sharp`).


## Скриншоты

Скриншоты страниц лежат в `images/screenshots/`:

| Файл | Страница |
| --- | --- |
| `index.png` | Главная |
| `species.png` | Каталог видов |
| `categories.png` | Категории угрозы |
| `about.png` | О данных |

_(скриншоты добавляются автором проекта)_

## Публикация

- GitHub Pages: https://allliceshevts808-ux.github.io/rare-species-portal/
- Тег версии: `v1.0`

## Лицензия

Код проекта распространяется по лицензии MIT — см. [`LICENSE`](LICENSE).
Данные — IUCN Red List через datahub.io.

## Источники изображений

Фотографии видов загружены с Wikimedia Commons; автор и лицензия также указаны
рядом с изображением на страницах сайта и на странице «О данных».

| Файл | Вид | Автор | Лицензия | Источник |
| --- | --- | --- | --- | --- |
| `physeter-macrocephalus.webp` | Кашалот (*Physeter macrocephalus*) | Marion & Christoph Aistleitner | CC0 | [источник](https://commons.wikimedia.org/wiki/File:6(3)_Sperm_whale_(Physeter_macrocephalus).JPG) |
| `bradypus-pygmaeus.webp` | Карликовый трёхпалый ленивец (*Bradypus pygmaeus*) | Joachim Johann Nepomuk Spalowsky | Public domain | [источник](https://commons.wikimedia.org/wiki/File:Beytrag_zur_Naturgeschichte_der_vierf%C3%BC%C3%9Figen_Thiere_1_Tafel_38.jpg) |
| `gorilla-beringei.webp` | Восточная горилла (*Gorilla beringei*) | Charles J. Sharp | CC BY-SA 4.0 | [источник](https://commons.wikimedia.org/wiki/File:Mountain_gorilla_(Gorilla_beringei_beringei)_female_2.jpg) |
| `pongo-abelii.webp` | Суматранский орангутан (*Pongo abelii*) | Calistemon | CC BY-SA 4.0 | [источник](https://commons.wikimedia.org/wiki/File:Sumatran_Orangutan_(Pongo_abelii)_at_Perth_Zoo,_February_2023_10.jpg) |
| `loxodonta-africana.webp` | Африканский саванный слон (*Loxodonta africana*) | Hans Hillewaert | CC BY-SA 3.0 | [источник](https://commons.wikimedia.org/wiki/File:Loxodonta_africana_crossing_the_Zambesi.jpg) |
| `equus-ferus.webp` | Лошадь Пржевальского (*Equus ferus*) | Marko Randjic | CC BY-SA 4.0 | [источник](https://commons.wikimedia.org/wiki/File:Wild_Horse_at_Kamari%C5%A1te_Peak_02.jpg) |
| `pusa-caspica.webp` | Каспийский тюлень (*Pusa caspica*) | Andrey Butko | CC BY-SA 3.0 | [источник](https://commons.wikimedia.org/wiki/File:%D0%9A%D0%B0%D1%81%D0%BF%D0%B8%D0%B9%D1%81%D0%BA%D0%B8%D0%B9_%D1%82%D1%8E%D0%BB%D0%B5%D0%BD%D1%8C.jpg) |
| `eubalaena-glacialis.webp` | Северный гладкий кит (*Eubalaena glacialis*) | James St. John | CC BY 2.0 | [источник](https://commons.wikimedia.org/wiki/File:Eubalaena_glacialis_(North_Atlantic_right_whale)_8_(30986323271).jpg) |
| `sousa-chinensis.webp` | Китайский речной дельфин (*Sousa chinensis*) | Leonard Reback | CC BY-SA 4.0 | [источник](https://commons.wikimedia.org/wiki/File:Chinese_white_dolphin.jpg) |
| `platanista-gangetica.webp` | Гангский дельфин (*Platanista gangetica*) | Anant.wildlife | CC BY 4.0 | [источник](https://commons.wikimedia.org/wiki/File:Ganges_River_Dolphin_sighted_in_Koshi_Barrage_(cropped).jpg) |
| `neophocaena-asiaeorientalis.webp` | Восточная беспёрая морская свинья (*Neophocaena asiaeorientalis*) | Yohkawa | CC BY-SA 4.0 | [источник](https://commons.wikimedia.org/wiki/File:Yangtze_River_Snammer_01.jpg) |
| `grus-japonensis.webp` | Японский журавль (*Grus japonensis*) | Tzuhsun Hsu | CC BY-SA 2.0 | [источник](https://commons.wikimedia.org/wiki/File:Grus_japonensis_Kushiro_1.jpg) |
| `grus-americana.webp` | Американский журавль (*Grus americana*) | Vicpeters | CC BY 4.0 | [источник](https://commons.wikimedia.org/wiki/File:Whooping_Crane_diorama_at_American_Museum_of_Natural_History.jpg) |
| `gymnogyps-californianus.webp` | Калифорнийский кондор (*Gymnogyps californianus*) | USFWS Pacific Southwest Region | Public domain | [источник](https://commons.wikimedia.org/wiki/File:AC%E2%80%934_California_condor.jpg) |
| `vultur-gryphus.webp` | Андский кондор (*Vultur gryphus*) | Jose David Niño Velasquez | CC BY-SA 4.0 | [источник](https://commons.wikimedia.org/wiki/File:C%C3%B3ndor_andino_(Vultur_gryphus).jpg) |
| `spheniscus-demersus.webp` | Очковый пингвин (*Spheniscus demersus*) | Matti Blume | CC BY-SA 4.0 | [источник](https://commons.wikimedia.org/wiki/File:African_penguin,_Cape_Town_(P1050570)_(cropped).jpg) |
| `ara-glaucogularis.webp` | Синегорлый ара (*Ara glaucogularis*) | Purple Slog | CC BY 2.0 | [источник](https://commons.wikimedia.org/wiki/File:Blue-throated_Macaw_(Ara_glaucogularis)_perching.jpg) |
| `anodorhynchus-hyacinthinus.webp` | Гиацинтовый ара (*Anodorhynchus hyacinthinus*) | Charles J. Sharp | CC BY-SA 4.0 | [источник](https://commons.wikimedia.org/wiki/File:Hyacinth_macaw_(Anodorhynchus_hyacinthinus)_in_flight.JPG) |
| `strigops-habroptilus.webp` | Какапо (*Strigops habroptilus*) | Emőke Dénes | CC BY-SA 4.0 | [источник](https://commons.wikimedia.org/wiki/File:Ma_-_Strigops_habroptilus_-_6.jpg) |
| `otis-tarda.webp` | Дрофа (*Otis tarda*) | Jl FilpoC | CC BY-SA 4.0 | [источник](https://commons.wikimedia.org/wiki/File:Avutardas,_Museo_de_Caza_del_Palacio_Real_de_Riofr%C3%ADo.jpg) |
| `balearica-regulorum.webp` | Восточный венценосный журавль (*Balearica regulorum*) | Carlos Valenzuela | CC BY-SA 4.0 | [источник](https://commons.wikimedia.org/wiki/File:Balearica_regulorum,20180902_p2.jpg) |
| `falco-cherrug.webp` | Балобан (*Falco cherrug*) | Gzen92 | CC BY-SA 4.0 | [источник](https://commons.wikimedia.org/wiki/File:Faucon_sacr%C3%A9_(Falco_cherrug)_-_t%C3%AAte.jpg) |
| `gopherus-agassizii.webp` | Пустынный западный гофер (*Gopherus agassizii*) | Tigerhawkvok | CC BY-SA 3.0 | [источник](https://commons.wikimedia.org/wiki/File:Gopherus_agassizii.jpg) |
| `chelonoidis-phantasticus.webp` | Фернандинская гигантская черепаха (*Chelonoidis phantasticus*) | John Van Denburgh | Public domain | [источник](https://commons.wikimedia.org/wiki/File:Chelonoidis_nigra_phantastica.jpg) |
| `cyclura-lewisi.webp` | Голубая игуана (*Cyclura lewisi*) | Bloopityboop | CC BY-SA 4.0 | [источник](https://commons.wikimedia.org/wiki/File:Blue_Iguana_(Cyclura_lewisi).jpg) |
| `ctenosaura-bakeri.webp` | Игуана Бейкера (*Ctenosaura bakeri*) | Magalhães | Public domain | [источник](https://commons.wikimedia.org/wiki/File:Ctenosaura_bakeri.jpg) |
| `rafetus-swinhoei.webp` | Свиноносая черепаха (*Rafetus swinhoei*) | Casablanca1911 | Public domain | [источник](https://commons.wikimedia.org/wiki/File:NNU_R%C3%B9a_%C4%90%E1%BB%81nng%E1%BB%8DcS%C6%A1n.jpg) |
| `python-bivittatus.webp` | Тёмный тигровый питон (*Python bivittatus*) | Danleo~commonswiki | CC BY 2.5 | [источник](https://commons.wikimedia.org/wiki/File:Burmese_Python_02.jpg) |
| `conolophus-marthae.webp` | Розовая игуана (*Conolophus marthae*) | Jeff Schmaltz, NASA GSFC | Public domain | [источник](https://commons.wikimedia.org/wiki/File:Vog_from_Wolf_volcano,_Galapagos_Islands_(MODIS_2015-06-06).jpg) |
| `brachylophus-fasciatus.webp` | Полосатая фиджийская игуана (*Brachylophus fasciatus*) | Robert F. Tobler | CC BY-SA 4.0 | [источник](https://commons.wikimedia.org/wiki/File:Fiji_banded_iguana_in_Vienna_Zoo_on_2013-05-12.png) |
| `cuora-trifasciata.webp` | Трёхполосная черепаха (*Cuora trifasciata*) | Pere Serafi | CC BY-SA 3.0 | [источник](https://commons.wikimedia.org/wiki/File:Chinese_three-striped_box_turtle.jpeg) |
| `heosemys-depressa.webp` | Араканская черепаха (*Heosemys depressa*) | Philbert Charles Berjeau | Public domain | [источник](https://commons.wikimedia.org/wiki/File:Heosemys_depressa.jpg) |
| `cuora-galbinifrons.webp` | Индокитайская коробчатая черепаха (*Cuora galbinifrons*) | Matěj Baťha | CC BY-SA 3.0 | [источник](https://commons.wikimedia.org/wiki/File:%C5%BDelva_%C5%BEluto%C4%8Del%C3%A1_7327.jpg) |
| `andrias-davidianus.webp` | Китайская исполинская саламандра (*Andrias davidianus*) | Pito22 | CC BY-SA 4.0 | [источник](https://commons.wikimedia.org/wiki/File:A._davidianus_enclosure.jpg) |
| `atelopus-zeteki.webp` | Панамская ателопа (*Atelopus zeteki*) | Bloopityboop | CC BY-SA 4.0 | [источник](https://commons.wikimedia.org/wiki/File:Atelopus_zeteki_VA2.jpg) |
| `atelopus-varius.webp` | Пёстрая ателопа (*Atelopus varius*) | brian.gratwicke | CC BY 2.0 | [источник](https://commons.wikimedia.org/wiki/File:Female_Atelopus_varius_exploring_her_new_home.jpg) |
| `mantella-cowanii.webp` | Мантелла Кована (*Mantella cowanii*) | Franco Andreone | CC BY-SA 2.5 | [источник](https://commons.wikimedia.org/wiki/File:Mantella_cowanii02a.jpg) |
| `phyllobates-terribilis.webp` | Ужасный листолаз (*Phyllobates terribilis*) | Fungus Guy | CC BY-SA 4.0 | [источник](https://commons.wikimedia.org/wiki/File:Golden_poison_frog_(Phyllobates_terribilis),_Entomica_3.jpg) |
| `telmatobius-culeus.webp` | Титикакский свистун (*Telmatobius culeus*) | Bloopityboop | CC BY-SA 4.0 | [источник](https://commons.wikimedia.org/wiki/File:Telmatobius_culeus_VA.jpg) |
| `xenopus-longipes.webp` | Длиннопалая шпорцевая лягушка (*Xenopus longipes*) | Ericjoelmanej | CC BY-SA 4.0 | [источник](https://commons.wikimedia.org/wiki/File:Lake_Oku_entire_aerial_view.jpg) |
| `neurergus-kaiseri.webp` | Луристанский тритон (*Neurergus kaiseri*) | Fiver, der Hellseher | CC BY-SA 4.0 | [источник](https://commons.wikimedia.org/wiki/File:Zagrosmolch_(Tiergarten_N%C3%BCrnberg).jpg) |
| `salamandra-salamandra.webp` | Огненная саламандра (*Salamandra salamandra*) | Roger Culos | CC BY-SA 3.0 | [источник](https://commons.wikimedia.org/wiki/File:Salamandra_atra_accouplement_MHNT.jpg) |
| `lithobates-sevosus.webp` | Тёмная гоферова лягушка (*Lithobates sevosus*) | U.S. Department of Agriculture | CC BY 2.0 | [источник](https://commons.wikimedia.org/wiki/File:Dusky_Gopher_Frog-a.jpg) |
| `mantella-milotympanum.webp` | Черноухая мантелла (*Mantella milotympanum*) | TimVickers | Public domain | [источник](https://commons.wikimedia.org/wiki/File:Mantella_milotympanum.jpg) |
| `anguilla-anguilla.webp` | Европейский угорь (*Anguilla anguilla*) | mr_capgras | CC BY 4.0 | [источник](https://commons.wikimedia.org/wiki/File:Anguilla_anguilla_France_1.jpg) |
| `neoceratodus-forsteri.webp` | Австралийский рогозуб (*Neoceratodus forsteri*) | Aaron Gustafson | CC BY-SA 2.0 | [источник](https://commons.wikimedia.org/wiki/File:Australian_Lungfish_(albino).jpg) |
| `latimeria-menadoensis.webp` | Сулавесский целакант (*Latimeria menadoensis*) | Sludge G | CC BY-SA 2.0 | [источник](https://commons.wikimedia.org/wiki/File:Coelacanth,_Restaurant,_Mural_Tierpark_Friedrichsfelde,_Berlin_(4998805938).jpg) |
| `betta-splendens.webp` | Бетта (*Betta splendens*) | Bernard Ladenthin | CC BY 4.0 | [источник](https://commons.wikimedia.org/wiki/File:Siamese_fighting_fish_(Betta_splendens)_female_orange.JPG) |
| `mola-mola.webp` | Обыкновенная луна-рыба (*Mola mola*) | Nol Aders | CC BY 2.5 | [источник](https://commons.wikimedia.org/wiki/File:Mola-mola-Lisboa-20051020.jpg) |
| `isurus-oxyrinchus.webp` | Короткопёрая мако (*Isurus oxyrinchus*) | Hugues Evano (IFREMER) | CC BY 4.0 | [источник](https://commons.wikimedia.org/wiki/File:Requin_taupe_(Isurus_oxyrinchus)_(Ifremer_00764-87575).jpg) |
| `scleropages-formosus.webp` | Азиатская арована (*Scleropages formosus*) | Cheng-en Cheng | CC BY-SA 2.0 | [источник](https://commons.wikimedia.org/wiki/File:Scleropages_formosus_at_Taipei_Zoo_2007-07-11.jpg) |
| `makaira-nigricans.webp` | Атлантический голубой марлин (*Makaira nigricans*) | Hugues Evano (IFREMER) | CC BY 4.0 | [источник](https://commons.wikimedia.org/wiki/File:Marlin_bleu_(Makaira_nigricans)_(Ifremer_00761-87302).jpg) |
| `bolbometopon-muricatum.webp` | Горбатый губан (*Bolbometopon muricatum*) | Rickard Zerpe | CC BY 2.0 | [источник](https://commons.wikimedia.org/wiki/File:Bumphead_parrotfish_(Bolbometopon_muricatum)_(49509140173).jpg) |
| `sphyrna-lewini.webp` | Остроголовая акула-молот (*Sphyrna lewini*) | Fernando Archuby | CC BY-SA 4.0 | [источник](https://commons.wikimedia.org/wiki/File:Sphyrna_lewini_dent%C3%ADculos_d%C3%A9rmicos_10X.jpg) |
| `pristis-pristis.webp` | Обыкновенная пила-рыба (*Pristis pristis*) | Gant223 | CC BY-SA 4.0 | [источник](https://commons.wikimedia.org/wiki/File:Pristis_pristis_in_maxell_Aqua_park_shinagawa,_Tokyo.png) |

Схемы и пиктограммы в `images/ui/` (`iucn-scale.svg`, `class-*.svg`,
`placeholder-species.svg`) — авторские, созданы для этого проекта.

## Модальные окна и состояние загрузки

Окна строятся в `js/redlist.js` и открываются кнопками с атрибутами: `data-open-category="CR"` (расшифровка категории, без значения — список всех категорий), `data-open-trend` (как читать тенденцию), кнопка «о лицензии» рядом с фото на `animal.html` и «Быстрый просмотр» в каталоге. Окно закрывается по Esc и клику на фон, фокус внутри окна зациклен, после закрытия возвращается на кнопку. Используются `role="dialog"`, `aria-modal` и `aria-labelledby`.

Пока загружаются JSON, внизу страницы показывается плашка «Загрузка данных…», при ошибке она сменяется сообщением с `role="alert"`.

## Викторина, калькулятор и галерея

- **Викторина** (секция «Проверьте себя» на `help.html`, `js/quiz.js`): восемь вопросов, собранных из `species.json` (категории, классы, тенденция) и из справочника МСОП. После ответа показывается пояснение, итог выводится в модальном окне «Результат викторины», лучший результат хранится в `localStorage`.
- **Калькулятор индекса риска региона** (`categories.html`, `js/calculator.js`): индекс = Σ(вес категории × число видов категории) / общее число видов, веса CR — 4, EN — 3, VU — 2, NT — 1. Числа видов подставляются из каталога по стране или региону и редактируются вручную. Расчёт идёт только по видам каталога.
- **Фотогалерея с лайтбоксом** (`about.html`, `js/gallery.js`): все фотографии каталога, фильтр по классу, крупный просмотр со стрелками, Esc и возвратом фокуса. Под каждым снимком указаны автор, лицензия и источник.

## Адаптивность и CSS-переменные

- Вёрстка mobile-first: базовые стили для 320 px, дальше только `@media (min-width: …)` для 768 и 1280 px.
- Цвета лежат в `css/base/variables.css`: палитра, категории МСОП, тёмные тона и RGB-тройки для полупрозрачных оттенков (`rgba(var(--rgb-primary), 0.1)`). Отступы берутся из шкалы `--space-N`, где число равно значению в пикселях.
- Панель фильтров в каталоге на экранах уже 768 px сворачивается в кнопку «Показать фильтры» с числом выбранных условий (`js/filters-toggle.js`). Без JavaScript панель остаётся открытой.

## Авторство и лицензии

Авторы фотографий, источники данных и сторонние библиотеки перечислены в [CREDIT.md](CREDIT.md).
