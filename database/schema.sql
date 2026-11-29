-- ==============================================================================
-- Recruitment Offer Verification & Fraud Prevention Platform
-- PostgreSQL Database Schema
-- Version: 1.0.0
-- ==============================================================================

-- Enable UUID extension if available
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. USERS TABLE
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(64) PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL CHECK (role IN ('candidate', 'hr', 'company', 'admin')),
    is_verified BOOLEAN DEFAULT TRUE,
    phone VARCHAR(32),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. COMPANIES TABLE
CREATE TABLE IF NOT EXISTS companies (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
    company_code VARCHAR(64) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    website VARCHAR(255),
    corporate_domain VARCHAR(255),
    registration_number VARCHAR(128),
    industry VARCHAR(128),
    address TEXT,
    verification_status VARCHAR(32) DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
    verified_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. CANDIDATES TABLE
CREATE TABLE IF NOT EXISTS candidates (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    full_name VARCHAR(255) NOT NULL,
    professional_headline VARCHAR(255),
    phone VARCHAR(32),
    current_company VARCHAR(255),
    total_experience_years NUMERIC(4, 1) DEFAULT 0,
    linkedin_url VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. HR_PROFILES TABLE
CREATE TABLE IF NOT EXISTS hr_profiles (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    company_id VARCHAR(64) REFERENCES companies(id) ON DELETE SET NULL,
    full_name VARCHAR(255) NOT NULL,
    official_email VARCHAR(255) NOT NULL,
    employee_id VARCHAR(128),
    designation VARCHAR(128),
    verification_status VARCHAR(32) DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
    verified_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. COMPANY_HR JUNCTION TABLE
CREATE TABLE IF NOT EXISTS company_hr (
    id VARCHAR(64) PRIMARY KEY,
    company_id VARCHAR(64) NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    hr_id VARCHAR(64) NOT NULL REFERENCES hr_profiles(id) ON DELETE CASCADE,
    role_type VARCHAR(32) DEFAULT 'recruiter' CHECK (role_type IN ('admin', 'recruiter', 'verifier')),
    is_active BOOLEAN DEFAULT TRUE,
    authorized_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. OFFERS TABLE
CREATE TABLE IF NOT EXISTS offers (
    id VARCHAR(64) PRIMARY KEY,
    offer_code VARCHAR(64) UNIQUE NOT NULL,
    candidate_id VARCHAR(64) REFERENCES candidates(id) ON DELETE CASCADE,
    company_id VARCHAR(64) REFERENCES companies(id) ON DELETE SET NULL,
    candidate_name VARCHAR(255) NOT NULL,
    company_name VARCHAR(255) NOT NULL,
    job_designation VARCHAR(255) NOT NULL,
    department VARCHAR(128),
    annual_ctc NUMERIC(12, 2) NOT NULL,
    joining_date DATE,
    issue_date DATE,
    issuing_authority VARCHAR(255),
    document_url VARCHAR(512),
    file_name VARCHAR(255),
    file_hash VARCHAR(128),
    file_size INTEGER,
    mime_type VARCHAR(64),
    verification_status VARCHAR(32) DEFAULT 'pending' CHECK (verification_status IN ('pending', 'under_review', 'verified', 'rejected', 'requires_manual_verification')),
    qr_code_token VARCHAR(128) UNIQUE,
    uploaded_by_role VARCHAR(32) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7. OFFER_VERIFICATIONS TABLE
CREATE TABLE IF NOT EXISTS offer_verifications (
    id VARCHAR(64) PRIMARY KEY,
    offer_id VARCHAR(64) NOT NULL REFERENCES offers(id) ON DELETE CASCADE,
    verified_by_hr_id VARCHAR(64) REFERENCES hr_profiles(id) ON DELETE SET NULL,
    verified_by_company_id VARCHAR(64) REFERENCES companies(id) ON DELETE SET NULL,
    verification_status VARCHAR(32) NOT NULL,
    reviewer_notes TEXT,
    is_issuer_confirmed BOOLEAN DEFAULT FALSE,
    digital_signature_valid BOOLEAN DEFAULT FALSE,
    tampering_detected BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 8. DOCUMENT_HASHES TABLE (For Duplicate Detection)
CREATE TABLE IF NOT EXISTS document_hashes (
    id VARCHAR(64) PRIMARY KEY,
    offer_id VARCHAR(64) NOT NULL REFERENCES offers(id) ON DELETE CASCADE,
    sha256_hash VARCHAR(64) NOT NULL,
    perceptual_hash VARCHAR(64),
    extracted_text_snippet TEXT,
    file_size INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_doc_hashes_sha256 ON document_hashes(sha256_hash);

-- 9. COMPENSATION TABLE (Consent-based sharing)
CREATE TABLE IF NOT EXISTS compensation (
    id VARCHAR(64) PRIMARY KEY,
    candidate_id VARCHAR(64) UNIQUE NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    current_ctc NUMERIC(12, 2) NOT NULL,
    fixed_component NUMERIC(12, 2),
    variable_component NUMERIC(12, 2),
    stocks_value NUMERIC(12, 2),
    joining_bonus NUMERIC(12, 2),
    currency VARCHAR(10) DEFAULT 'INR',
    verified_offer_id VARCHAR(64) REFERENCES offers(id) ON DELETE SET NULL,
    is_verified BOOLEAN DEFAULT FALSE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 10. CONSENT_REQUESTS TABLE
CREATE TABLE IF NOT EXISTS consent_requests (
    id VARCHAR(64) PRIMARY KEY,
    request_code VARCHAR(64) UNIQUE NOT NULL,
    candidate_id VARCHAR(64) NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    requested_by_hr_id VARCHAR(64) REFERENCES hr_profiles(id) ON DELETE CASCADE,
    requested_by_company_id VARCHAR(64) REFERENCES companies(id) ON DELETE SET NULL,
    status VARCHAR(32) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'revoked')),
    fields_requested JSONB,
    fields_approved JSONB,
    purpose TEXT,
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 11. FRAUD_REPORTS TABLE
CREATE TABLE IF NOT EXISTS fraud_reports (
    id VARCHAR(64) PRIMARY KEY,
    complaint_code VARCHAR(64) UNIQUE NOT NULL,
    reporter_user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reporter_role VARCHAR(32) NOT NULL,
    reported_entity_name VARCHAR(255) NOT NULL,
    reported_entity_type VARCHAR(64) NOT NULL CHECK (reported_entity_type IN ('company', 'recruiter', 'agency', 'offer_letter', 'website', 'fee_scam')),
    entity_website VARCHAR(255),
    entity_email VARCHAR(255),
    category VARCHAR(64) NOT NULL,
    description TEXT NOT NULL,
    status VARCHAR(32) DEFAULT 'under_investigation' CHECK (status IN ('under_investigation', 'substantiated', 'cleared', 'appealed')),
    reviewer_admin_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
    reviewer_notes TEXT,
    final_decision TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 12. EVIDENCE TABLE
CREATE TABLE IF NOT EXISTS evidence (
    id VARCHAR(64) PRIMARY KEY,
    fraud_report_id VARCHAR(64) NOT NULL REFERENCES fraud_reports(id) ON DELETE CASCADE,
    file_url VARCHAR(512),
    file_name VARCHAR(255),
    file_type VARCHAR(64),
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 13. BLACKLIST TABLE
CREATE TABLE IF NOT EXISTS blacklist (
    id VARCHAR(64) PRIMARY KEY,
    entity_name VARCHAR(255) NOT NULL,
    entity_type VARCHAR(64) NOT NULL,
    domain_or_website VARCHAR(255),
    identifier_code VARCHAR(128),
    status VARCHAR(32) DEFAULT 'under_investigation' CHECK (status IN ('under_investigation', 'substantiated', 'cleared', 'appealed')),
    reason TEXT NOT NULL,
    evidence_summary TEXT,
    added_by_admin_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
    appeal_status VARCHAR(32),
    appeal_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 14. AUDIT_LOGS TABLE
CREATE TABLE IF NOT EXISTS audit_logs (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
    user_email VARCHAR(255),
    action VARCHAR(128) NOT NULL,
    entity_type VARCHAR(64),
    entity_id VARCHAR(64),
    ip_address VARCHAR(64),
    user_agent TEXT,
    details JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);

-- 15. NOTIFICATIONS TABLE
CREATE TABLE IF NOT EXISTS notifications (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(32) DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'danger')),
    is_read BOOLEAN DEFAULT FALSE,
    link VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
