// server/app/controllers/UserController.js
// Owner-only: enforced where the router is mounted in server.js
const express = require('express');
const router = express.Router();
const UserService = require('../service/UserService');
const asyncHandler = require('../utils/asyncHandler');
const { validate } = require('../middleware/validate');
const schemas = require('../validators/schemas');

router.get('/', asyncHandler(async (req, res) => {
  const result = await UserService.getUsers(req.query);
  res.status(200).json({ success: true, ...result });
}));

router.post('/', validate(schemas.createUser), asyncHandler(async (req, res) => {
  const data = await UserService.createStaff(req.body);
  res.status(201).json({ success: true, message: 'Staff account created', data });
}));

router.post('/:id/reset-password', validate(schemas.resetPassword), asyncHandler(async (req, res) => {
  const data = await UserService.resetPassword(req.params.id, req.body, req.user.id);
  res.status(200).json({ success: true, message: 'Password reset. The user must change it on next login.', data });
}));

router.patch('/:id/status', validate(schemas.userStatus), asyncHandler(async (req, res) => {
  const data = await UserService.setUserStatus(req.params.id, req.body, req.user.id);
  res.status(200).json({
    success: true,
    message: data.isActive ? 'Account reactivated' : 'Account deactivated',
    data,
  });
}));

module.exports = router;