import { apiFetch, formatKzt, getAuthenticatedUser, getCart, saveCart, showToast } from './api.js';
import { renderHeader } from './auth.js';

renderHeader();

const listEl = document.getElementById('cartList');
const totalEl = document.getElementById('cartTotal');
const checkoutBtn = document.getElementById('checkoutBtn');

function renderCart() {
  const cart = getCart();
  if (!cart.length) {
    listEl.innerHTML = '<p class="empty-state">Корзина пуста</p>';
    totalEl.textContent = formatKzt(0);
    return;
  }

  listEl.innerHTML = cart
    .map(
      (item, idx) => `
      <div class="cart-item">
        ${item.imageUrl ? `<img class="cart-item-image" src="${item.imageUrl}" alt="${item.title}" />` : ''}
        <div class="cart-item-info">
          <strong>${item.title}</strong>
          <span>${formatKzt(item.price)} × ${item.quantity} = <b>${formatKzt(item.price * item.quantity)}</b></span>
        </div>
        <div class="quantity-controls">
          <button type="button" data-idx="${idx}" data-action="dec">−</button>
          <span>${item.quantity}</span>
          <button type="button" data-idx="${idx}" data-action="inc">+</button>
        </div>
        <button type="button" class="delete-button" data-idx="${idx}" data-action="del">Удалить</button>
      </div>
    `
    )
    .join('');

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  totalEl.textContent = formatKzt(total);

  listEl.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.idx);
      const action = btn.dataset.action;
      const nextCart = [...getCart()];

      if (action === 'inc') {
        const stock = Number(nextCart[idx].stock);
        if (Number.isInteger(stock) && stock >= 0 && nextCart[idx].quantity >= stock) {
          showToast('Достигнут доступный остаток товара', 'error');
          return;
        }
        nextCart[idx].quantity += 1;
      }
      if (action === 'dec') {
        nextCart[idx].quantity -= 1;
        if (nextCart[idx].quantity <= 0) nextCart.splice(idx, 1);
      }
      if (action === 'del') nextCart.splice(idx, 1);

      saveCart(nextCart);
      renderCart();
    });
  });
}

checkoutBtn.addEventListener('click', async () => {
  if (!(await getAuthenticatedUser())) {
    window.location.href = '/auth.html';
    return;
  }

  const cart = getCart();
  if (!cart.length) {
    showToast('Корзина пуста', 'error');
    return;
  }

  try {
    await apiFetch('/api/orders', {
      method: 'POST',
      body: JSON.stringify({
        items: cart.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
      }),
    });
    saveCart([]);
    renderCart();
    showToast('Заказ оформлен');
    window.location.href = '/orders.html';
  } catch (err) {
    showToast(err.message, 'error');
  }
});

renderCart();