import { CHAMPION_CATALOG } from './champion-catalog.js';

export const BRANDS = ['LEDMONSTER', 'ChampionLED'];
export const PRODUCT_TYPES = ['Трековые', 'Встраиваемые', 'Линейные', 'Накладные', 'Комплектующие'];
export const OWNERS = ['Продукт-менеджер', 'Технический специалист', 'Дизайнер', 'Контент-менеджер', 'Менеджер публикации'];
export const STATUS = {
  missing: { label: 'Отсутствует', icon: 'missing' },
  work: { label: 'В работе', icon: 'clock' },
  review: { label: 'На согласовании', compactLabel: 'Согласование', icon: 'circle' },
  ready: { label: 'Готово', icon: 'check' },
  update: { label: 'Требует обновления', compactLabel: 'К обновлению', icon: 'refresh' },
  na: { label: 'Не требуется', icon: 'missing' }
};
export const PARTS = [
  'Полная техническая спецификация',
  'Комплектность изделия',
  'Инструкция по сборке',
  'Монтаж и подключение',
  'Правила эксплуатации',
  'Паспорт изделия',
  'Гарантийные обязательства'
];
export const SPECS = [
  { key: 'power', label: 'Мощность', unit: 'Вт' },
  { key: 'voltage', label: 'Напряжение', unit: 'В' },
  { key: 'lumen', label: 'Световой поток', unit: 'лм', optical: true },
  { key: 'cct', label: 'Цветовая температура', unit: 'К', optical: true },
  { key: 'cri', label: 'Индекс цветопередачи (CRI)', numeric: true, optical: true },
  { key: 'angle', label: 'Угол рассеивания', unit: '°', optical: true },
  { key: 'dimensions', label: 'Габариты', unit: 'мм', dimensions: true },
  { key: 'body', label: 'Материал корпуса' },
  { key: 'color', label: 'Цвет корпуса' },
  { key: 'mount', label: 'Способ монтажа' },
  { key: 'ip', label: 'Степень защиты (IP)' },
  { key: 'control', label: 'Тип управления' },
  { key: 'warranty', label: 'Гарантия', unit: 'мес' }
];
export const GROUPS = [
  { id: 'identity', label: 'Идентификация', short: 'Товары' },
  { id: 'specs', label: 'Технические данные', short: 'Характеристики' },
  { id: 'commerce', label: 'Коммерческие данные', short: 'Стоимость' },
  { id: 'engineering', label: 'Технические материалы', short: 'Тех. материалы' },
  { id: 'docs', label: 'Документация', short: 'Документация' },
  { id: 'marketing', label: 'Маркетинговые материалы', short: 'Маркетинг' },
  { id: 'publication', label: 'Публикация', short: 'Сайт' },
  { id: 'management', label: 'Управление', short: 'Управление' }
];
export const COLUMNS = [
  { id: 'category', label: 'Категория', width: 103, group: 'identity' },
  { id: 'series', label: 'Серия', width: 82, group: 'identity' },
  { id: 'name', label: 'Наименование', width: 224, mobileWidth: 188, group: 'identity', pinned: true },
  { id: 'sku', label: 'Артикул (SKU)', width: 88, group: 'identity', pinned: true },
  { id: 'specs', label: 'Основные характеристики', width: 152, group: 'specs' },
  { id: 'price', label: 'Розничная стоимость', width: 110, group: 'commerce' },
  { id: 'drawing', label: 'Габаритный чертёж', width: 114, group: 'engineering', material: true },
  { id: 'model3d', label: '3D-модель', width: 112, group: 'engineering', material: true },
  { id: 'ies', label: 'IES-файл', width: 112, group: 'engineering', material: true },
  { id: 'manual', label: 'Руководство по эксплуатации', width: 134, group: 'docs', material: true },
  { id: 'photos', label: 'Предметные фото и рендеры', width: 126, group: 'marketing', material: true },
  { id: 'productCard', label: 'Карточка товара', width: 118, group: 'marketing', material: true },
  { id: 'interiors', label: 'Интерьерные визуализации', width: 128, group: 'marketing', material: true },
  { id: 'presentation', label: 'Презентация', width: 115, group: 'marketing', material: true },
  { id: 'catalog', label: 'Каталог серии', width: 114, group: 'marketing', material: true },
  { id: 'website', label: 'Размещение на сайте', width: 120, group: 'publication', material: true },
  { id: 'owner', label: 'Ответственный сотрудник', width: 167, group: 'management' },
  { id: 'comment', label: 'Комментарий', width: 208, group: 'management' },
  { id: 'due', label: 'Плановый срок готовности', width: 117, group: 'management' },
  { id: 'readiness', label: 'Общая готовность', width: 119, group: 'management' }
];
export const MATERIALS = COLUMNS.filter(column => column.material);
export const byColumn = id => COLUMNS.find(column => column.id === id);
export const seriesKey = (brand, series) => JSON.stringify([brand.toLowerCase(), series.trim().toLowerCase()]);
export const storeKey = 'ledmonster-product-matrix-v1';
export const POSITION_STAGE = 'position';
const seriesBuckets = { catalog: 'catalogs', presentation: 'presentations' };

