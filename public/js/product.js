import { addItemToCart, apiFetch, formatKzt, getAuthenticatedUser, showToast } from './api.js';
import { renderHeader } from './auth.js';

renderHeader();

const container = document.getElementById('productContainer');
const params = new URLSearchParams(window.location.search);
const productId = params.get('id');

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function renderStars(rating) {
  return `${'★'.repeat(rating)}${'☆'.repeat(5 - rating)}`;
}

function renderReviewForm(user) {
  if (!user) {
    return `
      <p class="review-login">
        Чтобы оставить отзыв, <a href="/auth.html">войдите в аккаунт</a>.
      </p>
    `;
  }

  return `
    <form id="reviewForm" class="review-form">
      <label>
        Оценка
        <select name="rating" required>
          <option value="5">5 — отлично</option>
          <option value="4">4 — хорошо</option>
          <option value="3">3 — нормально</option>
          <option value="2">2 — слабо</option>
          <option value="1">1 — плохо</option>
        </select>
      </label>
      <label>
        Отзыв
        <textarea name="comment" minlength="3" maxlength="1000" placeholder="Что понравилось или не понравилось?" required></textarea>
      </label>
      <button type="submit">Опубликовать отзыв</button>
      <p id="reviewStatus" role="status"></p>
    </form>
  `;
}

function renderReviews(reviews) {
  if (!reviews.length) {
    return '<p class="reviews-empty">Отзывов пока нет. Будьте первым.</p>';
  }

  return reviews
    .map(
      (review) => `
        <article class="review">
          <div class="review-head">
            <strong>${escapeHtml(review.user.name)}</strong>
            <span class="review-rating" aria-label="Оценка ${review.rating} из 5">
              ${renderStars(review.rating)}
            </span>
          </div>
          <p>${escapeHtml(review.comment)}</p>
          <time datetime="${review.createdAt}">
            ${new Date(review.createdAt).toLocaleDateString('ru-RU')}
          </time>
        </article>
      `
    )
    .join('');
}

function bindReviewForm() {
  const form = document.getElementById('reviewForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const status = document.getElementById('reviewStatus');
    const payload = Object.fromEntries(new FormData(form));

    try {
      await apiFetch(`/api/products/${productId}/reviews`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      form.reset();
      status.textContent = 'Отзыв опубликован.';
      await loadReviews();
    } catch (err) {
      status.textContent = err.message;
    }
  });
}

async function loadReviews() {
  const reviewsList = document.getElementById('reviewsList');
  const reviewsSummary = document.getElementById('reviewsSummary');
  if (!reviewsList || !reviewsSummary) return;

  const { reviews } = await apiFetch(`/api/products/${productId}/reviews`);
  const average = reviews.length
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
    : 0;

  reviewsSummary.textContent = reviews.length
    ? `${average.toFixed(1)} / 5 · ${reviews.length} ${reviews.length === 1 ? 'отзыв' : 'отзывов'}`
    : 'Нет оценок';
  reviewsList.innerHTML = renderReviews(reviews);
}

async function loadProduct() {
  if (!productId) {
    container.innerHTML = '<p>Не указан ID товара</p>';
    return;
  }

  const { product } = await apiFetch(`/api/products/${productId}`);
  const user = await getAuthenticatedUser();
  const gallery = product.gallery?.length
    ? product.gallery
    : product.imageUrl
      ? [product.imageUrl]
      : [];

  container.innerHTML = `
    <div class="product-detail">
      <section class="product-gallery" aria-label="Изображения товара">
        ${
          gallery.length
            ? gallery
                .slice(0, 3)
                .map(
                  (url, index) => `
                    <figure class="gallery-step gallery-step-${index + 1}">
                      <img src="${escapeHtml(url)}" alt="${escapeHtml(product.title)} — вид ${index + 1}" />
                    </figure>
                  `
                )
                .join('')
            : '<div class="gallery-placeholder">Изображение не добавлено</div>'
        }
      </section>

      <section class="product-info">
        <span class="product-category">${escapeHtml(product.category)}</span>
        <h1>${escapeHtml(product.title)}</h1>
        <p class="product-description">${escapeHtml(product.description)}</p>
        <div class="product-meta">
          <span>В наличии: <strong>${product.stock}</strong></span>
          <span>Артикул: <strong>HW-${product.id}</strong></span>
        </div>
        <div class="product-buy">
          <strong>${formatKzt(product.price)}</strong>
          <button type="button" id="addBtn" ${product.stock <= 0 ? 'disabled' : ''}>
            ${product.stock <= 0 ? 'Нет в наличии' : 'Добавить в корзину'}
          </button>
        </div>
      </section>
    </div>

    <section class="reviews-section">
      <div class="reviews-heading">
        <div>
          <span>Отзывы покупателей</span>
          <h2>Что говорят после покупки</h2>
        </div>
        <strong id="reviewsSummary">Загрузка...</strong>
      </div>
      ${renderReviewForm(user)}
      <div id="reviewsList" class="reviews-list"></div>
    </section>
  `;

  const addBtn = document.getElementById('addBtn');
  addBtn?.addEventListener('click', () => {
    if (addItemToCart(product)) {
      showToast('Товар добавлен в корзину');
    } else {
      showToast('Достигнут доступный остаток товара', 'error');
    }
  });

  bindReviewForm();
  await loadReviews();
}

loadProduct().catch((err) => {
  container.innerHTML = `<p>${err.message}</p>`;
});
