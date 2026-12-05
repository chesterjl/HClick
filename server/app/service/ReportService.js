// server/app/service/ReportService.js
// Owner-only reports. Every figure is aggregated from real Sale / SaleReturn / Product / User records.
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Sale = require('../models/Sale');
const SaleReturn = require('../models/SaleReturn');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { assertId } = require('../utils/IdUtil');
const { DAY, TIMEZONE } = require('../utils/dates');

const MAX_DAYS = 366;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const round2 = (n) => Math.round(n * 100) / 100;
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const str = (v) => (typeof v === 'string' ? v.trim() : '');
const toId = (v) => new mongoose.Types.ObjectId(v);
const manilaToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE }).format(new Date());
const utcMs = (s) => Date.parse(`${s}T00:00:00Z`);
const manilaMidnight = (s) => new Date(`${s}T00:00:00+08:00`);

const paging = (q) => ({
  page: Math.max(Number(q.page) || 1, 1),
  limit: Math.min(Math.max(Number(q.limit) || 10, 1), 100),
});
const pageMeta = (page, limit, total) => ({ page, limit, total, totalPages: Math.ceil(total / limit) });

// ?from=YYYY-MM-DD&to=YYYY-MM-DD (inclusive, Manila time). Defaults to the current month.
const parseRange = (query) => {
  const today = manilaToday();
  const from = query.from ?? `${today.slice(0, 8)}01`;
  const to = query.to ?? today;

  for (const [label, v] of [['from', from], ['to', to]]) {
    const ms = typeof v === 'string' && DATE_RE.test(v) ? utcMs(v) : NaN;
    if (Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== v) {
      throw new ApiError(400, `Invalid "${label}" date. Use YYYY-MM-DD.`);
    }
  }
  const days = (utcMs(to) - utcMs(from)) / DAY + 1;
  if (days < 1) throw new ApiError(400, '"From" date must be on or before "to" date.');
  if (days > MAX_DAYS) throw new ApiError(400, `Date range is too long (max ${MAX_DAYS} days).`);

  return { from, to, createdAt: { $gte: manilaMidnight(from), $lt: new Date(manilaMidnight(to).getTime() + DAY) } };
};

// Staff report
const getStaffReport = async (query) => {
  const { from, to, createdAt } = parseRange(query);

  const [rows, users, refunds] = await Promise.all([
    Sale.aggregate([
      { $match: { createdAt } },
      {
        $group: {
          _id: '$soldBy',
          sales: { $sum: 1 },
          revenue: { $sum: '$totalAmount' },
          itemsSold: { $sum: { $sum: '$items.quantity' } },
          lastSaleAt: { $max: '$createdAt' },
          profit: {
            $sum: {
              $sum: {
                $map: {
                  input: '$items',
                  as: 'i',
                  in: {
                    $cond: [
                      { $ne: [{ $type: '$$i.unitCost' }, 'missing'] },
                      {
                        $multiply: [
                          '$$i.quantity',
                          { $subtract: ['$$i.unitPrice', '$$i.unitCost'] },
                        ],
                      },
                      0,
                    ],
                  },
                },
              },
            },
          },
        },
      },
    ]),
    User.find().select('name email role isActive').sort('name').lean(),
    SaleReturn.aggregate([
      { $match: { createdAt } },
      { $lookup: { from: 'sales', localField: 'saleId', foreignField: '_id', as: 'sale' } },
      { $unwind: '$sale' },
      {
        $group: {
          _id: '$sale.soldBy',
          refund: { $sum: '$totalRefund' },
          loss: {
            $sum: {
              $sum: {
                $map: {
                  input: '$items',
                  as: 'i',
                  in: {
                    $cond: [
                      { $ne: [{ $type: '$$i.unitCost' }, 'missing'] },
                      {
                        $subtract: [
                          '$$i.refundAmount',
                          {
                            $cond: [
                              '$restocked',
                              { $multiply: ['$$i.quantity', '$$i.unitCost'] },
                              0,
                            ],
                          },
                        ],
                      },
                      0,
                    ],
                  },
                },
              },
            },
          },
        },
      },
    ]),
  ]);

  const refundByUser = new Map(refunds.map((x) => [String(x._id), x.refund]));
  const lossByUser = new Map(refunds.map((x) => [String(x._id), x.loss]));

  const byUser = new Map(rows.map((r) => [String(r._id), r]));
  const staff = users
    .map((u) => {
      const r = byUser.get(String(u._id));
      const sales = r?.sales ?? 0;
      const revenue = (r?.revenue ?? 0) - (refundByUser.get(String(u._id)) ?? 0);
      const profit = (r?.profit ?? 0) - (lossByUser.get(String(u._id)) ?? 0);

      return {
        userId: String(u._id), name: u.name, email: u.email, role: u.role, isActive: u.isActive,
        sales, itemsSold: r?.itemsSold ?? 0, revenue: round2(revenue),
        profit: round2(profit),
        avgSale: sales > 0 ? round2(revenue / sales) : 0, lastSaleAt: r?.lastSaleAt ?? null,
      };
    })
    .sort((a, b) => b.revenue - a.revenue);

  return {
    range: { from, to },
    summary: {
      staffCount: users.length,
      activeStaff: users.filter((u) => u.isActive).length,
      totalSales: staff.reduce((s, x) => s + x.sales, 0),
      totalRevenue: round2(staff.reduce((s, x) => s + x.revenue, 0)),
      totalProfit: round2(staff.reduce((s, x) => s + x.profit, 0)),
    },
    rows: staff,
  };
};

