(function (root) {
  'use strict';

  const DEFAULT_PAGE_SIZE = 12;

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function validatePartnersDataset(dataset) {
    if (!Array.isArray(dataset) || dataset.length === 0) {
      return { valid: false, reason: 'Catálogo de parceiros vazio ou indisponível.' };
    }

    for (let i = 0; i < dataset.length; i += 1) {
      const item = dataset[i];
      if (
        !item ||
        typeof item.id !== 'string' ||
        !item.id.trim() ||
        typeof item.name !== 'string' ||
        !item.name.trim() ||
        typeof item.category !== 'string' ||
        !item.category.trim() ||
        typeof item.logo !== 'string' ||
        !item.logo.trim()
      ) {
        return { valid: false, reason: 'Registro de parceiro inválido no catálogo.' };
      }
    }

    return { valid: true, reason: '' };
  }

  function getCategoryCounts(partners) {
    const counts = {
      all: Array.isArray(partners) ? partners.length : 0,
      instalacoes: 0,
      incorporacao: 0,
      shoppings: 0,
      industria: 0,
      hotelaria: 0,
      'parque-aquatico': 0,
    };

    if (!Array.isArray(partners)) return counts;

    partners.forEach(function (partner) {
      if (partner && partner.category && Object.prototype.hasOwnProperty.call(counts, partner.category)) {
        counts[partner.category] += 1;
      } else if (partner && partner.category) {
        counts[partner.category] = 1;
      }
    });

    return counts;
  }

  function filterPartners(partners, filters) {
    if (!Array.isArray(partners)) return [];
    const selected = filters && Array.isArray(filters.categories) ? filters.categories : [];
    if (selected.length === 0 || selected.includes('all')) {
      return partners.slice();
    }

    const activeSet = new Set(selected);
    return partners.filter(function (partner) {
      return activeSet.has(partner.category);
    });
  }

  function sortPartners(partners, direction) {
    if (!Array.isArray(partners)) return [];
    if (!direction || direction === 'default') {
      return partners.slice();
    }
    const dir = direction === 'desc' ? -1 : 1;
    return partners.slice().sort(function (a, b) {
      return a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }) * dir;
    });
  }

  function buildPartnerCardMarkup(partner, index) {
    const safeIndex = typeof index === 'number' && index >= 0 ? Math.min(index, 5) : 0;
    const logoWrapClass = partner.logoSurface === 'dark'
      ? 'partner-card-tile__logo-wrap partner-card-tile__logo-wrap--dark'
      : 'partner-card-tile__logo-wrap';

    return [
      `<article class="partner-card-tile" style="--card-index: ${safeIndex}" data-partner-id="${escapeHtml(partner.id)}">`,
      `  <div class="${logoWrapClass}">`,
      `    <img class="partner-card-tile__logo" src="${escapeHtml(partner.logo)}" alt="${escapeHtml(partner.name)}" loading="lazy" width="265" height="150">`,
      '  </div>',
      `  <p class="partner-card-tile__cat">${escapeHtml(partner.categoryLabel)}</p>`,
      '</article>',
    ].join('\n');
  }

  function createPartnersController(elements, options) {
    const opts = options || {};
    const pageSize = typeof opts.pageSize === 'number' && opts.pageSize > 0
      ? opts.pageSize
      : DEFAULT_PAGE_SIZE;

    const loadPartners = typeof opts.loadPartners === 'function'
      ? opts.loadPartners
      : function () {
          const data = root.BakenParceirosData;
          return data && Array.isArray(data.PARTNERS_DATA) ? data.PARTNERS_DATA : [];
        };

    const state = {
      status: 'loading',
      selectedCategories: [],
      sortOrder: 'default',
      visibleCount: pageSize,
      partners: [],
    };

    function setStateVisibility(status) {
      state.status = status;
      if (elements.loadingEl) elements.loadingEl.hidden = status !== 'loading';
      if (elements.emptyEl) elements.emptyEl.hidden = status !== 'empty';
      if (elements.errorEl) elements.errorEl.hidden = status !== 'error';
      if (elements.gridEl) elements.gridEl.hidden = status !== 'ready';
    }

    function setDropdownOpen(toggleBtn, menuEl, isOpen) {
      if (menuEl) menuEl.hidden = !isOpen;
      if (toggleBtn) toggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    }

    function closeAllDropdowns() {
      setDropdownOpen(elements.categoryToggleBtn, elements.categoryMenuEl, false);
      setDropdownOpen(elements.sortToggleBtn, elements.sortMenuEl, false);
    }

    function syncControlsUI() {
      const counts = getCategoryCounts(state.partners);

      if (elements.categoryToggleBtn) {
        const labelEl = elements.categoryToggleBtn.querySelector
          ? elements.categoryToggleBtn.querySelector('.partners-dropdown__label')
          : null;
        const count = state.selectedCategories.length;
        const labelText = count > 0 ? `Categoria (${count})` : 'Categoria';
        if (labelEl) labelEl.textContent = labelText;
      }

      (elements.categoryCheckboxes || []).forEach(function (cb) {
        cb.checked = state.selectedCategories.includes(cb.value);
      });

      if (elements.categoryMenuEl && elements.categoryMenuEl.querySelectorAll) {
        elements.categoryMenuEl.querySelectorAll('[data-category-count]').forEach(function (el) {
          const cat = el.getAttribute('data-category-count');
          if (cat && Object.prototype.hasOwnProperty.call(counts, cat)) {
            el.textContent = String(counts[cat]);
          }
        });
      }

      if (elements.sortToggleBtn) {
        const sortLabelEl = elements.sortToggleBtn.querySelector
          ? elements.sortToggleBtn.querySelector('.partners-dropdown__label')
          : null;
        let text = 'Classificar por: Padrão';
        if (state.sortOrder === 'asc') text = 'Classificar por: A a Z';
        else if (state.sortOrder === 'desc') text = 'Classificar por: Z a A';
        if (sortLabelEl) sortLabelEl.textContent = text;
      }

      (elements.sortOptionBtns || []).forEach(function (btn) {
        const active = btn.dataset.sort === state.sortOrder;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }

    function render() {
      syncControlsUI();

      const filtered = filterPartners(state.partners, {
        categories: state.selectedCategories,
      });
      const sorted = sortPartners(filtered, state.sortOrder);
      const visibleItems = sorted.slice(0, state.visibleCount);

      if (elements.statusTextEl) {
        elements.statusTextEl.textContent = `Resultados: ${sorted.length}`;
      }

      if (elements.loadMoreBtn) {
        elements.loadMoreBtn.hidden = sorted.length <= state.visibleCount || sorted.length === 0;
      }

      if (sorted.length === 0) {
        if (elements.gridEl) elements.gridEl.innerHTML = '';
        setStateVisibility('empty');
        return;
      }

      if (elements.gridEl) {
        elements.gridEl.innerHTML = visibleItems
          .map(function (partner, idx) {
            return buildPartnerCardMarkup(partner, idx);
          })
          .join('\n');
      }
      setStateVisibility('ready');
    }

    function init() {
      setStateVisibility('loading');
      if (elements.loadMoreBtn) elements.loadMoreBtn.hidden = true;

      try {
        const loaded = loadPartners();
        const check = validatePartnersDataset(loaded);
        if (!check.valid) {
          throw new Error(check.reason);
        }
        state.partners = loaded.slice();
        state.visibleCount = pageSize;
        render();
      } catch (err) {
        state.partners = [];
        if (elements.gridEl) elements.gridEl.innerHTML = '';
        if (elements.statusTextEl) {
          elements.statusTextEl.textContent = 'Resultados: 0';
        }
        setStateVisibility('error');
      }
    }

    function bindEvents() {
      if (elements.categoryToggleBtn && elements.categoryMenuEl) {
        elements.categoryToggleBtn.addEventListener('click', function () {
          const willOpen = elements.categoryMenuEl.hidden;
          closeAllDropdowns();
          setDropdownOpen(elements.categoryToggleBtn, elements.categoryMenuEl, willOpen);
        });
      }

      if (elements.sortToggleBtn && elements.sortMenuEl) {
        elements.sortToggleBtn.addEventListener('click', function () {
          const willOpen = elements.sortMenuEl.hidden;
          closeAllDropdowns();
          setDropdownOpen(elements.sortToggleBtn, elements.sortMenuEl, willOpen);
        });
      }

      (elements.categoryCheckboxes || []).forEach(function (cb) {
        cb.addEventListener('change', function () {
          state.selectedCategories = (elements.categoryCheckboxes || [])
            .filter(function (item) {
              return item.checked;
            })
            .map(function (item) {
              return item.value;
            });
          state.visibleCount = pageSize;
          render();
        });
      });

      if (elements.categoryAllBtn) {
        elements.categoryAllBtn.addEventListener('click', function () {
          state.selectedCategories = [];
          state.visibleCount = pageSize;
          render();
          setDropdownOpen(elements.categoryToggleBtn, elements.categoryMenuEl, false);
        });
      }

      (elements.sortOptionBtns || []).forEach(function (btn) {
        btn.addEventListener('click', function () {
          const nextSort = btn.dataset.sort;
          state.sortOrder = nextSort === 'asc' || nextSort === 'desc' ? nextSort : 'default';
          render();
          setDropdownOpen(elements.sortToggleBtn, elements.sortMenuEl, false);
        });
      });

      if (elements.loadMoreBtn) {
        elements.loadMoreBtn.addEventListener('click', function () {
          state.visibleCount += pageSize;
          render();
        });
      }

      if (elements.resetBtn) {
        elements.resetBtn.addEventListener('click', function () {
          state.selectedCategories = [];
          state.visibleCount = pageSize;
          render();
        });
      }

      if (elements.retryBtn) {
        elements.retryBtn.addEventListener('click', function () {
          init();
        });
      }

      if (elements.documentTarget) {
        elements.documentTarget.addEventListener('click', function (e) {
          const target = e.target;
          const insideCategory =
            (elements.categoryToggleBtn && elements.categoryToggleBtn.contains && elements.categoryToggleBtn.contains(target)) ||
            (elements.categoryMenuEl && elements.categoryMenuEl.contains && elements.categoryMenuEl.contains(target));
          const insideSort =
            (elements.sortToggleBtn && elements.sortToggleBtn.contains && elements.sortToggleBtn.contains(target)) ||
            (elements.sortMenuEl && elements.sortMenuEl.contains && elements.sortMenuEl.contains(target));

          if (!insideCategory && !insideSort) {
            closeAllDropdowns();
          }
        });

        elements.documentTarget.addEventListener('keydown', function (e) {
          if (e.key === 'Escape') {
            closeAllDropdowns();
          }
        });
      }
    }

    setStateVisibility('loading');
    bindEvents();

    if (!opts.deferInit) {
      init();
    }

    return {
      init: init,
      render: render,
      getState: function () {
        return {
          status: state.status,
          selectedCategories: state.selectedCategories.slice(),
          sortOrder: state.sortOrder,
          visibleCount: state.visibleCount,
          partnersCount: state.partners.length,
        };
      },
    };
  }

  function bootstrapPage() {
    if (typeof document === 'undefined') return;
    const directoryRoot = document.getElementById('partners-directory');
    if (!directoryRoot) return;

    const elements = {
      gridEl: document.getElementById('partners-grid'),
      categoryToggleBtn: document.getElementById('partners-category-toggle'),
      categoryMenuEl: document.getElementById('partners-category-menu'),
      categoryAllBtn: document.getElementById('partners-category-all'),
      categoryCheckboxes: Array.from(document.querySelectorAll('.partners-category-checkbox')),
      sortToggleBtn: document.getElementById('partners-sort-toggle'),
      sortMenuEl: document.getElementById('partners-sort-menu'),
      sortOptionBtns: Array.from(document.querySelectorAll('.partners-sort-option')),
      loadMoreBtn: document.getElementById('partners-load-more'),
      statusTextEl: document.getElementById('partners-status-text'),
      loadingEl: document.querySelector('[data-partners-state="loading"]'),
      emptyEl: document.querySelector('[data-partners-state="empty"]'),
      errorEl: document.querySelector('[data-partners-state="error"]'),
      resetBtn: document.getElementById('partners-reset-btn'),
      retryBtn: document.getElementById('partners-retry-btn'),
      documentTarget: document,
    };

    createPartnersController(elements);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bootstrapPage);
    } else {
      bootstrapPage();
    }
  }

  const exported = {
    DEFAULT_PAGE_SIZE: DEFAULT_PAGE_SIZE,
    escapeHtml: escapeHtml,
    validatePartnersDataset: validatePartnersDataset,
    getCategoryCounts: getCategoryCounts,
    filterPartners: filterPartners,
    sortPartners: sortPartners,
    buildPartnerCardMarkup: buildPartnerCardMarkup,
    createPartnersController: createPartnersController,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }

  root.BakenParceiros = exported;
})(typeof globalThis !== 'undefined' ? globalThis : window);
