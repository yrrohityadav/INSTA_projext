const axios = require('axios');
const cheerio = require('cheerio');
const puppeteer = require('puppeteer');
const Influencer = require('../models/Influencer.model');
const Post = require('../models/Post.model');
const Cookie = require('../models/Cookie.model');
const { 
  extractHashtags, 
  extractMentions, 
  calculateEngagementRate,
  getProfileUrl,
  getPostUrl
} = require('../utils/instagramUtils');

class InstagramScraperService {
  constructor() {
    this.baseUrl = 'https://www.instagram.com';
    this.userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36';
    this.activeCookies = null;
  }

  // Save cookies to database
  async saveCookies(cookiesInput, userAgent) {
    let cookiesString;
    
    if (typeof cookiesInput === 'string') {
      try {
        const parsed = JSON.parse(cookiesInput);
        if (Array.isArray(parsed)) {
          cookiesString = parsed.map(cookie => 
            `${cookie.name}=${cookie.value}`
          ).join('; ');
        } else {
          cookiesString = cookiesInput;
        }
      } catch (e) {
        cookiesString = cookiesInput;
      }
    } else if (Array.isArray(cookiesInput)) {
      cookiesString = cookiesInput.map(cookie => 
        `${cookie.name}=${cookie.value}`
      ).join('; ');
    } else {
      throw new Error('Invalid cookies format');
    }
    
    let cookieDoc = await Cookie.findOne({ name: 'instagram' });
    
    if (cookieDoc) {
      cookieDoc.cookies = cookiesString;
      cookieDoc.userAgent = userAgent || this.userAgent;
      cookieDoc.isActive = true;
      cookieDoc.lastUsed = new Date();
      cookieDoc.expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    } else {
      cookieDoc = new Cookie({
        cookies: cookiesString,
        userAgent: userAgent || this.userAgent,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      });
    }
    
    await cookieDoc.save();
    this.activeCookies = cookiesString;
    return cookieDoc;
  }

  async getActiveCookies() {
    if (this.activeCookies) {
      return this.activeCookies;
    }
    
    const cookieDoc = await Cookie.findOne({ 
      isActive: true,
      expiresAt: { $gt: new Date() }
    }).sort('-lastUsed');
    
    if (cookieDoc) {
      this.activeCookies = cookieDoc.cookies;
      cookieDoc.lastUsed = new Date();
      await cookieDoc.save();
      return this.activeCookies;
    }
    
    throw new Error('No active cookies found. Please add cookies first.');
  }

  // Parse cookies for Puppeteer (proper format)
  parseCookiesForPuppeteer(cookiesString) {
    const cookies = [];
    const cookiePairs = cookiesString.split(';');
    
    for (let pair of cookiePairs) {
      pair = pair.trim();
      if (!pair) continue;
      
      const [name, value] = pair.split('=', 2);
      if (name && value) {
        cookies.push({
          name: name.trim(),
          value: value.trim(),
          domain: '.instagram.com',
          path: '/',
          secure: true,
          httpOnly: name === 'sessionid' || name === 'csrftoken' || name === 'datr' || name === 'ig_did'
        });
      }
    }
    
    return cookies;
  }

