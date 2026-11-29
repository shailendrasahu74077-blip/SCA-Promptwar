const db = require('../config/database');
const { success, error } = require('../utils/response.util');
const AuditService = require('../services/audit.service');
const NotificationService = require('../services/notification.service');

class ConsentController {
  static async getConsentHistory(req, res) {
    try {
      let requests = [];

      if (req.user.role === 'candidate') {
        const candidate = db.candidates.find(c => c.user_id === req.user.id);
        if (candidate) {
          requests = db.consent_requests.filter(r => r.candidate_id === candidate.id);
        }
      } else if (req.user.role === 'hr') {
        const hr = db.hr_profiles.find(h => h.user_id === req.user.id);
        if (hr) {
          requests = db.consent_requests.filter(r => r.requested_by_hr_id === hr.id);
        }
      } else {
        requests = db.consent_requests;
      }

      // Enrich with HR/Company and Candidate details
      const enriched = requests.map(r => {
        const candidate = db.candidates.find(c => c.id === r.candidate_id);
        const hr = db.hr_profiles.find(h => h.id === r.requested_by_hr_id);
        const company = db.companies.find(c => c.id === r.requested_by_company_id);

        return {
          ...r,
          candidateName: candidate?.full_name || 'Candidate',
          candidateHeadline: candidate?.professional_headline || '',
          hrName: hr?.full_name || 'HR Representative',
          hrEmail: hr?.official_email || '',
          companyName: company?.name || 'Authorized Recruiter',
          isExpired: r.expires_at ? new Date(r.expires_at) < new Date() : false
        };
      });

      return success(res, { requests: enriched }, 'Consent history retrieved.');
    } catch (err) {
      return error(res, 'Failed to fetch consent history.', 500);
    }
  }

