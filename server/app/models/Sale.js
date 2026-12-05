// server/app/models/Sale.js

const mongoose = require('mongoose');
const { Schema } = mongoose;

const itemSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  name: { type: String, required: true },
  unitCost: { type: Number, min: 0 }, // cost price at the time of sale (older records don't have it)
  quantity: { type: Number, required: true, min: 1 },
  unitPrice: { type: Number, required: true, min: 0 },
  subtotal: { type: Number, required: true, min: 0 },
}, { _id: false });

const saleSchema = new Schema({
  invoiceNo: { type: String, required: true, unique: true },
  customerName: { type: String, trim: true },
  items: { type: [itemSchema], validate: (v) => v.length > 0 },
  totalAmount: { type: Number, required: true, min: 0 },
  paymentMethod: { type: String, enum: ['cash', 'card', 'gcash', 'bank'], default: 'cash' },
  soldBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

saleSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Sale', saleSchema);