  // Scrape using Puppeteer (fixed version)
  async scrapeInfluencerPuppeteer(username) {
    const cookiesString = await this.getActiveCookies();
    const cookies = this.parseCookiesForPuppeteer(cookiesString);
    
    const browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu'
      ]
    });
    
    try {
      const page = await browser.newPage();
      await page.setUserAgent(this.userAgent);
      
      // Set cookies properly
      await page.setCookie(...cookies);
      
      // Navigate to Instagram home first to establish session
      await page.goto('https://www.instagram.com/', {
        waitUntil: 'networkidle2',
        timeout: 30000
      });
      
      // Now navigate to the profile
      await page.goto(`${this.baseUrl}/${username}/`, {
        waitUntil: 'networkidle2',
        timeout: 30000
      });
      
      // Wait for profile to load
      await page.waitForSelector('header h2', { timeout: 10000 }).catch(() => {});
      
      // Get page content
      const content = await page.content();
      const $ = cheerio.load(content);
      
      // Extract basic info from meta tags
      const ogTitle = $('meta[property="og:title"]').attr('content');
      const ogDescription = $('meta[property="og:description"]').attr('content');
      const ogImage = $('meta[property="og:image"]').attr('content');
      
      if (!ogTitle) {
        throw new Error('Profile not found or account is private');
      }
      
      // Extract counts from page source
      const pageSource = content;
      let followersCount = 0;
      let followingCount = 0;
      let postsCount = 0;
      
      // Try multiple patterns for follower count
      const followerPatterns = [
        /"edge_followed_by":\{"count":(\d+)/,
        /Followers[^\d]*(\d+[\d,]*)/,
        /"followers":\s*(\d+)/
      ];
      
      for (let pattern of followerPatterns) {
        const match = pageSource.match(pattern);
        if (match) {
          followersCount = parseInt(match[1].replace(/,/g, ''));
          break;
        }
      }
      
      // Try multiple patterns for following count
      const followingPatterns = [
        /"edge_follow":\{"count":(\d+)/,
        /Following[^\d]*(\d+[\d,]*)/,
        /"following":\s*(\d+)/
      ];
      
      for (let pattern of followingPatterns) {
        const match = pageSource.match(pattern);
        if (match) {
          followingCount = parseInt(match[1].replace(/,/g, ''));
          break;
        }
      }
      
      // Try multiple patterns for posts count
      const postsPatterns = [
        /"edge_owner_to_timeline_media":\{"count":(\d+)/,
        /Posts[^\d]*(\d+[\d,]*)/,
        /"posts":\s*(\d+)/
      ];
      
      for (let pattern of postsPatterns) {
        const match = pageSource.match(pattern);
        if (match) {
          postsCount = parseInt(match[1].replace(/,/g, ''));
          break;
        }
      }
      
      const fullName = ogTitle.split(' (')[0];
      const bio = ogDescription;
      
      const influencerData = {
        username: username,
        fullName: fullName,
        profilePicture: ogImage,
        bio: bio,
        followersCount: followersCount,
        followingCount: followingCount,
        postsCount: postsCount,
        isPrivate: bio?.includes('private') || false,
        isVerified: $('meta[property="profile:username"]').attr('content')?.includes('verified') || false
      };
      
      let influencer = await Influencer.findOne({ username: username });
      if (influencer) {
        Object.assign(influencer, influencerData);
        influencer.lastScrapedAt = new Date();
      } else {
        influencer = new Influencer(influencerData);
      }
      
      await influencer.save();
      return influencer;
    } catch (error) {
      console.error('Puppeteer scraping failed:', error);
      throw error;
    } finally {
      await browser.close();
    }
  }

  // Main scraping method
  async scrapeInfluencer(username, method = 'puppeteer') {
    username = username.replace('@', '');
    
    try {
      if (method === 'puppeteer') {
        return await this.scrapeInfluencerPuppeteer(username);
      } else {
        // Fallback to HTML method if needed
        return await this.scrapeInfluencerPuppeteer(username);
      }
    } catch (error) {
      const influencer = await Influencer.findOne({ username: username });
      if (influencer) {
        influencer.scrapingErrors.push({
          date: new Date(),
          error: error.message
        });
        await influencer.save();
      }
      
      throw error;
    }
  }

  async updateAllInfluencers() {
    const influencers = await Influencer.find();
    const results = [];
    
    for (const influencer of influencers) {
      try {
        const updated = await this.scrapeInfluencer(influencer.username);
        results.push({ username: influencer.username, success: true });
      } catch (error) {
        results.push({ 
          username: influencer.username, 
          success: false, 
          error: error.message 
        });
      }
    }
    
    return results;
  }
}

module.exports = InstagramScraperService;