import { apiFetch, formatKzt, getAuthenticatedUser, showToast } from './api.js';
import { renderHeader } from './auth.js';

renderHeader();

const listEl = document.getElementById('adminList');
const createForm = document.getElementById('createForm');
const ordersListEl = document.getElementById('adminOrdersList');
const productSearchForm = document.getElementById('adminProductSearch');
const productSearchInput = document.getElementById('adminSearchInput');
const paginationEl = document.getElementById('adminPagination');

let productPage = 1;
let productSearch = '';

const orderStatusLabels = {
  PENDING: 'Ожидает подтверждения',
  PAID: 'Подтвержден',
  SHIPPED: 'Отправлен',
  CANCELLED: 'Отменен',
};

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

async function checkAdminAccess() {
  const user = await getAuthenticatedUser();
  if (!user) {
    window.location.href = '/auth.html';
    return false;
  }
  if (user.role !== 'ADMIN') {
    listEl.innerHTML = '<p>Доступ запрещен: требуется роль ADMIN</p>';
    createForm.style.display = 'none';
    return false;
  }
  return true;
}

async function loadAdminOrders() {
  const { orders } = await apiFetch('/api/orders/admin');
  if (!orders.length) {
    ordersListEl.innerHTML = '<p class="empty-state">Заказов пока нет</p>';
    return;
  }

  ordersListEl.innerHTML = orders
    .map(
      (order) => `
        <article class="order-card">
          <div class="order-head">
            <strong>Заказ #${order.id}</strong>
            <span>${escapeHtml(order.user.name)} · ${escapeHtml(order.user.email)}</span>
            <b>${formatKzt(order.total)}</b>
          </div>
          <ul class="order-items">
            ${order.items
              .map(
                (item) => `
                  <li>
                    ${item.product.imageUrl ? `<img src="${escapeHtml(item.product.imageUrl)}" alt="${escapeHtml(item.product.title)}" />` : ''}
                    <span>${escapeHtml(item.product.title)}</span>
                    <span>Количество: ${item.quantity} · ${formatKzt(item.price)} за шт.</span>
                  </li>`
              )
              .join('')}
          </ul>
          <div class="order-status-control">
            <label>Статус заказа
              <select data-order-status="${order.id}">
                ${Object.entries(orderStatusLabels)
                  .map(([value, label]) => `<option value="${value}" ${order.status === value ? 'selected' : ''}>${label}</option>`)
                  .join('')}
              </select>
            </label>
            ${order.status === 'PENDING'
              ? `<button type="button" data-confirm-order="${order.id}">Подтвердить заказ</button>`
              : ''}
            <button type="button" data-save-order="${order.id}">Сохранить статус</button>
          </div>
        </article>
      `
    )
    .join('');

  ordersListEl.querySelectorAll('[data-save-order]').forEach((button) => {
    button.addEventListener('click', async () => {
      const orderId = button.dataset.saveOrder;
      const select = ordersListEl.querySelector(`[data-order-status="${orderId}"]`);
      try {
        await apiFetch(`/api/orders/${orderId}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status: select.value }),
        });
        showToast('Статус заказа обновлен');
        await loadAdminOrders();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  ordersListEl.querySelectorAll('[data-confirm-order]').forEach((button) => {
    button.addEventListener('click', async () => {
      const orderId = button.dataset.confirmOrder;
      try {
        await apiFetch(`/api/orders/${orderId}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status: 'PAID' }),
        });
        showToast('Заказ подтвержден');
        await loadAdminOrders();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

async function loadProducts() {
  if (!(await checkAdminAccess())) return;

  await loadAdminOrders();
  const params = new URLSearchParams({
    page: String(productPage),
    limit: '10',
  });
  if (productSearch) params.set('search', productSearch);

  const { products, pagination } = await apiFetch(`/api/products?${params}`);
  listEl.innerHTML = products
    .map(
      (p) => `
      <form class="edit-product" data-edit-id="${p.id}">
        ${p.gallery?.length
          ? `<div class="admin-gallery">${p.gallery.map((url) =>
              `<img src="${escapeHtml(url)}" alt="${escapeHtml(p.title)}" />`
            ).join('')}</div>`
          : p.imageUrl
            ? `<img src="${escapeHtml(p.imageUrl)}" alt="${escapeHtml(p.title)}" />`
            : ''}
        <strong>#${p.id} Редактирование товара</strong>
        <label>Название<input name="title" type="text" value="${escapeHtml(p.title)}" required /></label>
        <label>Категория<input name="category" type="text" value="${escapeHtml(p.category)}" required /></label>
        <label>Описание<textarea name="description" required>${escapeHtml(p.description)}</textarea></label>
        <label>Цена, ₸<input name="price" type="number" step="1" value="${p.price}" required /></label>
        <label>Остаток<input name="stock" type="number" value="${p.stock}" required /></label>
        <label>Новые изображения (до 10)<input name="images" type="file"
          accept="image/jpeg,image/png,image/webp" multiple /></label>
        <div class="admin-actions">
          <button type="submit">Сохранить</button>
          <button type="button" data-del="${p.id}">Удалить</button>
        </div>
      </form>
    `
    )
    .join('');

  listEl.querySelectorAll('[data-edit-id]').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = form.dataset.editId;
      try {
        await apiFetch(`/api/products/${id}`, {
          method: 'PUT',
          body: new FormData(form),
        });
        await loadProducts();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  listEl.querySelectorAll('[data-del]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.del;
      try {
        await apiFetch(`/api/products/${id}`, { method: 'DELETE' });
        await loadProducts();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });

  paginationEl.innerHTML = `
    <button type="button" data-page="${pagination.page - 1}" ${pagination.page <= 1 ? 'disabled' : ''}>Назад</button>
    <span>Страница ${pagination.page} из ${pagination.totalPages || 1}</span>
    <button type="button" data-page="${pagination.page + 1}" ${pagination.page >= pagination.totalPages ? 'disabled' : ''}>Вперед</button>
  `;

  paginationEl.querySelectorAll('[data-page]').forEach((button) => {
    button.addEventListener('click', async () => {
      productPage = Number(button.dataset.page);
      await loadProducts();
      listEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
}

productSearchForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  productSearch = productSearchInput.value.trim();
  productPage = 1;
  await loadProducts();
});

createForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiFetch('/api/products', {
      method: 'POST',
      body: new FormData(createForm),
    });
    createForm.reset();
    await loadProducts();
  } catch (err) {
    showToast(err.message, 'error');
  }
});

loadProducts().catch((err) => showToast(err.message, 'error'));
