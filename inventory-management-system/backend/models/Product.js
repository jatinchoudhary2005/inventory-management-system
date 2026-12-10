const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Product name is required'], trim: true },
    sku: {
      type: String,
      required: [true, 'SKU is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: [true, 'Category is required'] },
    description: { type: String, trim: true, default: '' },
    brand: { type: String, trim: true, default: '' },
    unit: { type: String, trim: true, default: 'Piece' },
    purchasePrice: { type: Number, required: [true, 'Purchase price is required'], min: [0, 'Price cannot be negative'] },
    sellingPrice: { type: Number, required: [true, 'Selling price is required'], min: [0, 'Price cannot be negative'] },
    quantity: { type: Number, default: 0, min: [0, 'Quantity cannot be negative'] },
    minStock: { type: Number, default: 10, min: [0, 'Minimum stock cannot be negative'] },
    vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', default: null },
    location: { type: String, trim: true, default: '' },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

// Stock status is calculated from quantity and the minimum stock level.
productSchema.virtual('stockStatus').get(function () {
  if (this.quantity <= 0) return 'Out of Stock';
  if (this.quantity <= this.minStock) return 'Low Stock';
  return 'In Stock';
});

productSchema.index({ name: 1 });
productSchema.index({ category: 1 });
productSchema.index({ quantity: 1 });

module.exports = mongoose.model('Product', productSchema);
