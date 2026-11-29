const db = require('../config/database');
const { success, error } = require('../utils/response.util');
const AuditService = require('../services/audit.service');
const NotificationService = require('../services/notification.service');
const { generateCode } = require('../utils/hash.util');

class AdminController {
  static async getAdminStats(req, res) {
    try {
      const totalUsers = db.users.length;
      const candidatesCount = db.users.filter(u => u.role === 'candidate').length;
      const hrCount = db.users.filter(u => u.role === 'hr').length;
      const companyCount = db.users.filter(u => u.role === 'company').length;

      const totalOffers = db.offers.length;
      const verifiedOffers = db.offers.filter(o => o.verification_status === 'verified').length;
      const flaggedOffers = db.offers.filter(o => o.verification_status === 'requires_manual_verification').length;

      const totalReports = db.fraud_reports.length;
      const pendingReports = db.fraud_reports.filter(r => r.status === 'under_investigation').length;
      const substantiatedReports = db.fraud_reports.filter(r => r.status === 'substantiated').length;

      const blacklistCount = db.blacklist.length;

      return success(res, {
        stats: {
          totalUsers,
          candidatesCount,
          hrCount,
          companyCount,
          totalOffers,
          verifiedOffers,
          flaggedOffers,
          totalReports,
          pendingReports,
          substantiatedReports,
          blacklistCount,
          totalAuditLogs: db.audit_logs.length
        },
        recentAuditLogs: db.audit_logs.slice(0, 8),
        recentFraudReports: db.fraud_reports.slice(0, 5),
        recentBlacklist: db.blacklist.slice(0, 5)
      }, 'Admin dashboard telemetry loaded.');
    } catch (err) {
      return error(res, 'Failed to fetch admin statistics.', 500);
    }
  }

  static async getAllUsers(req, res) {
    try {
      const usersList = db.users.map(u => {
        let profile = null;
        if (u.role === 'candidate') profile = db.candidates.find(c => c.user_id === u.id);
        if (u.role === 'hr') profile = db.hr_profiles.find(h => h.user_id === u.id);
        if (u.role === 'company') profile = db.companies.find(c => c.user_id === u.id);

        return {
          id: u.id,
          email: u.email,
          role: u.role,
          phone: u.phone,
          isVerified: u.is_verified,
          createdAt: u.created_at,
          displayName: profile?.full_name || profile?.name || u.email
        };
      });

      return success(res, { users: usersList }, 'Users list retrieved.');
    } catch (err) {
      return error(res, 'Failed to fetch users.', 500);
    }
  }

  static async getCompanyVerificationQueue(req, res) {
    try {
      const companies = db.companies.map(c => {
        const associatedUser = db.users.find(u => u.id === c.user_id);
        const authorizedHRs = db.hr_profiles.filter(h => h.company_id === c.id);
        return {
          ...c,
          userEmail: associatedUser?.email || 'System Direct',
          hrCount: authorizedHRs.length
        };
      });

      return success(res, { companies }, 'Company verification queue retrieved.');
    } catch (err) {
      return error(res, 'Failed to retrieve companies.', 500);
    }
  }