export function isSeriesMaterial(kind) {
  return Object.hasOwn(seriesBuckets, kind);
}

const numberFormat = new Intl.NumberFormat('ru-RU', { useGrouping: 'min2' });
const priceFormat = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 2 });
const productSeries = [
  ['LEDMONSTER', 'MARK', 'Трековые', 'MK', 'spot', ['Спот Mini', 'Спот Focus', 'Спот Zoom', 'Спот Wide']],
  ['LEDMONSTER', 'EVA', 'Накладные', 'EV', 'recessed', ['Круг Mini', 'Круг L', 'Круг Duo']],
  ['LEDMONSTER', 'NS PRO', 'Линейные', 'NS', 'linear', ['Линия 600', 'Линия 900', 'Линия 1200']],
  ['ChampionLED', 'Победа Про', 'Трековые', 'PP', 'spot', ['Модуль Mini', 'Модуль Duo', 'Модуль Wide', 'Модуль Line']],
  ['ChampionLED', 'Победа Эко', 'Трековые', 'PE', 'spot', ['Модуль S', 'Модуль M', 'Модуль L']],
  ['ChampionLED', 'Олимпика', 'Встраиваемые', 'OL', 'recessed', ['Светильник S', 'Светильник M', 'Светильник L']],
  ['ChampionLED', 'Евротрек', 'Комплектующие', 'ET', 'track', ['Шинопровод S', 'Шинопровод M', 'Шинопровод L']],
  ['ChampionLED', 'Марафон', 'Линейные', 'MF', 'linear', ['Линия S', 'Линия M', 'Линия L']],
  ['ChampionLED', 'Легенда', 'Накладные', 'LG', 'recessed', ['Светильник Mini', 'Светильник Duo', 'Светильник Wide']]
];
const comments = [
  'Уточнить дату передачи чертежей.', 'Проверить комплект файлов серии.',
  'Сверить версию карточки с каталогом.', '', 'Ожидаем согласование макета.', ''
];

export function dateOffset(days = 0) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const two = value => String(value).padStart(2, '0');
  return [date.getFullYear(), two(date.getMonth() + 1), two(date.getDate())].join('-');
}

export function formatDate(value) {
  return value ? value.split('-').reverse().join('.') : '—';
}

export function formatPrice(value) {
  return value == null ? '—' : priceFormat.format(value);
}

export function formatSpec(field, value) {
  if (value == null || value === '' || (Array.isArray(value) && !value.length)) return '—';
  const display = Array.isArray(value) ? value.map(n => numberFormat.format(n)).join(' × ')
    : typeof value === 'number' ? numberFormat.format(value) : value;
  if (field.unit === '°') return display + '°';
  return field.unit ? display + '\u00a0' + field.unit : display;
}

