// server/app/controllers/PreorderController.js
// Owner AND staff (mounted with protect only in server.js)
const express = require('express');
const router = express.Router();
const PreorderService = require('../service/PreorderService');
const asyncHandler = require('../utils/asyncHandler');
const { validate } = require('../middleware/validate');
const schemas = require('../validators/schemas');
const audit = require('../utils/AuditUtil');

router.get('/', asyncHandler(async (req, res) => {
  const result = await PreorderService.getPreorders(req.query);
  res.status(200).json({ success: true, ...result });
}));

router.post('/', validate(schemas.preorder), asyncHandler(async (req, res) => {
  const data = await PreorderService.createPreorder(req.body, req.user.id);
  res.status(201).json({ success: true, message: 'Preorder created successfully', data });
}));

router.patch('/:id/status', validate(schemas.preorderStatus), asyncHandler(async (req, res) => {
  const data = await PreorderService.updateStatus(req.params.id, req.body.status, req.user.id);
  const message = data.status === 'received' ? 'Preorder received. Stock updated.' : 'Preorder cancelled.';
  audit.log(req.user, 'status', 'preorder', data._id, `Marked preorder ${data.referenceNo} as ${data.status}`);
  res.status(200).json({ success: true, message, data });
}));

module.exports = router;
