// server/app/models/Product.js

const mongoose = require('mongoose');
const { Schema } = mongoose;

const productSchema = new Schema({
  categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
  brandId: { type: Schema.Types.ObjectId, ref: 'Brand', required: true },
  supplierId: { type: Schema.Types.ObjectId, ref: 'Supplier' },
  name: { type: String, required: true, trim: true },
  sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
  description: { type: String, trim: true },
  imageUrl: { type: String, trim: true },       // Cloudinary secure_url
  imagePublicId: { type: String, trim: true },  // needed to delete/replace the image later
  stock: { type: Number, default: 0, min: 0 },
  reorderLevel: { type: Number, default: 5, min: 0 },
  costPrice: { type: Number, required: true, min: 0 },
  price: { type: Number, required: true, min: 0 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

productSchema.index({ categoryId: 1 });
productSchema.index({ brandId: 1 });
productSchema.index({ supplierId: 1 });

module.exports = mongoose.model('Product', productSchema);