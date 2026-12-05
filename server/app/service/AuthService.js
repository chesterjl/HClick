// server/app/service/AuthService.js
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { generateToken } = require('../utils/JwtUtil');

// Compared when the email doesn't exist, so response time doesn't reveal which emails are registered
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

const authResponse = (user) => ({ token: generateToken(user), expiresIn: process.env.JWT_EXPIRES_IN || '1d', user });

// There is no public register: owners create staff accounts (UserService.createStaff)
const login = async (body) => {
  const { email, password } = body;
  const user = await User.findOne({ email }).select('+password');

  const passwordOk = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);

  // Same message for every failure so attackers can't tell which emails exist
  if (!user || !user.isActive || !passwordOk) {
    throw new ApiError(401, 'Invalid email or password');
  }

  return authResponse(user);
};

// Used for the forced first-login change. Returns a fresh token (older ones are rejected).
const changePassword = async (userId, body) => {
  const user = await User.findById(userId).select('+password');
  if (!user) throw new ApiError(401, 'User no longer exists.');

  // 400 (not 401) so the client doesn't treat a typo as an expired session
  if (!(await bcrypt.compare(body.currentPassword, user.password))) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  user.password = body.newPassword; // hashed by the pre-save hook
  user.mustChangePassword = false;
  await user.save();

  return authResponse(user);
};

const updateProfile = async (userId, body) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(401, 'User no longer exists.');
  user.name = body.name;
  if (body.phone !== undefined) user.phone = body.phone || undefined;
  await user.save(); // password untouched, so the bcrypt hook is skipped
  return user;
};

module.exports = { login, changePassword, updateProfile  };
