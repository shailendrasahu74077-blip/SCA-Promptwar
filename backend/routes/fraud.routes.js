const express = require('express');
const router = express.Router();
const FraudController = require('../controllers/fraud.controller');
const { authenticate } = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');
const { cacheMiddleware } = require('../utils/cache.util');

// Public blacklist preview with in-memory TTL caching (30 seconds)
router.get('/blacklist', cacheMiddleware(30), FraudController.getPublicBlacklist);

// Protected routes
router.use(authenticate);

// Submit fraud complaint with optional evidence file
router.post('/report', upload.single('evidenceFile'), FraudController.submitReport);

// View user's submitted reports
router.get('/my-reports', FraudController.getMyReports);

// Submit an evidence-backed appeal against a blacklist record
router.post('/blacklist/:id/appeal', FraudController.submitAppeal);

module.exports = router;
