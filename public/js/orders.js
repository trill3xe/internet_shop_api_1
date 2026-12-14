import { apiFetch, formatKzt, getAuthenticatedUser } from './api.js';
import { renderHeader } from './auth.js';

renderHeader();

const listEl = document.getElementById('ordersList');

const statusLabels = {
  PENDING: 'Ожидает подтверждения',
  PAID: 'Подтвержден',
  SHIPPED: 'Отправлен',
  CANCELLED: 'Отменен',
};

async function loadOrders() {
  if (!(await getAuthenticatedUser())) {
    window.location.href = '/auth.html';
    return;
  }

  const { orders } = await apiFetch('/api/orders/my');
  if (!orders.length) {
    listEl.innerHTML = '<p class="empty-state">Заказов пока нет</p>';
    return;
  }

  listEl.innerHTML = orders
    .map(
      (order) => `
      <article class="order-card">
        <div class="order-head">
          <strong>Заказ #${order.id}</strong>
          <span class="order-status status-${order.status.toLowerCase()}">
            ${statusLabels[order.status] || order.status}
          </span>
          <b>${formatKzt(order.total)}</b>
        </div>
        <ul class="order-items">
          ${order.items
            .map(
              (item) => `
              <li>
                ${item.product.imageUrl ? `<img src="${item.product.imageUrl}" alt="${item.product.title}" />` : ''}
                <span>${item.product.title} — ${item.product.description}</span>
                <span>Количество: ${item.quantity} · ${formatKzt(item.price)} за шт.</span>
              </li>`
            )
            .join('')}
        </ul>
      </article>
    `
    )
    .join('');
}

loadOrders().catch((err) => {
  listEl.innerHTML = `<p>${err.message}</p>`;
});