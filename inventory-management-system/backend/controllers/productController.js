const Product = require('../models/Product');
const Category = require('../models/Category');
const Vendor = require('../models/Vendor');
const Purchase = require('../models/Purchase');
const IssueItem = require('../models/IssueItem');
const StockHistory = require('../models/StockHistory');
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const { asyncHandler, getPagination, paginationMeta, escapeRegex, isValidId, sendSuccess } = require('../utils/helpers');
const { recordHistory, refreshStockAlerts } = require('../utils/stock');

const SORTABLE = ['name', 'sku', 'sellingPrice', 'purchasePrice', 'quantity', 'createdAt'];

// GET /api/products?search=&category=&stockStatus=&status=&sortBy=&order=&page=&limit=
exports.getProducts = asyncHandler(async (req, res) => {
  const { search, category, vendor, stockStatus, status, sortBy = 'createdAt', order = 'desc' } = req.query;
  const { page, limit, skip } = getPagination(req.query);

  const filter = {};
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: rx }, { sku: rx }, { brand: rx }];
  }
  if (isValidId(category)) filter.category = category;
  if (isValidId(vendor)) filter.vendor = vendor;
  if (status) filter.status = status;

  // Stock status is calculated by comparing quantity with minStock.
  if (stockStatus === 'Out of Stock') filter.quantity = { $lte: 0 };
  if (stockStatus === 'Low Stock') filter.$expr = { $and: [{ $gt: ['$quantity', 0] }, { $lte: ['$quantity', '$minStock'] }] };
  if (stockStatus === 'In Stock') filter.$expr = { $gt: ['$quantity', '$minStock'] };

  const sortField = SORTABLE.includes(sortBy) ? sortBy : 'createdAt';
  const sort = { [sortField]: order === 'asc' ? 1 : -1, _id: 1 };

  const [products, total] = await Promise.all([
    Product.find(filter).populate('category', 'name').populate('vendor', 'name').sort(sort).skip(skip).limit(limit),
    Product.countDocuments(filter),
  ]);

  sendSuccess(res, products, 'Products fetched', 200, { pagination: paginationMeta(page, limit, total) });
});

// GET /api/products/:id
exports.getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).populate('category', 'name').populate('vendor', 'name contactPerson phone');
  if (!product) throw new ApiError(404, 'Product not found');
  sendSuccess(res, product);
});

const validateRefs = async (body) => {
  if (!isValidId(body.category) || !(await Category.exists({ _id: body.category }))) {
    throw new ApiError(400, 'Please select a valid category');
  }
  if (body.vendor) {
    if (!isValidId(body.vendor) || !(await Vendor.exists({ _id: body.vendor }))) {
      throw new ApiError(400, 'Please select a valid vendor');
    }
  }
};

// POST /api/products
exports.createProduct = asyncHandler(async (req, res) => {
  const body = { ...req.body };
  if (!body.vendor) body.vendor = null;
  await validateRefs(body);

  const openingStock = Number(body.quantity) || 0;
  if (openingStock < 0 || !Number.isInteger(openingStock)) throw new ApiError(400, 'Quantity must be a whole number (0 or more)');
  if (Number(body.minStock) < 0) throw new ApiError(400, 'Minimum stock cannot be negative');

  const product = await Product.create({ ...body, quantity: openingStock });

  // Opening stock is also an inventory movement, so it gets a history record.
  if (openingStock > 0) {
    await recordHistory({
      product: product._id,
      type: 'Stock In',
      quantity: openingStock,
      previousStock: 0,
      newStock: openingStock,
      reference: `OPENING-${product.sku}`,
      reason: 'Opening stock',
      notes: 'Initial quantity entered while creating the product',
    });
  }
  await refreshStockAlerts([product._id]);

  const saved = await Product.findById(product._id).populate('category', 'name').populate('vendor', 'name');
  sendSuccess(res, saved, 'Product created successfully', 201);
});

// PUT /api/products/:id  (quantity cannot be edited here - use Stock In / Stock Out so history stays correct)
exports.updateProduct = asyncHandler(async (req, res) => {
  const body = { ...req.body };
  delete body.quantity;
  if (!body.vendor) body.vendor = null;
  await validateRefs(body);

  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');

  product.set(body);
  await product.save(); // runs validators
  await refreshStockAlerts([product._id]); // minStock may have changed

  const saved = await Product.findById(product._id).populate('category', 'name').populate('vendor', 'name');
  sendSuccess(res, saved, 'Product updated successfully');
});

// DELETE /api/products/:id
exports.deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');

  const [inPurchase, inIssue] = await Promise.all([
    Purchase.exists({ 'items.product': product._id }),
    IssueItem.exists({ product: product._id }),
  ]);
  if (inPurchase || inIssue) {
    throw new ApiError(409, 'Cannot delete: this product has purchase or issue records. Set its status to Inactive instead.');
  }

  await Promise.all([
    StockHistory.deleteMany({ product: product._id }),
    Notification.deleteMany({ product: product._id }),
  ]);
  await product.deleteOne();
  sendSuccess(res, null, 'Product deleted successfully');
});
