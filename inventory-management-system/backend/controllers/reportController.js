/**
 * Reports. Every endpoint returns { summary: {...}, rows: [...] }.
 * Rows are flat objects with friendly column names, so the frontend can show them
 * in a table AND export them to Excel / PDF without any extra mapping.
 *
 * Common filters: ?from=&to=&category=&vendor=
 */
const Product = require('../models/Product');
const Vendor = require('../models/Vendor');
const Purchase = require('../models/Purchase');
const IssueItem = require('../models/IssueItem');
const Return = require('../models/Return');
const StockHistory = require('../models/StockHistory');
const { asyncHandler, isValidId, dateRangeFilter, sendSuccess } = require('../utils/helpers');

const fmtDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

// Builds a product filter from ?category= and ?vendor=
const productFilter = (q) => {
  const f = {};
  if (isValidId(q.category)) f.category = q.category;
  if (isValidId(q.vendor)) f.vendor = q.vendor;
  return f;
};

// When category/vendor filters are used on transaction reports, we limit by matching product IDs.
const productIdsFor = async (q) => {
  if (!isValidId(q.category) && !isValidId(q.vendor)) return null;
  return Product.find(productFilter(q)).distinct('_id');
};

const stockRows = (products) =>
  products.map((p) => ({
    SKU: p.sku,
    Product: p.name,
    Category: p.category?.name || '-',
    Vendor: p.vendor?.name || '-',
    Quantity: p.quantity,
    'Min Stock': p.minStock,
    'Purchase Price': p.purchasePrice,
    'Stock Value': p.quantity * p.purchasePrice,
    Status: p.stockStatus,
  }));

// GET /api/reports/stock
exports.stockReport = asyncHandler(async (req, res) => {
  const products = await Product.find(productFilter(req.query)).populate('category', 'name').populate('vendor', 'name').sort({ name: 1 });
  const rows = stockRows(products);
  sendSuccess(res, {
    summary: {
      'Total Products': products.length,
      'Total Quantity': products.reduce((s, p) => s + p.quantity, 0),
      'Total Value': products.reduce((s, p) => s + p.quantity * p.purchasePrice, 0),
      'Low Stock': products.filter((p) => p.stockStatus === 'Low Stock').length,
      'Out of Stock': products.filter((p) => p.stockStatus === 'Out of Stock').length,
    },
    rows,
  });
});

// GET /api/reports/low-stock
exports.lowStockReport = asyncHandler(async (req, res) => {
  const products = await Product.find({
    ...productFilter(req.query),
    $expr: { $lte: ['$quantity', '$minStock'] },
  })
    .populate('category', 'name')
    .populate('vendor', 'name')
    .sort({ quantity: 1 });
  const rows = stockRows(products).map((r) => ({ ...r, 'Reorder Needed': Math.max(r['Min Stock'] * 2 - r.Quantity, 0) }));
  sendSuccess(res, {
    summary: {
      'Items Below Minimum': products.length,
      'Out of Stock': products.filter((p) => p.quantity <= 0).length,
      'Units to Reorder': rows.reduce((s, r) => s + r['Reorder Needed'], 0),
    },
    rows,
  });
});

// GET /api/reports/purchases
exports.purchaseReport = asyncHandler(async (req, res) => {
  const filter = {};
  const range = dateRangeFilter(req.query.from, req.query.to);
  if (range) filter.purchaseDate = range;
  if (isValidId(req.query.vendor)) filter.vendor = req.query.vendor;
  if (isValidId(req.query.category)) {
    const ids = await productIdsFor(req.query);
    filter['items.product'] = { $in: ids };
  }

  const purchases = await Purchase.find(filter).populate('vendor', 'name').sort({ purchaseDate: -1 });
  const rows = purchases.map((p) => ({
    'Purchase No': p.purchaseNumber,
    Date: fmtDate(p.purchaseDate),
    Vendor: p.vendor?.name || '-',
    Items: p.items.length,
    Units: p.items.reduce((s, i) => s + i.quantity, 0),
    'Total Amount': p.totalAmount,
    'Payment Status': p.paymentStatus,
  }));
  sendSuccess(res, {
    summary: {
      Purchases: purchases.length,
      'Total Amount': purchases.reduce((s, p) => s + p.totalAmount, 0),
      'Pending Payments': purchases.filter((p) => p.paymentStatus !== 'Paid').length,
    },
    rows,
  });
});

