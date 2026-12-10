const StockHistory = require('../models/StockHistory');
const Product = require('../models/Product');
const { asyncHandler, getPagination, paginationMeta, escapeRegex, isValidId, dateRangeFilter, sendSuccess } = require('../utils/helpers');

// GET /api/stock-history?search=&type=&product=&from=&to=&page=&limit=
exports.getStockHistory = asyncHandler(async (req, res) => {
  const { search, type, product, from, to } = req.query;
  const { page, limit, skip } = getPagination(req.query);

  const filter = {};
  if (type) filter.type = type;
  if (isValidId(product)) filter.product = product;
  const range = dateRangeFilter(from, to);
  if (range) filter.date = range;

  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    // Search also matches product name / SKU, so find those products first.
    const productIds = await Product.find({ $or: [{ name: rx }, { sku: rx }] }).distinct('_id');
    filter.$or = [{ transactionId: rx }, { reference: rx }, { notes: rx }, { product: { $in: productIds } }];
  }

  const [records, total] = await Promise.all([
    StockHistory.find(filter).populate('product', 'name sku unit').sort({ date: -1, createdAt: -1 }).skip(skip).limit(limit),
    StockHistory.countDocuments(filter),
  ]);
  sendSuccess(res, records, 'History fetched', 200, { pagination: paginationMeta(page, limit, total) });
});
