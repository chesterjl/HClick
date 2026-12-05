// server/app/models/SaleReturn.js

const mongoose = require('mongoose');
const { Schema } = mongoose;

const itemSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  name: { type: String, required: true },
  unitCost: { type: Number, min: 0 }, // cost price at the time of sale (older records don't have it)
  quantity: { type: Number, required: true, min: 1 },
  unitPrice: { type: Number, required: true, min: 0 },
  refundAmount: { type: Number, required: true, min: 0 },
}, { _id: false });

const saleReturnSchema = new Schema({
  saleId: { type: Schema.Types.ObjectId, ref: 'Sale', required: true, index: true },
  invoiceNo: { type: String, required: true },
  items: { type: [itemSchema], validate: (v) => v.length > 0 },
  reason: { type: String, trim: true },
  restocked: { type: Boolean, default: true }, // false = damaged/defective, stock is not increased
  totalRefund: { type: Number, required: true, min: 0 },
  processedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

saleReturnSchema.index({ createdAt: -1 });

module.exports = mongoose.model('SaleReturn', saleReturnSchema);
