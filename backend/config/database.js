const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const env = require('./environment');

const DATA_DIR = path.join(__dirname, '../data');
const DATA_FILE = path.join(DATA_DIR, 'platform_store.json');

// Ensure data and upload directories exist
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(env.UPLOAD_DIR)) {
  fs.mkdirSync(env.UPLOAD_DIR, { recursive: true });
}

// Initial Seed Data Generator
function generateInitialData() {
  const salt = bcrypt.genSaltSync(10);

  // Pre-hashed passwords
  const adminHash = bcrypt.hashSync('Admin@123', salt);
  const candidateHash = bcrypt.hashSync('Candidate@123', salt);
  const hrHash = bcrypt.hashSync('HRpass@123', salt);
  const companyHash = bcrypt.hashSync('Company@123', salt);

  const now = new Date().toISOString();

  const users = [
    {
      id: 'usr-admin-01',
      email: 'admin@recruitment-trust.org',
      password_hash: adminHash,
      role: 'admin',
      is_verified: true,
      phone: '+91 9988776655',
      created_at: '2026-01-10T08:00:00Z',
      updated_at: now
    },
    {
      id: 'usr-cand-01',
      email: 'rahul.sharma@example.com',
      password_hash: candidateHash,
      role: 'candidate',
      is_verified: true,
      phone: '+91 9876543210',
      created_at: '2026-01-15T09:30:00Z',
      updated_at: now
    },
    {
      id: 'usr-cand-02',
      email: 'priya.verma@example.com',
      password_hash: candidateHash,
      role: 'candidate',
      is_verified: true,
      phone: '+91 9876543211',
      created_at: '2026-02-01T10:00:00Z',
      updated_at: now
    },
    {
      id: 'usr-hr-01',
      email: 'hr@infosys-demo.com',
      password_hash: hrHash,
      role: 'hr',
      is_verified: true,
      phone: '+91 9812345678',
      created_at: '2026-01-12T11:00:00Z',
      updated_at: now
    },
    {
      id: 'usr-hr-02',
      email: 'recruiter@techcorp.com',
      password_hash: hrHash,
      role: 'hr',
      is_verified: true,
      phone: '+91 9812345679',
      created_at: '2026-01-14T11:00:00Z',
      updated_at: now
    },
    {
      id: 'usr-comp-01',
      email: 'admin@techcorp.com',
      password_hash: companyHash,
      role: 'company',
      is_verified: true,
      phone: '+91 8040001000',
      created_at: '2026-01-10T10:00:00Z',
      updated_at: now
    },
    {
      id: 'usr-comp-02',
      email: 'admin@wipro-demo.com',
      password_hash: companyHash,
      role: 'company',
      is_verified: true,
      phone: '+91 8040002000',
      created_at: '2026-01-11T10:00:00Z',
      updated_at: now
    }
  ];

  const companies = [
    {
      id: 'comp-01',
      user_id: 'usr-comp-01',
      company_code: 'COMP-2026-TC01',
      name: 'TechCorp Global Solutions',
      website: 'https://techcorp-demo.com',
      corporate_domain: 'techcorp.com',
      registration_number: 'CIN-U72200KA2015PTC081234',
      industry: 'Enterprise Cloud & AI',
      address: 'Outer Ring Road, Bellandur, Bengaluru, Karnataka 560103',
      verification_status: 'verified',
      verified_at: '2026-01-12T12:00:00Z',
      created_at: '2026-01-10T10:00:00Z'
    },
    {
      id: 'comp-02',
      user_id: 'usr-comp-02',
      company_code: 'COMP-2026-INF02',
      name: 'Infosys Digital Services',
      website: 'https://infosys-demo.com',
      corporate_domain: 'infosys-demo.com',
      registration_number: 'CIN-L85110KA1981PLC013115',
      industry: 'IT Services & Consulting',
      address: 'Electronics City, Hosur Road, Bengaluru, Karnataka 560100',
      verification_status: 'verified',
      verified_at: '2026-01-13T12:00:00Z',
      created_at: '2026-01-11T10:00:00Z'
    },
    {
      id: 'comp-03',
      user_id: null,
      company_code: 'COMP-2026-APX03',
      name: 'Apex Global Placement Agency',
      website: 'http://apex-talent-scam.in',
      corporate_domain: 'apex-talent-scam.in',
      registration_number: 'FAKE-REG-98124',
      industry: 'Recruitment Agency',
      address: 'Connaught Place, New Delhi 110001',
      verification_status: 'rejected',
      verified_at: null,
      created_at: '2026-01-20T10:00:00Z'
    }
  ];

  const candidates = [
    {
      id: 'cand-01',
      user_id: 'usr-cand-01',
      full_name: 'Rahul Sharma',
      professional_headline: 'Senior Full Stack Engineer (Cloud, Node, React)',
      phone: '+91 9876543210',
      current_company: 'TechCorp Global Solutions',
      total_experience_years: 4.5,
      linkedin_url: 'https://linkedin.com/in/rahul-sharma-demo',
      created_at: '2026-01-15T09:30:00Z'
    },
    {
      id: 'cand-02',
      user_id: 'usr-cand-02',
      full_name: 'Priya Verma',
      professional_headline: 'Data Scientist & Machine Learning Specialist',
      phone: '+91 9876543211',
      current_company: 'Infosys Digital Services',
      total_experience_years: 3.0,
      linkedin_url: 'https://linkedin.com/in/priya-verma-demo',
      created_at: '2026-02-01T10:00:00Z'
    }
  ];

  const hr_profiles = [
    {
      id: 'hr-01',
      user_id: 'usr-hr-01',
      company_id: 'comp-02',
      full_name: 'Vikram Malhotra',
      official_email: 'hr@infosys-demo.com',
      employee_id: 'INF-HR-9082',
      designation: 'Senior Talent Acquisition Lead',
      verification_status: 'verified',
      verified_at: '2026-01-13T14:00:00Z',
      created_at: '2026-01-12T11:00:00Z'
    },
    {
      id: 'hr-02',
      user_id: 'usr-hr-02',
      company_id: 'comp-01',
      full_name: 'Anjali Rao',
      official_email: 'recruiter@techcorp.com',
      employee_id: 'TC-HR-1044',
      designation: 'HR Business Partner',
      verification_status: 'verified',
      verified_at: '2026-01-15T14:00:00Z',
      created_at: '2026-01-14T11:00:00Z'
    }
  ];

  const company_hr = [
    {
      id: 'chr-01',
      company_id: 'comp-01',
      hr_id: 'hr-02',
      role_type: 'admin',
      is_active: true,
      authorized_at: '2026-01-15T14:00:00Z'
    },
    {
      id: 'chr-02',
      company_id: 'comp-02',
      hr_id: 'hr-01',
      role_type: 'recruiter',
      is_active: true,
      authorized_at: '2026-01-13T14:00:00Z'
    }
  ];

  const offers = [
    {
      id: 'off-01',
      offer_code: 'OFF-2026-TC-8912',
      candidate_id: 'cand-01',
      company_id: 'comp-01',
      candidate_name: 'Rahul Sharma',
      company_name: 'TechCorp Global Solutions',
      job_designation: 'Lead Full Stack Engineer',
      department: 'Cloud Platform Engineering',
      annual_ctc: 2400000,
      joining_date: '2026-03-01',
      issue_date: '2026-01-20',
      issuing_authority: 'Anjali Rao (Head of Talent)',
      document_url: '/uploads/sample_offer_techcorp.pdf',
      file_name: 'TechCorp_Offer_RahulSharma.pdf',
      file_hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      file_size: 142800,
      mime_type: 'application/pdf',
      verification_status: 'verified',
      qr_code_token: 'qr-tc-rahul-verified-token-8912',
      uploaded_by_role: 'candidate',
      created_at: '2026-01-21T10:00:00Z',
      updated_at: '2026-01-22T14:00:00Z'
    },
    {
      id: 'off-02',
      offer_code: 'OFF-2026-INF-4401',
      candidate_id: 'cand-01',
      company_id: 'comp-02',
      candidate_name: 'Rahul Sharma',
      company_name: 'Infosys Digital Services',
      job_designation: 'Senior Cloud Consultant',
      department: 'Digital Architecture Practice',
      annual_ctc: 2150000,
      joining_date: '2026-03-15',
      issue_date: '2026-02-05',
      issuing_authority: 'Vikram Malhotra (TA Lead)',
      document_url: '/uploads/sample_offer_infosys.pdf',
      file_name: 'Infosys_Offer_Letter_2026.pdf',
      file_hash: 'a1b2c3d4e5f67890123456789abcdef0123456789abcdef0123456789abcdef0',
      file_size: 210400,
      mime_type: 'application/pdf',
      verification_status: 'under_review',
      qr_code_token: 'qr-inf-rahul-pending-token-4401',
      uploaded_by_role: 'candidate',
      created_at: '2026-02-06T11:00:00Z',
      updated_at: '2026-02-06T11:00:00Z'
    },
    {
      id: 'off-03',
      offer_code: 'OFF-2026-APX-7719',
      candidate_id: 'cand-02',
      company_id: 'comp-03',
      candidate_name: 'Priya Verma',
      company_name: 'Apex Global Placement Agency',
      job_designation: 'Associate AI Engineer',
      department: 'Machine Learning',
      annual_ctc: 1850000,
      joining_date: '2026-03-10',
      issue_date: '2026-02-10',
      issuing_authority: 'Kunal Bansal',
      document_url: '/uploads/suspicious_offer_apex.pdf',
      file_name: 'Offer_Letter_Apex_Agency.pdf',
      file_hash: '9f8e7d6c5b4a31201928374655647382910abcdef1234567890abcdef1234567',
      file_size: 98000,
      mime_type: 'application/pdf',
      verification_status: 'requires_manual_verification',
      qr_code_token: 'qr-apx-priya-suspicious-token-7719',
      uploaded_by_role: 'candidate',
      created_at: '2026-02-12T15:00:00Z',
      updated_at: '2026-02-12T15:00:00Z'
    }
  ];

  const offer_verifications = [
    {
      id: 'ov-01',
      offer_id: 'off-01',
      verified_by_hr_id: 'hr-02',
      verified_by_company_id: 'comp-01',
      verification_status: 'verified',
      reviewer_notes: 'Verified against TechCorp ERP Issued Offer Register ref #TC-OFF-8912. Authority signature confirmed valid.',
      is_issuer_confirmed: true,
      digital_signature_valid: true,
      tampering_detected: false,
      created_at: '2026-01-22T14:00:00Z'
    }
  ];

  const document_hashes = [
    {
      id: 'dh-01',
      offer_id: 'off-01',
      sha256_hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      perceptual_hash: 'd41d8cd98f00b204e9800998ecf8427e',
      extracted_text_snippet: 'Offer of Employment TechCorp Global Solutions Lead Full Stack Engineer Annual CTC 24,00,000 INR',
      file_size: 142800,
      created_at: '2026-01-21T10:00:00Z'
    },
    {
      id: 'dh-02',
      offer_id: 'off-02',
      sha256_hash: 'a1b2c3d4e5f67890123456789abcdef0123456789abcdef0123456789abcdef0',
      perceptual_hash: 'c8f1e2a3b4c5d6e7f8a9b0c1d2e3f4a5',
      extracted_text_snippet: 'Infosys Digital Services Senior Cloud Consultant Digital Architecture Practice 21.5 LPA',
      file_size: 210400,
      created_at: '2026-02-06T11:00:00Z'
    },
    {
      id: 'dh-03',
      offer_id: 'off-03',
      sha256_hash: '9f8e7d6c5b4a31201928374655647382910abcdef1234567890abcdef1234567',
      perceptual_hash: '112233445566778899aabbccddeeff00',
      extracted_text_snippet: 'Apex Global Placement Agency Associate AI Engineer 18.5 LPA Registration fee required',
      file_size: 98000,
      created_at: '2026-02-12T15:00:00Z'
    }
  ];

  const compensation = [
    {
      id: 'comp-rec-01',
      candidate_id: 'cand-01',
      current_ctc: 2400000,
      fixed_component: 2000000,
      variable_component: 300000,
      stocks_value: 100000,
      joining_bonus: 150000,
      currency: 'INR',
      verified_offer_id: 'off-01',
      is_verified: true,
      updated_at: '2026-01-22T14:00:00Z'
    },
    {
      id: 'comp-rec-02',
      candidate_id: 'cand-02',
      current_ctc: 1800000,
      fixed_component: 1500000,
      variable_component: 200000,
      stocks_value: 100000,
      joining_bonus: 0,
      currency: 'INR',
      verified_offer_id: null,
      is_verified: false,
      updated_at: '2026-02-01T10:00:00Z'
    }
  ];

  const consent_requests = [
    {
      id: 'cr-01',
      request_code: 'REQ-2026-CST-101',
      candidate_id: 'cand-01',
      requested_by_hr_id: 'hr-01',
      requested_by_company_id: 'comp-02',
      status: 'approved',
      fields_requested: ['annual_ctc', 'fixed_component', 'joining_bonus'],
      fields_approved: ['annual_ctc', 'fixed_component', 'joining_bonus'],
      purpose: 'Senior Cloud Consultant offer evaluation and compensation parity check',
      expires_at: '2026-06-30T23:59:59Z',
      created_at: '2026-02-08T09:00:00Z',
      updated_at: '2026-02-09T10:30:00Z'
    },
    {
      id: 'cr-02',
      request_code: 'REQ-2026-CST-102',
      candidate_id: 'cand-02',
      requested_by_hr_id: 'hr-02',
      requested_by_company_id: 'comp-01',
      status: 'pending',
      fields_requested: ['annual_ctc', 'fixed_component', 'variable_component', 'stocks_value'],
      fields_approved: null,
      purpose: 'Candidate onboarding compensation validation',
      expires_at: '2026-05-30T23:59:59Z',
      created_at: '2026-02-14T11:00:00Z',
      updated_at: '2026-02-14T11:00:00Z'
    }
  ];

  const fraud_reports = [
    {
      id: 'fr-01',
      complaint_code: 'FRD-2026-SCM-001',
      reporter_user_id: 'usr-cand-01',
      reporter_role: 'candidate',
      reported_entity_name: 'Apex Global Placement Agency',
      reported_entity_type: 'agency',
      entity_website: 'http://apex-talent-scam.in',
      entity_email: 'placement@apex-talent-scam.in',
      category: 'Recruitment Fee Scam',
      description: 'The agency demanded a mandatory ₹15,000 "document processing and verification fee" via UPI before releasing the appointment letter. When questioned, they threatened to cancel the offer.',
      status: 'substantiated',
      reviewer_admin_id: 'usr-admin-01',
      reviewer_notes: 'Reviewed UPI transaction demand screenshots and fake domain. Investigation confirmed predatory recruitment fee fraud.',
      final_decision: 'Added to Global Recruitment Blacklist. Law enforcement advisory drafted.',
      created_at: '2026-01-25T14:00:00Z',
      updated_at: '2026-01-28T16:00:00Z'
    },
    {
      id: 'fr-02',
      complaint_code: 'FRD-2026-SCM-002',
      reporter_user_id: 'usr-hr-02',
      reporter_role: 'hr',
      reported_entity_name: 'tcs-careers-direct.online',
      reported_entity_type: 'website',
      entity_website: 'http://tcs-careers-direct.online',
      entity_email: 'offer@tcs-careers-direct.online',
      category: 'Impersonation & Fake Offer',
      description: 'Candidate presented an offer letter containing forged signatures and logos of TCS. Impersonation website registered on cheap registrar.',
      status: 'substantiated',
      reviewer_admin_id: 'usr-admin-01',
      reviewer_notes: 'Cross-checked with Tata Consultancy Services brand protection team. Domain confirmed fraudulent impersonation.',
      final_decision: 'Domain blacklisted. Anti-phishing takedown requested.',
      created_at: '2026-02-02T11:00:00Z',
      updated_at: '2026-02-04T12:00:00Z'
    },
    {
      id: 'fr-03',
      complaint_code: 'FRD-2026-SCM-003',
      reporter_user_id: 'usr-cand-02',
      reporter_role: 'candidate',
      reported_entity_name: 'Kunal Bansal (Independent Recruiter)',
      reported_entity_type: 'recruiter',
      entity_website: '',
      entity_email: 'kunal.recruiter.exec@gmail.com',
      category: 'Salary Manipulation',
      description: 'Manipulated original PDF metadata to inflate reported CTC by 40% when pitching candidate profiles to third-party employers.',
      status: 'under_investigation',
      reviewer_admin_id: 'usr-admin-01',
      reviewer_notes: 'Original vs submitted PDF forensic comparison in progress with OCR & hashing engine.',
      final_decision: null,
      created_at: '2026-02-15T09:00:00Z',
      updated_at: '2026-02-15T09:00:00Z'
    }
  ];

  const evidence = [
    {
      id: 'ev-01',
      fraud_report_id: 'fr-01',
      file_url: '/uploads/evidence_upi_extortion.png',
      file_name: 'UPI_Payment_Demand_Screenshot.png',
      file_type: 'image/png',
      description: 'WhatsApp chat logs showing recruiter demanding ₹15,000 security deposit to bank account.',
      created_at: '2026-01-25T14:05:00Z'
    },
    {
      id: 'ev-02',
      fraud_report_id: 'fr-02',
      file_url: '/uploads/evidence_fake_tcs_offer.pdf',
      file_name: 'Fake_TCS_Offer_Analysis.pdf',
      file_type: 'application/pdf',
      description: 'Forged document using incorrect corporate address and non-existent employee signature.',
      created_at: '2026-02-02T11:10:00Z'
    }
  ];

  const blacklist = [
    {
      id: 'bl-01',
      entity_name: 'Apex Global Placement Agency',
      entity_type: 'Fraudulent Recruitment Agency',
      domain_or_website: 'apex-talent-scam.in',
      identifier_code: 'FAKE-REG-98124',
      status: 'substantiated',
      reason: 'Extorting candidates for cash payments under guise of mandatory verification and onboarding deposits.',
      evidence_summary: 'Multiple candidate payment screenshots and fake registration credentials verified.',
      added_by_admin_id: 'usr-admin-01',
      appeal_status: 'No Appeal Filed',
      appeal_notes: null,
      created_at: '2026-01-28T16:00:00Z',
      updated_at: '2026-01-28T16:00:00Z'
    },
    {
      id: 'bl-02',
      entity_name: 'tcs-careers-direct.online',
      entity_type: 'Impersonation Domain',
      domain_or_website: 'http://tcs-careers-direct.online',
      identifier_code: 'DOM-IMPERSONATE-TCS',
      status: 'substantiated',
      reason: 'Phishing domain issuing counterfeit TCS appointment documents.',
      evidence_summary: 'Confirmed phishing host, fraudulent offer template, unverified MX records.',
      added_by_admin_id: 'usr-admin-01',
      appeal_status: 'No Appeal Filed',
      appeal_notes: null,
      created_at: '2026-02-04T12:00:00Z',
      updated_at: '2026-02-04T12:00:00Z'
    }
  ];

  const audit_logs = [
    {
      id: 'log-01',
      user_id: 'usr-admin-01',
      user_email: 'admin@recruitment-trust.org',
      action: 'SYSTEM_INITIALIZED',
      entity_type: 'SYSTEM',
      entity_id: 'ROOT',
      ip_address: '127.0.0.1',
      user_agent: 'Antigravity Trust Core v1.0',
      details: { message: 'Platform security engine started with active hashing & RBAC' },
      created_at: '2026-01-10T08:00:00Z'
    },
    {
      id: 'log-02',
      user_id: 'usr-cand-01',
      user_email: 'rahul.sharma@example.com',
      action: 'OFFER_UPLOADED',
      entity_type: 'OFFER',
      entity_id: 'off-01',
      ip_address: '192.168.1.45',
      user_agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      details: { offerCode: 'OFF-2026-TC-8912', company: 'TechCorp Global Solutions' },
      created_at: '2026-01-21T10:00:00Z'
    },
    {
      id: 'log-03',
      user_id: 'usr-hr-02',
      user_email: 'recruiter@techcorp.com',
      action: 'OFFER_VERIFIED',
      entity_type: 'OFFER',
      entity_id: 'off-01',
      ip_address: '192.168.1.100',
      user_agent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      details: { status: 'verified', authorityConfirmed: true },
      created_at: '2026-01-22T14:00:00Z'
    },
    {
      id: 'log-04',
      user_id: 'usr-admin-01',
      user_email: 'admin@recruitment-trust.org',
      action: 'BLACKLIST_ENTRY_ADDED',
      entity_type: 'BLACKLIST',
      entity_id: 'bl-01',
      ip_address: '127.0.0.1',
      user_agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      details: { entityName: 'Apex Global Placement Agency', status: 'substantiated' },
      created_at: '2026-01-28T16:00:00Z'
    }
  ];

  const notifications = [
    {
      id: 'notif-01',
      user_id: 'usr-cand-01',
      title: 'Offer Verified Successfully',
      message: 'Your offer from TechCorp Global Solutions (OFF-2026-TC-8912) has been verified by authorized HR.',
      type: 'success',
      is_read: false,
      link: '/candidate/my-offers.html',
      created_at: '2026-01-22T14:05:00Z'
    },
    {
      id: 'notif-02',
      user_id: 'usr-cand-01',
      title: 'New Compensation Access Request',
      message: 'Infosys Digital Services has requested access to view your CTC and Fixed salary breakdown.',
      type: 'info',
      is_read: false,
      link: '/candidate/consent-requests.html',
      created_at: '2026-02-08T09:05:00Z'
    },
    {
      id: 'notif-03',
      user_id: 'usr-admin-01',
      title: 'New Fraud Complaint Submitted',
      message: 'A candidate submitted a complaint regarding predatory recruitment fees.',
      type: 'warning',
      is_read: false,
      link: '/admin/fraud-reports.html',
      created_at: '2026-02-15T09:05:00Z'
    }
  ];

  return {
    users,
    companies,
    candidates,
    hr_profiles,
    company_hr,
    offers,
    offer_verifications,
    document_hashes,
    compensation,
    consent_requests,
    fraud_reports,
    evidence,
    blacklist,
    audit_logs,
    notifications
  };
}

