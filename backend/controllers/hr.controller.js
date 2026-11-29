const db = require('../config/database');
const { success, error } = require('../utils/response.util');
const AuditService = require('../services/audit.service');
const NotificationService = require('../services/notification.service');
const { generateCode } = require('../utils/hash.util');
const { validateConsentPayload } = require('../utils/validator');

class HRController {
  static async getDashboardStats(req, res) {
    try {
      const hrProfile = db.hr_profiles.find(h => h.user_id === req.user.id);

      const allOffers = db.offers;
      const pendingQueue = allOffers.filter(o => o.verification_status === 'pending' || o.verification_status === 'under_review');
      const verifiedOffers = allOffers.filter(o => o.verification_status === 'verified');
      const flaggedOffers = allOffers.filter(o => o.verification_status === 'requires_manual_verification');

      const myConsentRequests = db.consent_requests.filter(r => hrProfile && r.requested_by_hr_id === hrProfile.id);

      return success(res, {
        stats: {
          pendingVerifications: pendingQueue.length,
          verifiedOffersCount: verifiedOffers.length,
          flaggedOffersCount: flaggedOffers.length,
          myConsentRequestsCount: myConsentRequests.length,
          totalOffersInEcosystem: allOffers.length,
        },
        recentQueue: pendingQueue.slice(0, 5),
        recentConsentRequests: myConsentRequests.slice(0, 5)
      }, 'HR dashboard statistics retrieved.');
    } catch (err) {
      return error(res, 'Failed to fetch HR dashboard statistics.', 500);
    }
  }

  static async getVerificationRequests(req, res) {
    try {
      const hrProfile = db.hr_profiles.find(h => h.user_id === req.user.id);
      const { status } = req.query;

      let queue = db.offers;

      if (status) {
        queue = queue.filter(o => o.verification_status === status);
      }

      const enhancedQueue = queue.map(offer => {
        const candidate = db.candidates.find(c => c.id === offer.candidate_id);
        const hashInfo = db.document_hashes.find(h => h.offer_id === offer.id);
        const duplicates = db.document_hashes.filter(
          h => h.sha256_hash === offer.file_hash && h.offer_id !== offer.id
        );

        return {
          ...offer,
          candidateDetails: candidate || null,
          hasDuplicateAlert: duplicates.length > 0,
          duplicateMatchesCount: duplicates.length
        };
      });

      return success(res, { requests: enhancedQueue }, 'Verification queue retrieved.');
    } catch (err) {
      return error(res, 'Failed to fetch verification requests.', 500);
    }
  }

  static async verifyOffer(req, res) {
    try {
      const { id } = req.params;
      const { status, notes, isIssuerConfirmed, digitalSignatureValid, tamperingDetected } = req.body;

      if (!status) {
        return error(res, 'Verification status is required (verified, rejected, or requires_manual_verification).', 400);
      }

      const validStatuses = ['verified', 'rejected', 'requires_manual_verification', 'under_review'];
      if (!validStatuses.includes(status)) {
        return error(res, `Invalid status. Must be one of: ${validStatuses.join(', ')}`, 400);
      }

      const offer = db.offers.find(o => o.id === id || o.offer_code === id);
      if (!offer) {
        return error(res, 'Offer letter not found.', 404);
      }

      const hrProfile = db.hr_profiles.find(h => h.user_id === req.user.id);

      // Create verification log entry
      const verificationRecord = {
        id: `ov-${Date.now()}`,
        offer_id: offer.id,
        verified_by_hr_id: hrProfile ? hrProfile.id : null,
        verified_by_company_id: hrProfile ? hrProfile.company_id : null,
        verification_status: status,
        reviewer_notes: notes || 'Reviewed by authorized HR representative.',
        is_issuer_confirmed: Boolean(isIssuerConfirmed),
        digital_signature_valid: Boolean(digitalSignatureValid),
        tampering_detected: Boolean(tamperingDetected),
        created_at: new Date().toISOString()
      };

      db.offer_verifications.push(verificationRecord);

      // Update offer status
      offer.verification_status = status;
      offer.updated_at = new Date().toISOString();

      // If verified, link and verify candidate's compensation profile
      if (status === 'verified' && offer.candidate_id) {
        let comp = db.compensation.find(c => c.candidate_id === offer.candidate_id);
        if (comp) {
          comp.current_ctc = offer.annual_ctc;
          comp.verified_offer_id = offer.id;
          comp.is_verified = true;
          comp.updated_at = new Date().toISOString();
        }
      }

      // Notify candidate
      if (offer.candidate_id) {
        const candidate = db.candidates.find(c => c.id === offer.candidate_id);
        if (candidate) {
          NotificationService.create({
            userId: candidate.user_id,
            title: `Offer Verification Status: ${status.toUpperCase().replace('_', ' ')}`,
            message: `Your offer from ${offer.company_name} has been updated to "${status}". Notes: ${notes || 'None'}`,
            type: status === 'verified' ? 'success' : status === 'rejected' ? 'danger' : 'warning',
            link: '/candidate/my-offers.html'
          });
        }
      }

      db.save();

      AuditService.log({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'OFFER_VERIFIED_BY_HR',
        entityType: 'OFFER',
        entityId: offer.id,
        details: { status, isIssuerConfirmed, notes },
        req
      });

      return success(res, { offer, verification: verificationRecord }, 'Verification decision recorded successfully.');
    } catch (err) {
      console.error('[HRController.verifyOffer] Error:', err);
      return error(res, 'Failed to record verification decision.', 500);
    }
  }

