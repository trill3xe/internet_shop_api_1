import { addItemToCart, apiFetch, formatKzt, getAuthenticatedUser, showToast } from './api.js';
import { renderHeader } from './auth.js';

renderHeader();

const container = document.getElementById('productContainer');
const params = new URLSearchParams(window.location.search);
const productId = params.get('id');

let currentUser = null;
let currentReviews = [];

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

function getUserAlias(userId) {
  let hash = 2166136261;
  const value = String(userId);
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 6);
}

function renderReviewForm(user, ownReview) {
  if (!user) {
    return `
      <p class="review-login">
        Чтобы оставить отзыв, <a href="/auth.html">войдите в аккаунт</a>.
      </p>
    `;
  }

  if (ownReview) {
    return '<p class="review-login">Вы уже оставили отзыв. Его можно изменить или удалить ниже.</p>';
  }

  return `
    <form id="reviewForm" class="review-form" enctype="multipart/form-data">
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
      <label>
        Изображения (до 5)
        <input name="reviewImages" type="file" accept="image/jpeg,image/png,image/webp" multiple />
      </label>
      <button type="submit">Опубликовать отзыв</button>
      <p id="reviewStatus" role="status"></p>
    </form>
  `;
}

function renderReviews(reviews, user) {
  if (!reviews.length) {
    return '<p class="reviews-empty">Отзывов пока нет. Будьте первым.</p>';
  }

  return reviews
    .map(
      (review) => `
        <article class="review">
          <div class="review-head">
            <strong>${escapeHtml(review.user.name)} ${getUserAlias(review.user.id)}</strong>
            <span class="review-rating" aria-label="Оценка ${review.rating} из 5">
              ${renderStars(review.rating)}
            </span>
          </div>
          <p>${escapeHtml(review.comment)}</p>
          ${review.images?.length
            ? `<div class="review-images">${review.images
                .map((url) => `<img src="${escapeHtml(url)}" alt="Фото отзыва" />`)
                .join('')}</div>`
            : ''}
          <time datetime="${review.createdAt}">
            ${new Date(review.createdAt).toLocaleDateString('ru-RU')}
          </time>
          ${user?.id === review.user.id
            ? `<div class="review-actions">
                <button type="button" data-edit-review="${review.id}">Изменить</button>
                <button type="button" data-delete-review="${review.id}">Удалить</button>
              </div>`
            : ''}
        </article>
      `
    )
    .join('');
}

function bindReviewForm() {
  const form = document.getElementById('reviewForm');
  if (!form) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const status = document.getElementById('reviewStatus');

    try {
      await apiFetch(`/api/products/${productId}/reviews`, {
        method: 'POST',
        body: new FormData(form),
      });
      form.reset();
      status.textContent = 'Отзыв опубликован.';
      await loadReviews();
    } catch (err) {
      status.textContent = err.message;
    }
  });
}

function bindReviewActions() {
  document.querySelectorAll('[data-edit-review]').forEach((button) => {
    button.addEventListener('click', () => {
      const reviewId = Number(button.dataset.editReview);
      const review = currentReviews.find((item) => item.id === reviewId);
      if (!review) return;

      const card = button.closest('.review');
      card.innerHTML = `
        <form class="review-edit-form" data-review-edit="${review.id}" enctype="multipart/form-data">
          <label>Оценка
            <select name="rating" required>
              ${[5, 4, 3, 2, 1]
                .map((rating) => `<option value="${rating}" ${review.rating === rating ? 'selected' : ''}>${rating}</option>`)
                .join('')}
            </select>
          </label>
          <label>Отзыв
            <textarea name="comment" minlength="3" maxlength="1000" required>${escapeHtml(review.comment)}</textarea>
          </label>
          <label>Новые изображения (до 5)
            <input name="reviewImages" type="file" accept="image/jpeg,image/png,image/webp" multiple />
          </label>
          <div class="review-actions">
            <button type="submit">Сохранить</button>
            <button type="button" data-cancel-edit>Отмена</button>
          </div>
        </form>
      `;

      card.querySelector('[data-cancel-edit]').addEventListener('click', loadReviews);
      card.querySelector('[data-review-edit]').addEventListener('submit', async (event) => {
        event.preventDefault();
        try {
          await apiFetch(`/api/products/${productId}/reviews/${review.id}`, {
            method: 'PUT',
            body: new FormData(event.target),
          });
          showToast('Отзыв изменен');
          await loadReviews();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });
  });

  document.querySelectorAll('[data-delete-review]').forEach((button) => {
    button.addEventListener('click', async () => {
      try {
        await apiFetch(`/api/products/${productId}/reviews/${button.dataset.deleteReview}`, {
          method: 'DELETE',
        });
        showToast('Отзыв удален');
        await loadReviews();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

async function loadReviews() {
  const reviewsList = document.getElementById('reviewsList');
  const reviewsSummary = document.getElementById('reviewsSummary');
  if (!reviewsList || !reviewsSummary) return;

  const { reviews } = await apiFetch(`/api/products/${productId}/reviews`);
  currentReviews = reviews;
  const average = reviews.length
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
    : 0;

  reviewsSummary.textContent = reviews.length
    ? `${average.toFixed(1)} / 5 · ${reviews.length} ${reviews.length === 1 ? 'отзыв' : 'отзывов'}`
    : 'Нет оценок';
  reviewsList.innerHTML = renderReviews(reviews, currentUser);
  bindReviewActions();

  const reviewFormContainer = document.getElementById('reviewFormContainer');
  if (reviewFormContainer) {
    const ownReview = reviews.find((review) => review.user.id === currentUser?.id);
    reviewFormContainer.innerHTML = renderReviewForm(currentUser, ownReview);
    bindReviewForm();
  }
}

async function loadProduct() {
  if (!productId) {
    container.innerHTML = '<p>Не указан ID товара</p>';
    return;
  }

  const { product } = await apiFetch(`/api/products/${productId}`);
  currentUser = await getAuthenticatedUser();
  const reviewResponse = await apiFetch(`/api/products/${productId}/reviews`);
  currentReviews = reviewResponse.reviews;
  const ownReview = currentReviews.find((review) => review.user.id === currentUser?.id);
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
      <div id="reviewFormContainer">${renderReviewForm(currentUser, ownReview)}</div>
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
