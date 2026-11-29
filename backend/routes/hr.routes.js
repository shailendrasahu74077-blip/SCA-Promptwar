const express = require('express');
const router = express.Router();
const HRController = require('../controllers/hr.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');

router.use(authenticate);
router.use(authorizeRoles('hr', 'admin'));

router.get('/dashboard', HRController.getDashboardStats);
router.get('/verification-requests', HRController.getVerificationRequests);
router.post('/verify-offer/:id', HRController.verifyOffer);
router.post('/request-consent', HRController.requestCompensationAccess);
router.post('/associate-company', HRController.associateCompany);

module.exports = router;
