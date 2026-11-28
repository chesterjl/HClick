// server/app/models/User.js

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { ROLES } = require('../config/constants');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Invalid email'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false
    },
    role: { type: String, enum: Object.values(ROLES), default: ROLES.STAFF },
    phone: { type: String, trim: true },
    address: { type: String, },

    // Admin suspension: a suspended user cannot log in or call any protected route.
    isActive: { type: Boolean, default: true, index: true },
    suspensionReason: { type: String, trim: true },
    suspendedAt: Date,

    // Owner-created accounts start with a temporary password that must be replaced on first login.
    mustChangePassword: { type: Boolean, default: false },
    passwordChangedAt: Date, // sessions issued before this are rejected

  },
  { timestamps: true }
);

// Hash only when the password changed. (findByIdAndUpdate skips this hook: use .save() to change passwords.)
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
  if (!this.isNew) this.passwordChangedAt = new Date();
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.passwordChangedAt;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);