// Database Engine In-Memory + File Persistence with O(1) Primary & Secondary Index Maps
class DataStore {
  constructor() {
    this.data = null;
    this.saveDebounceTimer = null;
    this.indexes = {
      usersByEmail: new Map(),
      usersById: new Map(),
      offersById: new Map(),
      offersByCode: new Map(),
      offersByToken: new Map(),
      offersByCandidateId: new Map(),
      offersByCompanyId: new Map(),
      consentByCandidateId: new Map(),
      consentByHrId: new Map(),
      fraudReportsByReporterId: new Map(),
      blacklistByStatus: new Map(),
      hashesBySha256: new Map(),
    };
    this.init();
  }

  rebuildIndexes() {
    this.indexes.usersByEmail.clear();
    this.indexes.usersById.clear();
    this.indexes.offersById.clear();
    this.indexes.offersByCode.clear();
    this.indexes.offersByToken.clear();
    this.indexes.offersByCandidateId.clear();
    this.indexes.offersByCompanyId.clear();
    this.indexes.consentByCandidateId.clear();
    this.indexes.consentByHrId.clear();
    this.indexes.fraudReportsByReporterId.clear();
    this.indexes.blacklistByStatus.clear();
    this.indexes.hashesBySha256.clear();

    if (this.data.users) {
      for (const u of this.data.users) {
        if (u.email) this.indexes.usersByEmail.set(u.email.toLowerCase().trim(), u);
        if (u.id) this.indexes.usersById.set(u.id, u);
      }
    }

    if (this.data.offers) {
      for (const o of this.data.offers) {
        if (o.id) this.indexes.offersById.set(o.id, o);
        if (o.offer_code) this.indexes.offersByCode.set(o.offer_code, o);
        if (o.qr_code_token) this.indexes.offersByToken.set(o.qr_code_token, o);

        if (o.candidate_id) {
          if (!this.indexes.offersByCandidateId.has(o.candidate_id)) {
            this.indexes.offersByCandidateId.set(o.candidate_id, []);
          }
          this.indexes.offersByCandidateId.get(o.candidate_id).push(o);
        }

        if (o.company_id) {
          if (!this.indexes.offersByCompanyId.has(o.company_id)) {
            this.indexes.offersByCompanyId.set(o.company_id, []);
          }
          this.indexes.offersByCompanyId.get(o.company_id).push(o);
        }
      }
    }

    if (this.data.consent_requests) {
      for (const cr of this.data.consent_requests) {
        if (cr.candidate_id) {
          if (!this.indexes.consentByCandidateId.has(cr.candidate_id)) {
            this.indexes.consentByCandidateId.set(cr.candidate_id, []);
          }
          this.indexes.consentByCandidateId.get(cr.candidate_id).push(cr);
        }
        if (cr.hr_id) {
          if (!this.indexes.consentByHrId.has(cr.hr_id)) {
            this.indexes.consentByHrId.set(cr.hr_id, []);
          }
          this.indexes.consentByHrId.get(cr.hr_id).push(cr);
        }
      }
    }

    if (this.data.fraud_reports) {
      for (const fr of this.data.fraud_reports) {
        if (fr.reporter_user_id) {
          if (!this.indexes.fraudReportsByReporterId.has(fr.reporter_user_id)) {
            this.indexes.fraudReportsByReporterId.set(fr.reporter_user_id, []);
          }
          this.indexes.fraudReportsByReporterId.get(fr.reporter_user_id).push(fr);
        }
      }
    }

    if (this.data.blacklist) {
      for (const b of this.data.blacklist) {
        const st = (b.status || 'under_investigation').toLowerCase();
        if (!this.indexes.blacklistByStatus.has(st)) {
          this.indexes.blacklistByStatus.set(st, []);
        }
        this.indexes.blacklistByStatus.get(st).push(b);
      }
    }

    if (this.data.document_hashes) {
      for (const h of this.data.document_hashes) {
        if (h.sha256_hash) {
          if (!this.indexes.hashesBySha256.has(h.sha256_hash)) {
            this.indexes.hashesBySha256.set(h.sha256_hash, []);
          }
          this.indexes.hashesBySha256.get(h.sha256_hash).push(h);
        }
      }
    }
  }

