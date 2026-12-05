// server/app/service/AuditService.js

const AuditLog = require('../models/AuditLog');
const ApiError = require('../utils/ApiError');
const { DAY } = require('../utils/dates');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const manilaMidnight = (s) => new Date(`${s}T00:00:00+08:00`);

const getLogs = async (query) => {
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 15, 1), 100);
  const { search, entity, from, to } = query;

  const filter = {};
  if (entity) filter.entity = entity;
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ summary: regex }, { actorName: regex }];
  }
  if (from || to) {
    const start = from ? manilaMidnight(from) : null;
    const end = to ? new Date(manilaMidnight(to).getTime() + DAY) : null; // "to" is inclusive
    if (isNaN(start) || isNaN(end)) throw new ApiError(400, 'Invalid date.');
    if (start && end && start >= end) throw new ApiError(400, '"From" date must be on or before "to" date.');
    filter.createdAt = { ...(start && { $gte: start }), ...(end && { $lt: end }) };
  }

  const [data, total] = await Promise.all([
    AuditLog.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit).lean(),
    AuditLog.countDocuments(filter),
  ]);
  return { data, page, limit, total, totalPages: Math.ceil(total / limit) };
};

module.exports = { getLogs };