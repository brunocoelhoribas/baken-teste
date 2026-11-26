const test = require('node:test');
const assert = require('node:assert/strict');

const { PARTNERS_DATA } = require('../js/parceiros-data.js');
const {
  DEFAULT_PAGE_SIZE,
  validatePartnersDataset,
  getCategoryCounts,
  filterPartners,
  sortPartners,
  paginatePartners,
  buildPartnerCardMarkup,
  createPartnersController,
} = require('../js/parceiros.js');

function makeMockSuppliers(count = 21) {
  const named = [
    { id: 'instal-show', name: 'Instal Show', category: 'instalacoes', categoryLabel: 'Engenharia e Instalações', logo: '/img/parceiros/instal-show.png', logoSurface: 'dark' },
    { id: 'tigre', name: 'Tigre', category: 'instalacoes', categoryLabel: 'Hidráulica e Saneamento', logo: '/img/parceiros/tigre.png' },
    { id: 'amanco', name: 'Amanco Wavin', category: 'instalacoes', categoryLabel: 'Hidráulica e Saneamento', logo: '/img/parceiros/amanco.png' },
    { id: 'tramontina', name: 'Tramontina', category: 'instalacoes', categoryLabel: 'Elétrica e Automação', logo: '/img/parceiros/tramontina.png' },
  ];

  const list = named.slice(0, count);
  for (let i = list.length + 1; i <= count; i += 1) {
    const padded = String(i).padStart(2, '0');
    list.push({
      id: `fornecedor-${padded}`,
      name: `Fornecedor ${padded}`,
      category: 'instalacoes',
      categoryLabel: 'Engenharia e Instalações',
      logo: `/img/parceiros/fornecedor-${padded}.png`,
    });
  }
  return list;
}