  init() {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf8');
        this.data = JSON.parse(raw);
        console.log('[Database] Loaded persisted state from', DATA_FILE);
      } else {
        console.log('[Database] Generating initial pre-seeded enterprise datasets...');
        this.data = generateInitialData();
        this.save(true);
        console.log('[Database] Initial dataset successfully created and saved.');
      }
      this.rebuildIndexes();
    } catch (err) {
      console.error('[Database] Failed to load data file, initializing fresh memory state:', err.message);
      this.data = generateInitialData();
      this.rebuildIndexes();
    }
  }

  save(sync = false) {
    this.rebuildIndexes();

    if (sync) {
      try {
        const tmpFile = `${DATA_FILE}.tmp`;
        fs.writeFileSync(tmpFile, JSON.stringify(this.data, null, 2), 'utf8');
        fs.renameSync(tmpFile, DATA_FILE);
      } catch (err) {
        fs.writeFileSync(DATA_FILE, JSON.stringify(this.data, null, 2), 'utf8');
      }
      return;
    }

    // Atomic debounced write-behind
    if (this.saveDebounceTimer) {
      clearTimeout(this.saveDebounceTimer);
    }
    this.saveDebounceTimer = setTimeout(() => {
      try {
        const tmpFile = `${DATA_FILE}.tmp`;
        fs.writeFile(tmpFile, JSON.stringify(this.data, null, 2), 'utf8', (err) => {
          if (!err) {
            fs.rename(tmpFile, DATA_FILE, () => {});
          } else {
            fs.writeFile(DATA_FILE, JSON.stringify(this.data, null, 2), 'utf8', () => {});
          }
        });
      } catch (e) {
        // Safe fallback
      }
    }, 60);
  }

  // Generic query simulation helper
  table(tableName) {
    if (!this.data[tableName]) {
      this.data[tableName] = [];
    }
    return this.data[tableName];
  }

  // Optimized O(1) Index Lookup Helpers
  getUserByEmail(email) {
    if (!email) return null;
    return this.indexes.usersByEmail.get(email.toLowerCase().trim()) || null;
  }

  getUserById(id) {
    if (!id) return null;
    return this.indexes.usersById.get(id) || null;
  }

  getOfferByIdOrCode(idOrCode) {
    if (!idOrCode) return null;
    return this.indexes.offersById.get(idOrCode) || this.indexes.offersByCode.get(idOrCode) || null;
  }

  getOfferByToken(token) {
    if (!token) return null;
    return this.indexes.offersByToken.get(token) || null;
  }

  getOffersByCandidateId(candidateId) {
    if (!candidateId) return [];
    return this.indexes.offersByCandidateId.get(candidateId) || [];
  }

  getOffersByCompanyId(companyId) {
    if (!companyId) return [];
    return this.indexes.offersByCompanyId.get(companyId) || [];
  }

  getConsentByCandidateId(candidateId) {
    if (!candidateId) return [];
    return this.indexes.consentByCandidateId.get(candidateId) || [];
  }

  getConsentByHrId(hrId) {
    if (!hrId) return [];
    return this.indexes.consentByHrId.get(hrId) || [];
  }

  getHashesBySha(sha) {
    if (!sha) return [];
    return this.indexes.hashesBySha256.get(sha) || [];
  }
}

