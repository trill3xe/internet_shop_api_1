import { addItemToCart, apiFetch, formatKzt, showToast } from './api.js';
import { renderHeader } from './auth.js';

renderHeader();

const grid = document.getElementById('productsGrid');
const categoryGrid = document.getElementById('categoryGrid');
const filterForm = document.getElementById('filterForm');
const searchInput = document.getElementById('searchInput');
const minPriceInput = document.getElementById('minPriceInput');
const maxPriceInput = document.getElementById('maxPriceInput');
const resetBtn = document.getElementById('resetFiltersBtn');
const favoritesBtn = document.getElementById('favoritesBtn');
const favoritesCount = document.getElementById('favoritesCount');
const catalogLabel = document.getElementById('catalogLabel');
const productsHeading = document.getElementById('productsHeading');
const productsSection = document.querySelector('.products-section');
const FAVORITES_KEY = 'shop_favorites';

const categories = [
  { name: 'Видеокарты', icon: '▰', image: '/images/hardware/rtx4070-1.jpg' },
  { name: 'Процессоры', icon: '⬡', image: '/images/hardware/ryzen-1.jpg' },
  { name: 'Материнские платы', icon: '▦', image: '/images/hardware/asus-1.jpg' },
  { name: 'Оперативная память', icon: '▥', image: '/images/hardware/kingston-1.jpg' },
  { name: 'Жесткие диски', icon: '◉', image: '/images/hardware/hdd.jpg' },
  { name: 'SSD диски', queryName: 'SSD', icon: '▤', image: '/images/hardware/samsung-1.jpg' },
  { name: 'Блоки питания', icon: '▧', image: '/images/hardware/power-supply.jpg' },
  { name: 'Корпуса', icon: '▯', image: '/images/hardware/case.jpg' },
  { name: 'Кулеры для процессора', icon: '✣', image: '/images/hardware/cpu-cooler.jpg' },
  { name: 'Системы водяного охлаждения', icon: '◎', image: '/images/hardware/liquid-cooling.jpg' },
];

let selectedCategory = '';
let selectedCategoryQuery = '';
let favoritesOnly = false;
let products = [];

function getFavorites() {
  try {
    const value = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
    return Array.isArray(value)
      ? [...new Set(value.filter(Number.isInteger))]
      : [];
  } catch {
    return [];
  }
}

function saveFavorites(ids) {
  localStorage.setItem(FAVORITES_KEY, JSON.stringify([...new Set(ids)]));
  updateFavorites();
}

function updateFavorites() {
  const count = getFavorites().length;
  favoritesCount.textContent = String(count);
  favoritesBtn.classList.toggle('is-active', favoritesOnly);
  favoritesBtn.setAttribute('aria-pressed', String(favoritesOnly));
}

