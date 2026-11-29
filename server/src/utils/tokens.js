import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function signAccessToken(user) {
  return jwt.sign(
    { sub: String(user._id || user.id), role: user.role },
    env.jwtAccessSecret,
    { expiresIn: env.accessTokenTtl }
  );
}

export function createRefreshToken(user) {
  return jwt.sign(
    { sub: String(user._id || user.id), jti: crypto.randomUUID() },
    env.jwtRefreshSecret,
    { expiresIn: env.refreshTokenTtl }
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtAccessSecret, { algorithms: ['HS256'] });
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, env.jwtRefreshSecret, { algorithms: ['HS256'] });
}

export function hashRefreshToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function refreshCookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    path: env.refreshCookiePath
  };
}

export function setRefreshCookie(res, token) {
  res.cookie(env.refreshCookieName, token, {
    ...refreshCookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

export function clearRefreshCookie(res) {
  res.clearCookie(env.refreshCookieName, refreshCookieOptions());
}

export function readRefreshCookie(req) {
  const cookies = req.headers.cookie;
  if (!cookies) return null;
  for (const part of cookies.split(';')) {
    const separator = part.indexOf('=');
    if (separator === -1) continue;
    const key = part.slice(0, separator).trim();
    if (key !== env.refreshCookieName) continue;
    try {
      return decodeURIComponent(part.slice(separator + 1).trim());
    } catch {
      return part.slice(separator + 1).trim();
    }
  }
  return null;
}