const storeInstance = new DataStore();

module.exports = {
  store: storeInstance,
  get users() { return storeInstance.table('users'); },
  get companies() { return storeInstance.table('companies'); },
  get candidates() { return storeInstance.table('candidates'); },
  get hr_profiles() { return storeInstance.table('hr_profiles'); },
  get company_hr() { return storeInstance.table('company_hr'); },
  get offers() { return storeInstance.table('offers'); },
  get offer_verifications() { return storeInstance.table('offer_verifications'); },
  get document_hashes() { return storeInstance.table('document_hashes'); },
  get compensation() { return storeInstance.table('compensation'); },
  get consent_requests() { return storeInstance.table('consent_requests'); },
  get fraud_reports() { return storeInstance.table('fraud_reports'); },
  get evidence() { return storeInstance.table('evidence'); },
  get blacklist() { return storeInstance.table('blacklist'); },
  get audit_logs() { return storeInstance.table('audit_logs'); },
  get notifications() { return storeInstance.table('notifications'); },
  save: (sync = false) => storeInstance.save(sync),
  // Direct O(1) index methods
  getUserByEmail: (email) => storeInstance.getUserByEmail(email),
  getUserById: (id) => storeInstance.getUserById(id),
  getOfferByIdOrCode: (idOrCode) => storeInstance.getOfferByIdOrCode(idOrCode),
  getOfferByToken: (token) => storeInstance.getOfferByToken(token),
  getOffersByCandidateId: (candidateId) => storeInstance.getOffersByCandidateId(candidateId),
  getOffersByCompanyId: (companyId) => storeInstance.getOffersByCompanyId(companyId),
  getConsentByCandidateId: (candidateId) => storeInstance.getConsentByCandidateId(candidateId),
  getConsentByHrId: (hrId) => storeInstance.getConsentByHrId(hrId),
  getHashesBySha: (sha) => storeInstance.getHashesBySha(sha),
};

