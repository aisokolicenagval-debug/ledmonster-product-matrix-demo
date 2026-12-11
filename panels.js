import { BRANDS, PRODUCT_TYPES, OWNERS, PARTS, SPECS, MATERIALS, STATUS, getRecord, readiness, formatDate, formatPrice,
  seriesKey, relatedProducts, isOverdue, dateOffset, byColumn, currentAssignment, assignmentStages, POSITION_STAGE, isSeriesMaterial } from './data.js';
import { $, escape, icon, options, statusOptions, statusPill, progress, href, allSpecs, specRows } from './view.js';

export const productOwnerOptions = owner => options([['', 'Не назначен'], ...new Set([...OWNERS, ...(owner ? [owner] : [])])], owner);

export function field(label, input, full = false) {
  return `<label class="form-field${full ? ' full' : ''}"><span>${label}</span>${input}</label>`;
}
const valueAttr = value => `value="${escape(value)}"`;
const input = (name, value, attrs = '') => `<input name="${name}" ${valueAttr(value)} ${attrs}>`;
const textArea = (name, value) => `<textarea name="${name}" rows="3">${escape(value)}</textarea>`;
const dateInput = (name, value) => input(name, value, 'type="date"');
const formButtons = label => `<button class="button" type="button" data-action="back">Отмена</button><button class="button primary" type="submit">${icon('check')} ${label}</button>`;

export function panelContent({ title, kicker, body, footer = '', form = '' }) {
  const close = `<button class="square" type="button" data-action="close" aria-label="Закрыть">${icon('x')}</button>`;
  const header = `<div class="drawer-header"><div>
    ${kicker ? `<div class="drawer-kicker">${escape(kicker)}</div>` : ''}<h2 id="dialog-title">${escape(title)}</h2>
  </div>${close}</div>`;
  const content = `<div class="drawer-body">${body}</div>${footer ? `<div class="drawer-footer">${footer}</div>` : ''}`;
  return form ? `<form id="${form}" class="drawer-layout">${header}${content}</form>` : header + content;
}

export function link(value, label) {
  const url = href(value);
  return url ? `<a class="doc-link" href="${url}" target="_blank" rel="noopener noreferrer">${icon('link')}${label}</a>` : '';
}

export function productPanel(database, product) {
  const { brand, category, series, name, sku, price, due, id } = product;
  const score = readiness(database, [product]);
  const assignment = currentAssignment(database, product);
  const imageURL = href(product.image);
  const website = getRecord(database, product, 'website');
  const cover = `<div class="product-intro"><div class="thumbnail">${imageURL ?
    `<img src="${imageURL}" alt="Иллюстрация товара" referrerpolicy="no-referrer">` : icon('image')}</div>
    <div><span class="product-series">${escape(series)} · ${escape(category)}</span>
    <strong class="product-price">${formatPrice(price)}</strong>
    ${progress(score.percent, { title: `${score.ready} из ${score.total} готово` })}
    <small>${score.ready} из ${score.total} элементов готово</small></div></div>
    ${website?.url ? `<div>${link(website.url, product.demo ? 'Открыть демо-карточку сайта' : 'Открыть карточку на сайте')}</div>` : ''}`;
  const specsList = specRows(allSpecs(product));
  const materials = MATERIALS.map(column => {
    const record = getRecord(database, product, column.id);
    const detail = [record.owner, record.due ? 'до ' + formatDate(record.due) : ''].filter(Boolean).join(' · ');
    return `<li><div class="material-name"><button class="text-button" data-material="${column.id}" data-product="${escape(id)}">${escape(column.label)}</button>
      ${detail ? `<span${isOverdue(record) ? ' class="late-text"' : ''}>${escape(detail)}</span>` : ''}
      ${record.comment ? `<span>${escape(record.comment)}</span>` : ''}
      ${link(record.url, column.id === 'website' ? 'Карточка сайта' : 'Открыть файл')}</div>
      ${statusPill(record.status, `data-material="${column.id}" data-product="${escape(id)}" aria-label="${escape(column.label)} · ${STATUS[record.status].label}"`)}</li>`;
  }).join('');
  return panelContent({
    title: name, kicker: brand + ' / ' + sku,
    body: cover + (product.sourceNote ? `<p class="notice">${icon('info')}${escape(product.sourceNote)}</p>` : '') +
      `<section class="drawer-section"><div class="drawer-section-heading"><h3>Управление</h3>
      <button class="text-button" data-assignment="${escape(id)}">Изменить назначение</button></div><dl class="facts">${specRows([
      ['Текущая задача', assignment.label], ['Ответственный', assignment.record.owner || 'Не назначен'],
      ['Комментарий', assignment.record.comment], ['Плановый срок позиции', formatDate(due)]
    ])}</dl></section><section class="drawer-section"><h3>Технические характеристики</h3>
      ${specsList ? `<dl class="facts">${specsList}</dl>` : '<p class="muted">Характеристики пока не заполнены.</p>'}
    </section><section class="drawer-section"><h3>Материалы и публикация</h3><ul class="materials">${materials}</ul></section>`,
    footer: `<button class="button primary" data-edit="${escape(id)}">${icon('edit')} Редактировать товар</button>`
  });
}

