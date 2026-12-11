import { storeKey, createDemo, formatPrice, formatDate, relatedProducts } from './data.js';
import { $, escape, href, specRows, allSpecs, statusPill, hydrateIcons } from './view.js';

let database;
try {
  database = JSON.parse(localStorage.getItem(storeKey));
} catch {
  database = null;
}
database ||= createDemo();
const query = new URLSearchParams(location.search);
const product = database.products.find(item => item.id === query.get('product'));
const fileId = query.get('file');
const record = fileId && Object.hasOwn(database.records, fileId) ? database.records[fileId] : null;
const preview = $('#preview');
hydrateIcons();

if (product) {
  const photo = href(product.image);
  preview.innerHTML = `<div class="drawer-kicker">${escape(product.brand)} · ${escape(product.series)} · ${escape(product.sku)}</div>
    <h1>${escape(product.name)}</h1>${photo ? `<img class="preview-photo" src="${photo}" alt="Иллюстрация товара" referrerpolicy="no-referrer">` : ''}
    <div class="product-price">${formatPrice(product.price)}</div>
    <h2>Технические характеристики</h2><dl class="facts">${specRows(allSpecs(product))}</dl>`;
} else if (record) {
  const linked = relatedProducts(database, record);
  preview.innerHTML = `<div class="drawer-kicker">Образец записи архива</div><h1>${escape(record.title)}</h1>
    <p class="muted">Демонстрационная запись для проверки связи между документом и товарами.</p>
    ${statusPill(record.status)}<dl class="facts">${specRows([
      ['Ответственный', record.owner], ['Последнее обновление', formatDate(record.updated)],
      ['Связанные товары', linked.map(item => item.sku).join(', ')]
    ])}</dl>`;
} else {
  preview.innerHTML = '<h1>Запись не найдена</h1><p class="muted">Вернитесь в товарную матрицу.</p>';
}
