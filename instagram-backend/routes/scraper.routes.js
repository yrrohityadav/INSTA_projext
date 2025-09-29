const express = require('express');
const router = express.Router();
const ScraperService = require('../services/scraper.service');
const ImageProcessorService = require('../services/imageProcessor.service');

// Initialize services
const scraperService = new ScraperService();
const imageProcessor = new ImageProcessorService();

// Add/Update cookies
router.post('/cookies', async (req, res) => {
  try {
    const { cookies, userAgent } = req.body;
    
    if (!cookies) {
      return res.status(400).json({ error: 'Cookies are required' });
    }
    
    const savedCookie = await scraperService.saveCookies(cookies, userAgent);
    res.json({ 
      message: 'Cookies saved successfully',
      cookie: {
        id: savedCookie._id,
        name: savedCookie.name,
        isActive: savedCookie.isActive,
        expiresAt: savedCookie.expiresAt
      }
    });
  } catch (error) {
    console.error('Error saving cookies:', error);
    res.status(500).json({ error: 'Failed to save cookies' });
  }
});

// Scrape influencer
router.post('/scrape', async (req, res) => {
  try {
    const { username, method = 'api' } = req.body;
    
    if (!username) {
      return res.status(400).json({ error: 'Username is required' });
    }
    
    // Validate method
    if (method !== 'api' && method !== 'puppeteer') {
      return res.status(400).json({ error: 'Invalid method. Use "api" or "puppeteer"' });
    }
    
    const influencer = await scraperService.scrapeInfluencer(username, method);
    
    // Start image processing in background
    imageProcessor.processInfluencerPosts(influencer._id)
      .then(results => {
        console.log(`Processed ${results.length} images for ${username}`);
      })
      .catch(error => {
        console.error('Image processing failed:', error);
      });
    
    res.json({
      message: 'Scraping completed successfully',
      influencer: {
        username: influencer.username,
        fullName: influencer.fullName,
        profilePicture: influencer.profilePicture,
        followersCount: influencer.followersCount,
        followingCount: influencer.followingCount,
        postsCount: influencer.postsCount,
        avgLikesPerPost: influencer.avgLikesPerPost,
        avgCommentsPerPost: influencer.avgCommentsPerPost,
        engagementRate: influencer.engagementRate,
        lastScrapedAt: influencer.lastScrapedAt
      }
    });
  } catch (error) {
    console.error('Scraping error:', error);
    res.status(500).json({ 
      error: 'Scraping failed',
      details: error.message 
    });
  }
});

module.exports = router;