import { apiFetch, getAuthenticatedUser } from './api.js';
import { renderHeader } from './auth.js';

renderHeader();

const listEl = document.getElementById('adminList');
const createForm = document.getElementById('createForm');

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
  if (!user || user.role !== 'ADMIN') {
    listEl.innerHTML = '<p>Доступ запрещен: требуется роль ADMIN</p>';
    createForm.style.display = 'none';
    return false;
  }
  return true;
}

async function loadProducts() {
  if (!(await checkAdminAccess())) return;

  const { products } = await apiFetch('/api/products');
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
        alert(err.message);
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
        alert(err.message);
      }
    });
  });
}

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
    alert(err.message);
  }
});

loadProducts().catch((err) => alert(err.message));