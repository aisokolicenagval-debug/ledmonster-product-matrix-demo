import { COLUMNS, STATUS, createDemo, addChampionCatalog, storeKey, getRecord, assignRecord, ensureRecords, relatedProducts, setRecordStatus,
  partsStatus, dateOffset, formatDate, formatPrice, percentLabel, readiness, currentAssignment, assignmentStages, POSITION_STAGE } from './data.js';
import { $, escape, icon, hydrateIcons, filterDefaults, filterProducts, renderFilters, renderOverview, renderTable,
  renderColumns, renderLegend, renderStatusMenu, allSpecs } from './view.js';
import { productPanel, productForm, materialForm, archivePanel, archiveRows, bulkPanel, helpPanel,
  readProduct, readMaterial, updateSpecFields, assignmentPanel, assignmentFields } from './panels.js';

function readStorage(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

const prefKey = storeKey + '-view';
const saved = readStorage(storeKey);
const preferences = readStorage(prefKey) || {};
const database = saved?.products && saved?.records && saved?.catalogs ? saved : createDemo();
let repairedRecords = false;
for (const product of database.products) {
  if (ensureRecords(database, product)) repairedRecords = true;
}
const addedChampionCatalog = addChampionCatalog(database);
const allColumns = COLUMNS.map(column => column.id);
const storedColumns = Array.isArray(preferences.columns) ? allColumns.filter(id => preferences.columns.includes(id)) : [];
if (storedColumns.length && preferences.columnsVersion !== 2 && !storedColumns.includes('presentation')) storedColumns.push('presentation');
const filters = { ...filterDefaults };
const ui = {
  grouping: ['series', 'category', 'none'].includes(preferences.grouping) ? preferences.grouping : 'series',
  sort: ['asc', 'desc'].includes(preferences.sort) ? preferences.sort : '',
  columns: storedColumns.length ? storedColumns : allColumns,
  collapsed: new Set(),
  selected: new Set()
};
const tableScroll = $('#table-scroll');
const dialog = $('#dialog');
const drawer = $('#drawer');
const columnPanel = $('#columns-panel');
const filterPanel = $('#filters-panel');
const mobileTable = matchMedia('(max-width: 760px)');
let visible = [];
let groups = [];
let activePanel;
let panelHistory = [];
let menu;
let toastTimer;
let returnFocus;
let storageAvailable = true;

function notify(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 4200);
}

function persist(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    storageAvailable = false;
    $('.local-note').innerHTML = icon('info') + ' Сохранение в браузере недоступно';
  }
}

function persistPreferences() {
  persist(prefKey, { grouping: ui.grouping, sort: ui.sort, columns: ui.columns, columnsVersion: 2 });
}

function update(message) {
  persist(storeKey, database);
  render();
  notify(storageAvailable ? message : message + ' · Только до перезагрузки');
}

function columns() {
  return COLUMNS.filter(column => ui.columns.includes(column.id));
}

function tableColumns() {
  const visibleColumns = columns();
  if (!mobileTable.matches) return visibleColumns;
  const first = visibleColumns.filter(column => column.pinned);
  return [
    ...first.map(column => ({ ...column, width: column.mobileWidth ?? column.width, pinned: column.id === 'name' })),
    ...visibleColumns.filter(column => !column.pinned)
  ];
}

function renderSelection() {
  const toolbar = $('#selection');
  const count = ui.selected.size;
  toolbar.hidden = !count;
  if (!count) return;
  toolbar.innerHTML = `<strong>Выбрано: ${count}</strong>
    <button class="button small" data-action="bulk">${icon('edit')} Изменить статусы</button>
    <button class="text-button" data-action="clear-selection">Снять выделение</button>`;
}

function showScrollState() {
  $('[data-action="scroll-left"]').disabled = tableScroll.scrollLeft <= 1;
  $('[data-action="scroll-right"]').disabled = tableScroll.scrollLeft + tableScroll.clientWidth >= tableScroll.scrollWidth - 1;
  tableScroll.classList.toggle('scrolled', tableScroll.scrollLeft > 1);
}

