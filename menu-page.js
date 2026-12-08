import { MENU_ITEMS, MENU_CATEGORIES } from './data.js';
import { filterMenuItems, groupMenuByCategory, calculateShortlistSummary, formatINR } from './logic.js';

const SHORTLIST_KEY = 'bellavista_shortlist_v1';

const state = {
  category: 'all',
  diet: 'all',
  query: '',
  shortlist: loadShortlist(),
};

function loadShortlist() {
  try {
    const raw = localStorage.getItem(SHORTLIST_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveShortlist() {
  try {
    localStorage.setItem(SHORTLIST_KEY, JSON.stringify(state.shortlist));
  } catch {
    // Ignore storage issues
  }
}

function renderTabs(container) {
  container.innerHTML = '';
  for (const cat of MENU_CATEGORIES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'menu-tab';
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', state.category === cat.id ? 'true' : 'false');
    btn.textContent = cat.label;
    btn.addEventListener('click', () => {
      state.category = cat.id;
      renderTabs(container);
      renderLedger();
    });
    container.appendChild(btn);
  }
}

function renderLedger() {
  const container = document.querySelector('[data-menu-ledger]');
  const countEl = document.querySelector('[data-menu-count]');
  if (!container) return;

  const filtered = filterMenuItems(MENU_ITEMS, state);
  if (countEl) {
    countEl.textContent = `${filtered.length} ${filtered.length === 1 ? 'selection' : 'selections'} shown`;
  }

  container.innerHTML = '';
  if (!filtered.length) {
    const empty = document.createElement('div');
    empty.className = 'confirmation-box';
    empty.innerHTML = `
      <h3 class="confirmation-box__title">No dishes match your filter</h3>
      <p>Try clearing the search query or switching back to all plates and pours.</p>
      <button type="button" class="btn btn--secondary" data-clear-menu-filters>Reset filters</button>
    `;
    container.appendChild(empty);
    empty.querySelector('[data-clear-menu-filters]').addEventListener('click', () => {
      state.category = 'all';
      state.diet = 'all';
      state.query = '';
      const search = document.querySelector('[data-menu-search]');
      if (search) search.value = '';
      updateDietButtons();
      const tabsEl = document.querySelector('[data-menu-tabs]');
      if (tabsEl) renderTabs(tabsEl);
      renderLedger();
    });
    return;
  }

  const groups = groupMenuByCategory(filtered);
  for (const group of groups) {
    const section = document.createElement('section');
    section.className = 'menu-ledger-group';
    section.innerHTML = `
      <div class="menu-ledger-group__head">
        <h2 class="menu-ledger-group__title">${group.label}</h2>
        <span class="menu-ledger-group__count tabular-nums">${group.items.length} ${group.items.length === 1 ? 'item' : 'items'}</span>
      </div>
      <div class="menu-items-list"></div>
    `;

    const listEl = section.querySelector('.menu-items-list');
    for (const item of group.items) {
      const qty = state.shortlist[item.id] || 0;
      const article = document.createElement('article');
      article.className = 'menu-item';
      const dietLabel = item.diet === 'veg' ? 'Vegetarian' : 'Non-Vegetarian';
      const sigPart = item.signature ? ' · House Favourite' : '';

      article.innerHTML = `
        <div class="menu-item__top">
          <h3 class="menu-item__name">${item.name}</h3>
          <span class="menu-item__price tabular-nums">${formatINR(item.price)}</span>
        </div>
        <div class="menu-item__meta">${dietLabel}${sigPart}</div>
        <p class="menu-item__desc">${item.description}</p>
        <button type="button" class="menu-item__add" data-add-dish="${item.id}" aria-label="Add ${item.name} to table shortlist">
          ${qty > 0 ? `In shortlist (${qty}) · Add another` : 'Add to table shortlist'}
        </button>
      `;

      article.querySelector('[data-add-dish]').addEventListener('click', () => {
        state.shortlist[item.id] = (state.shortlist[item.id] || 0) + 1;
        saveShortlist();
        renderLedger();
        renderShortlist();
      });

      listEl.appendChild(article);
    }

    container.appendChild(section);
  }
}

function renderShortlist() {
  const listEl = document.querySelector('[data-shortlist-items]');
  const emptyEl = document.querySelector('[data-shortlist-empty]');
  const totalEl = document.querySelector('[data-shortlist-total]');
  const countEl = document.querySelector('[data-shortlist-count]');
  const clearBtn = document.querySelector('[data-shortlist-clear]');
  if (!listEl) return;

  const summary = calculateShortlistSummary(MENU_ITEMS, state.shortlist);
  if (countEl) countEl.textContent = `${summary.totalItems} ${summary.totalItems === 1 ? 'item' : 'items'}`;
  if (totalEl) totalEl.textContent = formatINR(summary.subtotal);
  if (emptyEl) emptyEl.hidden = summary.lines.length > 0;
  if (clearBtn) clearBtn.hidden = summary.lines.length === 0;

  listEl.innerHTML = '';
  for (const line of summary.lines) {
    const li = document.createElement('li');
    li.className = 'shortlist-row';
    li.innerHTML = `
      <div>
        <div>${line.name}</div>
        <div class="tabular-nums shortlist-row__price">${formatINR(line.lineTotal)}</div>
      </div>
      <div class="shortlist-qty">
        <button type="button" class="qty-btn" data-dec="${line.id}" aria-label="Decrease ${line.name}">−</button>
        <span class="tabular-nums">${line.qty}</span>
        <button type="button" class="qty-btn" data-inc="${line.id}" aria-label="Increase ${line.name}">+</button>
      </div>
    `;

    li.querySelector('[data-dec]').addEventListener('click', () => {
      const next = (state.shortlist[line.id] || 0) - 1;
      if (next <= 0) delete state.shortlist[line.id];
      else state.shortlist[line.id] = next;
      saveShortlist();
      renderLedger();
      renderShortlist();
    });

    li.querySelector('[data-inc]').addEventListener('click', () => {
      state.shortlist[line.id] = (state.shortlist[line.id] || 0) + 1;
      saveShortlist();
      renderLedger();
      renderShortlist();
    });

    listEl.appendChild(li);
  }
}

function updateDietButtons() {
  document.querySelectorAll('[data-diet-filter]').forEach((btn) => {
    const val = btn.getAttribute('data-diet-filter');
    btn.setAttribute('aria-pressed', state.diet === val ? 'true' : 'false');
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const initialCategory = params.get('category');
  if (initialCategory && MENU_CATEGORIES.some((c) => c.id === initialCategory)) {
    state.category = initialCategory;
  }

  const tabsEl = document.querySelector('[data-menu-tabs]');
  if (tabsEl) renderTabs(tabsEl);

  document.querySelectorAll('[data-diet-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.diet = btn.getAttribute('data-diet-filter') || 'all';
      updateDietButtons();
      renderLedger();
    });
  });

  const searchInput = document.querySelector('[data-menu-search]');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      state.query = e.target.value;
      renderLedger();
    });
  }

  const clearBtn = document.querySelector('[data-shortlist-clear]');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      state.shortlist = {};
      saveShortlist();
      renderLedger();
      renderShortlist();
    });
  }

  updateDietButtons();
  renderLedger();
  renderShortlist();
});
