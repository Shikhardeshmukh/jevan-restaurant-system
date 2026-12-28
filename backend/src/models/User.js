const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    restaurantId: { type: String, default: 'default', index: true },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    displayName: { type: String, required: true, trim: true },
    initials: { type: String, default: 'JV' },
    role: {
      type: String,
      enum: ['owner', 'admin', 'manager', 'store-manager', 'cashier', 'captain', 'kitchen'],
      default: 'captain',
    },
    allowedPortals: {
      type: [String],
      default: ['captain'],
    },
    phone: { type: String, default: '' },
    pinCode: { type: String, default: '' },
    assignedCounter: { type: String, default: '' },
    shiftTiming: { type: String, default: '11:00 AM - 10:30 PM' },
    status: { type: String, enum: ['Active', 'Off Duty', 'Suspended'], default: 'Active' },
    failedLoginAttempts: { type: Number, default: 0 },
    lockedUntil: { type: Date, default: null },
    tokenVersion: { type: Number, default: 0 },
    lastLogin: { type: Date },
  },
  { timestamps: true }
);

userSchema.methods.verifyPassword = async function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

userSchema.statics.hashPassword = async function (plain) {
  return bcrypt.hash(plain, 10);
};

module.exports = mongoose.model('User', userSchema);
