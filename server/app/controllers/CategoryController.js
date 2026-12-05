// server/app/controllers/CategoryController.js

const express = require('express');
const router = express.Router();
const CategoryService = require('../service/CategoryService');
const asyncHandler = require('../utils/asyncHandler');
const { validate } = require('../middleware/validate');
const schemas = require('../validators/schemas');
const { authorize } = require('../middleware/auth');
const { MANAGEMENT } = require('../config/constants');
const managerUp = authorize(...MANAGEMENT);
const audit = require('../utils/AuditUtil');

router.get('/', asyncHandler(async (req, res) => {
  const data = await CategoryService.getCategories();
  res.status(200).json({ success: true, data });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const data = await CategoryService.getCategoryById(req.params.id);
  res.status(200).json({ success: true, data });
}));

router.post('/', managerUp, validate(schemas.category), asyncHandler(async (req, res) => {
  const data = await CategoryService.createCategory(req.body);
  audit.log(req.user, 'create', 'category', data._id, `Created category ${data.name}`);
  res.status(201).json({ success: true, message: 'Category created successfully', data });
}));

router.put('/:id', managerUp, validate(schemas.category), asyncHandler(async (req, res) => {
  const data = await CategoryService.updateCategory(req.params.id, req.body);
  audit.log(req.user, 'update', 'category', data._id, `Renamed category to ${data.name}`);
  res.status(200).json({ success: true, message: 'Category updated successfully', data });
}));

router.delete('/:id', managerUp, asyncHandler(async (req, res) => {
  const c = await CategoryService.deleteCategory(req.params.id);
  audit.log(req.user, 'delete', 'category', c._id, `Deleted category ${c.name}`);
  res.status(200).json({ success: true, message: 'Category deleted successfully' });
}));

module.exports = router;