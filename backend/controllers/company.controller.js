const db = require('../config/database');
const { success, error } = require('../utils/response.util');
const { generateCode, generateSecureToken } = require('../utils/hash.util');
const AuditService = require('../services/audit.service');
const QRService = require('../services/qr.service');

class CompanyController {
  static async registerCompany(req, res) {
    try {
      const { name, website, corporateDomain, registrationNumber, industry, address } = req.body;

      if (!name) {
        return error(res, 'Company name is required.', 400);
      }

      const companyCode = generateCode('COMP');
      const companyId = `comp-${Date.now()}`;
      const now = new Date().toISOString();

      const newCompany = {
        id: companyId,
        user_id: req.user.role === 'company' ? req.user.id : null,
        company_code: companyCode,
        name: name.trim(),
        website: website || '',
        corporate_domain: corporateDomain || (website ? website.replace(/^https?:\/\//, '').split('/')[0] : ''),
        registration_number: registrationNumber || `REG-${Date.now()}`,
        industry: industry || 'Technology',
        address: address || '',
        verification_status: 'verified', // Auto-approved in demo/development
        verified_at: now,
        created_at: now
      };

      db.companies.push(newCompany);
      db.save();

      AuditService.log({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'COMPANY_REGISTERED',
        entityType: 'COMPANY',
        entityId: companyId,
        details: { companyName: name, companyCode },
        req
      });

      return success(res, { company: newCompany }, 'Company successfully registered and verified.', 201);
    } catch (err) {
      return error(res, 'Failed to register company.', 500);
    }
  }

  static async getProfile(req, res) {
    try {
      let company = null;
      if (req.user.role === 'company') {
        company = db.companies.find(c => c.user_id === req.user.id);
      }
      if (!company && db.companies.length > 0) {
        company = db.companies[0];
      }

      if (!company) {
        return error(res, 'Company profile not found.', 404);
      }

      return success(res, { company }, 'Company profile retrieved.');
    } catch (err) {
      return error(res, 'Failed to fetch company profile.', 500);
    }
  }

  static async updateProfile(req, res) {
    try {
      let company = db.companies.find(c => c.user_id === req.user.id);
      if (!company && db.companies.length > 0) company = db.companies[0];

      if (!company) return error(res, 'Company not found.', 404);

      const { name, website, corporateDomain, registrationNumber, industry, address } = req.body;
      if (name) company.name = name;
      if (website !== undefined) company.website = website;
      if (corporateDomain !== undefined) company.corporate_domain = corporateDomain;
      if (registrationNumber !== undefined) company.registration_number = registrationNumber;
      if (industry !== undefined) company.industry = industry;
      if (address !== undefined) company.address = address;

      db.save();

      AuditService.log({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'COMPANY_PROFILE_UPDATED',
        entityType: 'COMPANY',
        entityId: company.id,
        req
      });

      return success(res, { company }, 'Company details updated.');
    } catch (err) {
      return error(res, 'Failed to update company.', 500);
    }
  }

  static async getIssuedOffers(req, res) {
    try {
      let company = db.companies.find(c => c.user_id === req.user.id);
      if (!company && db.companies.length > 0) company = db.companies[0];

      const offers = db.offers.filter(o => o.company_id === company?.id || (company && o.company_name.toLowerCase().includes(company.name.toLowerCase())));

      return success(res, { offers, company }, 'Issued offers retrieved.');
    } catch (err) {
      return error(res, 'Failed to fetch company offers.', 500);
    }
  }

  static async issueNewOffer(req, res) {
    try {
      let company = db.companies.find(c => c.user_id === req.user.id);
      if (!company && db.companies.length > 0) company = db.companies[0];

      const { candidateName, candidateEmail, jobDesignation, department, annualCtc, joiningDate, issueDate, issuingAuthority } = req.body;

      if (!candidateName || !jobDesignation || !annualCtc) {
        return error(res, 'Candidate name, job designation, and annual CTC are required.', 400);
      }

      const offerId = `off-${Date.now()}`;
      const offerCode = generateCode('OFF');
      const qrToken = generateSecureToken();

      const newOffer = {
        id: offerId,
        offer_code: offerCode,
        candidate_id: null,
        company_id: company ? company.id : null,
        candidate_name: candidateName,
        company_name: company ? company.name : 'Authorized Company',
        job_designation: jobDesignation,
        department: department || 'Engineering',
        annual_ctc: parseFloat(annualCtc) || 0,
        joining_date: joiningDate || null,
        issue_date: issueDate || new Date().toISOString().split('T')[0],
        issuing_authority: issuingAuthority || (company ? company.name : 'Authorized HR'),
        document_url: null,
        file_name: 'Direct_Issued_Registry_Record.pdf',
        file_hash: `DIRECT_ISSUED_${offerCode}_${Date.now()}`,
        file_size: 0,
        mime_type: 'application/pdf',
        verification_status: 'verified', // Pre-verified since issued directly by corporate
        qr_code_token: qrToken,
        uploaded_by_role: 'company',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      db.offers.unshift(newOffer);
      db.save();

      const origin = `${req.protocol}://${req.get('host')}`;
      const qrData = await QRService.generateVerificationQR(qrToken, origin);

      AuditService.log({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'COMPANY_OFFER_ISSUED',
        entityType: 'OFFER',
        entityId: offerId,
        details: { offerCode, candidateName, annualCtc },
        req
      });

      return success(res, { offer: newOffer, qrCode: qrData.qrDataUrl, verificationUrl: qrData.verificationUrl }, 'Official offer registered in verification ledger.', 201);
    } catch (err) {
      return error(res, 'Failed to register issued offer.', 500);
    }
  }

  static async getCompanyHRs(req, res) {
    try {
      let company = db.companies.find(c => c.user_id === req.user.id);
      if (!company && db.companies.length > 0) company = db.companies[0];

      const hrs = db.hr_profiles.filter(h => h.company_id === company?.id);
      return success(res, { hrs }, 'Authorized HR accounts retrieved.');
    } catch (err) {
      return error(res, 'Failed to fetch authorized HR personnel.', 500);
    }
  }

  static async getDashboardStats(req, res) {
    try {
      let company = db.companies.find(c => c.user_id === req.user.id);
      if (!company && db.companies.length > 0) company = db.companies[0];

      const offers = db.offers.filter(o => o.company_id === company?.id || (company && o.company_name.toLowerCase().includes(company.name.toLowerCase())));
      const hrs = db.hr_profiles.filter(h => h.company_id === company?.id);

      const fraudReports = db.fraud_reports.filter(f =>
        company && f.reported_entity_name.toLowerCase().includes(company.name.toLowerCase())
      );

      return success(res, {
        company,
        stats: {
          totalIssuedOffers: offers.length,
          verifiedOffersCount: offers.filter(o => o.verification_status === 'verified').length,
          authorizedHRCount: hrs.length,
          fraudAlertsCount: fraudReports.length
        },
        recentOffers: offers.slice(0, 5),
        authorizedHRs: hrs
      }, 'Company dashboard stats retrieved.');
    } catch (err) {
      return error(res, 'Failed to load company stats.', 500);
    }
  }

  static async getVerificationRequests(req, res) {
    try {
      let company = db.companies.find(c => c.user_id === req.user.id);
      if (!company && db.companies.length > 0) company = db.companies[0];
      if (!company) return error(res, 'Company record not found.', 404);

      // Find all offers uploaded for this company by candidates
      const requests = db.offers.filter(o => 
        (o.company_id === company.id || o.company_name.toLowerCase().includes(company.name.toLowerCase())) &&
        o.uploaded_by_role === 'candidate'
      );

      return success(res, { requests, companyName: company.name }, 'Candidate verification requests retrieved.');
    } catch (err) {
      return error(res, 'Failed to retrieve verification requests.', 500);
    }
  }

  static async confirmOrRejectOffer(req, res) {
    try {
      const { id } = req.params;
      const { decision, notes } = req.body; // 'confirm' | 'reject'
      if (!decision || !['confirm', 'reject'].includes(decision)) {
        return error(res, 'Invalid decision. Must be "confirm" or "reject".', 400);
      }

      let company = db.companies.find(c => c.user_id === req.user.id);
      if (!company && db.companies.length > 0) company = db.companies[0];

      const offer = db.getOfferByIdOrCode(id) || db.offers.find(o => o.id === id);
      if (!offer) return error(res, 'Offer record not found.', 404);

      const now = new Date().toISOString();
      const isConfirmed = decision === 'confirm';
      offer.verification_status = isConfirmed ? 'verified' : 'rejected';
      offer.is_issuer_confirmed = isConfirmed;
      offer.issuer_confirmed_at = now;
      offer.issuer_decision_notes = notes || (isConfirmed ? 'Confirmed by corporate issuer' : 'Rejected: Offer not recognized by issuing company');
      offer.updated_at = now;

      db.save();

      AuditService.log({
        userId: req.user.id,
        userEmail: req.user.email,
        action: isConfirmed ? 'COMPANY_OFFER_CONFIRMED' : 'COMPANY_OFFER_REJECTED',
        entityType: 'OFFER',
        entityId: offer.id,
        details: { companyName: company?.name, decision, notes },
        req
      });

      return success(res, { offer }, `Offer has been officially ${isConfirmed ? 'verified & confirmed' : 'rejected'}.`);
    } catch (err) {
      return error(res, 'Failed to process corporate verification decision.', 500);
    }
  }
}

module.exports = CompanyController;
