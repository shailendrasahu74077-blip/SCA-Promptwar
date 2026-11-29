const express = require('express');
const router = express.Router();
const CandidateController = require('../controllers/candidate.controller');
const OfferController = require('../controllers/offer.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const upload = require('../middleware/upload.middleware');

router.use(authenticate);

// Profile
router.get('/profile', CandidateController.getProfile);
router.put('/profile', CandidateController.updateProfile);

// Offers
router.get('/offers', CandidateController.getMyOffers);
router.post('/offers/upload', upload.single('file'), OfferController.uploadOffer);

// Compensation
router.get('/compensation', CandidateController.getCompensation);
router.put('/compensation', CandidateController.updateCompensation);

// Dashboard Summary
router.get('/summary', CandidateController.getDashboardSummary);

module.exports = router;
