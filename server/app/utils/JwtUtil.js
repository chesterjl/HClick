// server/app/utils/JwtUtil.js

const jwt = require('jsonwebtoken');

// Token payload = who the user is (id + role). Expiry comes from JWT_EXPIRES_IN.
// Algorithm is pinned so a token signed with another algorithm is never accepted.
const generateToken = (user) =>
  jwt.sign({ id: user._id.toString(), role: user.role }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });

// Throws if invalid or expired
const verifyToken = (token) => jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });

module.exports = { generateToken, verifyToken };