export function briefSpecs(specs) {
  return ['power', 'voltage', 'cct', 'ip'].filter(key => specs[key] != null && specs[key] !== '')
    .slice(0, 3).map(key => formatSpec(SPECS.find(field => field.key === key), specs[key])).join(' · ');
}

export function addRecord(database, kind, title, values = {}, id = crypto.randomUUID()) {
  const record = { id, kind, title, status: 'missing', owner: '', due: '', updated: '', comment: '', url: '', ...values };
  if (kind === 'manual' && !record.parts) record.parts = PARTS.map(() => 'missing');
  database.records[id] = record;
  return id;
}

function exampleRecord(database, id, kind, title, status, i) {
  const values = {
    status,
    owner: OWNERS[i % OWNERS.length],
    due: status === 'na' ? '' : dateOffset(i % 23 - 5),
    updated: status === 'missing' || status === 'na' ? '' : dateOffset(-2 - i % 23),
    comment: status === 'update' ? 'Проверить актуальную версию.' : '',
    url: ['ready', 'review', 'update'].includes(status) && kind !== 'website' ? './preview.html?file=' + id : '',
    demo: true
  };
  if (kind === 'manual') {
    values.parts = PARTS.map((_, part) => part === 2 && i % 3 === 0 ? 'na'
      : part % 3 === 0 && !['ready', 'na', 'missing'].includes(status) ? 'ready' : status);
  }
  return addRecord(database, kind, title, values, id);
}

function demoStatus(productIndex, materialIndex, kind, category) {
  if (category === 'Комплектующие' && ['ies', 'interiors'].includes(kind)) return 'na';
  if (productIndex % 11 === 0) return 'ready';
  if (kind === 'website') return ['ready', 'ready', 'work', 'missing', 'ready', 'review'][productIndex % 6];
  if (kind === 'drawing') return ['ready', 'review', 'missing', 'ready', 'ready', 'work', 'update'][productIndex % 7];
  if (kind === 'model3d') return ['ready', 'work', 'ready', 'missing', 'update', 'ready'][productIndex % 6];
  const variants = ['ready', 'review', 'ready', 'work', 'ready', 'ready', 'update', 'missing', 'ready', 'work', 'ready'];
  return variants[(productIndex * 3 + materialIndex * 4) % variants.length];
}

function demoSpecs(category, index, variant) {
  if (category === 'Комплектующие') {
    return { voltage: 230, dimensions: [1000 * (variant + 1), 35, 18], body: 'Алюминий', color: 'Чёрный',
      mount: 'Накладной', ip: 'IP20', control: 'On/Off', warranty: 24 };
  }
  return {
    power: [8, 12, 18, 24][variant], voltage: category === 'Трековые' ? 48 : 230,
    lumen: [640, 960, 1450, 2100][variant], cct: [3000, 4000, 3000, 2700][variant],
    cri: index % 4 === 3 ? 80 : 90, angle: [24, 36, 60, 90][variant],
    dimensions: category === 'Линейные' ? [600 + variant * 300, 32, 45] : [45 + variant * 12, 76 + variant * 10],
    body: 'Алюминий', color: variant % 2 ? 'Белый' : 'Чёрный',
    mount: { Трековые: 'На шинопровод', Встраиваемые: 'Встраиваемый', Накладные: 'Накладной', Линейные: 'Подвесной' }[category],
    ip: 'IP20', control: variant === 3 ? 'DALI' : 'On/Off', warranty: 24
  };
}

function addExampleMaterials(database, product, index, category = product.category) {
  for (const [materialIndex, column] of MATERIALS.entries()) {
    if (isSeriesMaterial(column.id)) continue;
    const status = demoStatus(index, materialIndex, column.id, category);
    const id = product.id + '-' + column.id;
    product.materials[column.id] = exampleRecord(database, id, column.id,
      column.label + ' · ' + product.series + ' / ' + product.name, status, index + materialIndex);
    if (column.id === 'website' && status === 'ready') database.records[id].url = './preview.html?product=' + product.id;
  }
}

