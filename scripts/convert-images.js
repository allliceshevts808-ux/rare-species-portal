/*
 * Конвертация фотографий видов в WebP и подготовка двух размеров для srcset.
 *
 * Для каждого вида со статусом photo.status === 'commons' скрипт берёт исходный
 * raster-файл в images/species/, сохраняет две WebP-копии (400px и 800px по ширине,
 * без увеличения) и обновляет data/species.json: photo.file (800px), photo.fileSmall
 * (400px), photo.width/height. Исходные jpg/png/jpeg после конвертации удаляются.
 *
 * Запуск (нужен установленный sharp — npm install):
 *   node scripts/convert-images.js
 *
 * ВАЖНО: запускать после scripts/fetch-photos.js.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.resolve(__dirname, '..');
const SPECIES_FILE = path.join(ROOT, 'data', 'species.json');
const OUT_DIR = path.join(ROOT, 'images', 'species');

const SIZES = [
  { width: 400, suffix: '-400' },
  { width: 800, suffix: '' }
];

const SOURCE_EXTS = ['.jpg', '.jpeg', '.png', '.gif'];

function findSource(id) {
  for (const ext of SOURCE_EXTS) {
    const filePath = path.join(OUT_DIR, id + ext);
    if (fs.existsSync(filePath)) {
      return filePath;
    }
  }
  return null;
}

async function convertSpecies(species) {
  const id = species.id;
  const src = findSource(id);
  if (!src) {
    return false;
  }

  const meta = await sharp(src).metadata();
  for (const size of SIZES) {
    const outPath = path.join(OUT_DIR, id + size.suffix + '.webp');
    await sharp(src)
      .resize({ width: size.width, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(outPath);
  }

  species.photo.file = 'images/species/' + id + '.webp';
  species.photo.fileSmall = 'images/species/' + id + '-400.webp';
  species.photo.width = meta.width;
  species.photo.height = meta.height;
  fs.unlinkSync(src);
  return true;
}

async function main() {
  const data = JSON.parse(fs.readFileSync(SPECIES_FILE, 'utf8'));
  let converted = 0;

  for (const species of data.species) {
    if (!species.photo || species.photo.status !== 'commons') {
      continue;
    }
    try {
      if (await convertSpecies(species)) {
        converted++;
        console.log('  + ' + species.id + ' -> ' + species.id + '.webp');
      }
    } catch (error) {
      console.log('  ! ' + species.id + ' — ошибка: ' + error.message);
    }
  }

  data.meta.photosConvertedAt = new Date().toISOString();
  fs.writeFileSync(SPECIES_FILE, JSON.stringify(data, null, 2));
  console.log('Готово: сконвертировано в WebP ' + converted + ' фотографий.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
