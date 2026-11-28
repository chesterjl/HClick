// server/app/models/Brand.js
const mongoose = require('mongoose');
const { Schema } = mongoose;

const brandSchema = new Schema({
  name: { type: String, required: true, unique: true, trim: true },
}, { timestamps: true });

module.exports = mongoose.model('Brand', brandSchema);