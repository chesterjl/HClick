// server/app/controllers/SaleController.js
const express = require('express');
const router = express.Router();
const SaleService = require('../service/SaleService');
const asyncHandler = require('../utils/asyncHandler');
const { validate } = require('../middleware/validate');
const schemas = require('../validators/schemas');
const audit = require('../utils/AuditUtil');
const { MANAGEMENT } = require('../config/constants');

const forUser = (user, s) => {
  if (MANAGEMENT.includes(user.role)) return s; // SaleController (add the MANAGEMENT import there too)
  const obj = typeof s.toJSON === 'function' ? s.toJSON() : s;
  return { ...obj, items: obj.items.map(({ unitCost, ...rest }) => rest) };
};

router.get('/', asyncHandler(async (req, res) => {
  const result = await SaleService.getSales(req.query);
  res.status(200).json({ success: true, ...result });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const data = await SaleService.getSaleById(req.params.id);
  res.status(200).json({ success: true, data: forUser(req.user, data) });   // GET /:id
}));

router.post('/', validate(schemas.sale), asyncHandler(async (req, res) => {
  const data = await SaleService.createSale(req.body, req.user.id);
  res.status(201).json({ success: true, message: 'Sale recorded successfully', data: forUser(req.user, data) });
}));

router.post('/:id/returns', validate(schemas.saleReturn), asyncHandler(async (req, res) => {
  const data = await SaleService.createReturn(req.params.id, req.body, req.user.id);
  audit.log(req.user, 'return', 'sale', req.params.id, `Recorded return for ${data.invoiceNo} (refund ${data.totalRefund})`);
  res.status(201).json({ success: true, message: 'Return recorded successfully', data: forUser(req.user, data) });
}));

module.exports = router;
