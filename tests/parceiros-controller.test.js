const test = require('node:test');
const assert = require('node:assert/strict');

const { PARTNERS_DATA, PARTNER_CATEGORIES } = require('../js/parceiros-data.js');
const {
  validatePartnersDataset,
  getCategoryCounts,
  filterPartners,
  sortPartners,
  buildPartnerCardMarkup,
  buildModalContentMarkup,
  createPartnersController,
} = require('../js/parceiros.js');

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
    querySelectorAll: () => [],
    querySelector: () => null,
  };
  return element;
}

function createHarness(options = {}) {
  const categoriesWithoutAll = PARTNER_CATEGORIES.filter((c) => c.id !== 'all');
  const categoryCheckboxes = categoriesWithoutAll.map((cat) => {
    const cb = createMockElement({ type: 'checkbox', value: cat.id });
    cb.value = cat.id;
    return cb;
  });

  const categoryToggleBtn = createMockElement({ 'aria-expanded': 'false' });
  const categoryLabelEl = createMockElement();
  categoryToggleBtn.querySelector = () => categoryLabelEl;
  categoryToggleBtn._labelEl = categoryLabelEl;

  const categoryMenuEl = createMockElement();
  categoryMenuEl.hidden = true;
  categoryMenuEl.contains = (target) => categoryCheckboxes.includes(target) || target === categoryMenuEl;

  const categoryAllBtn = createMockElement();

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

  const gridEl = createMockElement();
  const loadMoreBtn = createMockElement();
  const statusTextEl = createMockElement();
  const loadingEl = createMockElement();
  const emptyEl = createMockElement();
  const errorEl = createMockElement();
  const resetBtn = createMockElement();
  const retryBtn = createMockElement();
  const modalEl = createMockElement({ 'aria-hidden': 'true' });
  const modalBodyEl = createMockElement();
  const modalCloseBtn = createMockElement();
  const modalBackdropEl = createMockElement();
  const bodyEl = createMockElement();
  const docTarget = createMockElement();

  const elements = {
    gridEl,
    categoryToggleBtn,
    categoryMenuEl,
    categoryAllBtn,
    categoryCheckboxes,
    sortToggleBtn,
    sortMenuEl,
    sortOptionBtns,
    loadMoreBtn,
    statusTextEl,
    loadingEl,
    emptyEl,
    errorEl,
    resetBtn,
    retryBtn,
    modalEl,
    modalBodyEl,
    modalCloseBtn,
    modalBackdropEl,
    bodyEl,
    documentTarget: docTarget,
  };

  const controller = createPartnersController(elements, {
    loadPartners: options.loadPartners || (() => PARTNERS_DATA),
    pageSize: options.pageSize || 12,
    deferInit: options.deferInit || false,
  });

  return { controller, elements };
}

test('getCategoryCounts calcula corretamente os 21 parceiros por categoria', () => {
  const counts = getCategoryCounts(PARTNERS_DATA);
  assert.deepEqual(counts, {
    all: 21,
    instalacoes: 1,
    incorporacao: 8,
    shoppings: 4,
    industria: 4,
    hotelaria: 3,
    'parque-aquatico': 1,
  });
});

test('filterPartners suporta array vazio, categoria única e multi-seleção', () => {
  assert.equal(filterPartners(PARTNERS_DATA, { categories: [] }).length, 21);
  assert.equal(filterPartners(PARTNERS_DATA, { categories: ['hotelaria'] }).length, 3);
  assert.equal(filterPartners(PARTNERS_DATA, { categories: ['hotelaria', 'industria'] }).length, 7);
});

test('sortPartners preserva ordem padrão curada e ordena A a Z / Z a A corretamente', () => {
  const def = sortPartners(PARTNERS_DATA, 'default');
  const asc = sortPartners(PARTNERS_DATA, 'asc');
  const desc = sortPartners(PARTNERS_DATA, 'desc');

  assert.equal(def[0].id, 'instal-show');
  assert.equal(def[1].id, 'opus');
  assert.equal(def[2].id, 'flamboyant-urbanismo');

  assert.equal(asc[0].name, 'Address West Side Hotel Residence');
  assert.equal(desc[0].name, 'TOP Construtora e Incorporadora');
});

test('buildPartnerCardMarkup e buildModalContentMarkup aplicam superfície escura apenas em logos claras', () => {
  const darkPartner = PARTNERS_DATA.find((p) => p.id === 'instal-show');
  const lightPartner = PARTNERS_DATA.find((p) => p.id === 'opus');

  const darkCard = buildPartnerCardMarkup(darkPartner);
  const lightCard = buildPartnerCardMarkup(lightPartner);
  assert.match(darkCard, /partner-card-tile__logo-wrap--dark/);
  assert.equal(lightCard.includes('partner-card-tile__logo-wrap--dark'), false);

  const darkModal = buildModalContentMarkup(darkPartner);
  const lightModal = buildModalContentMarkup(lightPartner);
  assert.match(darkModal, /partner-modal__logo-box--dark/);
  assert.equal(lightModal.includes('partner-modal__logo-box--dark'), false);
});

test('validatePartnersDataset rejeita datasets inválidos ou vazios', () => {
  assert.equal(validatePartnersDataset(PARTNERS_DATA).valid, true);
  assert.equal(validatePartnersDataset(null).valid, false);
  assert.equal(validatePartnersDataset([]).valid, false);
  assert.equal(validatePartnersDataset([{ id: 'x' }]).valid, false);
});

