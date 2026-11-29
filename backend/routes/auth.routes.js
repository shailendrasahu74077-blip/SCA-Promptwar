const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { success } = require('../utils/response.util');

router.post('/register', AuthController.register);
router.post('/login', AuthController.login);
router.post('/logout', authenticate, (req, res) => {
  return success(res, {}, 'Logged out successfully.');
});
router.post('/forgot-password', AuthController.forgotPassword);
router.get('/me', authenticate, AuthController.getMe);

module.exports = router;
