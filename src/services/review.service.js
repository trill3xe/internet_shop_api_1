import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function createError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function parseProductId(id) {
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) {
    throw createError(400, 'Некорректный ID товара');
  }
  return productId;
}

export async function getProductReviews(productId) {
  const id = parseProductId(productId);
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) throw createError(404, 'Товар не найден');

  return prisma.review.findMany({
    where: { productId: id },
    orderBy: { createdAt: 'desc' },
    include: {
      user: {
        select: { name: true },
      },
    },
  });
}

export async function createProductReview(productId, userId, data) {
  const id = parseProductId(productId);
  const rating = Number(data.rating);
  const comment = String(data.comment ?? '').trim();

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw createError(400, 'Оценка должна быть целым числом от 1 до 5');
  }
  if (comment.length < 3 || comment.length > 1000) {
    throw createError(400, 'Комментарий должен содержать от 3 до 1000 символов');
  }

  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) throw createError(404, 'Товар не найден');

  try {
    return await prisma.review.create({
      data: {
        productId: id,
        userId,
        rating,
        comment,
      },
      include: {
        user: {
          select: { name: true },
        },
      },
    });
  } catch (err) {
    if (err?.code === 'P2002') {
      throw createError(409, 'Вы уже оставили отзыв об этом товаре');
    }
    throw err;
  }
}
