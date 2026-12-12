import mongoose from 'mongoose';
import { createApp } from './app.js';
import { initializeModels } from './models.js';

const routes = new Map(Object.entries({
  "health": "/api/health",
  "register": "/api/auth/register",
  "login": "/api/auth/login",
  "refresh": "/api/auth/refresh",
  "logout": "/api/auth/logout",
  "me": "/api/auth/me",
  "admin": "/api/admin"
}));
const allowedPaths = new Set(routes.values());
let connectionPromise;

async function connect(env) {
  if (connectionPromise) return connectionPromise;
  if (mongoose.connection.readyState === 1) return;

  if (!env.MONGODB_URI) throw new Error('MONGODB_URI is missing.');
  connectionPromise = (async () => {
    await mongoose.connect(env.MONGODB_URI, {
      dbName: env.MONGODB_DATABASE || 'ciphergate',
      serverSelectionTimeoutMS: 8000,
      maxPoolSize: 5
    });
    await initializeModels();
  })().catch(async (error) => {
    await mongoose.disconnect();
    throw error;
  }).finally(() => {
    connectionPromise = undefined;
  });

  return connectionPromise;
}

export function createVercelHandler({ env = process.env, prepareDatabase = () => connect(env), store } = {}) {
  const origins = (env.CLIENT_ORIGIN || '').split(',').map((origin) => origin.trim()).filter(Boolean);
  for (const host of [env.VERCEL_URL, env.VERCEL_PROJECT_PRODUCTION_URL, env.VERCEL_BRANCH_URL]) {
    if (host) origins.push('https://' + host);
  }

  let app;
  return async function handle(req, res) {
    const url = new URL(req.url, 'http://localhost');
    const path = allowedPaths.has(url.pathname) ? url.pathname : routes.get(url.searchParams.get('endpoint'));
    if (!path) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ message: 'Route not found.' }));
      return;
    }

    try {
      app ??= createApp({
        accessSecret: env.JWT_ACCESS_SECRET,
        refreshSecret: env.JWT_REFRESH_SECRET,
        origins,
        secureCookies: true,
        store
      });
      await prepareDatabase();
    } catch (error) {
      console.error('CipherGate API unavailable:', error.name);
      res.writeHead(503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ message: 'CipherGate API is temporarily unavailable.' }));
      return;
    }

    req.url = path;
    return app(req, res);
  };
}