//  Inventory report (current snapshot, filterable) 
const getInventoryReport = async (query) => {
  const { page, limit } = paging(query);
  const search = str(query.search), categoryId = str(query.categoryId), brandId = str(query.brandId), status = str(query.status);

  const filter = {};
  if (categoryId) { assertId(categoryId, 'category id'); filter.categoryId = toId(categoryId); }
  if (brandId) { assertId(brandId, 'brand id'); filter.brandId = toId(brandId); }
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: regex }, { sku: regex }];
  }
  if (status === 'out') filter.stock = 0;
  else if (status === 'low') filter.$expr = { $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$reorderLevel'] }] };
  else if (status === 'in') filter.$expr = { $gt: ['$stock', '$reorderLevel'] };
  else if (status) throw new ApiError(400, 'Invalid status.');

  const [products, total, totals] = await Promise.all([
    Product.find(filter).populate('categoryId', 'name').populate('brandId', 'name')
      .sort('name').skip((page - 1) * limit).limit(limit).lean(),
    Product.countDocuments(filter),
    Product.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          units: { $sum: '$stock' },
          costValue: { $sum: { $multiply: ['$stock', '$costPrice'] } },
          retailValue: { $sum: { $multiply: ['$stock', '$price'] } },
          lowStock: { $sum: { $cond: [{ $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$reorderLevel'] }] }, 1, 0] } },
          outOfStock: { $sum: { $cond: [{ $eq: ['$stock', 0] }, 1, 0] } },
        },
      },
    ]),
  ]);

  const t = totals[0] ?? {};
  return {
    summary: {
      products: total, units: t.units ?? 0, costValue: round2(t.costValue ?? 0), retailValue: round2(t.retailValue ?? 0),
      lowStock: t.lowStock ?? 0, outOfStock: t.outOfStock ?? 0,
    },
    rows: products.map((p) => ({
      _id: String(p._id), name: p.name, sku: p.sku,
      category: p.categoryId?.name ?? '-', brand: p.brandId?.name ?? '-',
      stock: p.stock, reorderLevel: p.reorderLevel, costPrice: p.costPrice, price: p.price,
      stockValue: round2(p.stock * p.costPrice),
      status: p.stock === 0 ? 'out' : p.stock <= p.reorderLevel ? 'low' : 'in',
    })),
    ...pageMeta(page, limit, total),
  };
};

//  Returned products report 
const getReturnsReport = async (query) => {
  const { from, to, createdAt } = parseRange(query);
  const { page, limit } = paging(query);
  const match = { $match: { createdAt } };

  const [rows, total, totals, top] = await Promise.all([
    SaleReturn.find({ createdAt }).populate('processedBy', 'name').sort('-createdAt').skip((page - 1) * limit).limit(limit).lean(),
    SaleReturn.countDocuments({ createdAt }),
    SaleReturn.aggregate([match, { $group: { _id: null, units: { $sum: { $sum: '$items.quantity' } }, refund: { $sum: '$totalRefund' } } }]),
    SaleReturn.aggregate([
      match,
      { $unwind: '$items' },
      { $group: { _id: '$items.productId', name: { $first: '$items.name' }, quantity: { $sum: '$items.quantity' }, refund: { $sum: '$items.refundAmount' } } },
      { $sort: { quantity: -1 } },
      { $limit: 5 },
    ]),
  ]);

  return {
    range: { from, to },
    summary: { returns: total, units: totals[0]?.units ?? 0, totalRefund: round2(totals[0]?.refund ?? 0) },
    topProducts: top.map((t) => ({ productId: String(t._id), name: t.name, quantity: t.quantity, refund: round2(t.refund) })),
    rows,
    ...pageMeta(page, limit, total),
  };
};


module.exports = { getStaffReport, getInventoryReport, getReturnsReport };