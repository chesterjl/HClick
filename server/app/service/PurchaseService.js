// server/app/service/PurchaseService.js
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Purchase = require('../models/Purchase');
const Supplier = require('../models/Supplier');
const { logMovements, receiveUpdate } = require('./StockService'); // existing import, add receiveUpdate
const makeRef = require('../utils/RefUtil');
const ApiError = require('../utils/ApiError');
const { assertId } = require('../utils/IdUtil');

const round2 = (n) => Math.round(n * 100) / 100;

const createPurchase = async (body, userId) => {
  const { supplierId, items, referenceNo, ...rest } = body;

  if (!(await Supplier.exists({ _id: supplierId, isActive: true }))) {
    throw new ApiError(400, 'Supplier not found or inactive');
  }

  const ids = items.map((i) => i.productId);
  if (new Set(ids).size !== ids.length) throw new ApiError(400, 'Duplicate products in items');

  const products = await Product.find({ _id: { $in: ids }, supplierId, isActive: true }).select('name');
  if (products.length !== ids.length) throw new ApiError(400, 'All products must be active and belong to the selected supplier');
  const nameById = new Map(products.map((p) => [p.id, p.name]));

  const lineItems = items.map((i) => ({
    productId: i.productId,
    name: nameById.get(i.productId),
    quantity: i.quantity,
    unitCost: i.unitCost,
    subtotal: round2(i.quantity * i.unitCost),
  }));
  const totalAmount = round2(lineItems.reduce((sum, i) => sum + i.subtotal, 0));

  let purchase;
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      [purchase] = await Purchase.create(
        [{
          ...rest,
          supplierId,
          referenceNo: referenceNo ?? makeRef('PO'),
          items: lineItems,
          totalAmount,
          createdBy: userId,
        }],
        { session }
      );
      await Product.bulkWrite(
        lineItems.map((i) => ({
          updateOne: { filter: { _id: i.productId }, update: receiveUpdate(i) },
        })),
        { session }
      );
      await logMovements('purchase', purchase.referenceNo, userId, lineItems.map((i) => ({ productId: i.productId, change: i.quantity })), session);
    });
  } finally {
    await session.endSession();
  }

  return purchase;
};

const getPurchases = async (query) => {
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 100);
  const { supplierId } = query;
  const filter = supplierId ? { supplierId } : {};

  const [data, total] = await Promise.all([
    Purchase.find(filter)
      .select('-items') // keep the list light; details come from getPurchaseById
      .populate('supplierId', 'name')
      .populate('createdBy', 'name')
      .sort('-purchaseDate')
      .skip((page - 1) * limit)
      .limit(limit),
    Purchase.countDocuments(filter),
  ]);

  return { data, page, limit, total, totalPages: Math.ceil(total / limit) };
};

const getPurchaseById = async (id) => {
  assertId(id, 'purchase id');
  const purchase = await Purchase.findById(id)
    .populate('supplierId', 'name phone email')
    .populate('createdBy', 'name');
  if (!purchase) throw new ApiError(404, 'Purchase not found.');
  return purchase;
};

module.exports = { createPurchase, getPurchases, getPurchaseById };