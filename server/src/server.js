import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { initializeModels } from './models.js';

async function start() {
  const { MONGODB_URI, MONGODB_DATABASE, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, CLIENT_ORIGIN } = process.env;
  const port = Number(process.env.PORT || 5001);
  if (!MONGODB_URI) throw new Error('Set MONGODB_URI in server/.env.');
  const app = createApp({
    accessSecret: JWT_ACCESS_SECRET,
    refreshSecret: JWT_REFRESH_SECRET,
    origins: (CLIENT_ORIGIN || 'http://localhost:5174,http://127.0.0.1:5174').split(',').map((origin) => origin.trim()).filter(Boolean),
    secureCookies: process.env.NODE_ENV === 'production'
  });
  await mongoose.connect(MONGODB_URI, { dbName: MONGODB_DATABASE || 'ciphergate', serverSelectionTimeoutMS: 10000 });
  await initializeModels();
  await new Promise((resolve, reject) => {
    const server = app.listen(port, '127.0.0.1', resolve);
    server.once('error', reject);
  });
  console.log('CipherGate API listening on port', port);
}

start().catch(async (error) => {
  console.error(error.message.startsWith('Set MONGODB_URI') || error.message.startsWith('Configure two distinct')
    ? error.message
    : 'CipherGate could not start. Check MongoDB access and the configured port.');
  await mongoose.disconnect();
  process.exitCode = 1;
});
