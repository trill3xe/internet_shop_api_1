import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const ORDER_STATUSES = new Set(['PENDING', 'PAID', 'SHIPPED', 'CANCELLED']);

function createError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

export function calculateOrderTotal(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw createError(400, 'Корзина пуста');
  }

  return items.reduce((sum, item) => {
    const price = Number(item.price);
    const quantity = Number(item.quantity);
    if (Number.isNaN(price) || price < 0 || !Number.isInteger(quantity) || quantity <= 0) {
      throw createError(400, 'Некорректные данные позиции заказа');
    }
    return sum + price * quantity;
  }, 0);
}

export async function createOrder(userId, items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw createError(400, 'Корзина пуста');
  }

  return prisma.$transaction(async (tx) => {
    const pricedItems = [];

    for (const item of items) {
      const productId = Number(item.productId);
      const quantity = Number(item.quantity);

      if (!Number.isInteger(productId) || productId <= 0 || !Number.isInteger(quantity) || quantity <= 0) {
        throw createError(400, 'Некорректный товар или количество');
      }

      const product = await tx.product.findUnique({ where: { id: productId } });
      if (!product) {
        throw createError(404, `Товар с ID ${productId} не найден`);
      }
      if (product.stock < quantity) {
        throw createError(400, `Недостаточно товара "${product.title}" на складе`);
      }

      await tx.product.update({
        where: { id: productId },
        data: { stock: { decrement: quantity } },
      });

      pricedItems.push({
        productId,
        quantity,
        price: product.price,
      });
    }

    const total = calculateOrderTotal(pricedItems);

    return tx.order.create({
      data: {
        userId,
        total,
        items: {
          create: pricedItems,
        },
      },
      include: {
        items: {
          include: { product: true },
        },
      },
    });
  });
}

export async function getUserOrders(userId) {
  return prisma.order.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    include: {
      items: {
        include: { product: true },
      },
    },
  });
}

export async function getAllOrders() {
  return prisma.order.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      user: {
        select: { id: true, name: true, email: true },
      },
      items: {
        include: { product: true },
      },
    },
  });
}

export async function updateOrderStatus(id, status) {
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    throw createError(400, 'Некорректный ID заказа');
  }
  if (!ORDER_STATUSES.has(status)) {
    throw createError(400, 'Некорректный статус заказа');
  }

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) {
    throw createError(404, 'Заказ не найден');
  }

  return prisma.order.update({
    where: { id: orderId },
    data: { status },
    include: {
      user: {
        select: { id: true, name: true, email: true },
      },
      items: {
        include: { product: true },
      },
    },
  });
}