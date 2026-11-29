const express = require('express');
const router = express.Router();
const ConsentController = require('../controllers/consent.controller');
const HRController = require('../controllers/hr.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');

router.use(authenticate);

// Request consent (HR)
router.post('/request', authorizeRoles('hr', 'admin'), HRController.requestCompensationAccess);

// Approve / Reject / Revoke (Candidate)
router.post('/approve', authorizeRoles('candidate', 'admin'), ConsentController.approve);
router.post('/reject', authorizeRoles('candidate', 'admin'), ConsentController.reject);
router.post('/revoke', authorizeRoles('candidate', 'admin'), ConsentController.revoke);

// View consent history
router.get('/history', ConsentController.getConsentHistory);

// Retrieve candidate compensation if permitted by consent
router.get('/candidate/:candidateId', ConsentController.getCandidateCompensationWithConsent);

module.exports = router;