function render({ refreshFilters = true, toTop = false } = {}) {
  const scrollTop = toTop ? 0 : tableScroll.scrollTop;
  const scrollLeft = tableScroll.scrollLeft;
  document.body.dataset.activeBrand = filters.brand;
  if (refreshFilters) renderFilters(database, filters);
  const activeFilters = Object.entries(filters).filter(([key, value]) => key !== 'brand' && key !== 'query' && value).length;
  const filterCount = $('#filter-count');
  filterCount.hidden = activeFilters === 0;
  filterCount.textContent = activeFilters;
  $('#filters-button').setAttribute('aria-label', activeFilters ? `Фильтры, активных условий: ${activeFilters}` : 'Фильтры');
  $('#reset').disabled = activeFilters === 0 && !filters.brand && !filters.query.trim();
  visible = filterProducts(database, filters);
  const visibleIDs = new Set(visible.map(product => product.id));
  ui.selected = new Set([...ui.selected].filter(id => visibleIDs.has(id)));
  renderOverview(database, visible);
  renderSelection();
  groups = renderTable(database, visible, tableColumns(), ui);
  tableScroll.scrollTo(scrollLeft, scrollTop);
  showScrollState();
}

function findProduct(id) {
  return database.products.find(product => product.id === id);
}

function changeFilter(key, value) {
  const restoreBrandFocus = key === 'brand' && document.activeElement?.hasAttribute('data-brand');
  filters[key] = value;
  if (key === 'brand') Object.assign(filters, { category: '', series: '', name: '' });
  if (key === 'category') Object.assign(filters, { series: '', name: '' });
  if (key === 'series') filters.name = '';
  ui.collapsed.clear();
  render({ refreshFilters: key !== 'query', toTop: true });
  if (restoreBrandFocus) $(`[data-brand="${CSS.escape(value)}"]`).focus({ preventScroll: true });
}

function clearFilters() {
  Object.assign(filters, filterDefaults);
  $('#query').value = '';
  $('#missing').checked = false;
  ui.collapsed.clear();
  render({ toTop: true });
}

function toggleToolbarPanel(panel, open) {
  panel.hidden = !open;
  const button = $(`[aria-controls="${panel.id}"]`);
  button.setAttribute('aria-expanded', String(open));
  return button;
}

function toggleFilters() {
  toggleToolbarPanel(filterPanel, filterPanel.hidden);
  if (!filterPanel.hidden) $('#filter-selects select').focus({ preventScroll: true });
}

function toggleColumns() {
  if (!columnPanel.hidden) return toggleToolbarPanel(columnPanel, false);
  renderColumns(columns());
  toggleToolbarPanel(columnPanel, true);
  $('#grouping').focus({ preventScroll: true });
}

function closeMenu(focus = false) {
  if (!menu) return;
  menu.anchor.setAttribute('aria-expanded', 'false');
  if (focus) menu.anchor.focus({ preventScroll: true });
  menu.node.remove();
  menu = null;
}

function openMenu(anchor) {
  const wasOpen = menu?.anchor === anchor;
  closeMenu();
  if (wasOpen) return;
  const product = findProduct(anchor.dataset.product);
  const kind = anchor.dataset.status;
  const node = document.createElement('div');
  node.className = 'status-menu';
  node.setAttribute('role', 'dialog');
  node.setAttribute('aria-label', 'Изменить статус материала');
  node.innerHTML = renderStatusMenu(database, product, kind);
  document.body.append(node);
  const rect = anchor.getBoundingClientRect();
  const top = rect.bottom + node.offsetHeight + 10 <= innerHeight ? rect.bottom + 5 :
    Math.max(8, rect.top - node.offsetHeight - 5);
  node.style.top = top + 'px';
  node.style.left = Math.max(8, Math.min(rect.left, innerWidth - node.offsetWidth - 8)) + 'px';
  menu = { node, anchor, product, kind };
  anchor.setAttribute('aria-expanded', 'true');
  $('[data-pick][aria-pressed="true"]', node)?.focus({ preventScroll: true });
}

function focusStatus(product, kind) {
  $(`[data-status="${kind}"][data-product="${CSS.escape(product.id)}"]`)?.focus({ preventScroll: true });
}

function applyQuickStatus(status) {
  const { product, kind } = menu;
  const record = getRecord(database, product, kind);
  if (record.status === status) return closeMenu(true);
  setRecordStatus(record, status);
  closeMenu();
  update('Статус обновлён' + sharedNotice(record));
  focusStatus(product, kind);
}

