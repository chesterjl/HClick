// server/app/controllers/DashboardController.js
const express = require('express');
const router = express.Router();
const DashboardService = require('../service/DashboardService');
const asyncHandler = require('../utils/asyncHandler');

router.get('/', asyncHandler(async (req, res) => {
  const data = await DashboardService.getDashboard();
  res.status(200).json({ success: true, data });
}));

module.exports = router;