
// server/app/controllers/ProductController.js
const express = require('express');
const router = express.Router();
const ProductService = require('../service/ProductService');
const StockService = require('../service/StockService');
const asyncHandler = require('../utils/asyncHandler');
const upload = require('../middleware/upload');
const { validate } = require('../middleware/validate');
const schemas = require('../validators/schemas');
const { authorize } = require('../middleware/auth');
const { MANAGEMENT } = require('../config/constants');
const managerUp = authorize(...MANAGEMENT);
const audit = require('../utils/AuditUtil');

const forUser = (user, p) => {
  if (MANAGEMENT.includes(user.role)) return p; 
  const { costPrice, ...rest } = p.toJSON();
  return rest;
};

router.get('/', asyncHandler(async (req, res) => {
  const result = await ProductService.getProducts(req.query);
  res.status(200).json({ success: true, ...result, data: result.data.map((p) => forUser(req.user, p)) });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const data = await ProductService.getProductById(req.params.id);
  res.status(200).json({ success: true, data: forUser(req.user, data) });
}));

// Order matters: authorize -> upload -> verify image -> validate
router.post('/', managerUp, upload.single('image'), upload.verifyImage, validate(schemas.productCreate), asyncHandler(async (req, res) => {
  const data = await ProductService.createProduct(req.body, req.file);
  audit.log(req.user, 'create', 'product', data._id, `Created product ${data.name} (${data.sku})`);
  res.status(201).json({ success: true, message: 'Product created successfully', data });
}));

router.put('/:id', managerUp, upload.single('image'), upload.verifyImage, validate(schemas.productUpdate), asyncHandler(async (req, res) => {
  const data = await ProductService.updateProduct(req.params.id, req.body, req.file);
  audit.log(req.user, 'update', 'product', data._id, `Updated product ${data.name} (${data.sku})`);
  res.status(200).json({ success: true, message: 'Product updated successfully', data });
}));

router.delete('/:id', managerUp, asyncHandler(async (req, res) => {
  const p = await ProductService.deleteProduct(req.params.id);
  audit.log(req.user, 'delete', 'product', p._id, `Deleted product ${p.name} (${p.sku})`);
  res.status(200).json({ success: true, message: 'Product deleted successfully' });
}));

router.post('/:id/adjust', managerUp, validate(schemas.stockAdjustment), asyncHandler(async (req, res) => {
  const data = await StockService.adjustStock(req.params.id, req.body, req.user.id);
  audit.log(req.user, 'adjust', 'product', data._id, `Adjusted stock of ${data.name} by ${req.body.change > 0 ? '+' : ''}${req.body.change} (${req.body.reason})`);
  res.status(201).json({ success: true, message: 'Stock adjusted', data });
}));

router.get('/:id/movements', managerUp, asyncHandler(async (req, res) => {
  const result = await StockService.getMovements(req.params.id, req.query);
  res.status(200).json({ success: true, ...result });
}));

module.exports = router;
