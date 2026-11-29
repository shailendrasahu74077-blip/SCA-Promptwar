const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');
const env = require('../config/environment');
const { success, error } = require('../utils/response.util');
const AuditService = require('../services/audit.service');
const { generateCode } = require('../utils/hash.util');
const { validateEmail, validatePassword } = require('../utils/validator');

// Constant-time comparison dummy hash
const DUMMY_HASH = '$2a$10$e8h12f7g8d7f8d7f8d7f8uO9e7f8d7f8d7f8d7f8d7f8d7f8d7f8d';

function generateToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

class AuthController {
  static async register(req, res) {
    try {
      const { email, password, role, fullName, companyName, phone, designation, industry, website } = req.body;

      if (!email || !password || !role || !fullName) {
        return error(res, 'Email, password, role, and full name are required.', 400);
      }

      if (!validateEmail(email)) {
        return error(res, 'Please provide a valid email address format.', 400);
      }

      if (!validatePassword(password)) {
        return error(res, 'Password must be at least 6 characters long.', 400);
      }

      const validRoles = ['candidate', 'hr', 'company', 'admin'];
      if (!validRoles.includes(role)) {
        return error(res, `Invalid role. Allowed roles: ${validRoles.join(', ')}`, 400);
      }

      // Check if user already exists using O(1) index lookup
      const existing = db.getUserByEmail ? db.getUserByEmail(email) : db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (existing) {
        return error(res, 'An account with this email address already exists.', 400);
      }

      const salt = await bcrypt.genSalt(10);
      const password_hash = await bcrypt.hash(password, salt);

      const userId = `usr-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const now = new Date().toISOString();

      const newUser = {
        id: userId,
        email: email.toLowerCase().trim(),
        password_hash,
        role,
        is_verified: true,
        phone: phone || null,
        created_at: now,
        updated_at: now
      };

      db.users.push(newUser);

      // Create linked role-specific profile
      let profile = null;

      if (role === 'candidate') {
        profile = {
          id: `cand-${Date.now()}`,
          user_id: userId,
          full_name: fullName,
          professional_headline: designation || 'Technology Professional',
          phone: phone || null,
          current_company: companyName || '',
          total_experience_years: 0,
          linkedin_url: '',
          created_at: now
        };
        db.candidates.push(profile);

        // Also create blank compensation record
        db.compensation.push({
          id: `comp-rec-${Date.now()}`,
          candidate_id: profile.id,
          current_ctc: 0,
          fixed_component: 0,
          variable_component: 0,
          stocks_value: 0,
          joining_bonus: 0,
          currency: 'INR',
          verified_offer_id: null,
          is_verified: false,
          updated_at: now
        });
      } else if (role === 'company') {
        const companyCode = generateCode('COMP');
        profile = {
          id: `comp-${Date.now()}`,
          user_id: userId,
          company_code: companyCode,
          name: companyName || fullName,
          website: website || '',
          corporate_domain: email.split('@')[1] || '',
          registration_number: `REG-${Math.floor(Math.random() * 900000 + 100000)}`,
          industry: industry || 'Technology & Services',
          address: 'Corporate Headquarters',
          verification_status: 'verified', // Auto-verified in development
          verified_at: now,
          created_at: now
        };
        db.companies.push(profile);
      } else if (role === 'hr') {
        // Associate with company if found, or first existing company
        let comp = null;
        if (companyName) {
          comp = db.companies.find(c => c.name.toLowerCase().includes(companyName.toLowerCase()));
        }
        if (!comp && db.companies.length > 0) {
          comp = db.companies[0];
        }

        profile = {
          id: `hr-${Date.now()}`,
          user_id: userId,
          company_id: comp ? comp.id : null,
          full_name: fullName,
          official_email: email.toLowerCase().trim(),
          employee_id: `EMP-${Math.floor(Math.random() * 9000 + 1000)}`,
          designation: designation || 'Talent Acquisition Partner',
          verification_status: 'verified',
          verified_at: now,
          created_at: now
        };
        db.hr_profiles.push(profile);

        if (comp) {
          db.company_hr.push({
            id: `chr-${Date.now()}`,
            company_id: comp.id,
            hr_id: profile.id,
            role_type: 'recruiter',
            is_active: true,
            authorized_at: now
          });
        }
      }

      db.save();

      AuditService.log({
        userId,
        userEmail: email,
        action: 'USER_REGISTERED',
        entityType: 'USER',
        entityId: userId,
        details: { role, fullName },
        req
      });

      const token = generateToken(newUser);

      return success(
        res,
        {
          token,
          user: {
            id: newUser.id,
            email: newUser.email,
            role: newUser.role,
            isVerified: newUser.is_verified,
            profile
          }
        },
        'Registration successful! Welcome to the Recruitment Trust Ecosystem.',
        201
      );
    } catch (err) {
      console.error('[AuthController.register] Error:', err);
      return error(res, 'Registration failed. Please check your details and try again.', 500);
    }
  }

  static async login(req, res) {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return error(res, 'Please provide both email and password.', 400);
      }

      const user = db.getUserByEmail ? db.getUserByEmail(email) : db.users.find(u => u.email.toLowerCase() === email.toLowerCase().trim());
      
      // Mitigate user enumeration timing attack
      if (!user) {
        await bcrypt.compare(password, DUMMY_HASH);
        return error(res, 'Invalid credentials. Please check your email and password.', 401);
      }

      const isMatch = await bcrypt.compare(password, user.password_hash);
      if (!isMatch) {
        return error(res, 'Invalid credentials. Please check your email and password.', 401);
      }

      // Find role profile
      let profile = null;
      if (user.role === 'candidate') {
        profile = db.candidates.find(c => c.user_id === user.id) || null;
      } else if (user.role === 'hr') {
        profile = db.hr_profiles.find(h => h.user_id === user.id) || null;
      } else if (user.role === 'company') {
        profile = db.companies.find(c => c.user_id === user.id) || null;
      }

      const token = generateToken(user);

      AuditService.log({
        userId: user.id,
        userEmail: user.email,
        action: 'USER_LOGIN',
        entityType: 'USER',
        entityId: user.id,
        details: { role: user.role },
        req
      });

      return success(
        res,
        {
          token,
          user: {
            id: user.id,
            email: user.email,
            role: user.role,
            isVerified: user.is_verified,
            phone: user.phone,
            profile
          }
        },
        'Login successful.'
      );
    } catch (err) {
      console.error('[AuthController.login] Error:', err);
      return error(res, 'Login failed. Please try again.', 500);
    }
  }

  static async getMe(req, res) {
    try {
      return success(res, { user: req.user }, 'Current user profile retrieved.');
    } catch (err) {
      return error(res, 'Failed to retrieve profile.', 500);
    }
  }

  static async forgotPassword(req, res) {
    const { email } = req.body;
    if (!email) return error(res, 'Email is required.', 400);
    return success(
      res,
      { sent: true },
      'If an account with that email exists, password reset instructions have been dispatched.'
    );
  }

  static async logout(req, res) {
    try {
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.split(' ')[1];
        const { revokeToken } = require('../middleware/auth.middleware');
        revokeToken(token);
      }

      AuditService.log({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'USER_LOGGED_OUT',
        entityType: 'AUTH',
        entityId: req.user.id,
        req
      });

      return success(res, { loggedOut: true }, 'Successfully logged out. Session terminated.');
    } catch (err) {
      return error(res, 'Failed to log out.', 500);
    }
  }
}

module.exports = AuthController;