function toggleFavorite(id) {
  const ids = getFavorites();
  const next = ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
  saveFavorites(next);
  renderProducts();
  showToast(next.includes(id) ? 'Товар добавлен в избранные' : 'Товар удален из избранных');
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function buildFilterUrl() {
  const params = new URLSearchParams();
  const search = searchInput.value.trim();

  if (search) params.set('search', search);
  if (selectedCategoryQuery) params.set('category', selectedCategoryQuery);
  if (minPriceInput.value !== '') params.set('minPrice', minPriceInput.value);
  if (maxPriceInput.value !== '') params.set('maxPrice', maxPriceInput.value);

  const query = params.toString();
  return query ? `/index.html?${query}` : '/index.html';
}

function scrollToProducts() {
  productsSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderCategories() {
  categoryGrid.innerHTML = categories
    .map(
      (category) => `
        <button type="button" class="category-card ${selectedCategory === category.name ? 'is-selected' : ''}"
          data-category="${escapeHtml(category.name)}">
          <span class="category-icon ${category.image ? 'has-image' : ''}">
            ${category.image
              ? `<img src="${category.image}" alt="" />`
              : `<span aria-hidden="true">${category.icon}</span>`}
          </span>
          <span>${escapeHtml(category.name)}</span>
        </button>
      `
    )
    .join('');

  categoryGrid.querySelectorAll('[data-category]').forEach((button) => {
    button.addEventListener('click', () => {
      selectedCategory = button.dataset.category;
      selectedCategoryQuery = categories.find((category) => category.name === selectedCategory)?.queryName
        || selectedCategory;
      favoritesOnly = false;
      searchInput.value = '';
      minPriceInput.value = '';
      maxPriceInput.value = '';
      updateFavorites();
      window.location.assign(buildFilterUrl());
    });
  });
}

function renderProducts() {
  const favoriteIds = getFavorites();
  const visible = favoritesOnly
    ? products.filter((product) => favoriteIds.includes(product.id))
    : products;

  if (!visible.length) {
    grid.innerHTML = `<p class="empty-state">${favoritesOnly ? 'В избранном пока нет товаров' : 'Товары не найдены'}</p>`;
    return;
  }

  grid.innerHTML = visible
    .map((product) => {
      const isFavorite = favoriteIds.includes(product.id);
      return `
        <article class="card">
          <div class="card-image">
            ${product.imageUrl ? `<img src="${escapeHtml(product.imageUrl)}" alt="${escapeHtml(product.title)}" />` : '<span>Нет изображения</span>'}
            <button type="button" class="favorite-button ${isFavorite ? 'is-active' : ''}"
              data-favorite-id="${product.id}" aria-label="${isFavorite ? 'Убрать из избранного' : 'Добавить в избранное'}"
              aria-pressed="${isFavorite}">♥</button>
          </div>
          <div class="card-content">
            <span class="card-category">${escapeHtml(product.category)}</span>
            <h3>${escapeHtml(product.title)}</h3>
            <p>${escapeHtml(product.description)}</p>
            <div class="card-footer">
              <strong>${formatKzt(product.price)}</strong>
              <span>${product.stock > 0 ? `В наличии: ${product.stock}` : 'Нет в наличии'}</span>
            </div>
            <div class="card-actions">
              <a href="/product.html?id=${product.id}">Подробнее</a>
              <button type="button" data-add-id="${product.id}" ${product.stock <= 0 ? 'disabled' : ''}>
                ${product.stock <= 0 ? 'Нет в наличии' : 'В корзину'}
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  grid.querySelectorAll('[data-favorite-id]').forEach((button) => {
    button.addEventListener('click', () => toggleFavorite(Number(button.dataset.favoriteId)));
  });

  grid.querySelectorAll('[data-add-id]').forEach((button) => {
    button.addEventListener('click', () => {
      const found = products.find((item) => item.id === Number(button.dataset.addId));
      if (!found) return;
      if (addItemToCart(found)) {
        showToast('Товар добавлен в корзину');
      } else {
        showToast('Достигнут доступный остаток товара', 'error');
      }
    });
  });
}

async function loadProducts() {
  const params = new URLSearchParams();
  const search = searchInput.value.trim();
  const minPrice = minPriceInput.value;
  const maxPrice = maxPriceInput.value;

  if (search) params.set('search', search);
  if (selectedCategoryQuery) params.set('category', selectedCategoryQuery);
  if (minPrice !== '') params.set('minPrice', minPrice);
  if (maxPrice !== '') params.set('maxPrice', maxPrice);

  const query = params.toString();
  const response = await apiFetch(`/api/products${query ? `?${query}` : ''}`);
  products = response.products;

  if (!search && !selectedCategoryQuery && minPrice === '' && maxPrice === '') {
    const currentIds = new Set(products.map((product) => product.id));
    const validFavorites = getFavorites().filter((id) => currentIds.has(id));
    if (validFavorites.length !== getFavorites().length) {
      saveFavorites(validFavorites);
    }
  }

  catalogLabel.textContent = selectedCategory || (favoritesOnly ? 'Избранные' : 'Все товары');
  productsHeading.textContent = selectedCategory
    ? selectedCategory
    : favoritesOnly
      ? 'Избранные товары'
      : 'Популярные товары';
  renderCategories();
  renderProducts();
}

function restoreFiltersFromUrl() {
  const params = new URLSearchParams(location.search);
  searchInput.value = params.get('search') || '';
  selectedCategoryQuery = params.get('category') || '';
  selectedCategory = categories.find((category) =>
    (category.queryName || category.name) === selectedCategoryQuery
  )?.name || selectedCategoryQuery;
  minPriceInput.value = params.get('minPrice') || '';
  maxPriceInput.value = params.get('maxPrice') || '';
}

filterForm.addEventListener('submit', (event) => {
  event.preventDefault();
  favoritesOnly = false;
  updateFavorites();
  window.location.assign(buildFilterUrl());
});

favoritesBtn.addEventListener('click', () => {
  favoritesOnly = !favoritesOnly;
  selectedCategory = '';
  selectedCategoryQuery = '';
  searchInput.value = '';
  minPriceInput.value = '';
  maxPriceInput.value = '';
  updateFavorites();
  renderCategories();
  loadProducts().catch((error) => showToast(error.message, 'error'));
});

resetBtn.addEventListener('click', () => {
  selectedCategory = '';
  selectedCategoryQuery = '';
  favoritesOnly = false;
  searchInput.value = '';
  minPriceInput.value = '';
  maxPriceInput.value = '';
  updateFavorites();
  window.location.assign(buildFilterUrl());
});

updateFavorites();
restoreFiltersFromUrl();
loadProducts()
  .then(() => {
    if (selectedCategoryQuery || searchInput.value.trim()) {
      scrollToProducts();
    }
  })
  .catch((error) => showToast(error.message, 'error'));
