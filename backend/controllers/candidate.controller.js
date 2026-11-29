const db = require('../config/database');
const { success, error, projectFields } = require('../utils/response.util');
const AuditService = require('../services/audit.service');
const NotificationService = require('../services/notification.service');

class CandidateController {
  static async getProfile(req, res) {
    try {
      const candidate = db.candidates.find(c => c.user_id === req.user.id);
      if (!candidate) {
        return error(res, 'Candidate profile not found.', 404);
      }
      return success(res, { candidate, email: req.user.email }, 'Candidate profile retrieved.');
    } catch (err) {
      return error(res, 'Failed to fetch candidate profile.', 500);
    }
  }

  static async updateProfile(req, res) {
    try {
      const candidate = db.candidates.find(c => c.user_id === req.user.id);
      if (!candidate) {
        return error(res, 'Candidate profile not found.', 404);
      }

      const { fullName, headline, phone, currentCompany, experienceYears, linkedinUrl } = req.body;

      if (fullName) candidate.full_name = fullName;
      if (headline !== undefined) candidate.professional_headline = headline;
      if (phone !== undefined) candidate.phone = phone;
      if (currentCompany !== undefined) candidate.current_company = currentCompany;
      if (experienceYears !== undefined) candidate.total_experience_years = parseFloat(experienceYears) || 0;
      if (linkedinUrl !== undefined) candidate.linkedin_url = linkedinUrl;

      db.save();

      AuditService.log({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'CANDIDATE_PROFILE_UPDATED',
        entityType: 'CANDIDATE',
        entityId: candidate.id,
        req
      });

      return success(res, { candidate }, 'Profile updated successfully.');
    } catch (err) {
      return error(res, 'Failed to update candidate profile.', 500);
    }
  }

  static async getMyOffers(req, res) {
    try {
      const candidate = db.candidates.find(c => c.user_id === req.user.id);
      if (!candidate) {
        return success(res, { offers: [] }, 'No candidate profile found.');
      }

      const rawOffers = db.getOffersByCandidateId ? db.getOffersByCandidateId(candidate.id) : db.offers.filter(o => o.candidate_id === candidate.id);
      const offers = rawOffers.map(offer => {
        const verifications = db.offer_verifications.filter(v => v.offer_id === offer.id);
        const hashInfo = db.document_hashes.find(h => h.offer_id === offer.id);
        const item = {
          ...offer,
          verifications,
          fileHash: hashInfo?.sha256_hash || offer.file_hash,
        };
        return req.query.fields ? projectFields(item, req.query.fields) : item;
      });

      return success(res, { offers }, 'Candidate offers retrieved.');
    } catch (err) {
      return error(res, 'Failed to fetch offers.', 500);
    }
  }

  static async getCompensation(req, res) {
    try {
      const candidate = db.candidates.find(c => c.user_id === req.user.id);
      if (!candidate) {
        return error(res, 'Candidate profile not found.', 404);
      }

      let comp = db.compensation.find(c => c.candidate_id === candidate.id);
      if (!comp) {
        comp = {
          id: `comp-rec-${Date.now()}`,
          candidate_id: candidate.id,
          current_ctc: 0,
          fixed_component: 0,
          variable_component: 0,
          stocks_value: 0,
          joining_bonus: 0,
          currency: 'INR',
          verified_offer_id: null,
          is_verified: false,
          updated_at: new Date().toISOString()
        };
        db.compensation.push(comp);
        db.save();
      }

      // Check linked verified offer
      let verifiedOfferDetails = null;
      if (comp.verified_offer_id) {
        verifiedOfferDetails = db.offers.find(o => o.id === comp.verified_offer_id) || null;
      }

      return success(res, { compensation: comp, verifiedOffer: verifiedOfferDetails }, 'Compensation details retrieved.');
    } catch (err) {
      return error(res, 'Failed to fetch compensation information.', 500);
    }
  }

  static async updateCompensation(req, res) {
    try {
      const candidate = db.candidates.find(c => c.user_id === req.user.id);
      if (!candidate) {
        return error(res, 'Candidate profile not found.', 404);
      }

      let comp = db.compensation.find(c => c.candidate_id === candidate.id);
      if (!comp) {
        comp = {
          id: `comp-rec-${Date.now()}`,
          candidate_id: candidate.id,
          currency: 'INR',
          created_at: new Date().toISOString()
        };
        db.compensation.push(comp);
      }

      const { currentCtc, fixedComponent, variableComponent, stocksValue, joiningBonus, currency } = req.body;

      if (currentCtc !== undefined) comp.current_ctc = parseFloat(currentCtc) || 0;
      if (fixedComponent !== undefined) comp.fixed_component = parseFloat(fixedComponent) || 0;
      if (variableComponent !== undefined) comp.variable_component = parseFloat(variableComponent) || 0;
      if (stocksValue !== undefined) comp.stocks_value = parseFloat(stocksValue) || 0;
      if (joiningBonus !== undefined) comp.joining_bonus = parseFloat(joiningBonus) || 0;
      if (currency) comp.currency = currency;
      comp.updated_at = new Date().toISOString();

      db.save();

      AuditService.log({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'COMPENSATION_UPDATED',
        entityType: 'COMPENSATION',
        entityId: comp.id,
        details: { currentCtc: comp.current_ctc },
        req
      });

      return success(res, { compensation: comp }, 'Compensation profile updated successfully.');
    } catch (err) {
      return error(res, 'Failed to update compensation details.', 500);
    }
  }

  static async getDashboardSummary(req, res) {
    try {
      const candidate = db.candidates.find(c => c.user_id === req.user.id);
      if (!candidate) {
        return error(res, 'Candidate not found.', 404);
      }

      const myOffers = db.offers.filter(o => o.candidate_id === candidate.id);
      const verifiedOffers = myOffers.filter(o => o.verification_status === 'verified');
      const pendingOffers = myOffers.filter(o => o.verification_status === 'pending' || o.verification_status === 'under_review');
      const flaggedOffers = myOffers.filter(o => o.verification_status === 'requires_manual_verification' || o.verification_status === 'rejected');

      const consentRequests = db.consent_requests.filter(r => r.candidate_id === candidate.id);
      const pendingConsents = consentRequests.filter(r => r.status === 'pending');

      const notifications = db.notifications.filter(n => n.user_id === req.user.id);
      const unreadNotifs = notifications.filter(n => !n.is_read);

      const comp = db.compensation.find(c => c.candidate_id === candidate.id);

      return success(res, {
        candidate,
        stats: {
          totalOffers: myOffers.length,
          verifiedCount: verifiedOffers.length,
          pendingCount: pendingOffers.length,
          flaggedCount: flaggedOffers.length,
          pendingConsentRequests: pendingConsents.length,
          unreadNotifications: unreadNotifs.length,
          isCompensationVerified: comp?.is_verified || false
        },
        recentOffers: myOffers.slice(0, 5),
        recentConsentRequests: consentRequests.slice(0, 5),
        notifications: notifications.slice(0, 5)
      });
    } catch (err) {
      return error(res, 'Failed to retrieve dashboard summary.', 500);
    }
  }
}

module.exports = CandidateController;
