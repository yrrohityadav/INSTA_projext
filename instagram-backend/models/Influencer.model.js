const mongoose = require('mongoose');

const InfluencerSchema = new mongoose.Schema({
  // Basic Information
  username: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  fullName: String,
  profilePicture: String,
  bio: String,
  isVerified: Boolean,
  isPrivate: Boolean,
  
  // Counts
  followersCount: {
    type: Number,
    default: 0
  },
  followingCount: {
    type: Number,
    default: 0
  },
  postsCount: {
    type: Number,
    default: 0
  },
  
  // Engagement Metrics
  avgLikesPerPost: Number,
  avgCommentsPerPost: Number,
  engagementRate: Number,
  
  // External Links
  externalUrl: String,
  businessCategory: String,
  businessEmail: String,
  
  // Historical Data
  historicalData: [{
    date: {
      type: Date,
      default: Date.now
    },
    followersCount: Number,
    followingCount: Number,
    postsCount: Number,
    avgLikesPerPost: Number,
    avgCommentsPerPost: Number,
    engagementRate: Number
  }],
  
  // Metadata
  lastScrapedAt: {
    type: Date,
    default: Date.now
  },
  scrapingErrors: [{
    date: Date,
    error: String
  }]
}, {
  timestamps: true
});

// Indexes for better query performance
InfluencerSchema.index({ username: 1 });
InfluencerSchema.index({ lastScrapedAt: -1 });

module.exports = mongoose.model('Influencer', InfluencerSchema);