  static async reviewCompanyVerification(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body; // 'verified' | 'rejected'

      const company = db.companies.find(c => c.id === id);
      if (!company) return error(res, 'Company record not found.', 404);

      company.verification_status = status;
      if (status === 'verified') company.verified_at = new Date().toISOString();

      db.save();

      AuditService.log({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'COMPANY_VERIFICATION_REVIEW',
        entityType: 'COMPANY',
        entityId: company.id,
        details: { status },
        req
      });

      return success(res, { company }, `Company verification status updated to ${status}.`);
    } catch (err) {
      return error(res, 'Failed to update company verification status.', 500);
    }
  }

  static async getAllFraudReports(req, res) {
    try {
      const reports = db.fraud_reports.map(r => {
        const evidenceList = db.evidence.filter(e => e.fraud_report_id === r.id);
        const reporter = db.users.find(u => u.id === r.reporter_user_id);
        return {
          ...r,
          reporterEmail: reporter?.email || 'Confidential',
          evidence: evidenceList
        };
      });

      return success(res, { reports }, 'Fraud reports retrieved.');
    } catch (err) {
      return error(res, 'Failed to retrieve fraud reports.', 500);
    }
  }

  static async submitFraudDecision(req, res) {
    try {
      const { id } = req.params;
      const { status, reviewerNotes, finalDecision, addToBlacklist } = req.body;

      if (!status) return error(res, 'Investigation status is required.', 400);

      const validStatuses = ['under_investigation', 'substantiated', 'cleared', 'appealed'];
      if (!validStatuses.includes(status)) {
        return error(res, `Invalid status. Must be one of: ${validStatuses.join(', ')}`, 400);
      }

      const report = db.fraud_reports.find(r => r.id === id || r.complaint_code === id);
      if (!report) return error(res, 'Fraud complaint record not found.', 404);

      report.status = status;
      report.reviewer_admin_id = req.user.id;
      report.reviewer_notes = reviewerNotes || report.reviewer_notes;
      report.final_decision = finalDecision || report.final_decision;
      report.updated_at = new Date().toISOString();

      // If substantiated or specifically requested, add/update in Blacklist
      if (status === 'substantiated' || addToBlacklist) {
        const existingEntry = db.blacklist.find(b =>
          b.entity_name.toLowerCase().trim() === report.reported_entity_name.toLowerCase().trim()
        );

        if (existingEntry) {
          existingEntry.status = 'substantiated';
          existingEntry.reason = report.final_decision || report.description;
          existingEntry.updated_at = new Date().toISOString();
        } else {
          db.blacklist.unshift({
            id: `bl-${Date.now()}`,
            entity_name: report.reported_entity_name,
            entity_type: report.reported_entity_type,
            domain_or_website: report.entity_website || '',
            identifier_code: report.complaint_code,
            status: 'substantiated',
            reason: report.final_decision || report.description,
            evidence_summary: `Substantiated via complaint ${report.complaint_code}. Category: ${report.category}`,
            added_by_admin_id: req.user.id,
            appeal_status: 'No Appeal Filed',
            appeal_notes: null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          });
        }
      }

      // Notify the reporter
      NotificationService.create({
        userId: report.reporter_user_id,
        title: `Fraud Complaint Decision: ${status.toUpperCase()}`,
        message: `Your complaint (${report.complaint_code}) has been concluded as: ${status}. Decision: ${finalDecision || 'None'}`,
        type: status === 'substantiated' ? 'success' : 'info',
        link: '/candidate/report-fraud.html'
      });

      db.save();

      const { cache } = require('../utils/cache.util');
      cache.invalidatePrefix('GET:/api/fraud/blacklist');
      cache.invalidatePrefix('GET:/api/admin/stats');

      AuditService.log({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'FRAUD_REPORT_DECISION',
        entityType: 'FRAUD_REPORT',
        entityId: report.id,
        details: { status, finalDecision, addedToBlacklist: Boolean(status === 'substantiated' || addToBlacklist) },
        req
      });

      return success(res, { report }, 'Investigation decision finalized and recorded in platform intelligence.');
    } catch (err) {
      console.error('[AdminController.submitFraudDecision] Error:', err);
      return error(res, 'Failed to record fraud decision.', 500);
    }
  }

  static async getBlacklist(req, res) {
    try {
      return success(res, { blacklist: db.blacklist }, 'Blacklist intelligence records retrieved.');
    } catch (err) {
      return error(res, 'Failed to retrieve blacklist.', 500);
    }
  }

  static async addBlacklistEntry(req, res) {
    try {
      const { entityName, entityType, domainOrWebsite, identifierCode, reason, evidenceSummary, status } = req.body;

      if (!entityName || !reason) {
        return error(res, 'Entity name and reason are required.', 400);
      }

      const newEntry = {
        id: `bl-${Date.now()}`,
        entity_name: entityName.trim(),
        entity_type: entityType || 'Fraudulent Entity',
        domain_or_website: domainOrWebsite || '',
        identifier_code: identifierCode || generateCode('ENT'),
        status: status || 'substantiated',
        reason: reason.trim(),
        evidence_summary: evidenceSummary || 'Verified by Super Administrator review.',
        added_by_admin_id: req.user.id,
        appeal_status: 'No Appeal Filed',
        appeal_notes: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      db.blacklist.unshift(newEntry);
      db.save();

      const { cache } = require('../utils/cache.util');
      cache.invalidatePrefix('GET:/api/fraud/blacklist');
      cache.invalidatePrefix('GET:/api/admin/stats');

      AuditService.log({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'BLACKLIST_ENTRY_ADDED',
        entityType: 'BLACKLIST',
        entityId: newEntry.id,
        details: { entityName, status: newEntry.status },
        req
      });

      return success(res, { entry: newEntry }, 'Entity added to fraud blacklist.', 201);
    } catch (err) {
      return error(res, 'Failed to add blacklist record.', 500);
    }
  }

  static async handleAppeal(req, res) {
    try {
      const { id } = req.params;
      const { appealStatus, appealNotes, newStatus } = req.body;

      const entry = db.blacklist.find(b => b.id === id);
      if (!entry) return error(res, 'Blacklist record not found.', 404);

      if (appealStatus) entry.appeal_status = appealStatus;
      if (appealNotes) entry.appeal_notes = appealNotes;
      if (newStatus) entry.status = newStatus;
      entry.updated_at = new Date().toISOString();

      db.save();

      AuditService.log({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'BLACKLIST_APPEAL_REVIEWED',
        entityType: 'BLACKLIST',
        entityId: entry.id,
        details: { appealStatus, newStatus },
        req
      });

      return success(res, { entry }, 'Blacklist appeal updated.');
    } catch (err) {
      return error(res, 'Failed to process appeal.', 500);
    }
  }

  static async getAuditLogs(req, res) {
    try {
      const limit = parseInt(req.query.limit || '100', 10);
      const logs = db.audit_logs.slice(0, limit);
      return success(res, { logs, total: db.audit_logs.length }, 'Tamper-evident audit logs retrieved.');
    } catch (err) {
      return error(res, 'Failed to fetch audit logs.', 500);
    }
  }
}

module.exports = AdminController;
