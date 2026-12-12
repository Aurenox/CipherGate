import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['user', 'admin'], default: 'user' }
}, { timestamps: true });

const sessionSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, required: true },
  refreshHash: { type: String, required: true },
  expiresAt: { type: Date, required: true, expires: 0 }
});

const User = mongoose.model('User', userSchema);
const Session = mongoose.model('Session', sessionSchema);

export async function initializeModels() {
  await Promise.all([User.init(), Session.init()]);
}

export const database = {
  createUser: (user) => User.create(user),
  findByEmail: (email) => User.findOne({ email }).select('+passwordHash'),
  findUser: (id) => User.findById(id),
  startSession: (session) => Session.create(session),
  findSession: (id, userId) => Session.exists({ _id: id, userId, expiresAt: { $gt: new Date() } }),
  rotateSession: (id, userId, previousHash, nextHash) => Session.findOneAndUpdate(
    { _id: id, userId, refreshHash: previousHash, expiresAt: { $gt: new Date() } },
    { refreshHash: nextHash }
  ),
  removeSession: (id, userId, refreshHash) => Session.deleteOne({ _id: id, userId, refreshHash })
};
