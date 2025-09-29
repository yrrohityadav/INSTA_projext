const axios = require('axios');
const cheerio = require('cheerio');

// Parse cookies from string or array format
function parseCookies(cookiesInput) {
  if (typeof cookiesInput === 'string') {
    try {
      // Try to parse as JSON first
      const parsed = JSON.parse(cookiesInput);
      if (Array.isArray(parsed)) {
        return parsed.map(cookie => 
          `${cookie.name}=${cookie.value}`
        ).join('; ');
      } else {
        // Assume it's already a cookie string
        return cookiesInput;
      }
    } catch (e) {
      // If parsing fails, assume it's a raw cookie string
      return cookiesInput;
    }
  } else if (Array.isArray(cookiesInput)) {
    return cookiesInput.map(cookie => 
      `${cookie.name}=${cookie.value}`
    ).join('; ');
  }
  return '';
}

// Extract hashtags from caption
function extractHashtags(caption) {
  if (!caption) return [];
  const regex = /#[^\s#]+/g;
  return caption.match(regex) || [];
}

// Extract mentions from caption
function extractMentions(caption) {
  if (!caption) return [];
  const regex = /@[^\s@]+/g;
  return caption.match(regex) || [];
}

// Calculate engagement rate
function calculateEngagementRate(likes, comments, followers) {
  if (followers === 0) return 0;
  return ((likes + comments) / followers) * 100;
}

// Format Instagram profile URL
function getProfileUrl(username) {
  return `https://www.instagram.com/${username}/`; // ✅ Fixed - no extra spaces
}

// Format Instagram post URL
function getPostUrl(shortcode) {
  return `https://www.instagram.com/p/${shortcode}/`; // ✅ Fixed - no extra spaces
}

module.exports = {
  parseCookies,
  extractHashtags,
  extractMentions,
  calculateEngagementRate,
  getProfileUrl,
  getPostUrl
};