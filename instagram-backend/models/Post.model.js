const mongoose = require('mongoose');

const PostSchema = new mongoose.Schema({
  influencerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Influencer',
    required: true,
    index: true
  },
  
  // Post Information
  postId: {
    type: String,
    required: true,
    unique: true
  },
  shortcode: String,
  postUrl: String,
  postType: {
    type: String,
    enum: ['image', 'video', 'carousel', 'reel'],
    default: 'image'
  },
  
  // Media
  mediaUrl: String,
  thumbnailUrl: String,
  videoUrl: String,
  mediaUrls: [String],
  
  // Content
  caption: String,
  hashtags: [String],
  mentions: [String],
  location: {
    id: String,
    name: String,
    slug: String
  },
  
  // Engagement
  likesCount: {
    type: Number,
    default: 0
  },
  commentsCount: {
    type: Number,
    default: 0
  },
  viewsCount: Number,
  playsCount: Number,
  
  // Calculated Metrics
  engagementRate: Number,
  
  // Comments Sample
  topComments: [{
    username: String,
    text: String,
    likesCount: Number,
    timestamp: Date
  }],
  
  // Timestamps
  postedAt: {
    type: Date,
    required: true
  },
  scrapedAt: {
    type: Date,
    default: Date.now
  },
  
  // Image Processing Results
  imageAnalysis: {
    dominantColors: [String],
    objects: [String],
    faces: Number,
    text: String,
    processedAt: Date
  }
}, {
  timestamps: true
});

// Indexes
PostSchema.index({ influencerId: 1, postedAt: -1 });
PostSchema.index({ postId: 1 });
PostSchema.index({ shortcode: 1 });

module.exports = mongoose.model('Post', PostSchema);