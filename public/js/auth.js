import { apiFetch, clearSession, getAuthenticatedUser, getUser, showToast } from './api.js';

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

export async function renderHeader() {
  const cachedUser = getUser();

  const header = document.getElementById('siteHeader');
  if (!header) return;

  function render(user) {
    header.innerHTML = `
    <nav>
      <a href="/index.html">Каталог</a>
      <a href="/cart.html">Корзина</a>
      <a href="/orders.html">Мои заказы</a>
      ${user && user.role === 'ADMIN' ? '<a href="/admin.html">Админка</a>' : ''}
      ${!user ? '<a href="/auth.html">Вход / Регистрация</a>' : ''}
      <span id="userInfo">${user ? escapeHtml(user.name) : 'Гость'}</span>
      ${user ? '<button type="button" id="logoutBtn">Выйти</button>' : ''}
    </nav>
  `;

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async () => {
        try {
          await apiFetch('/api/auth/logout', { method: 'POST' });
          clearSession();
          window.location.href = '/auth.html';
        } catch (error) {
          showToast(error.message, 'error');
        }
      });
    }
  }

  render(cachedUser);

  try {
    render(await getAuthenticatedUser());
  } catch (error) {
    console.error(error);
    render(null);
  }
}