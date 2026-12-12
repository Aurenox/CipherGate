import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { createApp } from '../src/app.js';

test('registration, login, session refresh, roles and logout', async (t) => {
  const users = new Map();
  const sessions = new Map();
  const store = {
    createUser({ email, passwordHash, role }) {
      if (users.has(email)) throw Object.assign(new Error('Duplicate'), { code: 11000 });
      const user = { _id: String(users.size + 1), email, passwordHash, role };
      users.set(email, user);
      return user;
    },
    findByEmail: (email) => users.get(email),
    findUser: (id) => [...users.values()].find((user) => user._id === id),
    startSession: (session) => sessions.set(session._id, session),
    findSession: (id, userId) => sessions.get(id)?.userId === userId,
    rotateSession(id, userId, previousHash, nextHash) {
      const session = sessions.get(id);
      if (session?.userId !== userId || session.refreshHash !== previousHash) return null;
      session.refreshHash = nextHash;
      return session;
    },
    removeSession(id, userId, refreshHash) {
      const session = sessions.get(id);
      if (session?.userId === userId && session.refreshHash === refreshHash) sessions.delete(id);
    }
  };
  const server = createApp({
    accessSecret: randomBytes(32).toString('hex'),
    refreshSecret: randomBytes(32).toString('hex'),
    store
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port;
  const post = (path, data, cookie) => fetch(base + '/api/auth/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: JSON.stringify(data)
  });
  const credentials = { email: 'student@example.test', password: 'A-example-password' };
  const register = await post('register', { ...credentials, role: 'admin' });
  assert.equal(register.status, 201);
  assert.deepEqual((await register.json()).user, { id: '1', email: credentials.email, role: 'user' });
  assert.notEqual(users.get(credentials.email).passwordHash, credentials.password);
  assert.equal((await post('register', credentials)).status, 409);
  assert.equal((await post('login', { ...credentials, password: 'incorrect-password' })).status, 401);

  const login = await post('login', credentials);
  assert.equal(login.status, 200);
  const { accessToken } = await login.json();
  const cookieHeader = login.headers.get('set-cookie');
  assert.match(cookieHeader, /HttpOnly/i);
  const cookie = cookieHeader.split(';')[0];
  const request = (path, token) => fetch(base + '/api/' + path, { headers: { Authorization: 'Bearer ' + token } });
  assert.equal((await request('auth/me', accessToken)).status, 200);
  assert.equal((await request('admin', accessToken)).status, 403);

  const refresh = await post('refresh', {}, cookie);
  assert.equal(refresh.status, 200);
  const nextCookie = refresh.headers.get('set-cookie').split(';')[0];
  const nextAccess = (await refresh.json()).accessToken;
  assert.notEqual(nextCookie, cookie);
  assert.equal((await post('refresh', {}, cookie)).status, 401);
  assert.equal((await post('logout', {}, nextCookie)).status, 204);
  assert.equal((await request('auth/me', nextAccess)).status, 401);
});
