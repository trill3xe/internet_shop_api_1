import { apiFetch, clearSession, getAuthenticatedUser, getUser, showToast } from './api.js';

export async function renderHeader() {
  const cachedUser = getUser();

  const header = document.getElementById('siteHeader');
  if (!header) return;

  function render(user) {
    const roleLabel = user?.role === 'ADMIN' ? 'Администратор' : 'Клиент';
    header.innerHTML = `
    <nav>
      <a href="/index.html">Каталог</a>
      <a href="/cart.html">Корзина</a>
      <a href="/orders.html">Мои заказы</a>
      ${user && user.role === 'ADMIN' ? '<a href="/admin.html">Админка</a>' : ''}
      ${!user ? '<a href="/auth.html">Вход / Регистрация</a>' : ''}
      <span id="userInfo">${user ? `${user.name} (${roleLabel})` : 'Гость'}</span>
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