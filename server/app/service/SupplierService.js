// server/app/service/SupplierService.js
const Supplier = require('../models/Supplier');
const Product = require('../models/Product');
const Purchase = require('../models/Purchase');
const Preorder = require('../models/Preorder');
const ApiError = require('../utils/ApiError');
const { assertId } = require('../utils/IdUtil');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ids of suppliers referenced by products, purchases or preorders
const usedSupplierIds = async () => {
  const lists = await Promise.all([Product.distinct('supplierId'), Purchase.distinct('supplierId'), Preorder.distinct('supplierId')]);
  return new Set(lists.flat().filter(Boolean).map(String));
};

const getSuppliers = async (query) => {
  const { search } = query;
  const filter = search ? { name: new RegExp(escapeRegex(search), 'i') } : {};
  const [list, used] = await Promise.all([Supplier.find(filter).sort('name').lean(), usedSupplierIds()]);
  return list.map((s) => ({ ...s, inUse: used.has(String(s._id)) }));
};

const getSupplierById = async (id) => {
  assertId(id, 'supplier id');
  const supplier = await Supplier.findById(id);
  if (!supplier) throw new ApiError(404, 'Supplier not found.');
  return supplier;
};

const createSupplier = async (body) => {
  return Supplier.create(body);
};

const updateSupplier = async (id, body) => {
  assertId(id, 'supplier id');
  const supplier = await Supplier.findByIdAndUpdate(id, body, { new: true, runValidators: true });
  if (!supplier) throw new ApiError(404, 'Supplier not found.');
  return supplier;
};

const deleteSupplier = async (id) => {
  assertId(id, 'supplier id');
  if ((await usedSupplierIds()).has(id)) {
    throw new ApiError(409, 'Cannot delete: supplier is used by products, purchases or preorders. Set it inactive instead.');
  }
  const supplier = await Supplier.findByIdAndDelete(id);
  if (!supplier) throw new ApiError(404, 'Supplier not found.');
  return supplier;
};

module.exports = { getSuppliers, getSupplierById, createSupplier, updateSupplier, deleteSupplier };