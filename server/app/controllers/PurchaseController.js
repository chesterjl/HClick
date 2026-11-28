// server/app/controllers/PurchaseController.js
// Owner-only: enforced where the router is mounted in server.js
const express = require('express');
const router = express.Router();
const PurchaseService = require('../service/PurchaseService');
const asyncHandler = require('../utils/asyncHandler');
const { validate } = require('../middleware/validate');
const schemas = require('../validators/schemas');

router.get('/', asyncHandler(async (req, res) => {
  const result = await PurchaseService.getPurchases(req.query);
  res.status(200).json({ success: true, ...result });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const data = await PurchaseService.getPurchaseById(req.params.id);
  res.status(200).json({ success: true, data });
}));

router.post('/', validate(schemas.purchase), asyncHandler(async (req, res) => {
  const data = await PurchaseService.createPurchase(req.body, req.user.id);
  res.status(201).json({ success: true, message: 'Purchase recorded successfully', data });
}));

module.exports = router;
