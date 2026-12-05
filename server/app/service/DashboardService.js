// server/app/service/DashboardService.js
const Product = require('../models/Product');
const Sale = require('../models/Sale');
const { DAY, TIMEZONE, startOfDay, startOfMonth } = require('../utils/dates');
const SaleReturn = require('../models/SaleReturn');

const round2 = (n) => Math.round(n * 100) / 100;
// YYYY-MM-DD in Manila time; matches the $dateToString format below
const dayKey = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE }).format(d);

const getDashboard = async () => {
  const todayStart = startOfDay();
  const monthStart = startOfMonth();
  const trendStart = new Date(todayStart.getTime() - 29 * DAY); // 30 days including today
  const last30 = { $match: { createdAt: { $gte: trendStart } } };

  const [revenueRows, trendRows, topProducts, payments, productRows, lowStockItems, refundRows, refundTrend] = await Promise.all([
    Sale.aggregate([
      { $match: { createdAt: { $gte: monthStart } } },
      {
        $group: {
          _id: null,
          monthRevenue: { $sum: '$totalAmount' },
          monthSales: { $sum: 1 },
          todayRevenue: { $sum: { $cond: [{ $gte: ['$createdAt', todayStart] }, '$totalAmount', 0] } },
          todaySales: { $sum: { $cond: [{ $gte: ['$createdAt', todayStart] }, 1, 0] } },
        },
      },
    ]),
    Sale.aggregate([
      last30,
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TIMEZONE } },
          revenue: { $sum: '$totalAmount' },
          sales: { $sum: 1 },
        },
      },
    ]),
    Sale.aggregate([
      last30,
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.productId',
          name: { $first: '$items.name' },
          quantity: { $sum: '$items.quantity' },
          revenue: { $sum: '$items.subtotal' },
        },
      },
      { $sort: { quantity: -1 } },
      { $limit: 5 },
    ]),
    Sale.aggregate([
      last30,
      { $group: { _id: '$paymentMethod', count: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } },
      { $sort: { revenue: -1 } },
    ]),
    Product.aggregate([
      {
        $group: {
          _id: null,
          products: { $sum: 1 },
          lowStock: { $sum: { $cond: [{ $lte: ['$stock', '$reorderLevel'] }, 1, 0] } },
        },
      },
    ]),
    Product.find({ $expr: { $lte: ['$stock', '$reorderLevel'] } })
      .select('name sku stock reorderLevel')
      .sort('stock')
      .limit(5)
      .lean(),
    SaleReturn.aggregate([
      { $match: { createdAt: { $gte: monthStart } } },
      {
        $group: {
          _id: null,
          month: { $sum: '$totalRefund' },
          today: { $sum: { $cond: [{ $gte: ['$createdAt', todayStart] }, '$totalRefund', 0] } },
        },
      },
    ]),
    SaleReturn.aggregate([
      last30,
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TIMEZONE } },
          refund: { $sum: '$totalRefund' },
        },
      },
    ]),
  ]);

  const r = revenueRows[0] ?? {};
  const p = productRows[0] ?? {};
  const f = refundRows[0] ?? {};
  const refundByDay = new Map(refundTrend.map((x) => [x._id, x.refund]));

  // Fill days with no sales so the chart line has no gaps
  const byDay = new Map(trendRows.map((row) => [row._id, row]));
  const trend = Array.from({ length: 30 }, (_, i) => {
    const date = dayKey(new Date(trendStart.getTime() + i * DAY));
    const row = byDay.get(date);
    return { date, revenue: round2((row?.revenue ?? 0) - (refundByDay.get(date) ?? 0)), sales: row?.sales ?? 0 };
  });

  return {
    summary: {
      todayRevenue: round2((r.todayRevenue ?? 0) - (f.today ?? 0)),
      todaySales: r.todaySales ?? 0,
      monthRevenue: round2((r.monthRevenue ?? 0) - (f.month ?? 0)),
      monthSales: r.monthSales ?? 0,
      products: p.products ?? 0,
      lowStock: p.lowStock ?? 0,
    },
    trend,
    topProducts: topProducts.map((t) => ({ productId: String(t._id), name: t.name, quantity: t.quantity, revenue: round2(t.revenue) })),
    payments: payments.map((x) => ({ method: x._id, count: x.count, revenue: round2(x.revenue) })),
    lowStockItems,
  };
};

module.exports = { getDashboard };