const express = require('express');
const router = express.Router();
const FraudController = require('../controllers/fraud.controller');
const { authenticate } = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');

// Public blacklist preview
router.get('/blacklist', FraudController.getPublicBlacklist);

// Protected routes
router.use(authenticate);

// Submit fraud complaint with optional evidence file
router.post('/report', upload.single('evidenceFile'), FraudController.submitReport);

// View user's submitted reports
router.get('/my-reports', FraudController.getMyReports);

module.exports = router;
