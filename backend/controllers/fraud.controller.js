const db = require('../config/database');
const { success, error } = require('../utils/response.util');
const { generateCode } = require('../utils/hash.util');
const AuditService = require('../services/audit.service');
const NotificationService = require('../services/notification.service');
const { validateFraudPayload } = require('../utils/validator');

class FraudController {
  static async submitReport(req, res) {
    try {
      validateFraudPayload(req.body);

      const {
        reportedEntityName,
        reportedEntityType,
        category,
        description,
        entityWebsite,
        entityEmail
      } = req.body;

      const complaintCode = generateCode('FRD');
      const reportId = `fr-${Date.now()}`;
      const now = new Date().toISOString();

      const newReport = {
        id: reportId,
        complaint_code: complaintCode,
        reporter_user_id: req.user.id,
        reporter_role: req.user.role,
        reported_entity_name: reportedEntityName.trim(),
        reported_entity_type: reportedEntityType,
        entity_website: entityWebsite || '',
        entity_email: entityEmail || '',
        category,
        description: description.trim(),
        status: 'under_investigation',
        reviewer_admin_id: null,
        reviewer_notes: null,
        final_decision: null,
        created_at: now,
        updated_at: now
      };

      db.fraud_reports.unshift(newReport);

      // Handle optional evidence file if uploaded
      if (req.file) {
        const evidenceId = `ev-${Date.now()}`;
        const evidenceRecord = {
          id: evidenceId,
          fraud_report_id: reportId,
          file_url: `/uploads/${req.file.filename}`,
          file_name: req.file.originalname,
          file_type: req.file.mimetype,
          description: req.body.evidenceDescription || 'Submitted evidence attachment',
          created_at: now
        };
        db.evidence.push(evidenceRecord);
      }

      // Notify all admins
      const admins = db.users.filter(u => u.role === 'admin');
      for (const adm of admins) {
        NotificationService.create({
          userId: adm.id,
          title: `New Fraud Complaint: ${complaintCode}`,
          message: `Complaint received against "${reportedEntityName}" (${category}).`,
          type: 'warning',
          link: '/admin/fraud-reports.html'
        });
      }

      db.save();

      AuditService.log({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'FRAUD_REPORT_SUBMITTED',
        entityType: 'FRAUD_REPORT',
        entityId: reportId,
        details: { complaintCode, reportedEntityName, category },
        req
      });

      const { cache } = require('../utils/cache.util');
      cache.invalidatePrefix('GET:/api/admin/stats');

      return success(
        res,
        { report: newReport },
        'Fraud report submitted successfully. It will be investigated by platform administrators.',
        201
      );
    } catch (err) {
      console.error('[FraudController.submitReport] Error:', err);
      return error(res, 'Failed to submit fraud report.', 500);
    }
  }

  static async submitAppeal(req, res) {
    try {
      const { id } = req.params;
      const { justification, contactEmail } = req.body;
      if (!justification || justification.trim().length < 10) {
        return error(res, 'Please provide a detailed justification for the appeal (minimum 10 characters).', 400);
      }

      const entry = db.blacklist.find(b => b.id === id);
      if (!entry) {
        return error(res, 'Blacklist record not found.', 404);
      }

      const now = new Date().toISOString();
      entry.status = 'appealed';
      entry.appeal_status = 'Pending Review';
      entry.appeal_justification = justification.trim();
      entry.appeal_contact = contactEmail || req.user.email;
      entry.appealed_at = now;
      entry.updated_at = now;

      db.save();

      const { cache } = require('../utils/cache.util');
      cache.invalidatePrefix('GET:/api/fraud/blacklist');
      cache.invalidatePrefix('GET:/api/admin/stats');

      AuditService.log({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'BLACKLIST_APPEAL_SUBMITTED',
        entityType: 'BLACKLIST',
        entityId: id,
        details: { entityName: entry.entity_name, justification },
        req
      });

      return success(res, { entry }, 'Appeal submitted successfully. It will be assessed with high priority.');
    } catch (err) {
      return error(res, 'Failed to submit appeal.', 500);
    }
  }

  static async getMyReports(req, res) {
    try {
      const reports = db.fraud_reports
        .filter(r => r.reporter_user_id === req.user.id)
        .map(r => {
          const evidenceList = db.evidence.filter(e => e.fraud_report_id === r.id);
          return {
            ...r,
            evidence: evidenceList
          };
        });

      return success(res, { reports }, 'My fraud reports retrieved.');
    } catch (err) {
      return error(res, 'Failed to fetch fraud reports.', 500);
    }
  }

  static async getPublicBlacklist(req, res) {
    try {
      // Return public view of substantiated and under-investigation records
      const blacklist = db.blacklist.map(b => ({
        id: b.id,
        entityName: b.entity_name,
        entityType: b.entity_type,
        domainOrWebsite: b.domain_or_website,
        identifierCode: b.identifier_code,
        status: b.status,
        reason: b.reason,
        evidenceSummary: b.evidence_summary,
        addedAt: b.created_at,
        appealStatus: b.appeal_status || 'None'
      }));

      return success(res, { blacklist }, 'Public fraud intelligence blacklist retrieved.');
    } catch (err) {
      return error(res, 'Failed to retrieve blacklist.', 500);
    }
  }
}

module.exports = FraudController;
