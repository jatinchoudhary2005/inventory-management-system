const Vendor = require('../models/Vendor');
const Purchase = require('../models/Purchase');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const { asyncHandler, escapeRegex, sendSuccess } = require('../utils/helpers');

// GET /api/vendors?search=  -> each vendor includes purchaseCount and totalPurchased
exports.getVendors = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ name: rx }, { contactPerson: rx }, { email: rx }, { companyName: rx }, { phone: rx }];
  }

  const [vendors, totals] = await Promise.all([
    Vendor.find(filter).sort({ name: 1 }).lean(),
    Purchase.aggregate([{ $group: { _id: '$vendor', purchaseCount: { $sum: 1 }, totalPurchased: { $sum: '$totalAmount' } } }]),
  ]);

  const totalsMap = new Map(totals.map((t) => [String(t._id), t]));
  const data = vendors.map((v) => ({
    ...v,
    purchaseCount: totalsMap.get(String(v._id))?.purchaseCount || 0,
    totalPurchased: totalsMap.get(String(v._id))?.totalPurchased || 0,
  }));
  sendSuccess(res, data);
});

// GET /api/vendors/:id -> vendor + its purchases
exports.getVendor = asyncHandler(async (req, res) => {
  const vendor = await Vendor.findById(req.params.id).lean();
  if (!vendor) throw new ApiError(404, 'Vendor not found');
  const purchases = await Purchase.find({ vendor: vendor._id }).sort({ purchaseDate: -1 }).limit(50).lean();
  sendSuccess(res, { ...vendor, purchases });
});

// POST /api/vendors
exports.createVendor = asyncHandler(async (req, res) => {
  const vendor = await Vendor.create(req.body);
  sendSuccess(res, vendor, 'Vendor created successfully', 201);
});

// PUT /api/vendors/:id
exports.updateVendor = asyncHandler(async (req, res) => {
  const vendor = await Vendor.findById(req.params.id);
  if (!vendor) throw new ApiError(404, 'Vendor not found');
  vendor.set(req.body);
  await vendor.save();
  sendSuccess(res, vendor, 'Vendor updated successfully');
});

// DELETE /api/vendors/:id
exports.deleteVendor = asyncHandler(async (req, res) => {
  const vendor = await Vendor.findById(req.params.id);
  if (!vendor) throw new ApiError(404, 'Vendor not found');

  const purchaseCount = await Purchase.countDocuments({ vendor: vendor._id });
  if (purchaseCount > 0) {
    throw new ApiError(409, `Cannot delete: this vendor has ${purchaseCount} purchase record(s).`);
  }

  // Safe handling: products simply lose their default vendor.
  await Product.updateMany({ vendor: vendor._id }, { $set: { vendor: null } });
  await vendor.deleteOne();
  sendSuccess(res, null, 'Vendor deleted successfully');
});
