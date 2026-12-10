const mongoose = require('mongoose');

// Only one settings document exists (key = "default").
const settingSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true },
    companyName: { type: String, default: 'ABC Technologies Pvt. Ltd.' },
    companyAddress: { type: String, default: '123 Business Park, Connaught Place, New Delhi 110001' },
    contactEmail: { type: String, default: 'info@abctech.in' },
    contactPhone: { type: String, default: '+91 98765 43210' },
    currency: { type: String, enum: ['INR', 'USD', 'EUR'], default: 'INR' },
    lowStockThreshold: { type: Number, default: 10, min: 0 },
    // Profile display preferences
    showEmail: { type: Boolean, default: true },
    compactTables: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Setting', settingSchema);
