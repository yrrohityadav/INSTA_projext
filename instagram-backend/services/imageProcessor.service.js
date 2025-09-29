const axios = require('axios');
const sharp = require('sharp');
const Post = require('../models/Post.model');

class ImageProcessorService {
  constructor() {
    // No external dependencies needed
  }

  // Download image from URL
  async downloadImage(url) {
    try {
      const response = await axios.get(url, {
        responseType: 'arraybuffer',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
      });
      return Buffer.from(response.data);
    } catch (error) {
      console.error('Error downloading image:', error);
      throw error;
    }
  }

  // Generate image thumbnail (basic image processing requirement)
  async generateThumbnail(imageBuffer, width = 300) {
    try {
      const thumbnail = await sharp(imageBuffer)
        .resize(width, null, {
          withoutEnlargement: true,
          fit: 'inside'
        })
        .jpeg({ quality: 80 })
        .toBuffer();
      
      return thumbnail;
    } catch (error) {
      console.error('Error generating thumbnail:', error);
      throw error;
    }
  }

  // Basic image analysis - just store image metadata
  async processPostImages(postId) {
    try {
      const post = await Post.findById(postId);
      if (!post || !post.mediaUrl) {
        throw new Error('Post not found or no media URL');
      }
      
      console.log(`Processing image for post ${post.shortcode}`);
      
      // Download image to get basic info
      const imageBuffer = await this.downloadImage(post.mediaUrl);
      
      // Get image metadata using sharp
      const metadata = await sharp(imageBuffer).metadata();
      
      // Update post with basic image analysis
      post.imageAnalysis = {
        width: metadata.width,
        height: metadata.height,
        format: metadata.format,
        size: metadata.size,
        processedAt: new Date()
      };
      
      await post.save();
      
      return post.imageAnalysis;
    } catch (error) {
      console.error('Error processing post images:', error);
      throw error;
    }
  }
  
  // Process all posts for an influencer
  async processInfluencerPosts(influencerId) {
    try {
      const posts = await Post.find({ 
        influencerId,
        'imageAnalysis.processedAt': { $exists: false }
      }).limit(10);
      
      const results = [];
      for (const post of posts) {
        try {
          const analysis = await this.processPostImages(post._id);
          results.push({ postId: post._id, success: true, analysis });
        } catch (error) {
          results.push({ postId: post._id, success: false, error: error.message });
        }
      }
      
      return results;
    } catch (error) {
      console.error('Error processing influencer posts:', error);
      throw error;
    }
  }
}

module.exports = ImageProcessorService;