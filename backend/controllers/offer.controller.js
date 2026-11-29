const path = require('path');
const fs = require('fs');
const db = require('../config/database');
const { success, error } = require('../utils/response.util');
const { fileSha256, generateCode, generateSecureToken } = require('../utils/hash.util');
const DuplicateDetectionService = require('../services/duplicateDetection.service');
const QRService = require('../services/qr.service');
const AuditService = require('../services/audit.service');
const NotificationService = require('../services/notification.service');
const { validateOfferPayload } = require('../utils/validator');
const { validateMagicBytes } = require('../middleware/security.middleware');

class OfferController {
  static async uploadOffer(req, res) {
    try {
      if (!req.file) {
        return error(res, 'Please upload an offer letter document (PDF, JPG, or PNG).', 400);
      }

      // Security: Validate true binary header (magic bytes) to prevent executable masquerading
      if (!validateMagicBytes(req.file.path)) {
        try { fs.unlinkSync(req.file.path); } catch (e) {}
        return error(res, 'File rejected: Binary signature does not match authentic document formats (PDF, PNG, JPG).', 400);
      }

      validateOfferPayload(req.body);

      const {
        candidateName,
        companyName,
        jobDesignation,
        department,
        annualCtc,
        joiningDate,
        issueDate,
        issuingAuthority,
        customOfferCode
      } = req.body;

      // Compute SHA-256 hash of the uploaded file
      const filePath = req.file.path;
      const fileHash = await fileSha256(filePath);

      // Check for duplicates
      const duplicateAnalysis = DuplicateDetectionService.checkDuplicate({
        fileHash,
        extractedText: `${companyName} ${jobDesignation} ${candidateName || ''} ${department || ''}`
      });

      // Find candidate ID if uploaded by candidate
      let candidateId = null;
      let effectiveCandidateName = candidateName;

      if (req.user.role === 'candidate') {
        const candidateProfile = db.candidates.find(c => c.user_id === req.user.id);
        if (candidateProfile) {
          candidateId = candidateProfile.id;
          if (!effectiveCandidateName) effectiveCandidateName = candidateProfile.full_name;
        }
      }

      // Check if the issuing company is registered on the platform
      const matchedCompany = db.companies.find(c =>
        c.name.toLowerCase().trim() === companyName.toLowerCase().trim()
      );

      const offerId = `off-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const offerCode = customOfferCode || generateCode('OFF');
      const qrCodeToken = generateSecureToken();

      // Initial verification status
      let initialStatus = 'pending';
      if (duplicateAnalysis.isExactDuplicate) {
        initialStatus = 'requires_manual_verification';
      }

      const newOffer = {
        id: offerId,
        offer_code: offerCode,
        candidate_id: candidateId,
        company_id: matchedCompany ? matchedCompany.id : null,
        candidate_name: effectiveCandidateName || 'Confidential Candidate',
        company_name: companyName.trim(),
        job_designation: jobDesignation.trim(),
        department: department || 'General',
        annual_ctc: parseFloat(annualCtc) || 0,
        joining_date: joiningDate || null,
        issue_date: issueDate || new Date().toISOString().split('T')[0],
        issuingAuthority: issuingAuthority || '',
        document_url: `/uploads/${req.file.filename}`,
        file_name: req.file.originalname,
        file_hash: fileHash,
        file_size: req.file.size,
        mime_type: req.file.mimetype,
        verification_status: initialStatus,
        qr_code_token: qrCodeToken,
        uploaded_by_role: req.user.role,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      db.offers.unshift(newOffer);

      // Store document hash index for duplicate detection
      const hashRecord = {
        id: `dh-${Date.now()}`,
        offer_id: offerId,
        sha256_hash: fileHash,
        perceptual_hash: null,
        extracted_text_snippet: `${companyName} ${jobDesignation} ${effectiveCandidateName} ${annualCtc}`,
        file_size: req.file.size,
        created_at: new Date().toISOString()
      };
      db.document_hashes.push(hashRecord);

      // If exact duplicate flagged, notify the user immediately
      if (duplicateAnalysis.flagged) {
        NotificationService.create({
          userId: req.user.id,
          title: 'Duplicate Document Alert',
          message: `The offer document uploaded for ${companyName} matches an existing record in the hash database. Manual verification will be required.`,
          type: 'warning',
          link: '/candidate/my-offers.html'
        });
      }

      db.save();

      // Generate verification QR code
      const origin = `${req.protocol}://${req.get('host')}`;
      const qrData = await QRService.generateVerificationQR(qrCodeToken, origin);

      AuditService.log({
        userId: req.user.id,
        userEmail: req.user.email,
        action: 'OFFER_UPLOADED',
        entityType: 'OFFER',
        entityId: offerId,
        details: {
          offerCode,
          companyName,
          fileHash,
          duplicateDetected: duplicateAnalysis.flagged
        },
        req
      });

      return success(
        res,
        {
          offer: newOffer,
          duplicateAnalysis,
          qrCode: qrData.qrDataUrl,
          verificationUrl: qrData.verificationUrl
        },
        duplicateAnalysis.flagged
          ? 'Offer letter uploaded. Alert: duplicate or similar document detected; marked for manual review.'
          : 'Offer letter uploaded successfully! Submitted for verification.',
        201
      );
    } catch (err) {
      console.error('[OfferController.uploadOffer] Error:', err);
      return error(res, 'Failed to process offer letter upload.', 500);
    }
  }

