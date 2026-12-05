// server/app/service/UserService.js
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { assertId } = require('../utils/IdUtil');
const { ROLES } = require('../config/constants');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getUsers = async (query) => {
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 100);
  const { search, status } = query;

  const filter = {};
  if (status === 'active') filter.isActive = true;
  if (status === 'inactive') filter.isActive = false;
  if (typeof search === 'string' && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const [data, total] = await Promise.all([
    User.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter),
  ]);

  return { data, page, limit, total, totalPages: Math.ceil(total / limit) };
};

// Role is always staff, whatever the client sends (it is not even in the zod schema).
const createStaff = async (body) => {
  const { name, email, password } = body;
  if (await User.exists({ email })) throw new ApiError(409, 'Email is already registered.');
  return User.create({ name, email, password, role: ROLES.STAFF, mustChangePassword: true });
};

// Owner sets a new temporary password; the user must change it at next login and old sessions stop working.
const resetPassword = async (id, body, actorId) => {
  assertId(id, 'user id');
  const user = await User.findById(id);
  if (!user) throw new ApiError(404, 'User not found.');
  if (user.id === actorId) throw new ApiError(400, 'You cannot reset your own password here.');
  if (user.role === ROLES.OWNER) throw new ApiError(403, 'Owner passwords cannot be reset here.');

  user.password = body.password; // hashed by the pre-save hook (also stamps passwordChangedAt)
  user.mustChangePassword = true;
  await user.save();
  return user;
};

// Deactivate or reactivate (accounts are never deleted). body is validated by zod: { isActive, reason? }
const setUserStatus = async (id, body, actorId) => {
  assertId(id, 'user id');
  const { isActive, reason } = body;

  const user = await User.findById(id);
  if (!user) throw new ApiError(404, 'User not found.');

  // Safety rules so the owner can never lock themselves (or all owners) out
  if (user.id === actorId) throw new ApiError(400, 'You cannot change your own account status.');
  if (user.role === ROLES.OWNER) throw new ApiError(403, 'Owner accounts cannot be deactivated.');

  if (isActive) {
    user.isActive = true;
    user.suspensionReason = undefined; // undefined removes the field on save
    user.suspendedAt = undefined;
  } else {
    user.isActive = false;
    user.suspensionReason = reason || undefined;
    user.suspendedAt = new Date();
  }
  await user.save(); // password isn't modified, so the bcrypt hook is skipped
  return user;
};

const setUserRole = async (id, role, actorId) => {
  assertId(id, 'user id');
  const user = await User.findById(id);
  if (!user) throw new ApiError(404, 'User not found.');
  if (user.id === actorId) throw new ApiError(400, 'You cannot change your own role.');
  if (user.role === ROLES.OWNER) throw new ApiError(403, 'Owner role cannot be changed.');
  if (user.role === role) throw new ApiError(400, `User is already ${role}.`);
  const from = user.role;
  user.role = role;
  user.passwordChangedAt = new Date(); // old tokens are rejected, so the new role applies at next login
  await user.save();
  return { user, from };
};

module.exports = { getUsers, createStaff, resetPassword, setUserStatus, setUserRole };