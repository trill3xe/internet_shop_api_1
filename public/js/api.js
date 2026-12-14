const USER_KEY = 'shop_user';
const CART_KEY = 'shop_cart';

export function setSession(user) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(USER_KEY);
}

export function getUser() {
  const raw = localStorage.getItem(USER_KEY);
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    clearSession();
    return null;
  }
}

export async function getAuthenticatedUser() {
  const res = await fetch('/api/auth/me', {
    credentials: 'same-origin',
  });

  if (res.status === 401 || res.status === 404) {
    clearSession();
    return null;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || 'Не удалось проверить авторизацию');
  }

  setSession(data.user);
  return data.user;
}

export function getCart() {
  const raw = localStorage.getItem(CART_KEY);
  return raw ? JSON.parse(raw) : [];
}

export function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartCounter();
}

export function addItemToCart(product) {
  const cart = getCart();
  const existing = cart.find((item) => item.productId === product.id);
  const stock = Number(product.stock);

  if (Number.isInteger(stock) && stock >= 0) {
    if (stock === 0 || (existing && existing.quantity >= stock)) {
      return false;
    }
  }

  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      productId: product.id,
      title: product.title,
      description: product.description,
      category: product.category,
      price: product.price,
      stock: product.stock,
      imageUrl: product.imageUrl,
      quantity: 1,
    });
  }
  saveCart(cart);
  return true;
}

export function updateCartCounter() {
  const el = document.getElementById('cartCount');
  if (!el) return;
  const totalQty = getCart().reduce((sum, item) => sum + item.quantity, 0);
  el.textContent = String(totalQty);
}

export function formatKzt(value) {
  return new Intl.NumberFormat('ru-KZ', {
    style: 'currency',
    currency: 'KZT',
    maximumFractionDigits: 0,
  }).format(Number(value));
}

export function showToast(message, type = 'success') {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    container.setAttribute('aria-live', 'polite');
    document.body.append(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.append(toast);

  requestAnimationFrame(() => toast.classList.add('is-visible'));
  setTimeout(() => {
    toast.classList.remove('is-visible');
    setTimeout(() => toast.remove(), 250);
  }, 3200);
}

export async function apiFetch(url, options = {}) {
  const { redirectOnUnauthorized = true, ...fetchOptions } = options;
  const headers = { ...(options.headers || {}) };
  if (!(fetchOptions.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(url, {
    ...fetchOptions,
    headers,
    credentials: 'same-origin',
  });

  if (res.status === 401) {
    clearSession();
    if (redirectOnUnauthorized) {
      window.location.href = '/auth.html';
    }
    throw new Error('Требуется вход в аккаунт');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || 'Ошибка запроса');
  }

  return data;
}