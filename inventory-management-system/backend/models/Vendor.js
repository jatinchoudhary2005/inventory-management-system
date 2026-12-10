const mongoose = require('mongoose');

const vendorSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Vendor name is required'], trim: true },
    contactPerson: { type: String, required: [true, 'Contact person is required'], trim: true },
    email: { type: String, required: [true, 'Email is required'], trim: true, lowercase: true },
    phone: { type: String, required: [true, 'Phone is required'], trim: true },
    address: { type: String, trim: true, default: '' },
    companyName: { type: String, trim: true, default: '' },
    gstNumber: { type: String, trim: true, uppercase: true, default: '' }, // optional
  },
  { timestamps: true }
);

vendorSchema.index({ name: 1 });

module.exports = mongoose.model('Vendor', vendorSchema);
