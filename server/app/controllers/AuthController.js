// server/app/controllers/AuthController.js
const express = require('express');
const router = express.Router();
const AuthService = require('../service/AuthService');
const { validate } = require('../middleware/validate');
const { protectAllowPasswordChange } = require('../middleware/auth');
const schemas = require('../validators/schemas');
const asyncHandler = require('../utils/asyncHandler');

router.post('/login', validate(schemas.login), asyncHandler(async (req, res) => {
  const data = await AuthService.login(req.body);
  res.status(200).json({ success: true, message: 'Login successful', ...data });
}));

// The only protected endpoint a user with a temporary password may call
router.post('/change-password', protectAllowPasswordChange, validate(schemas.changePassword), asyncHandler(async (req, res) => {
  const data = await AuthService.changePassword(req.user.id, req.body);
  res.status(200).json({ success: true, message: 'Password changed successfully', ...data });
}));

module.exports = router;
