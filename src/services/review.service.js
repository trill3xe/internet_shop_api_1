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
        select: { id: true, name: true },
      },
    },
  });
}

function includeReviewUser() {
  return {
    user: {
      select: { id: true, name: true },
    },
  };
}

export async function createProductReview(productId, userId, data, filenames = []) {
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
        images: filenames.map((filename) => `/uploads/${filename}`),
      },
      include: includeReviewUser(),
    });
  } catch (err) {
    if (err?.code === 'P2002') {
      throw createError(409, 'Вы уже оставили отзыв об этом товаре');
    }
    throw err;
  }
}

export async function updateProductReview(productId, reviewId, userId, data, filenames = []) {
  const id = parseProductId(productId);
  const parsedReviewId = Number(reviewId);
  const rating = Number(data.rating);
  const comment = String(data.comment ?? '').trim();

  if (!Number.isInteger(parsedReviewId) || parsedReviewId <= 0) {
    throw createError(400, 'Некорректный ID отзыва');
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw createError(400, 'Оценка должна быть целым числом от 1 до 5');
  }
  if (comment.length < 3 || comment.length > 1000) {
    throw createError(400, 'Комментарий должен содержать от 3 до 1000 символов');
  }

  const review = await prisma.review.findFirst({
    where: { id: parsedReviewId, productId: id, userId },
  });
  if (!review) {
    throw createError(404, 'Отзыв не найден или нет прав на его изменение');
  }

  const updateData = { rating, comment };
  if (filenames.length) {
    updateData.images = filenames.map((filename) => `/uploads/${filename}`);
  }

  return prisma.review.update({
    where: { id: parsedReviewId },
    data: updateData,
    include: includeReviewUser(),
  });
}

export async function deleteProductReview(productId, reviewId, userId) {
  const id = parseProductId(productId);
  const parsedReviewId = Number(reviewId);
  if (!Number.isInteger(parsedReviewId) || parsedReviewId <= 0) {
    throw createError(400, 'Некорректный ID отзыва');
  }

  const review = await prisma.review.findFirst({
    where: { id: parsedReviewId, productId: id, userId },
  });
  if (!review) {
    throw createError(404, 'Отзыв не найден или нет прав на его удаление');
  }

  await prisma.review.delete({ where: { id: parsedReviewId } });
}
