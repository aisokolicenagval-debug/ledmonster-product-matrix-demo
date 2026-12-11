import { BRANDS, COLUMNS, GROUPS, STATUS, OWNERS, PRODUCT_TYPES, PARTS, SPECS, calcOverview, readiness, percentLabel,
  formatDate, formatPrice, formatSpec, briefSpecs, currentAssignment, getRecord, isOverdue, seriesKey } from './data.js';
import { icons } from './icons.js';

export const $ = (selector, root = document) => root.querySelector(selector);
export const escape = value => String(value ?? '').replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
export const options = (values, selected) => values.map(option => {
  const [value, label] = Array.isArray(option) ? option : [option, option];
  return `<option value="${escape(value)}"${value === selected ? ' selected' : ''}>${escape(label)}</option>`;
}).join('');
export const statusOptions = selected => options(Object.entries(STATUS).map(([id, status]) => [id, status.label]), selected);
export const uniqueSorted = values => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ru'));

export function icon(name, classes = '') {
  const nodes = icons[name] || [];
  const paths = nodes.map(([node, attributes]) => `<${node} ${Object.entries(attributes).map(([key, value]) => `${key}="${value}"`).join(' ')} />`).join('');
  return `<svg class="icon ${classes}" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

export function hydrateIcons() {
  document.querySelectorAll('[data-icon]').forEach(node => { node.outerHTML = icon(node.dataset.icon); });
}

export function href(value) {
  if (!value) return '';
  try {
    const url = new URL(value, location.href);
    if (['http:', 'https:'].includes(url.protocol)) return escape(url.href);
  } catch { /* Leave unrecognized links inactive. */ }
  return '';
}

export function statusPill(statusId, interactiveAttributes = '', compact = false) {
  const status = STATUS[statusId];
  const label = compact && status.compactLabel ? status.compactLabel : status.label;
  const body = `${icon(status.icon)}<span>${label}</span>`;
  return interactiveAttributes
    ? `<button class="status status-${statusId}" type="button" ${interactiveAttributes}>${body}</button>`
    : `<span class="status status-${statusId}">${body}</span>`;
}

export function progress(percent, options = {}) {
  const label = percentLabel(percent);
  return `<span class="progress${percent === 100 ? ' complete' : ''}" title="${escape(options.title || label)}">
    <span class="progress-track" aria-hidden="true"><span style="width:${percent ?? 0}%"></span></span><b>${label}</b>
  </span>`;
}

export function renderOverview(database, products) {
  const data = calcOverview(database, products);
  const items = [
    ['package', 'Товарных позиций', data.products],
    ['layers', 'Серий', data.series],
    ['gauge', 'Общая готовность', percentLabel(data.readiness.percent), 'featured'],
    ['checkCircle', 'Полностью готово', data.complete, 'green'],
    ['clock', 'В работе', data.work, 'orange'],
    ['missing', 'Отсутствует', data.missing, 'red'],
    ['refresh', 'Требует обновления', data.update, 'purple'],
    ['overdue', 'Просрочено', data.overdue, 'red'],
    ['globe', 'На сайте', percentLabel(data.published)]
  ];
  $('#metrics').innerHTML = items.map(([name, label, value, tone = '']) => `<div class="metric ${tone}"${tone === 'featured' ?
    ` title="${data.readiness.ready} из ${data.readiness.total} применимых элементов готово"` : ''}>
    <span class="metric-label">${icon(name)}<span>${label}</span></span><strong>${value}</strong>
    ${tone === 'featured' ? `<span class="metric-track" aria-hidden="true"><span style="width:${data.readiness.percent ?? 0}%"></span></span>` : ''}
  </div>`).join('');
}

function sortProducts(database, products, sort) {
  if (!sort) return products;
  const score = product => readiness(database, [product]).percent ?? -1;
  return products.slice().sort((a, b) => (sort === 'asc' ? 1 : -1) * (score(a) - score(b)));
}

export const filterDefaults = { brand: '', category: '', series: '', name: '', readiness: '', owner: '', query: '', missing: false };
const readyOptions = [
  ['ready', 'Полностью готово'], ['partial', 'В подготовке'], ['none', 'Нет готовых элементов'], ['na', 'Нет применимых элементов']
];

export function filterProducts(database, filters) {
  const words = filters.query.trim().toLocaleLowerCase('ru').split(/\s+/);
  return database.products.filter(product => {
    const text = `${product.name} ${product.series} ${product.sku}`.toLocaleLowerCase('ru');
    if (!words.every(word => text.includes(word))) return false;
    if (['brand', 'category', 'series', 'name'].some(key => filters[key] && filters[key] !== product[key])) return false;
    if (filters.owner && filters.owner !== currentAssignment(database, product).record.owner) return false;
    if (filters.missing && !COLUMNS.some(column => column.material && column.id !== 'website' &&
      getRecord(database, product, column.id)?.status === 'missing')) return false;
    if (!filters.readiness) return true;
    const { total, ready } = readiness(database, [product]);
    const status = !total ? 'na' : ready === total ? 'ready' : ready ? 'partial' : 'none';
    return filters.readiness === status;
  });
}

export function renderFilters(database, filters) {
  const catalog = database.products.filter(product => !filters.brand || product.brand === filters.brand);
  const categorized = catalog.filter(product => !filters.category || product.category === filters.category);
  const series = categorized.filter(product => !filters.series || product.series === filters.series);
  const rows = [
    ['category', 'Категория', uniqueSorted(catalog.map(product => product.category))],
    ['series', 'Серия', uniqueSorted(categorized.map(product => product.series))],
    ['name', 'Наименование', uniqueSorted(series.map(product => product.name))],
    ['readiness', 'Готовность', readyOptions],
    ['owner', 'Ответственный', uniqueSorted([...OWNERS, ...catalog.map(product => currentAssignment(database, product).record.owner)])]
  ];
  const focused = document.activeElement?.dataset.filter;
  $('#filter-selects').innerHTML = rows.map(([id, label, values]) => {
    if (filters[id] && !values.some(value => (Array.isArray(value) ? value[0] : value) === filters[id])) values.push(filters[id]);
    const activeOption = values.find(value => (Array.isArray(value) ? value[0] : value) === filters[id]);
    const title = Array.isArray(activeOption) ? activeOption[1] : activeOption;
    return `<label class="toolbar-field"><span>${label}</span><select data-filter="${id}" class="${filters[id] ? 'is-filtered' : ''}"${title ? ` title="${escape(title)}"` : ''}>${options([['', 'Все'], ...values], filters[id])}</select></label>`;
  }).join('');
  if (focused) $(`[data-filter="${focused}"]`).focus({ preventScroll: true });
  const brands = [['', 'Все бренды'], ...BRANDS.map(brand => [brand, brand])];
  $('#brands').innerHTML = brands.map(([value, name]) =>
    `<button type="button" data-brand="${value}" aria-pressed="${filters.brand === value}">${value ? `<span class="brand-dot ${value === 'LEDMONSTER' ? 'lm' : 'cl'}"></span>` : ''}${name}</button>`).join('');
  $('#brand-select').innerHTML = options(brands, filters.brand);
}

export function productGroups(database, products, grouping, sort) {
  const sorted = sortProducts(database, products, sort);
  if (grouping === 'none') return [{ products: sorted }];
  const groups = new Map();
  for (const product of sorted) {
    const key = grouping === 'series' ? seriesKey(product.brand, product.series) : product.category;
    if (!groups.has(key)) groups.set(key, { key, name: product[grouping], products: [] });
    groups.get(key).products.push(product);
  }
  const groupList = [...groups.values()];
  if (!sort) return groupList;
  return groupList.sort((a, b) => (sort === 'asc' ? 1 : -1) *
    ((readiness(database, a.products).percent ?? -1) - (readiness(database, b.products).percent ?? -1)));
}

const compactCategories = new Map([
  ['Магнитные трековые системы 48 В', 'Трековые 48 В'],
  ['Трёхфазные трековые системы 220 В', 'Трековые 220 В'],
  ['Встраиваемые модульные светильники', 'Встраиваемые'],
  ['Уличные светильники', 'Уличные']
]);

function renderCell(database, product, column) {
  const { id } = column;
  if (column.material) {
    const record = getRecord(database, product, id);
    const label = `${column.label}, ${product.sku}, ${STATUS[record.status].label}`;
    return statusPill(record.status, `data-status="${id}" data-product="${escape(product.id)}" aria-label="${escape(label)}" aria-haspopup="dialog" aria-expanded="false" title="${escape(label)}"`, true) +
      (isOverdue(record) ? `<span class="overdue-mark" title="Просрочено · ${formatDate(record.due)}" aria-label="Просрочено"></span>` : '');
  }
  if (id === 'name') return `<button type="button" data-open="${escape(product.id)}" class="model">${escape(product.name)}</button>`;
  if (id === 'category') return escape(compactCategories.get(product.category) || product.category || '—');
  if (id === 'specs' || id === 'price') {
    const value = escape(id === 'specs' ? briefSpecs(product.specs) || '—' : formatPrice(product.price));
    return `<span title="${value}">${value}</span>`;
  }
  if (id === 'sku' && product.sourceNote) return `<span class="sku-note" title="${escape(product.sourceNote)}">${escape(product.sku)}</span>`;
  if (id === 'owner' || id === 'comment') {
    const { label, record } = currentAssignment(database, product);
    const data = `data-assignment="${escape(product.id)}"`;
    if (id === 'owner') {
      return `<button class="assignment-cell" ${data} title="${escape(label)}"><strong>${escape(record.owner || 'Назначить')}</strong><span>${escape(label)}</span></button>`;
    }
    return `<button class="assignment-cell assignment-note" ${data} title="${escape(record.comment || 'Добавить комментарий')}"
      ${record.comment ? '' : 'aria-label="Добавить комментарий"'}>${escape(record.comment || '—')}</button>`;
  }
  if (id === 'due') return formatDate(product.due);
  if (id === 'readiness') return progress(readiness(database, [product]).percent);
  return escape(product[id] || '—');
}

const selectionWidth = 28;

function columnLayouts(columns, lastPinned) {
  let left = selectionWidth;
  return columns.map((column, i) => {
    const classes = ['cell-' + column.id];
    if (column.material) classes.push('material-cell');
    if (column.group === 'identity') classes.push('identity-cell');
    const attributes = [];
    if (column.pinned) {
      classes.push('frozen');
      if (column === lastPinned) classes.push('frozen-edge');
      attributes.push(`style="--left:${left}px"`);
      left += column.width;
    }
    if (column.group !== columns[i - 1]?.group) classes.push('group-edge');
    attributes.push(`class="${classes.join(' ')}"`);
    return attributes.join(' ');
  });
}

export function renderTable(database, products, columns, ui) {
  const table = $('#matrix');
  const scroller = $('#table-scroll');
  const pinned = columns.filter(column => column.pinned);
  const layouts = columnLayouts(columns, pinned.at(-1));
  const visibleGroups = GROUPS.map(group => ({ ...group, size: columns.filter(column => column.group === group.id).length }))
    .filter(group => group.size || group.id === 'identity');
  const groupRows = productGroups(database, products, ui.grouping, ui.sort);
  const width = selectionWidth + columns.reduce((total, column) => total + column.width, 0);
  scroller.style.setProperty('--pin-width', (selectionWidth + pinned.reduce((total, column) => total + column.width, 0)) + 'px');
  table.style.width = width + 'px';
  const allChecked = products.length > 0 && products.every(product => ui.selected.has(product.id));
  const body = groupRows.map(group => {
    const collapsed = ui.collapsed.has(group.key);
    const counts = readiness(database, group.products);
    const groupHeader = group.key ? `<tr class="group-row"><td colspan="${columns.length + 1}">
      <div class="group-content"><button class="group-control" data-group="${escape(group.key)}" aria-expanded="${!collapsed}">
        ${icon(collapsed ? 'right' : 'chevron')}${icon('layers', 'group-icon')}<strong>${escape(group.name)}</strong>
        <span class="group-count" title="Товарных позиций">${group.products.length}</span></button>
        ${progress(counts.percent, { title: `${counts.ready} из ${counts.total} готово` })}</div></td></tr>` : '';
    if (collapsed) return groupHeader;
    return groupHeader + group.products.map(product => `<tr data-row="${escape(product.id)}"${ui.selected.has(product.id) ? ' class="selected-row"' : ''}>
      <td class="select-cell frozen" style="--left:0px"><input type="checkbox" data-select="${escape(product.id)}" aria-label="Выбрать ${escape(product.sku)}"${ui.selected.has(product.id) ? ' checked' : ''}></td>
      ${columns.map((column, i) => `<td ${layouts[i]}${column.group === 'identity' ? ` title="${escape(product[column.id])}"` : ''}>${renderCell(database, product, column)}</td>`).join('')}
    </tr>`).join('');
  }).join('');
  table.innerHTML = `<colgroup><col style="width:${selectionWidth}px">${columns.map(column => `<col style="width:${column.width}px">`).join('')}</colgroup>
    <thead><tr class="group-head">${visibleGroups.map(group => `<th scope="colgroup" class="header-group block-${group.id}" colspan="${group.size + (group.id === 'identity' ? 1 : 0)}" data-header="${group.id}">
      <span>${group.label}</span></th>`).join('')}</tr>
    <tr class="column-head"><th scope="col" class="select-cell frozen" style="--left:0px"><input type="checkbox" id="select-all" aria-label="Выбрать все товары по фильтрам"${allChecked ? ' checked' : ''}${products.length ? '' : ' disabled'}></th>
    ${columns.map((column, i) => `<th scope="col" ${layouts[i]}>${column.label}</th>`).join('')}</tr></thead><tbody>${body}</tbody>`;
  $('#select-all').indeterminate = !allChecked && products.some(product => ui.selected.has(product.id));
  table.toggleAttribute('hidden', !products.length);
  $('#empty').toggleAttribute('hidden', !!products.length);
  $('#result-count').textContent = `Показано ${products.length} из ${database.products.length}`;
  $('#table-links').innerHTML = visibleGroups.filter(group => !['specs', 'commerce'].includes(group.id)).map(group =>
    `<button data-jump="${group.id}" type="button">${group.short}</button>`).join('');
  $('#group-toggle').hidden = ui.grouping === 'none' || !groupRows.length || !products.length;
  $('#group-toggle-label').textContent = groupRows.every(group => ui.collapsed.has(group.key)) ? 'Развернуть группы' : 'Свернуть группы';
  return groupRows;
}

export function renderColumns(columns) {
  $('#column-choices').innerHTML = `<div class="panel-heading column-heading"><strong>Видимые колонки</strong><button class="text-button" data-action="all-columns">Показать все</button></div>
    <div class="column-list">${GROUPS.map(group => `<fieldset><legend>${group.label}</legend>${COLUMNS.filter(column => column.group === group.id).map(column =>
      `<label class="check-label"><input type="checkbox" data-column="${column.id}"${columns.includes(column) ? ' checked' : ''}>${column.label}</label>`).join('')}</fieldset>`).join('')}</div>`;
}

export function renderLegend() {
  $('#legend').innerHTML = Object.entries(STATUS).map(([id, status]) =>
    `<span><span class="legend-dot status-${id}"></span>${status.label}</span>`).join('');
}

export function renderStatusMenu(database, product, kind) {
  const record = getRecord(database, product, kind);
  const column = COLUMNS.find(col => col.id === kind);
  return `<div class="status-menu-heading"><strong>${column.label}</strong><span>${escape(product.name)}</span></div>
    <div class="status-menu-choices">${Object.entries(STATUS).map(([id, status]) => `<button data-pick="${id}" type="button"
    aria-pressed="${record.status === id}"><span class="legend-dot status-${id}"></span>${status.label}${record.status === id ? icon('check') : ''}</button>`).join('')}</div>
    ${record.parts ? `<div class="manual-preview"><strong>Состав руководства</strong>${PARTS.map((part, i) => `<span title="${STATUS[record.parts[i]].label}"><i class="legend-dot status-${record.parts[i]}"></i>${part}</span>`).join('')}</div>` : ''}
    <button class="status-more" data-material="${kind}" data-product="${escape(product.id)}">${icon('panel')} ${kind === 'manual' ? 'Редактировать руководство' : 'Сроки, файл и комментарий'}</button>`;
}

export const specsFor = category => SPECS.filter(field => category !== PRODUCT_TYPES.at(-1) || !field.optical);
export const specRows = specs => specs.filter(([, value]) => value && value !== '—').map(([label, value]) =>
  `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('');

export function allSpecs(product) {
  return SPECS.filter(field => specsFor(product.category).includes(field) || product.specs[field.key] != null)
    .map(field => [field.label, formatSpec(field, product.specs[field.key])]);
}
