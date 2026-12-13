/*
 * Загрузка фотографий видов с Wikimedia Commons и обновление data/species.json.
 *
 * Для каждого вида скрипт ищет файлы в Викискладе по научному названию, отбрасывает
 * карты, схемы, графики и не-фотографии, затем выбирает лучший кадр — самый крупный
 * и ближайший к пропорции 4:3. Скачивает уменьшенную копию в images/species/ и
 * прописывает в species.json автора, лицензию и ссылку на страницу файла.
 *
 * Запуск:
 *   node scripts/fetch-photos.js                     # все виды со статусом placeholder
 *   node scripts/fetch-photos.js <id1,id2,...>       # только указанные виды (пилот)
 *   node scripts/fetch-photos.js --all               # принудительно переобработать все виды
 *
 * ВАЖНО: запускать после scripts/prepare-data.js — тот пересоздаёт species.json
 * с заглушками и перезапишет уже загруженные фотографии.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SPECIES_FILE = path.join(ROOT, 'data', 'species.json');
const OUT_DIR = path.join(ROOT, 'images', 'species');
const API = 'https://commons.wikimedia.org/w/api.php';
const UA = 'RedListEduBot/1.0 (educational course project; contact: student)';
const THUMB_WIDTH = 800;

/* Файлы, которые не являются фотографиями животного или непригодны для каталога. */
const BAD_TITLE = /(map|distribution|diagram|chart|graph|skull|skeleton|phylogen|cladogram|drawing|illustration|logo|icon|iucn|status|locator|climate|recolor|coloriz|restoration|restored|taxiderm|range[\s_-]?map|satellite|modis|aerial|diorama|museum|mural|denticle|microscop|stuffed|engraving|lithograph)/i;

/* Порог качества кадра: минимальная ширина исходника и допустимые пропорции. */
const MIN_WIDTH = 700;
const MIN_RATIO = 0.65;
const MAX_RATIO = 2.0;
const TARGET_RATIO = 4 / 3;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/* Скачивание с повтором при ограничении частоты (HTTP 429). */
async function fetchWithRetry(url, options, tries) {
  let wait = 1500;
  for (let attempt = 1; attempt <= tries; attempt++) {
    const response = await fetch(url, options);
    if (response.status !== 429) {
      return response;
    }
    if (attempt === tries) {
      return response;
    }
    console.log('    … лимит запросов, пауза ' + wait + ' мс');
    await sleep(wait);
    wait *= 2;
  }
  return null;
}