function createMockElement(initialAttrs = {}) {
  const listeners = new Map();
  const attrs = { ...initialAttrs };
  const classes = new Set();
  const element = {
    innerHTML: '',
    textContent: '',
    value: '',
    checked: false,
    hidden: false,
    disabled: false,
    dataset: {},
    style: {},
    focused: false,
    scrolled: false,
    classList: {
      add: (...names) => names.forEach((n) => classes.add(n)),
      remove: (...names) => names.forEach((n) => classes.delete(n)),
      toggle: (name, force) => {
        if (force === undefined) {
          if (classes.has(name)) classes.delete(name);
          else classes.add(name);
        } else if (force) {
          classes.add(name);
        } else {
          classes.delete(name);
        }
      },
      contains: (name) => classes.has(name),
    },
    setAttribute: (k, v) => {
      attrs[k] = String(v);
    },
    getAttribute: (k) => (k in attrs ? attrs[k] : null),
    addEventListener: (type, fn) => {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    dispatchEvent: (event) => {
      const handlers = listeners.get(event.type) || [];
      for (const fn of handlers) fn(event);
    },
    contains: (other) => other === element,
    focus: () => {
      element.focused = true;
    },
    scrollIntoView: () => {
      element.scrolled = true;
    },
    querySelectorAll: () => [],
    querySelector: () => null,
  };
  return element;
}

function createHarness(options = {}) {
  const sortToggleBtn = createMockElement({ 'aria-expanded': 'false' });
  const sortLabelEl = createMockElement();
  sortToggleBtn.querySelector = () => sortLabelEl;
  sortToggleBtn._labelEl = sortLabelEl;

  const sortMenuEl = createMockElement();
  sortMenuEl.hidden = true;

  const sortOptionBtns = ['default', 'asc', 'desc'].map((dir) => {
    const btn = createMockElement({ 'data-sort': dir, 'aria-pressed': dir === 'default' ? 'true' : 'false' });
    btn.dataset.sort = dir;
    return btn;
  });

  const toolbarEl = createMockElement();
  const gridEl = createMockElement();
  const paginationEl = createMockElement();
  const pagePrevBtn = createMockElement();
  const pageNextBtn = createMockElement();
  const pageNumbersEl = createMockElement();
  const statusTextEl = createMockElement();
  const loadingEl = createMockElement();
  const emptyEl = createMockElement();
  const errorEl = createMockElement();
  const resetBtn = createMockElement();
  const retryBtn = createMockElement();
  const docTarget = createMockElement();

  const elements = {
    toolbarEl,
    gridEl,
    sortToggleBtn,
    sortMenuEl,
    sortOptionBtns,
    paginationEl,
    pagePrevBtn,
    pageNextBtn,
    pageNumbersEl,
    statusTextEl,
    loadingEl,
    emptyEl,
    errorEl,
    resetBtn,
    retryBtn,
    documentTarget: docTarget,
  };

  const controller = createPartnersController(elements, {
    loadPartners: options.loadPartners || (() => PARTNERS_DATA),
    pageSize: options.pageSize || DEFAULT_PAGE_SIZE,
    deferInit: options.deferInit || false,
  });

  return { controller, elements };
}

test('DEFAULT_PAGE_SIZE é 9 (grade 3x3) e paginatePartners fatia páginas corretamente', () => {
  assert.equal(DEFAULT_PAGE_SIZE, 9);

  assert.deepEqual(paginatePartners([], 1, 9), {
    items: [],
    currentPage: 1,
    totalPages: 0,
    startIndex: 0,
    endIndex: 0,
  });

  const one = paginatePartners(makeMockSuppliers(1), 1, 9);
  assert.equal(one.totalPages, 1);
  assert.equal(one.items.length, 1);

  const suppliers = makeMockSuppliers(21);
  const p1 = paginatePartners(suppliers, 1, 9);
  const p2 = paginatePartners(suppliers, 2, 9);
  const p3 = paginatePartners(suppliers, 3, 9);
  const clampedHigh = paginatePartners(suppliers, 99, 9);
  const clampedLow = paginatePartners(suppliers, 0, 9);

  assert.equal(p1.totalPages, 3);
  assert.equal(p1.items.length, 9);
  assert.equal(p1.items[0].id, 'instal-show');
  assert.equal(p2.items.length, 9);
  assert.equal(p2.items[0].id, 'fornecedor-10');
  assert.equal(p3.items.length, 3);
  assert.equal(p3.items[2].id, 'fornecedor-21');
  assert.equal(clampedHigh.currentPage, 3);
  assert.equal(clampedLow.currentPage, 1);
});

test('getCategoryCounts, filterPartners e sortPartners preservam ordem e ordenação A-Z / Z-A', () => {
  const suppliers = makeMockSuppliers(5);
  const counts = getCategoryCounts(suppliers);
  assert.equal(counts.all, 5);
  assert.equal(counts.instalacoes, 5);

  assert.equal(filterPartners(suppliers, { categories: [] }).length, 5);
  assert.equal(filterPartners(suppliers, { categories: ['instalacoes'] }).length, 5);
  assert.equal(filterPartners(suppliers, { categories: ['inexistente'] }).length, 0);

  const def = sortPartners(suppliers, 'default');
  const asc = sortPartners(suppliers, 'asc');
  const desc = sortPartners(suppliers, 'desc');

  assert.equal(def[0].id, 'instal-show');
  assert.equal(asc[0].id, 'amanco');
  assert.equal(desc[0].id, 'tramontina');
});

test('buildPartnerCardMarkup renderiza article focado na logo sem ficha técnica e capa stagger nos 6 primeiros itens', () => {
  const suppliers = makeMockSuppliers(4);
  const darkPartner = suppliers[0];
  const lightPartner = suppliers[1];

  const darkCard = buildPartnerCardMarkup(darkPartner, 2);
  const lightCard = buildPartnerCardMarkup(lightPartner, 0);
  const lateCard = buildPartnerCardMarkup(lightPartner, 8);
  assert.match(darkCard, /^<article\s+class="partner-card-tile"/);
  assert.match(darkCard, /partner-card-tile__logo-wrap--dark/);
  assert.match(darkCard, /--card-index:\s*2/);
  assert.match(lateCard, /--card-index:\s*5/);
  assert.match(darkCard, /partner-card-tile__cat/);
  assert.equal(darkCard.includes('<button'), false);
  assert.equal(darkCard.includes('Ver ficha'), false);
  assert.equal(darkCard.includes('partner-modal'), false);
  assert.equal(lightCard.includes('partner-card-tile__logo-wrap--dark'), false);
  assert.equal(typeof require('../js/parceiros.js').buildModalContentMarkup, 'undefined');
});

test('validatePartnersDataset rejeita datasets inválidos ou vazios', () => {
  assert.equal(validatePartnersDataset(PARTNERS_DATA).valid, true);
  assert.equal(validatePartnersDataset(null).valid, false);
  assert.equal(validatePartnersDataset([]).valid, false);
  assert.equal(validatePartnersDataset([{ id: 'x' }]).valid, false);
});

test('Controller pagina 9 logos por página (Página 1, 2, 3), atualiza botões e reseta ao ordenar', () => {
  const suppliers = makeMockSuppliers(21);
  const { controller, elements } = createHarness({
    loadPartners: () => suppliers,
    deferInit: true,
  });

  assert.equal(controller.getState().status, 'loading');
  assert.equal(elements.loadingEl.hidden, false);

  controller.init();
  assert.equal(controller.getState().status, 'ready');
  assert.equal(controller.getState().currentPage, 1);
  assert.equal(controller.getState().totalPages, 3);
  assert.equal(elements.paginationEl.hidden, false);
  assert.equal(elements.pagePrevBtn.disabled, true);
  assert.equal(elements.pageNextBtn.disabled, false);
  assert.equal((elements.gridEl.innerHTML.match(/data-partner-id=/g) || []).length, 9);
  assert.match(elements.statusTextEl.textContent, /Página 1 de 3/);
  assert.match(elements.pageNumbersEl.innerHTML, /data-page="1" aria-current="page"/);
  assert.match(elements.pageNumbersEl.innerHTML, /data-page="3"/);

  elements.pageNextBtn.dispatchEvent({ type: 'click' });
  assert.equal(controller.getState().currentPage, 2);
  assert.equal(elements.pagePrevBtn.disabled, false);
  assert.equal(elements.pageNextBtn.disabled, false);
  assert.equal((elements.gridEl.innerHTML.match(/data-partner-id=/g) || []).length, 9);
  assert.match(elements.gridEl.innerHTML, /data-partner-id="fornecedor-10"/);

  elements.pageNumbersEl.dispatchEvent({
    type: 'click',
    target: { closest: () => ({ dataset: { page: '3' } }) },
  });
  assert.equal(controller.getState().currentPage, 3);
  assert.equal(elements.pagePrevBtn.disabled, false);
  assert.equal(elements.pageNextBtn.disabled, true);
  assert.equal((elements.gridEl.innerHTML.match(/data-partner-id=/g) || []).length, 3);
  assert.match(elements.gridEl.innerHTML, /data-partner-id="fornecedor-21"/);

  elements.pagePrevBtn.dispatchEvent({ type: 'click' });
  assert.equal(controller.getState().currentPage, 2);

  const ascBtn = elements.sortOptionBtns.find((b) => b.dataset.sort === 'asc');
  ascBtn.dispatchEvent({ type: 'click' });
  assert.equal(controller.getState().sortOrder, 'asc');
  assert.equal(controller.getState().currentPage, 1);
  assert.match(elements.gridEl.innerHTML, /data-partner-id="amanco"/);
});

test('Controller oculta paginação quando há 9 ou menos fornecedores e Escape fecha Classificar por', () => {
  const { controller, elements } = createHarness();
  assert.equal(controller.getState().status, 'ready');
  assert.equal(controller.getState().totalPages, 1);
  assert.equal(elements.paginationEl.hidden, true);
  assert.equal((elements.gridEl.innerHTML.match(/data-partner-id=/g) || []).length, PARTNERS_DATA.length);
  assert.equal(elements.statusTextEl.textContent, `Resultados: ${PARTNERS_DATA.length}`);

  elements.sortToggleBtn.dispatchEvent({ type: 'click' });
  assert.equal(elements.sortMenuEl.hidden, false);
  elements.documentTarget.dispatchEvent({ type: 'keydown', key: 'Escape' });
  assert.equal(elements.sortMenuEl.hidden, true);
});

test('Controller trata estado de erro e recupera com Tentar novamente', () => {
  let shouldFail = true;
  const { controller, elements } = createHarness({
    loadPartners: () => {
      if (shouldFail) throw new Error('Falha simulada');
      return PARTNERS_DATA;
    },
  });

  assert.equal(controller.getState().status, 'error');
  assert.equal(elements.errorEl.hidden, false);
  assert.equal(elements.loadingEl.hidden, true);

  shouldFail = false;
  elements.retryBtn.dispatchEvent({ type: 'click' });
  assert.equal(controller.getState().status, 'ready');
  assert.equal(elements.errorEl.hidden, true);
});
