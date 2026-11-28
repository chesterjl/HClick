// server/app/middleware/auth.js

const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../utils/JwtUtil');

// allowPasswordChange=true is used ONLY by the auth endpoint a user needs to replace a temporary password.
const buildProtect = (allowPasswordChange) =>
  asyncHandler(async (req, res, next) => {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) throw new ApiError(401, 'Not authenticated. Token missing.');

    let decoded;
    try {
      decoded = verifyToken(header.split(' ')[1]);
    } catch (err) {
      throw new ApiError(401, err.name === 'TokenExpiredError' ? 'Token expired. Please login again.' : 'Invalid token.');
    }

    const user = await User.findById(decoded.id);
    if (!user) throw new ApiError(401, 'User no longer exists.');
    if (!user.isActive) throw new ApiError(401, 'Account is inactive.');

    // Tokens issued before the last password change/reset are rejected (iat is in seconds)
    if (user.passwordChangedAt && decoded.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)) {
      throw new ApiError(401, 'Password was changed. Please login again.');
    }

    if (user.mustChangePassword && !allowPasswordChange) {
      throw new ApiError(403, 'You must change your temporary password first.', 'PASSWORD_CHANGE_REQUIRED');
    }

    req.user = user;
    next();
  });

const protect = buildProtect(false);
const protectAllowPasswordChange = buildProtect(true);

// Role-based access: authorize('owner'), authorize('staff', 'owner'), ...
const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to perform this action.'));
  }
  next();
};

module.exports = { protect, protectAllowPasswordChange, authorize };