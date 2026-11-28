// server/app/controllers/CategoryController.js
const express = require('express');
const router = express.Router();
const CategoryService = require('../service/CategoryService');
const asyncHandler = require('../utils/asyncHandler');
const { validate } = require('../middleware/validate');
const schemas = require('../validators/schemas');

router.get('/', asyncHandler(async (req, res) => {
  const data = await CategoryService.getCategories();
  res.status(200).json({ success: true, data });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const data = await CategoryService.getCategoryById(req.params.id);
  res.status(200).json({ success: true, data });
}));

router.post('/', validate(schemas.category), asyncHandler(async (req, res) => {
  const data = await CategoryService.createCategory(req.body);
  res.status(201).json({ success: true, message: 'Category created successfully', data });
}));

router.put('/:id', validate(schemas.category), asyncHandler(async (req, res) => {
  const data = await CategoryService.updateCategory(req.params.id, req.body);
  res.status(200).json({ success: true, message: 'Category updated successfully', data });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  await CategoryService.deleteCategory(req.params.id);
  res.status(200).json({ success: true, message: 'Category deleted successfully' });
}));

module.exports = router;
