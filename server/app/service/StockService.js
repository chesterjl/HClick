// server/app/service/StockService.js

const mongoose = require('mongoose');
const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const ApiError = require('../utils/ApiError');
const { assertId } = require('../utils/IdUtil');

// items: [{ productId, change }]. Always call inside the same transaction that changed the stock.
const logMovements = (type, refNo, userId, items, session) =>
  StockMovement.insertMany(
    items.map((i) => ({ productId: i.productId, type, change: i.change, refNo, createdBy: userId })),
    { session }
  );

const adjustStock = async (id, { change, reason, note }, userId) => {
  assertId(id, 'product id');
  let product;
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      // Removing stock only succeeds if enough is available (stock can never go below 0)
      const filter = change < 0 ? { _id: id, stock: { $gte: -change } } : { _id: id };
      product = await Product.findOneAndUpdate(filter, { $inc: { stock: change } }, { new: true, session });
      if (!product) throw new ApiError(409, 'Product not found, or not enough stock for this adjustment.');
      await StockMovement.create([{ productId: id, type: 'adjustment', change, reason, note, createdBy: userId }], { session });
    });
  } finally {
    await session.endSession();
  }
  return product;
};

const getMovements = async (id, query) => {
  assertId(id, 'product id');
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 100);
  const filter = { productId: id };

  const [data, total] = await Promise.all([
    StockMovement.find(filter).populate('createdBy', 'name').sort('-createdAt').skip((page - 1) * limit).limit(limit),
    StockMovement.countDocuments(filter),
  ]);
  return { data, page, limit, total, totalPages: Math.ceil(total / limit) };
};

const receiveUpdate = (i) => ({
  $inc: { stock: i.quantity },
  ...(i.unitCost > 0 && { $set: { costPrice: i.unitCost } }),
});

module.exports = { logMovements, adjustStock, getMovements, receiveUpdate };