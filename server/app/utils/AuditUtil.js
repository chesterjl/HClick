// server/app/utils/AuditUtil.js

const AuditLog = require('../models/AuditLog');

// Fire-and-forget: never awaited, so a logging error can't break the real action
const log = (user, action, entity, entityId, summary) =>
  AuditLog.create({ actor: user._id, actorName: user.name, action, entity, entityId, summary: String(summary).slice(0, 300) })
    .catch((err) => console.error('Audit log failed:', err.message));

module.exports = { log };