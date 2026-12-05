// server/app/models/Purchase.js

const mongoose = require('mongoose');
const { Schema } = mongoose;

const itemSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  name: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  unitCost: { type: Number, required: true, min: 0 },
  subtotal: { type: Number, required: true, min: 0 },
}, { _id: false });

const purchaseSchema = new Schema({
  supplierId: { type: Schema.Types.ObjectId, ref: 'Supplier', required: true },
  referenceNo: { type: String, required: true, unique: true },
  items: { type: [itemSchema], validate: (v) => v.length > 0 },
  totalAmount: { type: Number, required: true, min: 0 },
  purchaseDate: { type: Date, default: Date.now },
  notes: { type: String, trim: true },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

purchaseSchema.index({ supplierId: 1, purchaseDate: -1 });

module.exports = mongoose.model('Purchase', purchaseSchema);