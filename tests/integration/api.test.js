import request from 'supertest';
import { jest } from '@jest/globals';
import { PrismaClient } from '@prisma/client';
import argon2 from 'argon2';
import app from '../../src/app.js';

const prisma = new PrismaClient();

jest.setTimeout(30000);

describe('Integration tests: API', () => {
  let userAgent;
  let adminAgent;
  let productId;
  let orderId;

  beforeAll(async () => {
    await prisma.review.deleteMany();
    await prisma.orderItem.deleteMany();
    await prisma.order.deleteMany();
    await prisma.product.deleteMany();
    await prisma.user.deleteMany();

    const adminPass = await argon2.hash('Admin123!');
    await prisma.user.create({
      data: {
        email: 'admin@test.local',
        name: 'Admin',
        password: adminPass,
        role: 'ADMIN',
      },
    });

    userAgent = request.agent(app);
    adminAgent = request.agent(app);

    await userAgent.post('/api/auth/register').send({
      email: 'buyer@test.local',
      name: 'Buyer',
      password: 'User123!',
    });

    await adminAgent.post('/api/auth/login').send({
      email: 'admin@test.local',
      password: 'Admin123!',
    });
  });

  afterAll(async () => {
    await prisma.review.deleteMany();
    await prisma.orderItem.deleteMany();
    await prisma.order.deleteMany();
    await prisma.product.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  test('200: GET /api/health возвращает ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  test('201: POST /api/auth/register создает пользователя', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'new@test.local',
      name: 'New User',
      password: 'Password123',
    });
    expect(res.status).toBe(201);
    expect(res.headers['set-cookie']).toBeDefined();
    expect(res.headers['set-cookie'][0]).toContain('HttpOnly');
    expect(res.body.token).toBeUndefined();
    expect(res.body.user.password).toBeUndefined();
  });

  test('400: POST /api/auth/register отклоняет невалидные данные', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'bad' });
    expect(res.status).toBe(400);
  });

  test('200: POST /api/auth/login устанавливает HttpOnly cookie', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'buyer@test.local',
      password: 'User123!',
    });
    expect(res.status).toBe(200);
    expect(res.headers['set-cookie']).toBeDefined();
    expect(res.body.token).toBeUndefined();
  });

  test('204: POST /api/auth/logout удаляет cookie', async () => {
    const logoutAgent = request.agent(app);
    await logoutAgent.post('/api/auth/login').send({
      email: 'buyer@test.local',
      password: 'User123!',
    });

    const logoutRes = await logoutAgent.post('/api/auth/logout');
    expect(logoutRes.status).toBe(204);

    const meRes = await logoutAgent.get('/api/auth/me');
    expect(meRes.status).toBe(401);
  });

  test('401: GET /api/auth/me без токена возвращает 401', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  test('403: POST /api/products обычным пользователем возвращает 403', async () => {
    const res = await userAgent
      .post('/api/products')
      .send({
        title: 'Test Item',
        description: 'Desc',
        category: 'tops',
        price: 50,
        stock: 5,
      });
    expect(res.status).toBe(403);
  });

  test('201: POST /api/products админом создает товар', async () => {
    const res = await adminAgent
      .post('/api/products')
      .field('title', 'Test Product')
      .field('description', 'Test product description')
      .field('category', 'test')
      .field('price', '200')
      .field('stock', '10')
      .attach('images', Buffer.from('first-image'), {
        filename: 'first.jpg',
        contentType: 'image/jpeg',
      })
      .attach('images', Buffer.from('second-image'), {
        filename: 'second.jpg',
        contentType: 'image/jpeg',
      });
    expect(res.status).toBe(201);
    productId = res.body.product.id;
    expect(res.body.product.gallery).toHaveLength(2);
    expect(res.body.product.imageUrl).toBe(res.body.product.gallery[0]);
  });

  test('200: GET /api/products возвращает список товаров', async () => {
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.products)).toBe(true);
  });

  test('404: GET /api/products/999999 возвращает 404', async () => {
    const res = await request(app).get('/api/products/999999');
    expect(res.status).toBe(404);
  });

  test('201: POST /api/products/:id/reviews создает отзыв', async () => {
    const res = await userAgent
      .post(`/api/products/${productId}/reviews`)
      .send({ rating: 5, comment: 'Отличный товар, работает быстро.' });
    expect(res.status).toBe(201);
    expect(res.body.review.rating).toBe(5);
    expect(res.body.review.user.name).toBe('Buyer');
  });

  test('200: GET /api/products/:id/reviews возвращает отзывы', async () => {
    const res = await request(app).get(`/api/products/${productId}/reviews`);
    expect(res.status).toBe(200);
    expect(res.body.reviews).toHaveLength(1);
  });

  test('409: повторный отзыв одного пользователя отклоняется', async () => {
    const res = await userAgent
      .post(`/api/products/${productId}/reviews`)
      .send({ rating: 4, comment: 'Повторный отзыв.' });
    expect(res.status).toBe(409);
  });

  test('201: POST /api/orders оформляет заказ пользователем', async () => {
    const res = await userAgent
      .post('/api/orders')
      .send({ items: [{ productId, quantity: 2 }] });
    expect(res.status).toBe(201);
    expect(res.body.order.total).toBe(400);
    orderId = res.body.order.id;
  });

  test('200: GET /api/orders/my возвращает заказы пользователя', async () => {
    const res = await userAgent.get('/api/orders/my');
    expect(res.status).toBe(200);
    expect(res.body.orders.length).toBeGreaterThan(0);
  });

  test('200: администратор подтверждает заказ', async () => {
    const res = await adminAgent
      .patch(`/api/orders/${orderId}/status`)
      .send({ status: 'PAID' });
    expect(res.status).toBe(200);
    expect(res.body.order.status).toBe('PAID');
  });

  test('200: администратор получает все заказы', async () => {
    const res = await adminAgent.get('/api/orders/admin');
    expect(res.status).toBe(200);
    expect(res.body.orders.length).toBeGreaterThan(0);
  });
});