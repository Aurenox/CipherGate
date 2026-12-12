import { createHash, randomUUID } from 'node:crypto';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { database } from './models.js';

const sessionSeconds = 7 * 24 * 60 * 60;
const cookieName = 'ciphergate_refresh';
const issuer = 'ciphergate';
const audience = 'ciphergate-client';
const hashToken = (token) => createHash('sha256').update(token).digest('hex');
const publicUser = (user) => ({ id: String(user._id), email: user.email, role: user.role });
const emailOf = (body) => typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
const validPassword = (password) => typeof password === 'string'
  && [...password].length >= 12 && Buffer.byteLength(password, 'utf8') <= 72;

export function createApp({ accessSecret, refreshSecret, origins = [], secureCookies = false, webRoot, databaseReady = () => true, store = database }) {
  if (typeof accessSecret !== 'string' || typeof refreshSecret !== 'string'
    || Buffer.byteLength(accessSecret) < 32 || Buffer.byteLength(refreshSecret) < 32
    || accessSecret === refreshSecret) {
    throw new Error('Configure two distinct JWT secrets of at least 32 bytes each.');
  }

  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: origins, credentials: true }));
  app.use('/api', (_req, res, next) => {
    res.set({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    next();
  });
  app.use('/api/auth', (req, res, next) => {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.headers.origin && !origins.includes(req.headers.origin)) {
      return res.status(403).json({ message: 'Origin not allowed.' });
    }
    next();
  });
  app.use(express.json({ limit: '8kb' }));

  const cookieOptions = { httpOnly: true, secure: secureCookies, sameSite: 'lax', path: '/api/auth' };
  const claimsOptions = { issuer, audience };
  function issue(type, userId, sessionId, expiresIn) {
    const secret = type === 'access' ? accessSecret : refreshSecret;
    return jwt.sign({ type, sid: sessionId }, secret, {
      ...claimsOptions, algorithm: 'HS256', subject: userId, jwtid: randomUUID(), expiresIn
    });
  }
  function verify(type, token) {
    if (!token || token.length > 4096) return null;
    try {
      const secret = type === 'access' ? accessSecret : refreshSecret;
      const claims = jwt.verify(token, secret, { ...claimsOptions, algorithms: ['HS256'] });
      if (claims.type === type && typeof claims.sub === 'string' && typeof claims.sid === 'string') return claims;
    } catch {
      return null;
    }
    return null;
  }
  const refreshFrom = (req) => req.headers.cookie?.match(/(?:^|;\s*)ciphergate_refresh=([^;]+)/)?.[1];
  const unauthorized = (res) => res.status(401).json({ message: 'Authentication required.' });
  const dummyHash = bcrypt.hash(randomUUID(), 10);
  async function authenticate(req, res, next) {
    const token = req.headers.authorization?.match(/^Bearer ([^\s]+)$/i)?.[1];
    const claims = verify('access', token);
    if (!claims || !await store.findSession(claims.sid, claims.sub)) return unauthorized(res);
    const user = await store.findUser(claims.sub);
    if (!user) return unauthorized(res);
    req.user = publicUser(user);
    next();
  }

  app.get('/api/health', (_req, res) => databaseReady()
    ? res.json({ status: 'ok' })
    : res.status(503).json({ status: 'unavailable' }));

  app.post('/api/auth/register', async (req, res) => {
    const email = emailOf(req.body);
    const { password } = req.body ?? {};
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !validPassword(password)) {
      return res.status(400).json({ message: 'Provide an email and a password of at least 12 characters and at most 72 UTF-8 bytes.' });
    }
    try {
      const user = await store.createUser({ email, passwordHash: await bcrypt.hash(password, 10), role: 'user' });
      res.status(201).json({ user: publicUser(user) });
    } catch (error) {
      if (error.code === 11000) return res.status(409).json({ message: 'This email is already registered.' });
      throw error;
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    const email = emailOf(req.body);
    const { password } = req.body ?? {};
    if (!email || email.length > 254 || !validPassword(password)) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    const user = await store.findByEmail(email);
    if (!await bcrypt.compare(password, user?.passwordHash ?? await dummyHash) || !user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    const userId = String(user._id);
    const sessionId = randomUUID();
    const refreshToken = issue('refresh', userId, sessionId, sessionSeconds);
    await store.startSession({
      _id: sessionId, userId, refreshHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + sessionSeconds * 1000)
    });
    res.cookie(cookieName, refreshToken, { ...cookieOptions, maxAge: sessionSeconds * 1000 });
    res.json({ accessToken: issue('access', userId, sessionId, 900), user: publicUser(user) });
  });

  app.post('/api/auth/refresh', async (req, res) => {
    const previousToken = refreshFrom(req);
    const claims = verify('refresh', previousToken);
    if (!claims) return unauthorized(res);
    const secondsLeft = claims.exp - Math.floor(Date.now() / 1000);
    if (secondsLeft <= 0) return unauthorized(res);
    const user = await store.findUser(claims.sub);
    if (!user) return unauthorized(res);
    const nextToken = issue('refresh', claims.sub, claims.sid, secondsLeft);
    const updated = await store.rotateSession(claims.sid, claims.sub, hashToken(previousToken), hashToken(nextToken));
    if (!updated) return unauthorized(res);
    res.cookie(cookieName, nextToken, { ...cookieOptions, maxAge: secondsLeft * 1000 });
    res.json({ accessToken: issue('access', claims.sub, claims.sid, 900), user: publicUser(user) });
  });

  app.post('/api/auth/logout', async (req, res) => {
    const token = refreshFrom(req);
    const claims = verify('refresh', token);
    if (claims) await store.removeSession(claims.sid, claims.sub, hashToken(token));
    res.clearCookie(cookieName, cookieOptions);
    res.status(204).end();
  });

  app.get('/api/auth/me', authenticate, (req, res) => res.json({ user: req.user }));
  app.get('/api/admin', authenticate, (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Admin access required.' });
    res.json({ message: 'Admin access granted.' });
  });
  if (webRoot) {
    app.use(express.static(webRoot, { setHeaders(res) {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'");
    }}));
  }
  app.use((_req, res) => res.status(404).json({ message: 'Route not found.' }));
  app.use((error, _req, res, _next) => {
    if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON.' });
    if (error.type === 'entity.too.large') return res.status(413).json({ message: 'Request is too large.' });
    console.error('CipherGate request failed:', error.name);
    res.status(500).json({ message: 'Unable to complete the request.' });
  });
  return app;
}
