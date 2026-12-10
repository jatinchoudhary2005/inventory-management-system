const Purchase = require('../models/Purchase');
const Vendor = require('../models/Vendor');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const { asyncHandler, getPagination, paginationMeta, escapeRegex, isValidId, dateRangeFilter, sendSuccess } = require('../utils/helpers');
const { nextCode, changeStock, rollbackStock, createNotification, refreshStockAlerts } = require('../utils/stock');

// GET /api/purchases?vendor=&from=&to=&search=&paymentStatus=&page=&limit=
exports.getPurchases = asyncHandler(async (req, res) => {
  const { vendor, from, to, search, paymentStatus } = req.query;
  const { page, limit, skip } = getPagination(req.query);

  const filter = {};
  if (isValidId(vendor)) filter.vendor = vendor;
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  const range = dateRangeFilter(from, to);
  if (range) filter.purchaseDate = range;
  if (search) filter.purchaseNumber = new RegExp(escapeRegex(search), 'i');

  const [purchases, total] = await Promise.all([
    Purchase.find(filter)
      .populate('vendor', 'name companyName')
      .sort({ purchaseDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Purchase.countDocuments(filter),
  ]);
  sendSuccess(res, purchases, 'Purchases fetched', 200, { pagination: paginationMeta(page, limit, total) });
});

// GET /api/purchases/:id
exports.getPurchase = asyncHandler(async (req, res) => {
  const purchase = await Purchase.findById(req.params.id)
    .populate('vendor')
    .populate('items.product', 'name sku unit');
  if (!purchase) throw new ApiError(404, 'Purchase not found');
  sendSuccess(res, purchase);
});

// POST /api/purchases
// body: { vendor, purchaseDate, paymentStatus, notes, items: [{ product, quantity, unitPrice }] }
exports.createPurchase = asyncHandler(async (req, res) => {
  const { vendor, purchaseDate, paymentStatus, notes, items } = req.body;

  if (!isValidId(vendor) || !(await Vendor.exists({ _id: vendor }))) throw new ApiError(400, 'Please select a valid vendor');
  if (!Array.isArray(items) || items.length === 0) throw new ApiError(400, 'Add at least one product to the purchase');

  // Validate and calculate totals on the server (never trust totals sent from the browser).
  const cleanItems = [];
  const seen = new Set();
  for (const item of items) {
    const quantity = Number(item.quantity);
    const unitPrice = Number(item.unitPrice);
    if (!isValidId(item.product) || !(await Product.exists({ _id: item.product }))) throw new ApiError(400, 'One of the selected products is invalid');
    if (seen.has(String(item.product))) throw new ApiError(400, 'The same product is added twice. Combine the quantities instead.');
    seen.add(String(item.product));
    if (!Number.isInteger(quantity) || quantity <= 0) throw new ApiError(400, 'Quantity must be a whole number greater than zero');
    if (!Number.isFinite(unitPrice) || unitPrice < 0) throw new ApiError(400, 'Unit price must be zero or more');
    cleanItems.push({ product: item.product, quantity, unitPrice, total: quantity * unitPrice });
  }
  const subtotal = cleanItems.reduce((sum, i) => sum + i.total, 0);

  const year = new Date().getFullYear();
  const purchaseNumber = await nextCode(Purchase, 'purchaseNumber', `PUR-${year}-`, 4);

  // Step 1: save the purchase
  const purchase = await Purchase.create({
    purchaseNumber,
    vendor,
    purchaseDate: purchaseDate || new Date(),
    items: cleanItems,
    subtotal,
    totalAmount: subtotal,
    paymentStatus,
    notes,
  });

  // Step 2: increase stock for every item. If anything fails, undo everything.
  const applied = [];
  try {
    for (const item of cleanItems) {
      await changeStock({
        productId: item.product,
        delta: item.quantity,
        type: 'Purchase',
        reference: purchaseNumber,
        notes: `Purchase ${purchaseNumber}`,
        date: purchase.purchaseDate,
        applied,
      });
    }
  } catch (err) {
    await rollbackStock(applied);
    await purchase.deleteOne();
    throw err;
  }

  const vendorDoc = await Vendor.findById(vendor).select('name');
  await createNotification('purchase', `New purchase ${purchaseNumber} created for ${vendorDoc.name} (₹${subtotal.toLocaleString('en-IN')})`);
  await refreshStockAlerts(cleanItems.map((i) => i.product));

  const saved = await Purchase.findById(purchase._id).populate('vendor', 'name').populate('items.product', 'name sku');
  sendSuccess(res, saved, 'Purchase created and stock updated', 201);
});