function sharedNotice(record) {
  const count = relatedProducts(database, record).length;
  return count > 1 ? ` · Связанных товаров: ${count}` : '';
}

function openPanel(panel, push = true) {
  if (!dialog.open) {
    returnFocus = document.activeElement;
    dialog.showModal();
  } else if (activePanel && push) {
    panelHistory.push(activePanel);
  }
  activePanel = panel;
  const product = findProduct(panel.productId);
  const record = panel.recordId ? database.records[panel.recordId] : panel.kind ? getRecord(database, product, panel.kind) : null;
  const content = {
    product: () => productPanel(database, product),
    edit: () => productForm(product, database, filters),
    add: () => productForm(null, database, filters),
    material: () => materialForm(database, record, product),
    assignment: () => assignmentPanel(database, product),
    archive: () => archivePanel(database),
    bulk: () => bulkPanel(ui.selected.size),
    help: helpPanel
  };
  drawer.innerHTML = content[panel.type]();
  const productEditor = $('#product-form');
  if (productEditor) updateSpecFields(productEditor);
  if (panel.type === 'bulk') updateBulkImpact();
  const initial = $('input:not([type="hidden"]):not([disabled]), select', drawer) || $('[data-action="close"]', drawer);
  if (initial) initial.focus({ preventScroll: true });
}

function goBack() {
  const previous = panelHistory.pop();
  if (previous) openPanel(previous, false);
  else dialog.close();
}

function materialFromPanel() {
  const product = findProduct(activePanel.productId);
  const record = activePanel.recordId ? database.records[activePanel.recordId] : getRecord(database, product, activePanel.kind);
  return { product, record };
}

function saveProduct(form) {
  const existing = findProduct(activePanel.productId);
  const product = readProduct(form, database, existing);
  if (!product) return;
  if (existing) database.products[database.products.indexOf(existing)] = product;
  else database.products.push(product);
  ensureRecords(database, product);
  update(existing ? 'Товар сохранён' : 'Товар добавлен');
  if (panelHistory.at(-1)?.type === 'product') panelHistory.pop();
  openPanel({ type: 'product', productId: product.id }, false);
}

function saveMaterial(form) {
  const { record } = materialFromPanel();
  const newRecord = readMaterial(form, record);
  if (!newRecord) return;
  const partsChanged = newRecord.parts?.some((part, i) => part !== record.parts[i]);
  if (partsChanged) {
    newRecord.status = partsStatus(newRecord.parts);
    if (newRecord.updated === record.updated) newRecord.updated = dateOffset();
  } else if (newRecord.status !== record.status) {
    const status = newRecord.status;
    newRecord.status = record.status;
    setRecordStatus(newRecord, status);
    if (form.elements.updated.value !== record.updated) newRecord.updated = form.elements.updated.value;
  }
  database.records[record.id] = newRecord;
  update('Материал сохранён' + sharedNotice(newRecord));
  goBack();
}

function saveAssignment(form) {
  const product = findProduct(activePanel.productId);
  const stage = assignmentStages(database, product).find(item => item.id === form.elements.stage.value);
  if (!stage) {
    openPanel(activePanel, false);
    return notify('Задача больше не открыта. Выберите другую.');
  }
  stage.record.owner = form.elements.owner.value;
  stage.record.comment = form.elements.comment.value.trim();
  product.activeMaterial = stage.id;
  update('Назначение сохранено' + (stage.id === POSITION_STAGE ? '' : sharedNotice(stage.record)));
  goBack();
}

function linkRecord() {
  const { product, record } = materialFromPanel();
  const replacement = database.records[$('#link-record').value];
  if (!replacement || replacement.kind !== record.kind) return;
  assignRecord(database, product, record.kind, replacement.id);
  update('Файл связан с товаром' + sharedNotice(replacement));
  goBack();
}

function bulkRecords(kind) {
  const records = new Map();
  for (const id of ui.selected) {
    const record = getRecord(database, findProduct(id), kind);
    records.set(record.id, record);
  }
  return [...records.values()];
}

function updateBulkImpact() {
  const form = $('#bulk-form');
  const records = bulkRecords(form.elements.kind.value);
  const affected = new Set(records.flatMap(record => relatedProducts(database, record).map(product => product.id)));
  $('#bulk-impact').textContent = `Записей к обновлению: ${records.length} · Товаров со связанными записями: ${affected.size}`;
}

