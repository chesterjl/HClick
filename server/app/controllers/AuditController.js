// server/app/controllers/AuditController.js

// Owner-only: enforced where the router is mounted in server.js
const express = require('express');
const router = express.Router();
const AuditService = require('../service/AuditService');
const asyncHandler = require('../utils/asyncHandler');

router.get('/', asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, ...(await AuditService.getLogs(req.query)) });
}));

module.exports = router;