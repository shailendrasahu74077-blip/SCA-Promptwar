const express = require('express');
const router = express.Router();
const AdminController = require('../controllers/admin.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');

router.use(authenticate);
router.use(authorizeRoles('admin'));

// Stats
router.get('/stats', AdminController.getAdminStats);

// User Management
router.get('/users', AdminController.getAllUsers);

// Company Management & Verification
router.get('/companies', AdminController.getCompanyVerificationQueue);
router.post('/companies/:id/review', AdminController.reviewCompanyVerification);

// Fraud Reports & Evidence Review
router.get('/fraud-reports', AdminController.getAllFraudReports);
router.post('/fraud/:id/decision', AdminController.submitFraudDecision);

// Blacklist Management & Appeals
router.get('/blacklist', AdminController.getBlacklist);
router.post('/blacklist', AdminController.addBlacklistEntry);
router.put('/blacklist/:id/appeal', AdminController.handleAppeal);

// Audit Trail
router.get('/audit-logs', AdminController.getAuditLogs);

module.exports = router;