test('Controller inicia na ordem padrão (Instal Show, Opus, Flamboyant Urbanismo) com 12 cards e Carregar mais expande para 21', () => {
  const { controller, elements } = createHarness({ deferInit: true });
  assert.equal(controller.getState().status, 'loading');
  assert.equal(elements.loadingEl.hidden, false);

  controller.init();
  assert.equal(controller.getState().status, 'ready');
  assert.equal(controller.getState().sortOrder, 'default');
  assert.equal(elements.loadingEl.hidden, true);
  assert.equal(elements.loadMoreBtn.hidden, false);
  assert.equal((elements.gridEl.innerHTML.match(/data-partner-id=/g) || []).length, 12);
  assert.ok(elements.statusTextEl.textContent.includes('21'));

  const cardIds = Array.from(elements.gridEl.innerHTML.matchAll(/data-partner-id="([^"]+)"/g)).map((m) => m[1]);
  assert.deepEqual(cardIds.slice(0, 3), ['instal-show', 'opus', 'flamboyant-urbanismo']);

  elements.loadMoreBtn.dispatchEvent({ type: 'click' });
  assert.equal((elements.gridEl.innerHTML.match(/data-partner-id=/g) || []).length, 21);
  assert.equal(elements.loadMoreBtn.hidden, true);
});

test('Dropdown CATEGORIA filtra por multi-seleção e TODAS restaura os 21 parceiros', () => {
  const { controller, elements } = createHarness();

  elements.categoryToggleBtn.dispatchEvent({ type: 'click' });
  assert.equal(elements.categoryMenuEl.hidden, false);
  assert.equal(elements.categoryToggleBtn.getAttribute('aria-expanded'), 'true');

  const hotCb = elements.categoryCheckboxes.find((c) => c.value === 'hotelaria');
  hotCb.checked = true;
  hotCb.dispatchEvent({ type: 'change' });
  assert.equal(controller.getState().selectedCategories.length, 1);
  assert.equal((elements.gridEl.innerHTML.match(/data-partner-id=/g) || []).length, 3);
  assert.equal(elements.loadMoreBtn.hidden, true);

  const indCb = elements.categoryCheckboxes.find((c) => c.value === 'industria');
  indCb.checked = true;
  indCb.dispatchEvent({ type: 'change' });
  assert.equal((elements.gridEl.innerHTML.match(/data-partner-id=/g) || []).length, 7);

  elements.categoryAllBtn.dispatchEvent({ type: 'click' });
  assert.equal(hotCb.checked, false);
  assert.equal(indCb.checked, false);
  assert.equal((elements.gridEl.innerHTML.match(/data-partner-id=/g) || []).length, 12);
  assert.equal(elements.loadMoreBtn.hidden, false);
});

test('Dropdown Classificar por alterna entre Padrão, A a Z e Z a A e Escape fecha menus', () => {
  const { controller, elements } = createHarness();

  elements.sortToggleBtn.dispatchEvent({ type: 'click' });
  assert.equal(elements.sortMenuEl.hidden, false);

  const descBtn = elements.sortOptionBtns.find((b) => b.dataset.sort === 'desc');
  descBtn.dispatchEvent({ type: 'click' });
  assert.equal(controller.getState().sortOrder, 'desc');
  assert.equal(elements.sortMenuEl.hidden, true);
  assert.match(elements.gridEl.innerHTML, /data-partner-id="top-construtora"/);

  const defBtn = elements.sortOptionBtns.find((b) => b.dataset.sort === 'default');
  defBtn.dispatchEvent({ type: 'click' });
  assert.equal(controller.getState().sortOrder, 'default');
  const cardIds = Array.from(elements.gridEl.innerHTML.matchAll(/data-partner-id="([^"]+)"/g)).map((m) => m[1]);
  assert.deepEqual(cardIds.slice(0, 3), ['instal-show', 'opus', 'flamboyant-urbanismo']);

  elements.categoryToggleBtn.dispatchEvent({ type: 'click' });
  assert.equal(elements.categoryMenuEl.hidden, false);
  elements.documentTarget.dispatchEvent({ type: 'keydown', key: 'Escape' });
  assert.equal(elements.categoryMenuEl.hidden, true);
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

test('Modal abre detalhes do parceiro e fecha com Escape restaurando o foco', () => {
  const { controller, elements } = createHarness();
  const triggerBtn = createMockElement();

  controller.openModal('opus', triggerBtn);
  assert.equal(elements.modalEl.getAttribute('aria-hidden'), 'false');
  assert.equal(elements.modalEl.classList.contains('open'), true);
  assert.ok(elements.modalBodyEl.innerHTML.includes('Opus Incorporadora'));
  assert.ok(elements.modalBodyEl.innerHTML.includes('Opus Brava Design'));
  assert.equal(elements.modalCloseBtn.focused, true);

  elements.documentTarget.dispatchEvent({ type: 'keydown', key: 'Escape' });
  assert.equal(elements.modalEl.getAttribute('aria-hidden'), 'true');
  assert.equal(elements.modalEl.classList.contains('open'), false);
  assert.equal(triggerBtn.focused, true);
});