// GET /api/reports/stock-in  (Purchases + Stock In records)
exports.stockInReport = asyncHandler(async (req, res) => {
  const filter = { type: { $in: ['Purchase', 'Stock In'] } };
  const range = dateRangeFilter(req.query.from, req.query.to);
  if (range) filter.date = range;
  const ids = await productIdsFor(req.query);
  if (ids) filter.product = { $in: ids };

  const records = await StockHistory.find(filter).populate('product', 'name sku').sort({ date: -1 });
  const rows = records.map((r) => ({
    'Transaction ID': r.transactionId,
    Date: fmtDate(r.date),
    Product: r.product?.name || '-',
    Type: r.type,
    Quantity: r.quantity,
    Reference: r.reference,
    Notes: r.reason || r.notes,
  }));
  sendSuccess(res, {
    summary: { Records: records.length, 'Units Added': records.reduce((s, r) => s + r.quantity, 0) },
    rows,
  });
});

// GET /api/reports/issues  (Stock Out / Issue)
exports.issueReport = asyncHandler(async (req, res) => {
  const filter = {};
  const range = dateRangeFilter(req.query.from, req.query.to);
  if (range) filter.issueDate = range;
  const ids = await productIdsFor(req.query);
  if (ids) filter.product = { $in: ids };

  const issues = await IssueItem.find(filter).populate('product', 'name sku').sort({ issueDate: -1 });
  const rows = issues.map((i) => ({
    'Issue ID': i.issueId,
    Date: fmtDate(i.issueDate),
    Product: i.product?.name || '-',
    Quantity: i.quantity,
    Returned: i.returnedQuantity,
    Outstanding: i.quantity - i.returnedQuantity,
    'Issued To': i.issuedTo,
    Department: i.department,
    Status: i.status,
  }));
  sendSuccess(res, {
    summary: {
      Issues: issues.length,
      'Units Issued': issues.reduce((s, i) => s + i.quantity, 0),
      'Units Outstanding': issues.reduce((s, i) => s + (i.quantity - i.returnedQuantity), 0),
    },
    rows,
  });
});

// GET /api/reports/returns
exports.returnReport = asyncHandler(async (req, res) => {
  const filter = {};
  const range = dateRangeFilter(req.query.from, req.query.to);
  if (range) filter.returnDate = range;
  const ids = await productIdsFor(req.query);
  if (ids) filter.product = { $in: ids };

  const returns = await Return.find(filter).populate('product', 'name').populate('issue', 'issueId').sort({ returnDate: -1 });
  const rows = returns.map((r) => ({
    'Return ID': r.returnId,
    Date: fmtDate(r.returnDate),
    Product: r.product?.name || '-',
    'Issue ID': r.issue?.issueId || '-',
    'Returned By': r.returnedBy,
    Quantity: r.quantity,
    Condition: r.condition,
    Status: r.status,
  }));
  sendSuccess(res, {
    summary: {
      Returns: returns.length,
      'Units Returned': returns.reduce((s, r) => s + r.quantity, 0),
      'Good Condition': returns.filter((r) => r.condition === 'Good').reduce((s, r) => s + r.quantity, 0),
      'Damaged / Repair': returns.filter((r) => r.condition !== 'Good').reduce((s, r) => s + r.quantity, 0),
    },
    rows,
  });
});

// GET /api/reports/vendors
exports.vendorReport = asyncHandler(async (req, res) => {
  const match = {};
  const range = dateRangeFilter(req.query.from, req.query.to);
  if (range) match.purchaseDate = range;

  const vendorFilter = isValidId(req.query.vendor) ? { _id: req.query.vendor } : {};
  const [vendors, totals] = await Promise.all([
    Vendor.find(vendorFilter).sort({ name: 1 }).lean(),
    Purchase.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$vendor',
          purchases: { $sum: 1 },
          total: { $sum: '$totalAmount' },
          pending: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, 0, '$totalAmount'] } },
        },
      },
    ]),
  ]);
  const map = new Map(totals.map((t) => [String(t._id), t]));
  const rows = vendors.map((v) => {
    const t = map.get(String(v._id)) || { purchases: 0, total: 0, pending: 0 };
    return {
      Vendor: v.name,
      'Contact Person': v.contactPerson,
      Phone: v.phone,
      Email: v.email,
      Purchases: t.purchases,
      'Total Purchased': t.total,
      'Unpaid Amount': t.pending,
    };
  });
  sendSuccess(res, {
    summary: {
      Vendors: rows.length,
      'Total Purchased': rows.reduce((s, r) => s + r['Total Purchased'], 0),
      'Unpaid Amount': rows.reduce((s, r) => s + r['Unpaid Amount'], 0),
    },
    rows,
  });
});