export function productForm(product, database, defaults) {
  const current = product || { brand: defaults.brand || BRANDS[0], category: defaults.category || PRODUCT_TYPES[0], series: defaults.series, specs: {} };
  const existingSeries = [...new Set(database.products.map(item => item.series))].sort((a, b) => a.localeCompare(b, 'ru'));
  const categories = [...new Set([...PRODUCT_TYPES, ...database.products.map(item => item.category)])];
  const specs = SPECS.map(spec => {
    const label = spec.unit ? spec.label + ', ' + spec.unit : spec.label;
    const value = current.specs[spec.key];
    const attributes = spec.dimensions ? 'placeholder="78 × 100 × 35" inputmode="decimal"'
      : spec.unit || spec.numeric ? 'type="number" step="any" min="0"' : spec.key === 'ip' ? 'placeholder="IP20"' : '';
    return `<div class="spec-input" ${spec.optical ? 'data-optical' : ''}>${field(label,
      input('spec_' + spec.key, spec.dimensions ? value?.join(' × ') : value, attributes))}</div>`;
  }).join('');
  const basic = [
    field('Бренд', `<select name="brand">${options(BRANDS, current.brand)}</select>`),
    field('Товарная категория', `<select name="category">${options(categories, current.category)}</select>`),
    field('Серия', input('series', current.series, 'required maxlength="100" list="series-options"') +
      `<datalist id="series-options">${options(existingSeries, '')}</datalist>`),
    field('Артикул (SKU)', input('sku', current.sku, 'required maxlength="100"')),
    field('Наименование', input('name', current.name, 'required maxlength="180"'), true),
    field('Розничная стоимость, ₽', input('price', current.price, 'type="number" min="0" step="0.01"')),
    field('Плановый срок готовности', dateInput('due', current.due)),
    field('Ответственный за позицию в целом', `<select name="owner">${productOwnerOptions(current.owner)}</select>`, true),
    field('Ссылка на изображение', input('image', current.image, 'placeholder="https://…"'), true),
    field('Комментарий по позиции в целом', textArea('comment', current.comment), true)
  ].join('');
  return panelContent({ title: product ? 'Редактировать товар' : 'Добавить товар', kicker: product?.sku, form: 'product-form',
    body: `<div class="form-grid">${basic}</div>
      <section class="drawer-section"><h3>Технические характеристики</h3><div class="form-grid">${specs}</div></section>`,
    footer: formButtons(product ? 'Сохранить товар' : 'Добавить товар') });
}

export function assignmentFields(database, assignment) {
  const { id, record } = assignment;
  const linked = id === POSITION_STAGE ? [] : relatedProducts(database, record);
  return `${linked.length > 1 ? `<p class="notice">${icon('layers')} Общая задача. Назначение изменится в ${linked.length} связанных позициях.</p>` : ''}
    ${field('Ответственный сотрудник', `<select name="owner">${productOwnerOptions(record.owner)}</select>`)}
    ${field('Комментарий сотруднику', textArea('comment', record.comment))}`;
}

export function assignmentPanel(database, product) {
  const active = currentAssignment(database, product);
  const choices = assignmentStages(database, product).map(({ id, label, record }) => [
    id, id === POSITION_STAGE ? label : `${label} · ${STATUS[record.status].label}`
  ]);
  return panelContent({ title: 'Текущая задача и ответственный', kicker: product.name + ' / ' + product.sku,
    form: 'assignment-form',
    body: `<div class="assignment-fields">
      ${field('От какой задачи зависит позиция', `<select name="stage">${options(choices, active.id)}</select>`)}
      <div class="assignment-fields" id="assignment-fields">${assignmentFields(database, active)}</div>
    </div>`,
    footer: formButtons('Сохранить назначение') });
}

