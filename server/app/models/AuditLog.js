// server/app/models/AuditLog.js

const mongoose = require('mongoose');
const { Schema } = mongoose;

const auditLogSchema = new Schema({
  actor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  actorName: { type: String, required: true }, // snapshot, still readable if the user is renamed
  action: { type: String, enum: ['create', 'update', 'delete', 'adjust', 'status', 'reset_password', 'return'], required: true },
  entity: { type: String, enum: ['product', 'category', 'brand', 'supplier', 'user', 'preorder', 'purchase', 'sale'], required: true },
  entityId: { type: Schema.Types.ObjectId },
  summary: { type: String, required: true, maxlength: 300 },
}, { timestamps: { createdAt: true, updatedAt: false } });

auditLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 365 }); // keep 1 year

module.exports = mongoose.model('AuditLog', auditLogSchema);