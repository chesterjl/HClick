// server/app/controllers/BrandController.js
const express = require('express');
const router = express.Router();
const BrandService = require('../service/BrandService');
const asyncHandler = require('../utils/asyncHandler');
const { validate } = require('../middleware/validate');
const schemas = require('../validators/schemas');

router.get('/', asyncHandler(async (req, res) => {
  const data = await BrandService.getBrands();
  res.status(200).json({ success: true, data });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const data = await BrandService.getBrandById(req.params.id);
  res.status(200).json({ success: true, data });
}));

router.post('/', validate(schemas.brand), asyncHandler(async (req, res) => {
  const data = await BrandService.createBrand(req.body);
  res.status(201).json({ success: true, message: 'Brand created successfully', data });
}));

router.put('/:id', validate(schemas.brand), asyncHandler(async (req, res) => {
  const data = await BrandService.updateBrand(req.params.id, req.body);
  res.status(200).json({ success: true, message: 'Brand updated successfully', data });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  await BrandService.deleteBrand(req.params.id);
  res.status(200).json({ success: true, message: 'Brand deleted successfully' });
}));

module.exports = router;