export function addChampionCatalog(database) {
  if (database.championCatalogLoaded) return false;
  const brand = 'ChampionLED';
  const skus = new Set(database.products.map(product => product.sku.toLowerCase()));
  const ids = new Set(database.products.map(product => product.id));
  const imported = [];
  const accessories = /^(шинопровод|угол|подвес|скоба|подключение|соединитель|заглушка|усилитель|блок питания|контроллер|плата|линза|антибликовая сетка|накладка|драйвер|штатив)(?=[\s,]|$)/iu;

  for (const [groupIndex, { category, series, items }] of CHAMPION_CATALOG.entries()) {
    const [firstSku] = items[0];
    for (const [sku, name, sourceNote] of items) {
      const id = 'champion-' + sku;
      if (skus.has(sku.toLowerCase()) || ids.has(id)) continue;
      const index = imported.length;
      const owner = OWNERS[index % OWNERS.length];
      const product = {
        id, brand, category, series, name, sku, specs: {}, price: null, owner, due: dateOffset(index % 18 - 2),
        comment: '', materials: {}, demo: true
      };
      if (sourceNote) product.sourceNote = sourceNote;

      for (const kind of ['catalog', 'presentation']) {
        if (getRecord(database, product, kind)) continue;
        const status = (kind === 'catalog' ? ['ready', 'review', 'ready', 'work', 'missing']
          : ['work', 'ready', 'review', 'update', 'work'])[groupIndex];
        const title = byColumn(kind).label + ' · ' + series;
        const record = exampleRecord(database, 'champion-' + firstSku + '-' + kind, kind, title, status, groupIndex);
        assignRecord(database, product, kind, record);
      }

      addExampleMaterials(database, product, index, accessories.test(name) ? 'Комплектующие' : category);
      imported.push(product);
      skus.add(sku.toLowerCase());
      ids.add(id);
    }
  }

  const firstChampion = database.products.findIndex(product => product.brand === brand);
  database.products.splice(firstChampion < 0 ? database.products.length : firstChampion, 0, ...imported);
  database.championCatalogLoaded = true;
  return true;
}

export function createDemo() {
  const database = { products: [], records: {}, catalogs: {}, presentations: {} };
  productSeries.forEach(([brand, series, category, code, photo, names], seriesIndex) => {
    const key = seriesKey(brand, series);
    const catalogStatus = ['ready', 'work', 'ready', 'ready', 'update', 'ready', 'review', 'missing', 'na'][seriesIndex];
    const presentationStatus = ['ready', 'review', 'work', 'ready', 'missing', 'ready', 'na', 'update', 'work'][seriesIndex];
    database.catalogs[key] = exampleRecord(database, code + '-catalog', 'catalog', 'Каталог серии «' + series + '»', catalogStatus, seriesIndex);
    database.presentations[key] = exampleRecord(database, code + '-presentation', 'presentation', 'Презентация серии «' + series + '»', presentationStatus, seriesIndex + 5);
    names.forEach((name, variant) => {
      const index = database.products.length;
      const sku = 'DEMO-' + code + '-' + String(variant + 1).padStart(2, '0');
      const product = {
        id: sku, brand, category, series, name, sku, image: './assets/' + photo + '.webp', specs: demoSpecs(category, index, variant),
        price: 2500 + index * 190 + variant * 1400, owner: OWNERS[index % OWNERS.length], due: dateOffset(index % 18 - 2),
        comment: comments[index % comments.length], materials: {}, demo: true
      };
      addExampleMaterials(database, product, index);
      database.products.push(product);
    });
  });
  addChampionCatalog(database);
  return database;
}

export function getRecord(database, product, kind) {
  const id = isSeriesMaterial(kind) ? database[seriesBuckets[kind]]?.[seriesKey(product.brand, product.series)] : product.materials[kind];
  return database.records[id];
}

