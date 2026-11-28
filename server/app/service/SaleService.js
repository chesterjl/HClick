// server/app/service/SaleService.js
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Sale = require('../models/Sale');
const SaleReturn = require('../models/SaleReturn');
const makeRef = require('../utils/RefUtil');

const ApiError = require('../utils/ApiError');
const { assertId } = require('../utils/IdUtil');

const round2 = (n) => Math.round(n * 100) / 100;

const createSale = async (body, userId) => {
  const { items, ...rest } = body;

  const ids = items.map((i) => i.productId);
  if (new Set(ids).size !== ids.length) throw new ApiError(400, 'Duplicate products in items');

  const products = await Product.find({ _id: { $in: ids }, isActive: true }).select('name price');
  if (products.length !== ids.length) throw new ApiError(400, 'One or more products do not exist or are inactive');
  const byId = new Map(products.map((p) => [p.id, p]));

  const lineItems = items.map((i) => {
    const p = byId.get(i.productId);
    return {
      productId: i.productId,
      name: p.name,
      quantity: i.quantity,
      unitPrice: p.price,
      subtotal: round2(i.quantity * p.price),
    };
  });
  const totalAmount = round2(lineItems.reduce((sum, i) => sum + i.subtotal, 0));

  let sale;
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      // Decrease stock only if enough is available (atomic check + update)
      for (const item of lineItems) {
        const result = await Product.updateOne(
          { _id: item.productId, stock: { $gte: item.quantity } },
          { $inc: { stock: -item.quantity } },
          { session }
        );
        if (result.modifiedCount === 0) {
          throw new ApiError(409, `Insufficient stock for "${item.name}"`);
        }
      }

      [sale] = await Sale.create(
        [{
          ...rest,
          invoiceNo: makeRef('INV'),
          items: lineItems,
          totalAmount,
          soldBy: userId,
        }],
        { session }
      );
    });
  } finally {
    await session.endSession();
  }

  return sale;
};

const getSales = async (query) => {
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 100);

  const [data, total] = await Promise.all([
    Sale.find()
      .select('-items') // light list; details come from getSaleById
      .populate('soldBy', 'name')
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(limit),
    Sale.countDocuments(),
  ]);

  return { data, page, limit, total, totalPages: Math.ceil(total / limit) };
};

const getSaleById = async (id) => {
  assertId(id, 'sale id');
  const sale = await Sale.findById(id).populate('soldBy', 'name');
  if (!sale) throw new ApiError(404, 'Sale not found.');
  return { ...sale.toJSON(), returnedQty: await returnedQtyOf(id) };
};

// { productId: units already returned } for one sale
const returnedQtyOf = async (saleId) => {
  const rows = await SaleReturn.aggregate([
    { $match: { saleId: new mongoose.Types.ObjectId(saleId) } },
    { $unwind: '$items' },
    { $group: { _id: '$items.productId', qty: { $sum: '$items.quantity' } } },
  ]);
  return Object.fromEntries(rows.map((r) => [String(r._id), r.qty]));
};

// Records a return. Quantity can't exceed what was sold minus what was already returned.
// restock=false (damaged goods) refunds without putting units back in stock.
const createReturn = async (id, body, userId) => {
  assertId(id, 'sale id');
  const sale = await Sale.findById(id);
  if (!sale) throw new ApiError(404, 'Sale not found.');

  const ids = body.items.map((i) => i.productId);
  if (new Set(ids).size !== ids.length) throw new ApiError(400, 'Duplicate products in items');

  const returned = await returnedQtyOf(id);
  const sold = new Map(sale.items.map((i) => [String(i.productId), i]));

  const lineItems = body.items.map((i) => {
    const s = sold.get(i.productId);
    if (!s) throw new ApiError(400, 'A returned product was not part of this sale');
    const left = s.quantity - (returned[i.productId] ?? 0);
    if (i.quantity > left) throw new ApiError(409, `Only ${left} of "${s.name}" can still be returned`);
    return { productId: i.productId, name: s.name, quantity: i.quantity, unitPrice: s.unitPrice, refundAmount: round2(i.quantity * s.unitPrice) };
  });

  let saleReturn;
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      [saleReturn] = await SaleReturn.create(
        [{
          saleId: sale._id, invoiceNo: sale.invoiceNo, items: lineItems, reason: body.reason, restocked: body.restock,
          totalRefund: round2(lineItems.reduce((sum, i) => sum + i.refundAmount, 0)), processedBy: userId,
        }],
        { session }
      );
      if (body.restock) {
        await Product.bulkWrite(
          lineItems.map((i) => ({ updateOne: { filter: { _id: i.productId }, update: { $inc: { stock: i.quantity } } } })),
          { session }
        );
      }
    });
  } finally {
    await session.endSession();
  }
  return saleReturn;
};

module.exports = { createSale, getSales, getSaleById, createReturn };