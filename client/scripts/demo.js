import { randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'vite';
import { createApp } from '../../server/src/app.js';

const host = '127.0.0.1';
const port = 5174;
const users = new Map();
const sessions = new Map();

const store = {
  createUser(input) {
    if (users.has(input.email)) throw Object.assign(new Error('Duplicate email'), { code: 11000 });
    const user = { ...input, _id: randomUUID() };
    users.set(user.email, user);
    return user;
  },
  findByEmail: (email) => users.get(email),
  findUser: (id) => [...users.values()].find((user) => user._id === id),
  startSession: (session) => sessions.set(session._id, session),
  findSession(id, userId) {
    const session = sessions.get(id);
    return session?.userId === userId && session.expiresAt > new Date();
  },
  rotateSession(id, userId, previousHash, nextHash) {
    const session = sessions.get(id);
    if (!this.findSession(id, userId) || session.refreshHash !== previousHash) return null;
    session.refreshHash = nextHash;
    return session;
  },
  removeSession(id, userId, hash) {
    const session = sessions.get(id);
    if (session?.userId === userId && session.refreshHash === hash) sessions.delete(id);
  }
};

const api = createApp({
  accessSecret: randomBytes(32).toString('hex'),
  refreshSecret: randomBytes(32).toString('hex'),
  origins: ['http://127.0.0.1:5174', 'http://localhost:5174'],
  store
}).listen(0, host);

try {
  await once(api, 'listening');
  const frontend = await createServer({
    server: {
      host, port, strictPort: true,
      proxy: { '/api': 'http://' + host + ':' + api.address().port }
    }
  });
  await frontend.listen();
  const health = await fetch('http://' + host + ':' + port + '/api/health');
  if (!health.ok || (await health.json()).status !== 'ok') throw new Error('API health check failed.');
  frontend.printUrls();
  console.log('Demo mode. Accounts are stored until you stop this process.');
} catch (error) {
  console.error('Cannot start CipherGate demo:', error.message);
  process.exit(1);
}