export function assignRecord(database, product, kind, id) {
  if (isSeriesMaterial(kind)) {
    const bucket = database[seriesBuckets[kind]] ||= {};
    bucket[seriesKey(product.brand, product.series)] = id;
  } else product.materials[kind] = id;
}

export function relatedProducts(database, record) {
  return database.products.filter(product => getRecord(database, product, record.kind)?.id === record.id);
}

export function ensureRecords(database, product) {
  let added = false;
  for (const { id, label } of MATERIALS) {
    if (getRecord(database, product, id)) continue;
    const suffix = isSeriesMaterial(id) ? product.series : product.name;
    const status = product.category === 'Комплектующие' && ['ies', 'interiors'].includes(id) ? 'na' : 'missing';
    assignRecord(database, product, id, addRecord(database, id, label + ' · ' + suffix, { status, owner: product.owner }));
    added = true;
  }
  return added;
}

export function assignmentStages(database, product) {
  const stages = MATERIALS.map(({ id, label }) => ({ id, label, record: getRecord(database, product, id) }))
    .filter(({ record }) => record && !['ready', 'na'].includes(record.status));
  const position = { id: POSITION_STAGE, label: 'По позиции в целом', record: product };
  return [...stages, position];
}

export function currentAssignment(database, product) {
  const stages = assignmentStages(database, product);
  return stages.find(stage => stage.id === product.activeMaterial)
    || stages.find(stage => ['work', 'review', 'update'].includes(stage.record.status))
    || stages[0];
}

export function readiness(database, products) {
  let total = 0;
  let ready = 0;
  for (const product of products) {
    for (const { id } of MATERIALS) {
      const record = getRecord(database, product, id);
      if (record?.status === 'na') continue;
      total += 1;
      if (record?.status === 'ready') ready += 1;
    }
  }
  const percent = total ? (ready === total ? 100 : Math.min(99, Math.round(100 * ready / total))) : null;
  return { total, ready, percent };
}

export function percentLabel(percent) {
  return percent == null ? '—' : percent + '\u00a0%';
}

export function isOverdue(record, today = dateOffset()) {
  return record?.due && record.due < today && !['ready', 'na'].includes(record.status);
}

export function calcOverview(database, products) {
  const materials = new Map();
  let complete = 0;
  let published = 0;
  for (const product of products) {
    if (readiness(database, [product]).percent === 100) complete += 1;
    if (getRecord(database, product, 'website')?.status === 'ready') published += 1;
    for (const { id } of MATERIALS) {
      const record = getRecord(database, product, id);
      if (record) materials.set(record.id, record);
    }
  }
  const counts = { work: 0, missing: 0, update: 0, overdue: 0 };
  for (const record of materials.values()) {
    if (isOverdue(record)) counts.overdue += 1;
    if (record.kind !== 'website' && Object.hasOwn(counts, record.status)) counts[record.status] += 1;
  }
  return { ...counts, products: products.length, series: new Set(products.map(product => seriesKey(product.brand, product.series))).size,
    readiness: readiness(database, products), complete, published: products.length ? Math.round(100 * published / products.length) : null };
}

export function partsStatus(parts) {
  const applicable = parts.filter(status => status !== 'na');
  if (!applicable.length) return 'na';
  if (applicable.every(status => status === 'ready')) return 'ready';
  if (applicable.every(status => status === 'missing')) return 'missing';
  if (applicable.includes('work') || applicable.includes('missing')) return 'work';
  if (applicable.includes('update')) return 'update';
  return 'review';
}

export function setRecordStatus(record, status) {
  if (record.status === status) return;
  if (record.parts) {
    const applicable = record.parts.some(part => part !== 'na');
    record.parts = record.parts.map(part => part === 'na' && applicable ? 'na' : status);
  }
  record.status = status;
  record.updated = dateOffset();
  if (record.kind === 'website' && record.demo && status === 'ready' && !record.url) {
    record.url = './preview.html?product=' + record.id.replace(/-website$/, '');
  }
}