function relatedSummary(products) {
  const skus = products.slice(0, 5).map(product => product.sku);
  const extra = products.length - skus.length;
  return skus.join(', ') + (extra ? ' и ещё ' + extra : '');
}

export function materialForm(database, record, product) {
  const related = relatedProducts(database, record);
  const sharedBySeries = isSeriesMaterial(record.kind);
  const choices = Object.values(database.records).filter(item => item.kind === record.kind && item.id !== record.id && item.url);
  const partFields = record.parts ? `<section class="drawer-section"><h3>Состав руководства</h3>
    <p class="muted">Общий статус пересчитается при изменении статусов разделов.</p>
    <div class="manual-fields">${PARTS.map((part, i) => field(part, `<select name="part_${i}">${statusOptions(record.parts[i])}</select>`)).join('')}</div>
  </section>` : '';
  return panelContent({ title: byColumn(record.kind).label,
    kicker: product ? product.series + ' / ' + product.name : 'Файловый архив',
    form: 'material-form',
    body: `${related.length > 1 || sharedBySeries ?
      `<div class="notice">${icon('layers')}<div><strong>${sharedBySeries ? 'Общий материал серии' : 'Общая запись архива'}</strong>
      <span>${related.length ? escape(relatedSummary(related)) : 'Ожидает привязки к товару'}</span>
      ${sharedBySeries ? '<span>Материал используется во всех позициях этой серии.</span>' : '<span>Правки отразятся во всех связанных позициях.</span>'}</div></div>` : ''}
      <div class="form-grid">
        ${field('Статус', `<select name="status">${statusOptions(record.status)}</select>`)}
        ${field('Ответственный', `<select name="owner">${productOwnerOptions(record.owner)}</select>`)}
        ${field('Срок подготовки', dateInput('due', record.due))}
        ${field('Последнее обновление', dateInput('updated', record.updated))}
        ${field(record.kind === 'website' ? 'Ссылка на карточку товара' : 'Ссылка на файл', input('url', record.url, 'placeholder="https://…"'), true)}
        ${record.url ? `<div class="full">${link(record.url, 'Открыть ссылку')}</div>` : ''}
        ${field('Комментарий', textArea('comment', record.comment), true)}
      </div>
      ${partFields}
      ${product && record.kind !== 'website' && choices.length ? `<section class="drawer-section"><h3>Связать с записью архива</h3>
        ${field('Выберите существующий файл', `<select id="link-record">${options([['', 'Выбрать файл'], ...choices.map(item => [item.id, item.title])], '')}</select>`)}
        <button class="button small archive-link-button" type="button" data-action="link-record" disabled>${icon('archive')} Связать файл</button>
      </section>` : ''}`,
    footer: formButtons('Сохранить материал') });
}

export function bulkPanel(count) {
  return panelContent({ title: 'Изменить статусы', kicker: `Выбрано товаров · ${count}`, form: 'bulk-form',
    body: `<div class="form-grid">${field('Материал или публикация',
      `<select name="kind">${options(MATERIALS.map(column => [column.id, column.label]), MATERIALS[0].id)}</select>`, true)}
      ${field('Новый статус', `<select name="status">${statusOptions('ready')}</select>`, true)}</div>
      <p class="notice">${icon('layers')} Изменение общей записи отразится во всех связанных товарах. Перед сохранением будет показано число затронутых позиций.</p>
      <p class="muted" id="bulk-impact" aria-live="polite"></p>`,
    footer: formButtons('Применить статус') });
}

export function archiveRows(database, query = '') {
  const records = Object.values(database.records).filter(record => record.url && record.kind !== 'website' && byColumn(record.kind)?.material);
  const visible = records.filter(record => record.title.toLowerCase().includes(query.trim().toLowerCase()));
  if (!visible.length) return '<p class="muted">Файлы не найдены.</p>';
  return `<div class="archive-count">${visible.length} из ${records.length} записей</div><ul class="archive-rows">${visible.map(record => {
    const related = relatedProducts(database, record);
    return `<li>${icon('file')}<div><button class="text-button" data-record="${escape(record.id)}">${escape(record.title)}</button>
      <span>${related.length > 1 ? 'Общий файл · ' : ''}Связанные позиции: ${related.length ? escape(relatedSummary(related)) : '—'}</span></div>
      ${link(record.url, 'Файл')}</li>`;
  }).join('')}</ul>`;
}

