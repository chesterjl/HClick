// server/app/controllers/SupplierController.js
const express = require('express');
const router = express.Router();
const SupplierService = require('../service/SupplierService');
const asyncHandler = require('../utils/asyncHandler');
const { validate } = require('../middleware/validate');
const schemas = require('../validators/schemas');

router.get('/', asyncHandler(async (req, res) => {
  const data = await SupplierService.getSuppliers(req.query);
  res.status(200).json({ success: true, data });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const data = await SupplierService.getSupplierById(req.params.id);
  res.status(200).json({ success: true, data });
}));

router.post('/', validate(schemas.supplier), asyncHandler(async (req, res) => {
  const data = await SupplierService.createSupplier(req.body);
  res.status(201).json({ success: true, message: 'Supplier created successfully', data });
}));

router.put('/:id', validate(schemas.supplier.partial()), asyncHandler(async (req, res) => {
  const data = await SupplierService.updateSupplier(req.params.id, req.body);
  res.status(200).json({ success: true, message: 'Supplier updated successfully', data });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  await SupplierService.deleteSupplier(req.params.id);
  res.status(200).json({ success: true, message: 'Supplier deleted successfully' });
}));

module.exports = router;