  static async approve(req, res) {
    try {
      const { requestId, approvedFields, expiresInDays = 30 } = req.body;

      if (!requestId) return error(res, 'Request ID is required.', 400);

      const request = db.consent_requests.find(r => r.id === requestId || r.request_code === requestId);
      if (!request) return error(res, 'Consent request not found.', 404);

      // Verify that the candidate owns this request
      const candidate = db.candidates.find(c => c.user_id === req.user.id);
      if (!candidate || request.candidate_id !== candidate.id) {
        return error(res, 'Unauthorized to approve this consent request.', 403);
      }

      request.status = 'approved';
      request.fields_approved = approvedFields && approvedFields.length > 0 ? approvedFields : request.fields_requested;
      request.expires_at = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000).toISOString();
      request.updated_at = new Date().toISOString();

      // Notify HR
      const hr = db.hr_profiles.find(h => h.id === request.requested_by_hr_id);
      if (hr) {
        NotificationService.create({
          userId: hr.user_id,
          title: 'Compensation Consent Approved',
          message: `${candidate.full_name} has approved your request to view authorized compensation fields.`,
          type: 'success',
          link: '/hr/verification-requests.html'
        });
      }

      db.save();

      AuditService.log({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'CONSENT_APPROVED',
        entityType: 'CONSENT_REQUEST',
        entityId: request.id,
        details: { approvedFields: request.fields_approved, expiresAt: request.expires_at },
        req
      });

      return success(res, { request }, 'Compensation access approved with field-level privacy controls.');
    } catch (err) {
      return error(res, 'Failed to approve consent.', 500);
    }
  }

  static async reject(req, res) {
    try {
      const { requestId, reason } = req.body;
      if (!requestId) return error(res, 'Request ID is required.', 400);

      const request = db.consent_requests.find(r => r.id === requestId || r.request_code === requestId);
      if (!request) return error(res, 'Consent request not found.', 404);

      const candidate = db.candidates.find(c => c.user_id === req.user.id);
      if (!candidate || request.candidate_id !== candidate.id) {
        return error(res, 'Unauthorized.', 403);
      }

      request.status = 'rejected';
      request.fields_approved = [];
      request.updated_at = new Date().toISOString();

      const hr = db.hr_profiles.find(h => h.id === request.requested_by_hr_id);
      if (hr) {
        NotificationService.create({
          userId: hr.user_id,
          title: 'Compensation Consent Rejected',
          message: `${candidate.full_name} has declined your compensation access request.`,
          type: 'warning',
          link: '/hr/dashboard.html'
        });
      }

      db.save();

      AuditService.log({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'CONSENT_REJECTED',
        entityType: 'CONSENT_REQUEST',
        entityId: request.id,
        details: { reason },
        req
      });

      return success(res, { request }, 'Consent request declined.');
    } catch (err) {
      return error(res, 'Failed to reject consent.', 500);
    }
  }

  static async revoke(req, res) {
    try {
      const { requestId } = req.body;
      if (!requestId) return error(res, 'Request ID is required.', 400);

      const request = db.consent_requests.find(r => r.id === requestId || r.request_code === requestId);
      if (!request) return error(res, 'Consent request not found.', 404);

      const candidate = db.candidates.find(c => c.user_id === req.user.id);
      if (!candidate || request.candidate_id !== candidate.id) {
        return error(res, 'Unauthorized.', 403);
      }

      request.status = 'revoked';
      request.fields_approved = [];
      request.updated_at = new Date().toISOString();

      const hr = db.hr_profiles.find(h => h.id === request.requested_by_hr_id);
      if (hr) {
        NotificationService.create({
          userId: hr.user_id,
          title: 'Compensation Access Revoked',
          message: `${candidate.full_name} has revoked your access to their compensation information.`,
          type: 'warning',
          link: '/hr/dashboard.html'
        });
      }

      db.save();

      AuditService.log({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'CONSENT_REVOKED',
        entityType: 'CONSENT_REQUEST',
        entityId: request.id,
        details: { revokedAt: request.updated_at },
        req
      });

      return success(res, { request }, 'Consent access revoked immediately.');
    } catch (err) {
      return error(res, 'Failed to revoke consent.', 500);
    }
  }

  static async getCandidateCompensationWithConsent(req, res) {
    try {
      const { candidateId } = req.params;
      const hrProfile = db.hr_profiles.find(h => h.user_id === req.user.id);

      // Check if active approved consent exists
      const activeConsent = db.consent_requests.find(r =>
        r.candidate_id === candidateId &&
        hrProfile && r.requested_by_hr_id === hrProfile.id &&
        r.status === 'approved' &&
        (!r.expires_at || new Date(r.expires_at) > new Date())
      );

      if (!activeConsent && req.user.role !== 'admin') {
        return error(res, 'No active consent granted by this candidate. You must request and obtain permission first.', 403);
      }

      const comp = db.compensation.find(c => c.candidate_id === candidateId);
      if (!comp) {
        return error(res, 'Compensation record not found for candidate.', 404);
      }

      // Filter fields according to consented fields
      const allowedFields = activeConsent ? activeConsent.fields_approved || [] : ['annual_ctc', 'fixed_component', 'variable_component', 'stocks_value', 'joining_bonus'];

      const sanitizedComp = {
        candidateId,
        currency: comp.currency,
        isVerified: comp.is_verified,
        updatedAt: comp.updated_at,
      };

      if (allowedFields.includes('annual_ctc') || allowedFields.includes('current_ctc')) sanitizedComp.currentCtc = comp.current_ctc;
      if (allowedFields.includes('fixed_component')) sanitizedComp.fixedComponent = comp.fixed_component;
      if (allowedFields.includes('variable_component')) sanitizedComp.variableComponent = comp.variable_component;
      if (allowedFields.includes('stocks_value')) sanitizedComp.stocksValue = comp.stocks_value;
      if (allowedFields.includes('joining_bonus')) sanitizedComp.joiningBonus = comp.joining_bonus;

      AuditService.log({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'COMPENSATION_ACCESSED_VIA_CONSENT',
        entityType: 'COMPENSATION',
        entityId: comp.id,
        details: { candidateId, allowedFields },
        req
      });

      return success(res, { compensation: sanitizedComp, consent: activeConsent }, 'Authorized compensation data retrieved.');
    } catch (err) {
      return error(res, 'Failed to retrieve consented compensation.', 500);
    }
  }
}

module.exports = ConsentController;