export function archivePanel(database) {
  return panelContent({ title: 'Файловый архив', kicker: 'Инфопортал',
    body: `<p class="muted">Здесь показаны записи со ссылкой на файл. Одна запись может использоваться в нескольких позициях матрицы.</p>
    <label class="search archive-search">${icon('search')}<input type="search" id="archive-query" placeholder="Найти файл" aria-label="Найти файл"></label>
    <div id="archive-rows">${archiveRows(database)}</div>` });
}

export function helpPanel() {
  return panelContent({ title: 'Как считается готовность', kicker: 'Показатели матрицы',
    body: `<div class="help-content">
      <div class="notice">${icon('flask')} Артикулы, роли, статусы и сроки демонстрационные. У части товаров показаны условные характеристики и цены.</div>
      <h3>Общая готовность</h3><p>Доля элементов со статусом «Готово» среди применимых материалов и размещений на сайте. Статус «Не требуется» исключается. Если применимых элементов нет, показывается прочерк.</p>
      <h3>Серии, категории и бренды</h3><p>Суммируются готовые и применимые элементы выбранных позиций. Используйте фильтр бренда, серии или категории для расчёта по нужной части ассортимента.</p>
      <h3>Материалы и сроки</h3><p>Общая запись архива считается одной задачей. Просрочка определяется по срокам материалов и публикаций, кроме статусов «Готово» и «Не требуется».</p>
      <h3>Публикация</h3><p>Доля позиций, у которых размещение на сайте имеет статус «Готово».</p>
    </div>` });
}

export function validLinkField(field) {
  if (!field.value.trim() || href(field.value.trim()) && /^(https?:\/\/|\.\/|\/)/i.test(field.value.trim())) {
    field.setCustomValidity('');
    return true;
  }
  field.setCustomValidity('Введите ссылку HTTP или HTTPS либо локальный путь.');
  field.reportValidity();
  return false;
}

export function updateSpecFields(form) {
  form.querySelectorAll('[data-optical]').forEach(node => {
    const field = node.querySelector('input');
    const hidden = form.elements.category.value === 'Комплектующие' && !field.value;
    node.hidden = hidden;
    field.disabled = hidden;
  });
}

export function readProduct(form, database, product) {
  const data = new FormData(form);
  const clean = key => String(data.get(key) ?? '').trim();
  const sku = clean('sku');
  const skuField = form.elements.sku;
  skuField.setCustomValidity('');
  if (database.products.some(item => item.id !== product?.id && item.sku.toLowerCase() === sku.toLowerCase())) {
    skuField.setCustomValidity('Этот артикул уже используется.');
    skuField.reportValidity();
    return null;
  }
  for (const key of ['series', 'name', 'sku']) {
    if (clean(key)) continue;
    form.elements[key].setCustomValidity('Заполните поле.');
    form.elements[key].reportValidity();
    return null;
  }
  if (!validLinkField(form.elements.image)) return null;
  const specs = {};
  for (const spec of SPECS) {
    const value = clean('spec_' + spec.key);
    if (!value) continue;
    if (spec.dimensions) {
      const field = form.elements.spec_dimensions;
      const dimensions = value.split(/[×xх*]/i).map(part => part.trim());
      if (!dimensions.every(part => /^\d+(?:[.,]\d+)?$/.test(part))) {
        field.setCustomValidity('Введите размеры числами через знак ×.');
        field.reportValidity();
        return null;
      }
      specs[spec.key] = dimensions.map(part => Number(part.replace(',', '.')));
    } else {
      specs[spec.key] = spec.unit || spec.numeric ? Number(value) : value;
    }
  }
  const normalizedSeries = database.products.find(item => seriesKey(item.brand, item.series) === seriesKey(clean('brand'), clean('series')))?.series;
  return { ...product, id: product?.id || crypto.randomUUID(), materials: product?.materials || {}, brand: clean('brand'),
    category: clean('category'), series: normalizedSeries || clean('series'), name: clean('name'), sku, specs,
    price: clean('price') ? Number(clean('price')) : null, image: clean('image'), owner: clean('owner'), due: clean('due'), comment: clean('comment') };
}

export function readMaterial(form, record) {
  if (!validLinkField(form.elements.url)) return null;
  const data = new FormData(form);
  const clean = key => String(data.get(key) ?? '').trim();
  const value = { ...record, status: clean('status'), owner: clean('owner'), due: clean('due'),
    updated: clean('updated') || (record.status === clean('status') ? '' : dateOffset()), comment: clean('comment'), url: clean('url') };
  if (record.parts) value.parts = PARTS.map((_, i) => clean('part_' + i));
  return value;
}
