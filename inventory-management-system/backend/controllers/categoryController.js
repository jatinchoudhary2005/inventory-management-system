const Category = require('../models/Category');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const { asyncHandler, escapeRegex, isValidId, sendSuccess } = require('../utils/helpers');

// GET /api/categories?search=  -> each category includes productCount
exports.getCategories = asyncHandler(async (req, res) => {
  const match = {};
  if (req.query.search) match.name = new RegExp(escapeRegex(req.query.search), 'i');
  if (req.query.status) match.status = req.query.status;

  const categories = await Category.aggregate([
    { $match: match },
    { $lookup: { from: 'products', localField: '_id', foreignField: 'category', as: 'products' } },
    { $addFields: { productCount: { $size: '$products' } } },
    { $project: { products: 0 } },
    { $sort: { name: 1 } },
  ]);
  sendSuccess(res, categories);
});

// POST /api/categories
exports.createCategory = asyncHandler(async (req, res) => {
  const category = await Category.create(req.body);
  sendSuccess(res, category, 'Category created successfully', 201);
});

// PUT /api/categories/:id
exports.updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');
  category.set(req.body);
  await category.save();
  sendSuccess(res, category, 'Category updated successfully');
});

// DELETE /api/categories/:id?reassignTo=<otherCategoryId>
exports.deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');

  const count = await Product.countDocuments({ category: category._id });
  if (count > 0) {
    const { reassignTo } = req.query;
    if (!reassignTo) {
      throw new ApiError(409, `Cannot delete: ${count} product(s) use this category. Reassign them to another category first.`);
    }
    if (!isValidId(reassignTo) || String(reassignTo) === String(category._id) || !(await Category.exists({ _id: reassignTo }))) {
      throw new ApiError(400, 'Please choose a valid different category to reassign the products to');
    }
    await Product.updateMany({ category: category._id }, { category: reassignTo });
  }

  await category.deleteOne();
  sendSuccess(res, null, count > 0 ? `Category deleted and ${count} product(s) reassigned` : 'Category deleted successfully');
});
