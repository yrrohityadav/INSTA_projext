const mongoose = require('mongoose');

const CookieSchema = new mongoose.Schema({
  name: {
    type: String,
    default: 'instagram'
  },
  cookies: {
    type: String,
    required: true
  },
  userAgent: String,
  isActive: {
    type: Boolean,
    default: true
  },
  lastUsed: Date,
  expiresAt: Date
}, {
  timestamps: true
});

module.exports = mongoose.model('Cookie', CookieSchema);