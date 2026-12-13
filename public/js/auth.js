import { apiFetch, clearSession, getAuthenticatedUser, getUser, updateCartCounter } from './api.js';

export async function renderHeader() {
  const cachedUser = getUser();

  const header = document.getElementById('siteHeader');
  if (!header) return;

  function render(user) {
    header.innerHTML = `
    <nav>
      <a href="/index.html">Каталог</a>
      <a href="/cart.html">Корзина (<span id="cartCount">0</span>)</a>
      <a href="/orders.html">Мои заказы</a>
      ${user && user.role === 'ADMIN' ? '<a href="/admin.html">Админка</a>' : ''}
      ${!user ? '<a href="/auth.html">Вход / Регистрация</a>' : ''}
      <span id="userInfo">${user ? `${user.name} (${user.role})` : 'Гость'}</span>
      ${user ? '<button type="button" id="logoutBtn">Выйти</button>' : ''}
    </nav>
  `;

    updateCartCounter();

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async () => {
        try {
          await apiFetch('/api/auth/logout', { method: 'POST' });
          clearSession();
          window.location.href = '/auth.html';
        } catch (error) {
          alert(error.message);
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