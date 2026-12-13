import * as authService from '../services/auth.service.js';

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'strict',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
};

function setAuthCookie(res, token) {
  res.cookie('auth_token', token, COOKIE_OPTIONS);
}

export async function register(req, res, next) {
  try {
    const result = await authService.register(req.body);
    setAuthCookie(res, result.token);
    return res.status(201).json({ user: result.user });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const result = await authService.login(req.body);
    setAuthCookie(res, result.token);
    return res.status(200).json({ user: result.user });
  } catch (err) {
    return next(err);
  }

}

export function logout(_req, res) {
  res.clearCookie('auth_token', COOKIE_OPTIONS);
  return res.status(204).end();
}

export async function me(req, res, next) {
  try {
    const user = await authService.getProfile(req.user.id);
    return res.status(200).json({ user });
  } catch (err) {
    return next(err);
  }
}