import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const SEARCH_ALIASES = {
  видюха: 'Видеокарты',
  видеокарта: 'Видеокарты',
  проц: 'Процессоры',
  процессор: 'Процессоры',
  оперативка: 'Оперативная память',
  винт: 'Жесткие диски',
  hdd: 'Жесткие диски',
  ссд: 'SSD',
  кулер: 'Кулеры для процессора',
  водянка: 'Системы водяного охлаждения',
};

function getSearchTerms(search) {
  if (search === undefined || search === null || String(search).trim() === '') {
    return [];
  }

  const normalized = String(search)
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ');

  return normalized
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((word) => word.match(/\p{L}+|\p{N}+/gu) || [])
    .map((term) => SEARCH_ALIASES[term] || term);
}

function createError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

export function buildProductFilter({ category, search, minPrice, maxPrice } = {}) {
  const where = {};

  if (category && String(category).trim() !== '') {
    where.category = String(category).trim();
  }

  const searchTerms = getSearchTerms(search);
  if (searchTerms.length) {
    where.AND = searchTerms.map((term) => ({
      OR: [
        { title: { contains: term, mode: 'insensitive' } },
        { description: { contains: term, mode: 'insensitive' } },
        { category: { contains: term, mode: 'insensitive' } },
      ],
    }));
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    where.price = {};
    if (minPrice !== undefined && minPrice !== '' && !Number.isNaN(Number(minPrice))) {
      where.price.gte = Number(minPrice);
    }
    if (maxPrice !== undefined && maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
      where.price.lte = Number(maxPrice);
    }
  }

  return where;
}

export async function getAllProducts(query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const where = buildProductFilter(query);

  const [products, total] = await prisma.$transaction([
    prisma.product.findMany({
      where,
      orderBy: { id: 'asc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.product.count({ where }),
  ]);

  return {
    products,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getProductById(id) {
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) {
    throw createError(400, 'Некорректный ID товара');
  }

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) {
    throw createError(404, 'Товар не найден');
  }
  return product;
}

export async function createProduct(data, filenames = []) {
  const price = Number(data.price);
  const stock = data.stock !== undefined ? Number(data.stock) : 0;

  if (
    !data.title ||
    !String(data.title).trim() ||
    !data.description ||
    !String(data.description).trim() ||
    !data.category ||
    !String(data.category).trim() ||
    Number.isNaN(price) ||
    price < 0
  ) {
    throw createError(400, 'Некорректные данные товара');
  }

  if (!Number.isInteger(stock) || stock < 0) {
    throw createError(400, 'Остаток должен быть целым неотрицательным числом');
  }

  return prisma.product.create({
    data: {
      title: String(data.title).trim(),
      description: String(data.description).trim(),
      category: String(data.category).trim(),
      price,
      stock,
      imageUrl: filenames.length ? `/uploads/${filenames[0]}` : null,
      gallery: filenames.map((filename) => `/uploads/${filename}`),
    },
  });
}

export async function updateProduct(id, data, filenames = []) {
  await getProductById(id);
  const productId = Number(id);

  const updateData = {};
  if (data.title !== undefined) {
    if (!String(data.title).trim()) throw createError(400, 'Название не может быть пустым');
    updateData.title = String(data.title).trim();
  }
  if (data.description !== undefined) {
    if (!String(data.description).trim()) throw createError(400, 'Описание не может быть пустым');
    updateData.description = String(data.description).trim();
  }
  if (data.category !== undefined) {
    if (!String(data.category).trim()) throw createError(400, 'Категория не может быть пустой');
    updateData.category = String(data.category).trim();
  }
  if (data.price !== undefined) {
    const price = Number(data.price);
    if (Number.isNaN(price) || price < 0) throw createError(400, 'Некорректная цена');
    updateData.price = price;
  }
  if (data.stock !== undefined) {
    const stock = Number(data.stock);
    if (!Number.isInteger(stock) || stock < 0) throw createError(400, 'Некорректный остаток');
    updateData.stock = stock;
  }
  if (filenames.length) {
    const gallery = filenames.map((filename) => `/uploads/${filename}`);
    updateData.imageUrl = gallery[0];
    updateData.gallery = gallery;
  }

  return prisma.product.update({
    where: { id: productId },
    data: updateData,
  });
}

export async function deleteProduct(id) {
  await getProductById(id);
  const productId = Number(id);
  await prisma.product.delete({ where: { id: productId } });
}