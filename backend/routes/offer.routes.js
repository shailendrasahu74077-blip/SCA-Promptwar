const express = require('express');
const router = express.Router();
const OfferController = require('../controllers/offer.controller');
const HRController = require('../controllers/hr.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const upload = require('../middleware/upload.middleware');

// Public QR Code Look-up (No Auth required)
router.get('/verify/:token', OfferController.verifyByToken);

// Duplicate check
router.post('/check-duplicate', OfferController.checkDuplicate);

// Protected routes
router.use(authenticate);

// Upload offer
router.post('/upload', upload.single('file'), OfferController.uploadOffer);

// Get offer details
router.get('/:id', OfferController.getOfferById);

// Verify offer decision (HR or Admin or Company)
router.post('/:id/verify', authorizeRoles('hr', 'company', 'admin'), HRController.verifyOffer);

// Get status
router.get('/:id/status', async (req, res) => {
  return OfferController.getOfferById(req, res);
});

module.exports = router;
