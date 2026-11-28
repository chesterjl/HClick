// server/app/models/Preorder.js

const mongoose = require('mongoose');
const { Schema } = mongoose;

const itemSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  name: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  unitCost: { type: Number, required: true, min: 0 },
  subtotal: { type: Number, required: true, min: 0 },
}, { _id: false });

const preorderSchema = new Schema({
  supplierId: { type: Schema.Types.ObjectId, ref: 'Supplier', required: true, index: true },
  referenceNo: { type: String, required: true, unique: true },
  items: { type: [itemSchema], validate: (v) => v.length > 0 },
  totalAmount: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ['pending', 'received', 'cancelled'], default: 'pending', index: true },
  expectedDate: Date,
  notes: { type: String, trim: true },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  statusChangedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  receivedAt: Date, // set once, in the same transaction that adds the stock
  cancelledAt: Date,
}, { timestamps: true });

module.exports = mongoose.model('Preorder', preorderSchema);
