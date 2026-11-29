const express = require('express');
const router = express.Router();
const CompanyController = require('../controllers/company.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');

router.use(authenticate);

router.post('/register', CompanyController.registerCompany);
router.get('/profile', CompanyController.getProfile);
router.put('/profile', authorizeRoles('company', 'admin'), CompanyController.updateProfile);
router.get('/offers', authorizeRoles('company', 'admin'), CompanyController.getIssuedOffers);
router.post('/offers', authorizeRoles('company', 'admin'), CompanyController.issueNewOffer);
router.get('/hrs', authorizeRoles('company', 'admin'), CompanyController.getCompanyHRs);
router.get('/dashboard', authorizeRoles('company', 'admin'), CompanyController.getDashboardStats);

// Corporate verification of candidate-submitted offers (Section 2.3 & 3.2)
router.get('/verification-requests', authorizeRoles('company', 'admin'), CompanyController.getVerificationRequests);
router.post('/verify-offer/:id', authorizeRoles('company', 'admin'), CompanyController.confirmOrRejectOffer);

module.exports = router;
