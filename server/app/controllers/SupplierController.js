// server/app/controllers/SupplierController.js

const express = require('express');
const router = express.Router();
const SupplierService = require('../service/SupplierService');
const asyncHandler = require('../utils/asyncHandler');
const { validate } = require('../middleware/validate');
const schemas = require('../validators/schemas');
const { authorize } = require('../middleware/auth');
const { MANAGEMENT } = require('../config/constants');
const managerUp = authorize(...MANAGEMENT);
const audit = require('../utils/AuditUtil');

router.get('/', asyncHandler(async (req, res) => {
  const data = await SupplierService.getSuppliers(req.query);
  res.status(200).json({ success: true, data });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const data = await SupplierService.getSupplierById(req.params.id);
  res.status(200).json({ success: true, data });
}));

router.post('/', managerUp, validate(schemas.supplier), asyncHandler(async (req, res) => {
  const data = await SupplierService.createSupplier(req.body);
  audit.log(req.user, 'create', 'supplier', data._id, `Created supplier ${data.name}`);
  res.status(201).json({ success: true, message: 'Supplier created successfully', data });
}));

router.put('/:id', managerUp, validate(schemas.supplier.partial()), asyncHandler(async (req, res) => {
  const data = await SupplierService.updateSupplier(req.params.id, req.body);
  audit.log(req.user, 'update', 'supplier', data._id, `Updated supplier ${data.name}`);
  res.status(200).json({ success: true, message: 'Supplier updated successfully', data });
}));

router.delete('/:id', managerUp, asyncHandler(async (req, res) => {
  const s = await SupplierService.deleteSupplier(req.params.id);
  audit.log(req.user, 'delete', 'supplier', s._id, `Deleted supplier ${s.name}`);
  res.status(200).json({ success: true, message: 'Supplier deleted successfully' });
}));

module.exports = router;
