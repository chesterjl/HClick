// server/app/controllers/ReportController.js
// Owner-only: enforced where the router is mounted in server.js
const express = require('express');
const router = express.Router();
const ReportService = require('../service/ReportService');
const asyncHandler = require('../utils/asyncHandler');
const { authorize } = require('../middleware/auth');
const { ROLES } = require('../config/constants');

const route = (path, fn, ...guards) =>
  router.get(path, ...guards, asyncHandler(async (req, res) => {
    res.status(200).json({ success: true, data: await fn(req.query) });
  }));

route('/staff', ReportService.getStaffReport, authorize(ROLES.OWNER)); // profit per person: owner only
route('/inventory', ReportService.getInventoryReport);
route('/returns', ReportService.getReturnsReport);

module.exports = router;