// server/app/controllers/ProductController.js
const express = require('express');
const router = express.Router();
const ProductService = require('../service/ProductService');
const asyncHandler = require('../utils/asyncHandler');
const upload = require('../middleware/upload');
const { validate } = require('../middleware/validate');
const schemas = require('../validators/schemas');

router.get('/', asyncHandler(async (req, res) => {
  const result = await ProductService.getProducts(req.query);
  res.status(200).json({ success: true, ...result });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const data = await ProductService.getProductById(req.params.id);
  res.status(200).json({ success: true, data });
}));

// Order matters: authorize -> upload (multipart parsing) -> validate (needs parsed body)
router.post('/', upload.single('image'), validate(schemas.productCreate), asyncHandler(async (req, res) => {
  const data = await ProductService.createProduct(req.body, req.file);
  res.status(201).json({ success: true, message: 'Product created successfully', data });
}));

router.put('/:id', upload.single('image'), validate(schemas.productUpdate), asyncHandler(async (req, res) => {
  const data = await ProductService.updateProduct(req.params.id, req.body, req.file);
  res.status(200).json({ success: true, message: 'Product updated successfully', data });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  await ProductService.deleteProduct(req.params.id);
  res.status(200).json({ success: true, message: 'Product deleted successfully' });
}));

module.exports = router;