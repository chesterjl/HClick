// server/app/models/StockMovement.js

const mongoose = require('mongoose');
const { Schema } = mongoose;

const stockMovementSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  type: { type: String, enum: ['sale', 'return', 'purchase', 'preorder', 'adjustment'], required: true },
  change: { type: Number, required: true }, // +added / -removed
  reason: { type: String, enum: ['damaged', 'lost', 'found', 'recount', 'other'] }, // adjustments only
  note: { type: String, trim: true },
  refNo: { type: String }, // invoice / purchase / preorder number
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

stockMovementSchema.index({ productId: 1, createdAt: -1 });

module.exports = mongoose.model('StockMovement', stockMovementSchema);