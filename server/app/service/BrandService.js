// server/app/service/BrandService.js
const Brand = require('../models/Brand');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const { assertId } = require('../utils/IdUtil');

const NAME_CI = { locale: 'en', strength: 2 }; // case-insensitive compare
const assertNameFree = async (name, exceptId) => {
  const filter = exceptId ? { name, _id: { $ne: exceptId } } : { name };
  if (await Brand.exists(filter).collation(NAME_CI)) throw new ApiError(409, `Brand "${name}" already exists.`);
};

const getBrands = async () => {
  const [brands, counts] = await Promise.all([
    Brand.find().sort('name').lean(),
    Product.aggregate([{ $group: { _id: '$brandId', n: { $sum: 1 } } }]),
  ]);
  const byId = new Map(counts.map((c) => [String(c._id), c.n]));
  return brands.map((b) => ({ ...b, productCount: byId.get(String(b._id)) ?? 0 }));
};

const getBrandById = async (id) => {
  assertId(id, 'brand id');
  const brand = await Brand.findById(id);
  if (!brand) throw new ApiError(404, 'Brand not found.');
  return brand;
};

const createBrand = async (body) => {
  await assertNameFree(body.name);
  return Brand.create(body);
};

const updateBrand = async (id, body) => {
  assertId(id, 'brand id');
  await assertNameFree(body.name, id); 
  const brand = await Brand.findByIdAndUpdate(id, body, { new: true, runValidators: true });
  if (!brand) throw new ApiError(404, 'Brand not found.');
  return brand;
};

const deleteBrand = async (id) => {
  assertId(id, 'brand id');
  if (await Product.exists({ brandId: id })) {
    throw new ApiError(409, 'Cannot delete: brand still has products.');
  }
  const brand = await Brand.findByIdAndDelete(id);
  if (!brand) throw new ApiError(404, 'Brand not found.');
  return brand;
};

module.exports = { getBrands, getBrandById, createBrand, updateBrand, deleteBrand };