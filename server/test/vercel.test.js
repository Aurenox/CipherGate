import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:http';
import test from 'node:test';
import bcrypt from 'bcryptjs';
import { createVercelHandler } from '../src/vercel.js';

test('Vercel gateway routes same-origin login and sets a secure refresh cookie', async (t) => {
  const password = 'fixture-password';
  const user = { _id: 'test-user', email: 'user@example.test', role: 'user', passwordHash: await bcrypt.hash(password, 10) };
  const origin = 'https://ciphergate-preview.vercel.app';
  const handler = createVercelHandler({
    env: {
      JWT_ACCESS_SECRET: randomBytes(32).toString('hex'),
      JWT_REFRESH_SECRET: randomBytes(32).toString('hex'),
      VERCEL_URL: 'ciphergate-preview.vercel.app'
    },
    prepareDatabase: async () => {},
    store: {
      findByEmail: async (email) => email === user.email ? user : null,
      startSession: async () => {}
    }
  });
  const server = createServer(handler).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port;

  assert.equal((await fetch(base + '/api/health')).status, 200);
  const response = await fetch(base + '/api/gateway?endpoint=login', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: user.email, password })
  });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('set-cookie'), /HttpOnly; Secure; SameSite=Lax/i);
  assert.equal((await response.json()).user.email, user.email);
  assert.equal((await fetch(base + '/api/gateway?endpoint=unknown')).status, 404);
});
