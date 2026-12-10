const Product = require('../models/Product');
const Vendor = require('../models/Vendor');
const Purchase = require('../models/Purchase');
const IssueItem = require('../models/IssueItem');
const StockHistory = require('../models/StockHistory');
const { asyncHandler, sendSuccess } = require('../utils/helpers');

// GET /api/dashboard/stats  -> the 6 KPI cards
exports.getStats = asyncHandler(async (req, res) => {
  const [totals, lowStock, outOfStock, totalVendors] = await Promise.all([
    Product.aggregate([
      {
        $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          totalQuantity: { $sum: '$quantity' },
          inventoryValue: { $sum: { $multiply: ['$quantity', '$purchasePrice'] } },
        },
      },
    ]),
    Product.countDocuments({ $expr: { $and: [{ $gt: ['$quantity', 0] }, { $lte: ['$quantity', '$minStock'] }] } }),
    Product.countDocuments({ quantity: { $lte: 0 } }),
    Vendor.countDocuments(),
  ]);

  const t = totals[0] || { totalProducts: 0, totalQuantity: 0, inventoryValue: 0 };
  sendSuccess(res, {
    totalProducts: t.totalProducts,
    totalQuantity: t.totalQuantity,
    inventoryValue: t.inventoryValue,
    lowStockItems: lowStock,
    outOfStockItems: outOfStock,
    totalVendors,
  });
});

// GET /api/dashboard/charts  -> data for the 3 Recharts charts
exports.getCharts = asyncHandler(async (req, res) => {
  // 1) Monthly stock movement (last 6 months). "In" = stock increases, "Out" = stock decreases.
  const now = new Date();
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({ key: `${d.getFullYear()}-${d.getMonth()}`, month: d.toLocaleString('en-US', { month: 'short' }), stockIn: 0, stockOut: 0 });
  }
  const start = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const history = await StockHistory.find({ date: { $gte: start } }).select('date previousStock newStock').lean();
  history.forEach((h) => {
    const d = new Date(h.date);
    const bucket = months.find((m) => m.key === `${d.getFullYear()}-${d.getMonth()}`);
    if (!bucket) return;
    const diff = h.newStock - h.previousStock;
    if (diff > 0) bucket.stockIn += diff;
    else if (diff < 0) bucket.stockOut += -diff;
  });

  // 2) Category-wise inventory distribution (total units per category)
  const categoryDistribution = await Product.aggregate([
    { $group: { _id: '$category', quantity: { $sum: '$quantity' }, products: { $sum: 1 } } },
    { $lookup: { from: 'categories', localField: '_id', foreignField: '_id', as: 'cat' } },
    { $project: { _id: 0, name: { $ifNull: [{ $arrayElemAt: ['$cat.name', 0] }, 'Uncategorized'] }, quantity: 1, products: 1 } },
    { $sort: { quantity: -1 } },
  ]);

  // 3) Top 5 most issued products
  const topIssued = await IssueItem.aggregate([
    { $group: { _id: '$product', issued: { $sum: '$quantity' } } },
    { $sort: { issued: -1 } },
    { $limit: 5 },
    { $lookup: { from: 'products', localField: '_id', foreignField: '_id', as: 'p' } },
    { $project: { _id: 0, issued: 1, name: { $ifNull: [{ $arrayElemAt: ['$p.name', 0] }, 'Unknown'] } } },
  ]);

  sendSuccess(res, {
    monthlyMovement: months.map(({ month, stockIn, stockOut }) => ({ month, stockIn, stockOut })),
    categoryDistribution,
    topIssued,
  });
});

// GET /api/dashboard/recent-transactions -> latest history + latest purchases
exports.getRecent = asyncHandler(async (req, res) => {
  const [transactions, purchases] = await Promise.all([
    StockHistory.find().populate('product', 'name sku').sort({ date: -1, createdAt: -1 }).limit(8),
    Purchase.find().populate('vendor', 'name').sort({ purchaseDate: -1, createdAt: -1 }).limit(5),
  ]);
  sendSuccess(res, { transactions, purchases });
});

// GET /api/dashboard/alerts -> low stock and out of stock lists
exports.getAlerts = asyncHandler(async (req, res) => {
  const [lowStock, outOfStock] = await Promise.all([
    Product.find({ $expr: { $and: [{ $gt: ['$quantity', 0] }, { $lte: ['$quantity', '$minStock'] }] } })
      .select('name sku quantity minStock unit')
      .sort({ quantity: 1 })
      .limit(8),
    Product.find({ quantity: { $lte: 0 } }).select('name sku quantity minStock unit').limit(8),
  ]);
  sendSuccess(res, { lowStock, outOfStock });
});
