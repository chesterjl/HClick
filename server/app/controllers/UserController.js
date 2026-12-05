
// server/app/controllers/UserController.js
// Owner-only: enforced where the router is mounted in server.js
const express = require('express');
const router = express.Router();
const UserService = require('../service/UserService');
const asyncHandler = require('../utils/asyncHandler');
const { validate } = require('../middleware/validate');
const schemas = require('../validators/schemas');
const audit = require('../utils/AuditUtil');

router.get('/', asyncHandler(async (req, res) => {
  const result = await UserService.getUsers(req.query);
  res.status(200).json({ success: true, ...result });
}));

router.post('/', validate(schemas.createUser), asyncHandler(async (req, res) => {
  const data = await UserService.createStaff(req.body);
  audit.log(req.user, 'create', 'user', data._id, `Created staff account ${data.email}`);
  res.status(201).json({ success: true, message: 'Staff account created', data });
}));

router.post('/:id/reset-password', validate(schemas.resetPassword), asyncHandler(async (req, res) => {
  const data = await UserService.resetPassword(req.params.id, req.body, req.user.id);
  audit.log(req.user, 'reset_password', 'user', data._id, `Reset password for ${data.email}`);
  res.status(200).json({ success: true, message: 'Password reset. The user must change it on next login.', data });
}));

router.patch('/:id/status', validate(schemas.userStatus), asyncHandler(async (req, res) => {
  const data = await UserService.setUserStatus(req.params.id, req.body, req.user.id);
  audit.log(req.user, 'status', 'user', data._id, `${data.isActive ? 'Reactivated' : 'Deactivated'} account ${data.email}${req.body.reason ? ` (${req.body.reason})` : ''}`);
  res.status(200).json({
    success: true,
    message: data.isActive ? 'Account reactivated' : 'Account deactivated',
    data,
  });
}));

router.patch('/:id/role', validate(schemas.userRole), asyncHandler(async (req, res) => {
  const { user, from } = await UserService.setUserRole(req.params.id, req.body.role, req.user.id);
  audit.log(req.user, 'update', 'user', user._id, `Changed role of ${user.email} from ${from} to ${user.role}`);
  res.status(200).json({ success: true, message: `Role changed to ${user.role}. The user must log in again.`, data: user });
}));

module.exports = router;