  static async requestCompensationAccess(req, res) {
    try {
      validateConsentPayload(req.body);
      const { candidateId, fields, purpose } = req.body;

      const candidate = db.candidates.find(c => c.id === candidateId || c.user_id === candidateId);
      if (!candidate) {
        return error(res, 'Candidate not found.', 404);
      }

      const hrProfile = db.hr_profiles.find(h => h.user_id === req.user.id);
      const requestCode = generateCode('CST');

      const consentReq = {
        id: `cr-${Date.now()}`,
        request_code: requestCode,
        candidate_id: candidate.id,
        requested_by_hr_id: hrProfile ? hrProfile.id : 'hr-unknown',
        requested_by_company_id: hrProfile ? hrProfile.company_id : null,
        status: 'pending',
        fields_requested: fields,
        fields_approved: null,
        purpose: purpose || 'Recruitment compensation benchmarking and background verification',
        expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      db.consent_requests.push(consentReq);

      // Notify candidate
      NotificationService.create({
        userId: candidate.user_id,
        title: 'New Compensation Access Request',
        message: `${hrProfile?.full_name || 'An authorized HR'} has requested access to view your verified salary components.`,
        type: 'info',
        link: '/candidate/consent-requests.html'
      });

      db.save();

      AuditService.log({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'CONSENT_REQUEST_INITIATED',
        entityType: 'CONSENT_REQUEST',
        entityId: consentReq.id,
        details: { candidateId: candidate.id, fields, purpose },
        req
      });

      return success(res, { request: consentReq }, 'Compensation access request dispatched to candidate.', 201);
    } catch (err) {
      return error(res, 'Failed to submit compensation request.', 500);
    }
  }

  static async associateCompany(req, res) {
    try {
      const { companyId, designation, corporateEmail } = req.body;
      if (!companyId) {
        return error(res, 'Please provide the target company identifier.', 400);
      }
      const company = db.companies.find(c => c.id === companyId || c.name.toLowerCase() === companyId.toLowerCase());
      if (!company) {
        return error(res, 'Company record not found on platform.', 404);
      }

      let hrProfile = db.hr_profiles.find(h => h.user_id === req.user.id);
      const now = new Date().toISOString();
      if (!hrProfile) {
        hrProfile = {
          id: `hr-${Date.now()}`,
          user_id: req.user.id,
          company_id: company.id,
          full_name: req.user.email.split('@')[0],
          designation: designation || 'Talent Acquisition Partner',
          corporate_email: corporateEmail || req.user.email,
          verification_status: 'verified',
          created_at: now,
          updated_at: now
        };
        db.hr_profiles.push(hrProfile);
      } else {
        hrProfile.company_id = company.id;
        if (designation) hrProfile.designation = designation;
        if (corporateEmail) hrProfile.corporate_email = corporateEmail;
        hrProfile.updated_at = now;
      }

      db.save();

      AuditService.log({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'HR_ASSOCIATED_WITH_COMPANY',
        entityType: 'HR_PROFILE',
        entityId: hrProfile.id,
        details: { companyName: company.name, companyId: company.id },
        req
      });

      return success(res, { hrProfile, companyName: company.name }, 'HR professional successfully associated with company.');
    } catch (err) {
      return error(res, 'Failed to associate with company.', 500);
    }
  }
}

module.exports = HRController;
