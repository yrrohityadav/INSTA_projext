const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const rateLimit = require('express-rate-limit');

// Import routes
const influencerRoutes = require('./routes/influencer.routes');
const scraperRoutes = require('./routes/scraper.routes');

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100
});
app.use('/api/', limiter);

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/instagram-influencer', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('MongoDB connected successfully'))
.catch((err) => console.error('MongoDB connection error:', err));

// Routes
app.use('/api/influencers', influencerRoutes);
app.use('/api/scraper', scraperRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Instagram Influencer Backend API',
    version: '1.0.0',
    endpoints: {
      'POST /api/scraper/cookies': 'Add Instagram cookies',
      'POST /api/scraper/scrape': 'Scrape influencer data',
      'GET /api/influencers/:username': 'Get influencer profile',
      'GET /api/influencers/:username/posts': 'Get influencer posts',
      'GET /api/influencers/:username/analytics': 'Get influencer analytics'
    }
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    message: err.message || 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err : {}
  });
});

// Handle 404
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`API documentation:`);
  console.log(`- POST /api/scraper/cookies (add cookies)`);
  console.log(`- POST /api/scraper/scrape (scrape influencer)`);
  console.log(`- GET /api/influencers/:username (get profile)`);
  console.log(`- GET /api/influencers/:username/posts (get posts)`);
  console.log(`- GET /api/influencers/:username/analytics (get analytics)`);
});