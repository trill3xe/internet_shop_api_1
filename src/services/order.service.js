import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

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