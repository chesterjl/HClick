// server/app/controllers/BrandController.js

const express = require('express');
const router = express.Router();
const BrandService = require('../service/BrandService');
const asyncHandler = require('../utils/asyncHandler');
const { validate } = require('../middleware/validate');
const schemas = require('../validators/schemas');
const { authorize } = require('../middleware/auth');
const { MANAGEMENT } = require('../config/constants');
const managerUp = authorize(...MANAGEMENT);
const audit = require('../utils/AuditUtil');

router.get('/', asyncHandler(async (req, res) => {
  const data = await BrandService.getBrands();
  res.status(200).json({ success: true, data });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const data = await BrandService.getBrandById(req.params.id);
  res.status(200).json({ success: true, data });
}));

router.post('/', managerUp, validate(schemas.brand), asyncHandler(async (req, res) => {
  const data = await BrandService.createBrand(req.body);
  audit.log(req.user, 'create', 'brand', data._id, `Created brand ${data.name}`);
  res.status(201).json({ success: true, message: 'Brand created successfully', data });
}));

router.put('/:id', managerUp, validate(schemas.brand), asyncHandler(async (req, res) => {
  const data = await BrandService.updateBrand(req.params.id, req.body);
  audit.log(req.user, 'update', 'brand', data._id, `Renamed brand to ${data.name}`);
  res.status(200).json({ success: true, message: 'Brand updated successfully', data });
}));

router.delete('/:id', managerUp, asyncHandler(async (req, res) => {
  const b = await BrandService.deleteBrand(req.params.id);
  audit.log(req.user, 'delete', 'brand', b._id, `Deleted brand ${b.name}`);
  res.status(200).json({ success: true, message: 'Brand deleted successfully' });
}));

module.exports = router;