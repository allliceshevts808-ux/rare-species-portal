/*
 * Скрипт подготовки данных для портала о редких видах животных.
 * Источник: Красный список МСОП (IUCN Red List) через datahub.io/core/threatened-species.
 *
 * Что делает скрипт (каждый шаг зафиксирован):
 *   1. Читает исходный CSV (снапшот 2024-11-03, ~20 МБ) и разбирает его.
 *   2. Оставляет только животных (kingdom_name = ANIMALIA) и записи уровня вида
 *      (infra_rank = "" и population = ""), чтобы не считать подвиды дважды.
 *   3. Считает сводки по категориям МСОП и по классам животных (по всем видам набора) ->
 *      data/categories.json.
 *   4. Читает курируемый список видов каталога (scripts/species_curated.csv),
 *      берёт для них категорию/класс/отряд из набора и добавляет русское название,
 *      тенденцию численности и страны -> data/species.json.
 *   5. Считает сводки по тенденциям численности среди отобранных видов ->
 *      data/trends.json.
 *
 * Тенденции численности и страны в исходном наборе отсутствуют, поэтому эти поля
 * курируются вручную в scripts/species_curated.csv (это отмечено в README).
 *
 * Запуск:  node scripts/prepare-data.js [путь/к/исходному.csv]
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const RAW_CSV = process.argv[2] || 'C:\\Users\\SB\\AppData\\Local\\Temp\\pdfx\\threatened-species.csv';
const CURATED = path.join(ROOT, 'scripts', 'species_curated.csv');
const OUT_DIR = path.join(ROOT, 'data');

const SNAPSHOT = '2024-11-03';
const SOURCE_URL = 'https://datahub.io/core/threatened-species';

/* Разбор CSV с учётом кавычек (поддерживает запятые и переводы строк внутри полей). */
function parseCSV(text, delimiter) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === delimiter) {
      row.push(field);
      field = '';
    } else if (c === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (c === '\r') {
      // пропускаем
    } else {
      field += c;
    }
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/* Соответствие научных классов животных и разделов сайта. */
const CLASS_MAP = {
  MAMMALIA: { code: 'MAMMALIA', ru: 'Млекопитающие' },
  AVES: { code: 'AVES', ru: 'Птицы' },
  REPTILIA: { code: 'REPTILIA', ru: 'Рептилии' },
  AMPHIBIA: { code: 'AMPHIBIA', ru: 'Амфибии' },
  ACTINOPTERYGII: { code: 'FISH', ru: 'Рыбы' },
  CHONDRICHTHYES: { code: 'FISH', ru: 'Рыбы' },
  SARCOPTERYGII: { code: 'FISH', ru: 'Рыбы' }
};

/* Расшифровка категорий МСОП и веса для индекса риска. */
const CATEGORIES = [
  { code: 'EX', ru: 'Вымершие', weight: 0 },
  { code: 'EW', ru: 'Вымершие в дикой природе', weight: 0 },
  { code: 'CR', ru: 'Находящиеся на грани полного исчезновения', weight: 4 },
  { code: 'EN', ru: 'Находящиеся под угрозой исчезновения', weight: 3 },
  { code: 'VU', ru: 'Уязвимые', weight: 2 },
  { code: 'NT', ru: 'Близкие к уязвимому положению', weight: 1 },
  { code: 'LC', ru: 'Вызывающие наименьшие опасения', weight: 0 },
  { code: 'DD', ru: 'Недостаточно данных', weight: 0 },
  { code: 'LR/nt', ru: 'Низкий риск (устаревшая)', weight: 0 },
  { code: 'LR/cd', ru: 'Низкий риск, зависит от охраны (устаревшая)', weight: 0 },
  { code: 'LR/lc', ru: 'Низкий риск (устаревшая)', weight: 0 }
];
const CAT_RU = {};
CATEGORIES.forEach((c) => { CAT_RU[c.code] = c.ru; });

/* Русские названия распространённых отрядов. */
const ORDER_RU = {
  CARNIVORA: 'Хищные', ARTIODACTYLA: 'Парнокопытные', PERISSODACTYLA: 'Непарнокопытные',
  PRIMATES: 'Приматы', PROBOSCIDEA: 'Хоботные', SIRENIA: 'Сирены', PILOSA: 'Неполнозубые',
  GRUIFORMES: 'Журавлеобразные', CATHARTIFORMES: 'Американские грифы',
  SPHENISCIFORMES: 'Пингвинообразные', PSITTACIFORMES: 'Попугаеобразные',
  OTIDIFORMES: 'Дрофообразные', ACCIPITRIFORMES: 'Ястребообразные',
  FALCONIFORMES: 'Соколообразные', TESTUDINES: 'Черепахи', SQUAMATA: 'Чешуйчатые',
  ANURA: 'Бесхвостые', CAUDATA: 'Хвостатые', ACIPENSERIFORMES: 'Осетрообразные',
  ANGUILLIFORMES: 'Угреобразные', SALMONIFORMES: 'Лососеобразные',
  CERATODONTIFORMES: 'Рогозубообразные', COELACANTHIFORMES: 'Целакантообразные',
  POLYODONTIFORMES: 'Веслоносообразные', OSTEOGLOSSIFORMES: 'Араванообразные',
  PERCIFORMES: 'Окунеобразные', TETRAODONTIFORMES: 'Иглобрюхообразные',
  LAMNIFORMES: 'Ламнообразные', CARCHARHINIFORMES: 'Кархаринообразные',
  RHINOPRISTIFORMES: 'Пилоносообразные'
};

const TREND_RU = {
  decreasing: 'сокращается',
  stable: 'стабильна',
  increasing: 'растёт',
  unknown: 'неизвестно'
};

function slug(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/* --- 1. Чтение исходного набора --- */
if (!fs.existsSync(RAW_CSV)) {
  console.error('Не найден исходный CSV: ' + RAW_CSV);
  console.error('Укажите путь аргументом: node scripts/prepare-data.js <path-to-csv>');
  process.exit(1);
}
const rawRows = parseCSV(fs.readFileSync(RAW_CSV, 'utf8'), ',');
const header = rawRows[0];
const col = {};
header.forEach((h, i) => { col[h] = i; });

/* --- 2. Отбор записей уровня вида среди животных --- */
const byName = new Map();
const animalSpecies = [];
for (let i = 1; i < rawRows.length; i++) {
  const r = rawRows[i];
  if (r.length < header.length) continue;
  if (r[col.kingdom_name] !== 'ANIMALIA') continue;
  if (r[col.infra_rank] !== '' || r[col.population] !== '') continue;
  animalSpecies.push(r);
  const sn = r[col.scientific_name];
  if (sn && !byName.has(sn)) byName.set(sn, r);
}

/* --- 3. Сводки по категориям и классам (categories.json) --- */
const catCount = {};
const classCat = {};
animalSpecies.forEach((r) => {
  const cat = r[col.category] || 'DD';
  const cm = CLASS_MAP[r[col.class_name]];
  catCount[cat] = (catCount[cat] || 0) + 1;
  if (cm) {
    if (!classCat[cm.code]) classCat[cm.code] = {};
    classCat[cm.code][cat] = (classCat[cm.code][cat] || 0) + 1;
  }
});

const scale = CATEGORIES.map((c) => ({
  code: c.code,
  ru: c.ru,
  weight: c.weight,
  count: catCount[c.code] || 0
}));

const byClass = Object.keys(classCat).map((code) => {
  const counts = classCat[code];
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const row = { code: code, ru: CLASS_MAP[Object.keys(CLASS_MAP).find((k) => CLASS_MAP[k].code === code)].ru, total: total };
  CATEGORIES.forEach((c) => { row[c.code] = counts[c.code] || 0; });
  return row;
});

const byClassCategory = [];
Object.keys(classCat).forEach((code) => {
  const ru = CLASS_MAP[Object.keys(CLASS_MAP).find((k) => CLASS_MAP[k].code === code)].ru;
  CATEGORIES.forEach((c) => {
    if (classCat[code][c.code]) {
      byClassCategory.push({ class: code, class_ru: ru, category: c.code, count: classCat[code][c.code] });
    }
  });
});

const threatenedTotal = (catCount.CR || 0) + (catCount.EN || 0) + (catCount.VU || 0);

const categoriesJson = {
  meta: {
    source: 'IUCN Red List',
    dataset: SOURCE_URL,
    snapshot: SNAPSHOT,
    generatedAt: new Date().toISOString(),
    note: 'Сводки посчитаны по всем видам животных в наборе (уровень вида). МСОП оценил лишь часть известных видов, поэтому цифры описывают оценённые виды, а не всю природу.'
  },
  animalSpeciesTotal: animalSpecies.length,
  threatened: {
    CR: catCount.CR || 0,
    EN: catCount.EN || 0,
    VU: catCount.VU || 0,
    total: threatenedTotal,
    share: animalSpecies.length ? +(threatenedTotal / animalSpecies.length).toFixed(4) : 0
  },
  scale: scale,
  byClass: byClass,
  byClassCategory: byClassCategory
};

/* --- 4. Виды каталога (species.json) --- */
const curatedRows = parseCSV(fs.readFileSync(CURATED, 'utf8'), ';').filter((r) => r.length >= 5 && r[0] !== '');
curatedRows.shift(); // заголовок

const missing = [];
const species = curatedRows.map((r) => {
  const scientificName = r[0].trim();
  const ruName = r[1].trim();
  const trend = (r[3] || 'unknown').trim();
  const countries = (r[4] || '').split(',').map((s) => s.trim()).filter(Boolean);

  const rec = byName.get(scientificName);
  if (!rec) missing.push(scientificName);
  const classCode = rec ? rec[col.class_name] : '';
  const cm = CLASS_MAP[classCode] || { code: 'OTHER', ru: 'Другие' };
  const order = rec ? rec[col.order_name] : '';
  const category = rec ? rec[col.category] : 'DD';

  return {
    id: slug(scientificName),
    scientific_name: scientificName,
    ru_name: ruName,
    common_name: rec ? (rec[col.main_common_name] || '') : '',
    class: cm.code,
    class_ru: cm.ru,
    order: order,
    order_ru: ORDER_RU[order] || order,
    family: rec ? rec[col.family_name] : '',
    category: category,
    category_ru: CAT_RU[category] || category,
    trend: trend,
    trend_ru: TREND_RU[trend] || TREND_RU.unknown,
    countries: countries,
    photo: {
      file: 'images/ui/placeholder-species.svg',
      alt: 'Заглушка фотографии: ' + ruName,
      author: '—',
      license: '—',
      source: '—',
      status: 'placeholder'
    }
  };
});

if (missing.length) {
  console.warn('ВНИМАНИЕ: в наборе не найдены виды: ' + missing.join(', '));
}

const speciesJson = {
  meta: {
    source: 'IUCN Red List',
    dataset: SOURCE_URL,
    snapshot: SNAPSHOT,
    generatedAt: new Date().toISOString(),
    rule: 'В каталог отобраны заметные виды из категорий CR, EN и VU: не менее 10 на каждый раздел (млекопитающие, птицы, рептилии, амфибии, рыбы). В выборку чаще попадают известные виды, поэтому она не является случайной.',
    count: species.length
  },
  species: species
};

/* --- 5. Сводки по тенденциям (trends.json) --- */
const order = ['MAMMALIA', 'AVES', 'REPTILIA', 'AMPHIBIA', 'FISH'];
const trendsByClass = {};
species.forEach((s) => {
  if (!trendsByClass[s.class]) {
    trendsByClass[s.class] = { code: s.class, ru: s.class_ru, decreasing: 0, stable: 0, increasing: 0, unknown: 0, total: 0 };
  }
  trendsByClass[s.class][s.trend] = (trendsByClass[s.class][s.trend] || 0) + 1;
  trendsByClass[s.class].total++;
});
const trendsOverall = { decreasing: 0, stable: 0, increasing: 0, unknown: 0, total: species.length };
species.forEach((s) => { trendsOverall[s.trend] = (trendsOverall[s.trend] || 0) + 1; });
trendsOverall.known = trendsOverall.total - trendsOverall.unknown;

const trendsJson = {
  meta: {
    source: 'IUCN Red List (отобранные виды каталога)',
    dataset: SOURCE_URL,
    snapshot: SNAPSHOT,
    generatedAt: new Date().toISOString(),
    note: 'Тенденция численности в наборе отсутствует и курируется по видам каталога. Доля считается среди видов с известной тенденцией.'
  },
  overall: trendsOverall,
  byClass: order.map((c) => trendsByClass[c]).filter(Boolean)
};

/* --- Запись результатов --- */
if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(path.join(OUT_DIR, 'categories.json'), JSON.stringify(categoriesJson, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'species.json'), JSON.stringify(speciesJson, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'trends.json'), JSON.stringify(trendsJson, null, 2));

console.log('Готово.');
console.log('  Видов животных в наборе (уровень вида): ' + animalSpecies.length);
console.log('  Видов каталога: ' + species.length + (missing.length ? ' (не найдено: ' + missing.length + ')' : ''));
console.log('  Под угрозой (CR+EN+VU): ' + threatenedTotal);
console.log('  Файлы: data/categories.json, data/species.json, data/trends.json');
