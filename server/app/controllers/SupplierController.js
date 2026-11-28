// server/app/controllers/SupplierController.js
const express = require('express');
const router = express.Router();
const SupplierService = require('../service/SupplierService');
const asyncHandler = require('../utils/asyncHandler');
const { authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const schemas = require('../validators/schemas');
const { ROLES } = require('../config/constants');

router.get('/', asyncHandler(async (req, res) => {
  const data = await SupplierService.getSuppliers(req.query);
  res.status(200).json({ success: true, data });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const data = await SupplierService.getSupplierById(req.params.id);
  res.status(200).json({ success: true, data });
}));

router.post('/', authorize(ROLES.OWNER), validate(schemas.supplier), asyncHandler(async (req, res) => {
  const data = await SupplierService.createSupplier(req.body);
  res.status(201).json({ success: true, message: 'Supplier created successfully', data });
}));

router.put('/:id', authorize(ROLES.OWNER), validate(schemas.supplier.partial()), asyncHandler(async (req, res) => {
  const data = await SupplierService.updateSupplier(req.params.id, req.body);
  res.status(200).json({ success: true, message: 'Supplier updated successfully', data });
}));

router.delete('/:id', authorize(ROLES.OWNER), asyncHandler(async (req, res) => {
  await SupplierService.deleteSupplier(req.params.id);
  res.status(200).json({ success: true, message: 'Supplier deleted successfully' });
}));

module.exports = router;