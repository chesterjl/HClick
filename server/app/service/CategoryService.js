// server/app/service/CategoryService.js
const mongoose = require('mongoose');
const Category = require('../models/Category');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');

const NAME_CI = { locale: 'en', strength: 2 }; // case-insensitive compare
const assertNameFree = async (name, exceptId) => {
  const filter = exceptId ? { name, _id: { $ne: exceptId } } : { name };
  if (await Category.exists(filter).collation(NAME_CI)) throw new ApiError(409, `Category "${name}" already exists.`);
};

const assertId = (value, label = 'id') => {
  if (typeof value !== 'string' || !/^[a-f\d]{24}$/i.test(value) || !mongoose.isValidObjectId(value)) {
    throw new ApiError(400, `Invalid ${label}.`);
  }
};

const getCategoryById = async (id) => {
  assertId(id, 'category id');
  const category = await Category.findById(id);
  if (!category) throw new ApiError(404, 'Category not found.');
  return category;
};

const getCategories = async () => {
  const [categories, counts] = await Promise.all([
    Category.find().sort('name').lean(),
    Product.aggregate([{ $group: { _id: '$categoryId', n: { $sum: 1 } } }]),
  ]);
  const byId = new Map(counts.map((c) => [String(c._id), c.n]));
  return categories.map((c) => ({ ...c, productCount: byId.get(String(c._id)) ?? 0 }));
};

// body is already validated/stripped by zod (name only)
const createCategory = async (body) => {
  await assertNameFree(body.name);
  return Category.create(body);
};

const updateCategory = async (id, body) => {
  assertId(id, 'category id');
  await assertNameFree(body.name, id);
  const category = await Category.findByIdAndUpdate(id, body, { new: true, runValidators: true });
  if (!category) throw new ApiError(404, 'Category not found.');
  return category;
};

const deleteCategory = async (id) => {
  assertId(id, 'category id');
  if (await Product.exists({ categoryId: id })) {
    throw new ApiError(409, 'Cannot delete: category still has products.');
  }
  const category = await Category.findByIdAndDelete(id);
  if (!category) throw new ApiError(404, 'Category not found.');
  return category;
};

module.exports = {
  getCategoryById,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};