function stripHtml(value) {
  return String(value || '')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function apiGet(params) {
  const url = API + '?' + new URLSearchParams(params).toString();
  const response = await fetchWithRetry(url, { headers: { 'User-Agent': UA, 'Accept': 'application/json' } }, 5);
  if (!response.ok) {
    throw new Error('Commons API ответил кодом ' + response.status);
  }
  return response.json();
}

function aspectRatio(info) {
  return info.height ? info.width / info.height : 0;
}

/* Кадр пригоден, если исходник достаточно крупный и не вытянут в полоску. */
function isGoodCandidate(info) {
  if (!info.width || !info.height) return false;
  if (info.width < MIN_WIDTH) return false;
  const ratio = aspectRatio(info);
  return ratio >= MIN_RATIO && ratio <= MAX_RATIO;
}

/* Чем крупнее кадр и чем ближе его пропорции к 4:3, тем выше оценка. */
function scoreCandidate(info) {
  const resolution = Math.min(info.width, 2000);
  const ratioPenalty = Math.abs(aspectRatio(info) - TARGET_RATIO) * 400;
  return resolution - ratioPenalty;
}

/* Выбор лучшего кандидата: сперва строгие критерии, при их отсутствии — любые. */
function pickBest(candidates) {
  const good = candidates.filter(function (c) {
    return isGoodCandidate(c.info);
  });
  const pool = good.length ? good : candidates;
  pool.sort(function (a, b) {
    return (scoreCandidate(b.info) - scoreCandidate(a.info)) || (a.index - b.index);
  });
  return pool[0];
}

/* Поиск подходящей фотографии по научному названию. */
async function findPhoto(scientificName) {
  const data = await apiGet({
    action: 'query',
    format: 'json',
    generator: 'search',
    gsrsearch: scientificName,
    gsrnamespace: '6',
    gsrlimit: '30',
    prop: 'imageinfo',
    iiprop: 'url|extmetadata|mime|size',
    iiurlwidth: String(THUMB_WIDTH)
  });

  const pages = data.query && data.query.pages ? Object.values(data.query.pages) : [];
  const candidates = [];
  for (const page of pages) {
    const info = page.imageinfo && page.imageinfo[0];
    if (!info) continue;
    if (BAD_TITLE.test(page.title)) continue;
    if (!/^image\//.test(info.mime) || info.mime === 'image/svg+xml') continue;
    if (!info.thumburl) continue;
    candidates.push({
      page: page,
      info: info,
      index: typeof page.index === 'number' ? page.index : 999
    });
  }
  if (!candidates.length) {
    return null;
  }

  const chosen = pickBest(candidates);
  const meta = chosen.info.extmetadata || {};
  const author = stripHtml(meta.Artist && meta.Artist.value) ||
    stripHtml(meta.Credit && meta.Credit.value) || 'Wikimedia Commons';
  const license = stripHtml(meta.LicenseShortName && meta.LicenseShortName.value) ||
    stripHtml(meta.UsageTerms && meta.UsageTerms.value) || 'см. страницу файла';

  return {
    title: chosen.page.title,
    thumburl: chosen.info.thumburl,
    source: chosen.info.descriptionurl,
    author: author,
    license: license,
    width: chosen.info.width,
    height: chosen.info.height
  };
}

function extFromUrl(url) {
  const clean = url.split('?')[0];
  const dot = clean.lastIndexOf('.');
  const ext = dot === -1 ? '.jpg' : clean.slice(dot).toLowerCase();
  return /^\.(jpg|jpeg|png|gif|webp)$/.test(ext) ? ext : '.jpg';
}

async function download(url, filePath) {
  const response = await fetchWithRetry(url, { headers: { 'User-Agent': UA } }, 5);
  if (!response.ok) {
    throw new Error('Не удалось скачать файл (код ' + response.status + ')');
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  fs.writeFileSync(filePath, buffer);
  return buffer.length;
}

/* Удаляет прежние файлы этого вида с другим расширением, чтобы не оставалось «сирот». */
function removeOtherFiles(id, keepName) {
  for (const ext of ['.jpg', '.jpeg', '.png', '.gif', '.webp']) {
    const name = id + ext;
    if (name === keepName) continue;
    const filePath = path.join(OUT_DIR, name);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
}

async function processSpecies(species) {
  const found = await findPhoto(species.scientific_name);
  if (!found) {
    console.log('  ! ' + species.id + ' — фотография не найдена, оставлена заглушка');
    return false;
  }

  const ext = extFromUrl(found.thumburl);
  const fileName = species.id + ext;
  const filePath = path.join(OUT_DIR, fileName);
  const bytes = await download(found.thumburl, filePath);
  removeOtherFiles(species.id, fileName);

  species.photo = {
    file: 'images/species/' + fileName,
    alt: 'Фотография: ' + species.ru_name + (species.scientific_name ? ' (' + species.scientific_name + ')' : ''),
    author: found.author,
    license: found.license,
    source: found.source,
    status: 'commons'
  };

  console.log('  + ' + species.id + ' -> ' + fileName + ' (' + found.width + 'x' + found.height + ', ' +
    Math.round(bytes / 1024) + ' КБ, ' + found.license + ', ' + found.author + ')');
  return true;
}

async function main() {
  const args = process.argv.slice(2);
  const forceAll = args.includes('--all');
  const idList = args.filter((a) => a !== '--all')
    .join(',')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const data = JSON.parse(fs.readFileSync(SPECIES_FILE, 'utf8'));

  let targets = data.species;
  if (idList.length) {
    targets = data.species.filter((s) => idList.includes(s.id));
    const unknown = idList.filter((id) => !data.species.some((s) => s.id === id));
    if (unknown.length) {
      console.warn('Неизвестные id: ' + unknown.join(', '));
    }
  } else if (!forceAll) {
    targets = data.species.filter((s) => s.photo.status !== 'commons');
  }

  if (!fs.existsSync(OUT_DIR)) {
    fs.mkdirSync(OUT_DIR, { recursive: true });
  }

  console.log('Обрабатываю видов: ' + targets.length);
  let ok = 0;
  for (const species of targets) {
    try {
      if (await processSpecies(species)) ok++;
    } catch (error) {
      console.log('  ! ' + species.id + ' — ошибка: ' + error.message);
    }
    await sleep(1200);
  }

  data.meta.photosUpdatedAt = new Date().toISOString();
  fs.writeFileSync(SPECIES_FILE, JSON.stringify(data, null, 2));

  console.log('Готово: обновлено фотографий ' + ok + ' из ' + targets.length + '.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
