import { PrismaClient } from '@prisma/client';
import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';

const prisma = new PrismaClient();

function createError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function sanitizeUser(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function signToken(user) {
  if (!env.jwtSecret) {
    throw createError(500, 'Не задан JWT_SECRET');
  }
  return jwt.sign({ userId: user.id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

export async function register({ email, name, password }) {
  if (!email || !name || !password || String(password).length < 8) {
    throw createError(400, 'Передайте email, name и пароль длиной не менее 8 символов');
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (existing) {
    throw createError(400, 'Пользователь с таким email уже существует');
  }

  const passwordHash = await argon2.hash(String(password));
  const user = await prisma.user.create({
    data: {
      email: normalizedEmail,
      name: String(name).trim(),
      password: passwordHash,
      role: 'USER',
    },
  });

  const token = signToken(user);
  return { user: sanitizeUser(user), token };
}

export async function login({ email, password }) {
  if (!email || !password) {
    throw createError(400, 'Укажите email и пароль');
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (!user) {
    throw createError(401, 'Неверный email или пароль');
  }

  const isValid = await argon2.verify(user.password, String(password));
  if (!isValid) {
    throw createError(401, 'Неверный email или пароль');
  }

  const token = signToken(user);
  return { user: sanitizeUser(user), token };
}

export async function getProfile(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw createError(404, 'Пользователь не найден');
  }
  return sanitizeUser(user);
}