function saveBulk(form) {
  const records = bulkRecords(form.elements.kind.value);
  for (const record of records) setRecordStatus(record, form.elements.status.value);
  ui.selected.clear();
  update(`Новый статус применён · Записей: ${records.length}`);
  dialog.close();
}

function toCsvCell(value) {
  let text = String(value ?? '');
  if (/^[\s]*[=+@-]|^[\t\r\n]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

function csvValue(product, column) {
  if (column.material) return STATUS[getRecord(database, product, column.id).status].label;
  if (column.id === 'specs') return allSpecs(product).filter(([, value]) => value !== '—').map(([label, value]) => label + ' ' + value).join(' · ');
  if (column.id === 'readiness') return percentLabel(readiness(database, [product]).percent);
  if (column.id === 'price') return product.price == null ? '' : formatPrice(product.price);
  if (column.id === 'due') return product.due ? formatDate(product.due) : '';
  if (['owner', 'comment'].includes(column.id)) return currentAssignment(database, product).record[column.id];
  return product[column.id];
}

function exportCsv() {
  if (!visible.length || !columns().length) return notify('Нет данных для выгрузки');
  const cols = columns();
  const rows = [['Бренд', ...cols.map(column => column.label)]];
  for (const product of groups.flatMap(group => group.products)) rows.push([product.brand, ...cols.map(column => csvValue(product, column))]);
  const csv = '\ufeff' + rows.map(row => row.map(toCsvCell).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'Товарная матрица — ' + dateOffset() + '.csv';
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  notify(`CSV выгружен · Товаров: ${visible.length}`);
}

function jumpTo(group) {
  if (group === 'identity') return tableScroll.scrollTo({ left: 0 });
  const header = $(`[data-header="${group}"]`);
  if (!header) return;
  const frozen = parseFloat(tableScroll.style.getPropertyValue('--pin-width'));
  tableScroll.scrollTo({ left: header.offsetLeft - frozen });
}

const actions = {
  reset: clearFilters,
  archive: () => openPanel({ type: 'archive' }),
  help: () => openPanel({ type: 'help' }),
  add: () => openPanel({ type: 'add' }),
  dashboard: () => {
    const dashboard = $('#dashboard');
    dashboard.hidden = !dashboard.hidden;
    $('#dashboard-button').setAttribute('aria-expanded', String(!dashboard.hidden));
    showScrollState();
  },
  filters: toggleFilters,
  columns: toggleColumns,
  'all-columns': () => {
    ui.columns = COLUMNS.map(column => column.id);
    persistPreferences();
    renderColumns(columns());
    render();
  },
  'toggle-groups': () => {
    ui.collapsed = groups.every(group => ui.collapsed.has(group.key)) ? new Set() : new Set(groups.map(group => group.key));
    render();
  },
  'clear-selection': () => {
    ui.selected.clear();
    render();
  },
  bulk: () => openPanel({ type: 'bulk' }),
  export: exportCsv,
  'scroll-left': () => tableScroll.scrollBy({ left: -420, behavior: 'smooth' }),
  'scroll-right': () => tableScroll.scrollBy({ left: 420, behavior: 'smooth' }),
  close: () => dialog.close(),
  back: goBack,
  'link-record': linkRecord
};

document.addEventListener('click', event => {
  const target = event.target.closest('button');
  if (menu && !event.target.closest('.status-menu, [data-status]')) closeMenu();
  for (const panel of [filterPanel, columnPanel]) {
    if (!panel.hidden && !panel.parentElement.contains(event.target)) toggleToolbarPanel(panel, false);
  }
  if (event.target === dialog) dialog.close();
  if (!target) return;
  const { action, brand, open, record, edit, material, product, group, status, pick, jump, assignment } = target.dataset;
  if (action) return actions[action]?.();
  if (brand != null) return changeFilter('brand', brand);
  if (open) return openPanel({ type: 'product', productId: open });
  if (record) return openPanel({ type: 'material', recordId: record });
  if (edit) return openPanel({ type: 'edit', productId: edit });
  if (assignment) return openPanel({ type: 'assignment', productId: assignment });
  if (material) {
    const anchor = menu?.anchor;
    closeMenu(!!anchor);
    return openPanel({ type: 'material', productId: product, kind: material });
  }
  if (status) return openMenu(target);
  if (pick) return applyQuickStatus(pick);
  if (jump) return jumpTo(jump);
  if (group) {
    if (ui.collapsed.has(group)) ui.collapsed.delete(group);
    else ui.collapsed.add(group);
    render();
    $(`[data-group="${CSS.escape(group)}"]`)?.focus({ preventScroll: true });
  }
});

document.addEventListener('input', event => {
  const field = event.target;
  if (field.id === 'query') changeFilter('query', field.value);
  if (field.id === 'archive-query') $('#archive-rows').innerHTML = archiveRows(database, field.value);
  if (field.validity?.customError) field.setCustomValidity('');
});

document.addEventListener('change', event => {
  const field = event.target;
  const { column, filter, select } = field.dataset;
  if (field.id === 'brand-select') return changeFilter('brand', field.value);
  if (filter) return changeFilter(filter, field.value);
  if (field.id === 'missing') return changeFilter('missing', field.checked);
  if (['sort', 'grouping'].includes(field.id)) {
    ui[field.id] = field.value;
    ui.collapsed.clear();
    persistPreferences();
    return render({ toTop: true });
  }
  if (column) {
    if (field.checked) ui.columns.push(column);
    else if (ui.columns.length > 1) ui.columns = ui.columns.filter(id => id !== column);
    else {
      field.checked = true;
      return notify('Оставьте хотя бы одну колонку');
    }
    persistPreferences();
    return render();
  }
  if (select || field.id === 'select-all') {
    const affected = select ? [select] : visible.map(product => product.id);
    for (const id of affected) {
      if (field.checked) ui.selected.add(id);
      else ui.selected.delete(id);
    }
    render({ refreshFilters: false });
    return (select ? $(`[data-select="${CSS.escape(select)}"]`) : $('#select-all'))?.focus({ preventScroll: true });
  }
  if (field.name === 'category' && field.form?.id === 'product-form') updateSpecFields(field.form);
  if (field.name === 'stage' && field.form?.id === 'assignment-form') {
    const product = findProduct(activePanel.productId);
    const stage = assignmentStages(database, product).find(item => item.id === field.value);
    if (stage) $('#assignment-fields').innerHTML = assignmentFields(database, stage);
  }
  if (field.form?.id === 'bulk-form') updateBulkImpact();
  if (field.id === 'link-record') $('[data-action="link-record"]').disabled = !field.value;
});

dialog.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  if (form.id === 'product-form') saveProduct(form);
  if (form.id === 'material-form') saveMaterial(form);
  if (form.id === 'assignment-form') saveAssignment(form);
  if (form.id === 'bulk-form') saveBulk(form);
});

dialog.addEventListener('close', () => {
  const original = returnFocus;
  const replacement = original?.dataset.status
    ? $(`[data-status="${original.dataset.status}"][data-product="${CSS.escape(original.dataset.product)}"]`)
    : original?.dataset.open ? $(`[data-open="${CSS.escape(original.dataset.open)}"]`)
    : original?.dataset.assignment ? $(`[data-assignment="${CSS.escape(original.dataset.assignment)}"]`) : null;
  (original?.isConnected ? original : replacement)?.focus({ preventScroll: true });
  panelHistory = [];
  activePanel = null;
});

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (menu) closeMenu(true);
  for (const panel of [filterPanel, columnPanel]) {
    if (!panel.hidden) {
      event.preventDefault();
      toggleToolbarPanel(panel, false).focus();
    }
  }
});
tableScroll.addEventListener('scroll', () => {
  closeMenu();
  showScrollState();
}, { passive: true });
window.addEventListener('resize', showScrollState);
mobileTable.addEventListener('change', () => render({ refreshFilters: false }));
window.addEventListener('storage', event => {
  if (event.key !== storeKey || !event.newValue) return;
  const databaseUpdate = readStorage(storeKey);
  if (!databaseUpdate?.products || !databaseUpdate?.records || !databaseUpdate?.catalogs) return;
  databaseUpdate.products.forEach(product => ensureRecords(databaseUpdate, product));
  addChampionCatalog(databaseUpdate);
  Object.assign(database, databaseUpdate);
  render();
});

hydrateIcons();
$('#grouping').value = ui.grouping;
$('#sort').value = ui.sort;
renderLegend();
render();
if (!saved || repairedRecords || addedChampionCatalog) persist(storeKey, database);
