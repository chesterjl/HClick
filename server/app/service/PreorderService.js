// server/app/service/PreorderService.js
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Preorder = require('../models/Preorder');
const Supplier = require('../models/Supplier');
const { logMovements, receiveUpdate } = require('./StockService'); // existing import, add receiveUpdate
const makeRef = require('../utils/RefUtil');
const ApiError = require('../utils/ApiError');
const { assertId } = require('../utils/IdUtil');
const Purchase = require('../models/Purchase');

const round2 = (n) => Math.round(n * 100) / 100;
const STATUSES = ['pending', 'received', 'cancelled'];

const createPreorder = async (body, userId) => {
  const { supplierId, items, ...rest } = body;

  if (!(await Supplier.exists({ _id: supplierId, isActive: true }))) {
    throw new ApiError(400, 'Supplier not found or inactive');
  }

  const ids = items.map((i) => i.productId);
  if (new Set(ids).size !== ids.length) throw new ApiError(400, 'Duplicate products in items');

  // Only this supplier's products can be preordered from them
  const products = await Product.find({ _id: { $in: ids }, supplierId }).select('name');
  if (products.length !== ids.length) throw new ApiError(400, 'All products must belong to the selected supplier');
  const nameById = new Map(products.map((p) => [p.id, p.name]));

  const lineItems = items.map((i) => ({
    productId: i.productId,
    name: nameById.get(i.productId),
    quantity: i.quantity,
    unitCost: i.unitCost,
    subtotal: round2(i.quantity * i.unitCost),
  }));

  return Preorder.create({
    ...rest,
    supplierId,
    referenceNo: makeRef('PRE'),
    items: lineItems,
    totalAmount: round2(lineItems.reduce((sum, i) => sum + i.subtotal, 0)),
    createdBy: userId,
  });
};

const getPreorders = async (query) => {
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 100);
  const { supplierId, status } = query;

  const filter = {};
  if (supplierId) { assertId(supplierId, 'supplier id'); filter.supplierId = supplierId; }
  if (status) {
    if (!STATUSES.includes(status)) throw new ApiError(400, 'Invalid status.');
    filter.status = status;
  }

  const [data, total] = await Promise.all([
    Preorder.find(filter)
      .populate('supplierId', 'name')
      .populate('createdBy', 'name')
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(limit),
    Preorder.countDocuments(filter),
  ]);

  return { data, page, limit, total, totalPages: Math.ceil(total / limit) };
};

// pending -> received | cancelled. Both are final.
// Stock is added only by the atomic "pending -> received" update, so it can never be added twice.
const updateStatus = async (id, status, userId) => {
  assertId(id, 'preorder id');
  const current = await Preorder.findById(id).select('status');
  if (!current) throw new ApiError(404, 'Preorder not found.');
  if (current.status !== 'pending') throw new ApiError(409, `Preorder is already ${current.status}.`);

  let updated;
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const set = { status, statusChangedBy: userId, ...(status === 'received' ? { receivedAt: new Date() } : { cancelledAt: new Date() }) };
      updated = await Preorder.findOneAndUpdate({ _id: id, status: 'pending' }, { $set: set }, { new: true, session });
      if (!updated) throw new ApiError(409, 'Preorder status was already changed.'); // lost a race: nothing is added

      if (status === 'received') {
        await Product.bulkWrite(
          updated.items.map((i) => ({updateOne: { filter: { _id: i.productId }, update: receiveUpdate(i) }})),
          { session }
        );
        await Purchase.create([{
          supplierId: updated.supplierId,
          referenceNo: updated.referenceNo,          // PRE-..., stays unique and traceable
          items: updated.items.map((i) => i.toObject()),
          totalAmount: updated.totalAmount,
          purchaseDate: new Date(),
          notes: `Received from preorder ${updated.referenceNo}`,
          createdBy: userId,
        }], { session });
        await logMovements('preorder', updated.referenceNo, userId, updated.items.map((i) => ({ productId: i.productId, change: i.quantity })), session);
      }
    });
  } finally {
    await session.endSession();
  }
  return updated;
};

module.exports = { createPreorder, getPreorders, updateStatus };