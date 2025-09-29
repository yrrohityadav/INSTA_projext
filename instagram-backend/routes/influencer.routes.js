const express = require('express');
const router = express.Router();
const Influencer = require('../models/Influencer.model');
const Post = require('../models/Post.model');

// Get influencer by username
router.get('/:username', async (req, res) => {
  try {
    const influencer = await Influencer.findOne({ 
      username: req.params.username 
    });
    
    if (!influencer) {
      return res.status(404).json({ error: 'Influencer not found' });
    }
    
    res.json(influencer);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get influencer posts
router.get('/:username/posts', async (req, res) => {
  try {
    const { page = 1, limit = 12 } = req.query;
    
    const influencer = await Influencer.findOne({ 
      username: req.params.username 
    });
    
    if (!influencer) {
      return res.status(404).json({ error: 'Influencer not found' });
    }
    
    const posts = await Post.find({ influencerId: influencer._id })
      .sort('-postedAt')
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    
    const count = await Post.countDocuments({ influencerId: influencer._id });
    
    res.json({
      posts: posts.map(post => ({
        postId: post.postId,
        shortcode: post.shortcode,
        postUrl: post.postUrl,
        postType: post.postType,
        mediaUrl: post.mediaUrl,
        thumbnailUrl: post.thumbnailUrl,
        caption: post.caption,
        hashtags: post.hashtags,
        likesCount: post.likesCount,
        commentsCount: post.commentsCount,
        postedAt: post.postedAt,
        engagementRate: post.engagementRate,
        imageAnalysis: post.imageAnalysis
      })),
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      total: count
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get influencer analytics
router.get('/:username/analytics', async (req, res) => {
  try {
    const influencer = await Influencer.findOne({ 
      username: req.params.username 
    });
    
    if (!influencer) {
      return res.status(404).json({ error: 'Influencer not found' });
    }
    
    const posts = await Post.find({ influencerId: influencer._id })
      .sort('-postedAt')
      .limit(30);
    
    // Calculate additional analytics
    const analytics = {
      basic: {
        followersCount: influencer.followersCount,
        followingCount: influencer.followingCount,
        postsCount: influencer.postsCount,
        engagementRate: influencer.engagementRate
      },
      engagement: {
        avgLikesPerPost: influencer.avgLikesPerPost,
        avgCommentsPerPost: influencer.avgCommentsPerPost,
        totalLikes: posts.reduce((sum, p) => sum + (p.likesCount || 0), 0),
        totalComments: posts.reduce((sum, p) => sum + (p.commentsCount || 0), 0)
      },
      posting: {
        postsLast30Days: posts.filter(p => 
          p.postedAt > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        ).length,
        avgPostsPerWeek: posts.length / 4
      },
      historical: influencer.historicalData.slice(-7).map(data => ({
        date: data.date,
        followersCount: data.followersCount,
        engagementRate: data.engagementRate
      })),
      topPosts: posts
        .sort((a, b) => (b.likesCount || 0) - (a.likesCount || 0))
        .slice(0, 5)
        .map(post => ({
          postId: post.postId,
          shortcode: post.shortcode,
          mediaUrl: post.mediaUrl,
          likesCount: post.likesCount,
          commentsCount: post.commentsCount,
          engagementRate: post.engagementRate
        }))
    };
    
    res.json(analytics);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;