  static async getOfferById(req, res) {
    try {
      const { id } = req.params;
      const offer = db.getOfferByIdOrCode ? db.getOfferByIdOrCode(id) : db.offers.find(o => o.id === id || o.offer_code === id);

      if (!offer) {
        return error(res, 'Offer letter not found.', 404);
      }

      // Check authorization: Candidate must own it, or user must be HR, Company, or Admin
      if (req.user.role === 'candidate') {
        const candidateProfile = db.candidates.find(c => c.user_id === req.user.id);
        if (!candidateProfile || offer.candidate_id !== candidateProfile.id) {
          return error(res, 'Access denied. You do not have permission to view this offer.', 403);
        }
      }

      const verifications = db.offer_verifications.filter(v => v.offer_id === offer.id);
      const hashInfo = db.document_hashes.find(h => h.offer_id === offer.id);

      // Check duplicates
      const duplicateAnalysis = DuplicateDetectionService.checkDuplicate({
        fileHash: offer.file_hash,
        currentOfferId: offer.id
      });

      const origin = `${req.protocol}://${req.get('host')}`;
      let qrCode = null;
      if (offer.qr_code_token) {
        try {
          const qrData = await QRService.generateVerificationQR(offer.qr_code_token, origin);
          qrCode = qrData.qrDataUrl;
        } catch (e) {
          console.error('QR generation error:', e);
        }
      }

      return success(res, {
        offer,
        verifications,
        hashInfo,
        duplicateAnalysis,
        qrCode
      });
    } catch (err) {
      return error(res, 'Failed to retrieve offer details.', 500);
    }
  }

  static async checkDuplicate(req, res) {
    try {
      const { sha256: fileHash, text } = req.body;
      const analysis = DuplicateDetectionService.checkDuplicate({
        fileHash,
        extractedText: text
      });
      return success(res, { analysis }, 'Duplicate analysis completed.');
    } catch (err) {
      return error(res, 'Failed to check duplicate document.', 500);
    }
  }

  /**
   * Public QR Verification lookup (No authentication required)
   * Safely displays non-confidential verification status
   */
  static async verifyByToken(req, res) {
    try {
      const { token } = req.params;
      if (!token) {
        return error(res, 'Verification token is required.', 400);
      }

      const offer = db.getOfferByToken ? db.getOfferByToken(token) : db.offers.find(o => o.qr_code_token === token);
      if (!offer) {
        return error(res, 'Invalid or expired verification token. Offer record not found.', 404);
      }

      const verifications = db.offer_verifications.filter(v => v.offer_id === offer.id);
      const latestVerification = verifications.length > 0 ? verifications[verifications.length - 1] : null;

      // Mask candidate name for privacy (e.g. "Rahul S.")
      let maskedName = 'Verified Candidate';
      if (offer.candidate_name) {
        const parts = offer.candidate_name.trim().split(' ');
        if (parts.length > 1) {
          maskedName = `${parts[0]} ${parts[parts.length - 1][0]}.`;
        } else {
          maskedName = `${parts[0][0]}***`;
        }
      }

      // Associated company verification status
      let companyVerified = false;
      if (offer.company_id) {
        const comp = db.companies.find(c => c.id === offer.company_id);
        if (comp && comp.verification_status === 'verified') companyVerified = true;
      }

      const publicVerificationReport = {
        offerCode: offer.offer_code,
        companyName: offer.company_name,
        candidateMaskedName: maskedName,
        jobDesignation: offer.job_designation,
        department: offer.department,
        issueDate: offer.issue_date,
        joiningDate: offer.joining_date,
        verificationStatus: offer.verification_status,
        isIssuerConfirmed: latestVerification ? latestVerification.is_issuer_confirmed : false,
        digitalSignatureValid: latestVerification ? latestVerification.digital_signature_valid : false,
        isCompanyRegisteredAndVerified: companyVerified,
        verifiedAt: latestVerification ? latestVerification.created_at : null,
        sha256DigestPreview: offer.file_hash ? `${offer.file_hash.substring(0, 16)}...` : null,
        disclaimer: 'Authoritative recruitment verification provided by the Recruitment Trust Platform. Confidential compensation details are withheld in compliance with privacy regulations.'
      };

      return success(res, { verification: publicVerificationReport }, 'Offer verification status verified.');
    } catch (err) {
      console.error('[OfferController.verifyByToken] Error:', err);
      return error(res, 'Verification lookup failed.', 500);
    }
  }
}

module.exports = OfferController;
