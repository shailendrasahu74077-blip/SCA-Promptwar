# Database Design & Entity Relationship Architecture

## Overview
The platform database schema is designed for strict relational integrity, high traceability, and zero data leakage.

### Primary Entities & Keys

1. **`users`**:
   - `id`: Unique identifier (string / UUID)
   - `email`: Indexed, unique login email
   - `password_hash`: bcrypt salted hash
   - `role`: `candidate` | `hr` | `company` | `admin`
   - `is_verified`: boolean flag
   - Timestamps: `created_at`, `updated_at`

2. **`candidates`**:
   - `user_id`: Foreign key reference to `users.id` (1:1)
   - Profile data: `full_name`, `professional_headline`, `current_company`, `total_experience_years`, `linkedin_url`

3. **`companies`**:
   - `id`: Unique identifier
   - `company_code`: Public reference code (e.g., `COMP-9842`)
   - `name`, `website`, `corporate_domain`, `registration_number`, `industry`
   - `verification_status`: `pending` | `verified` | `rejected`

4. **`hr_profiles`**:
   - `user_id`: Foreign key reference to `users.id`
   - `company_id`: Optional FK to `companies.id`
   - `official_email`: Corporate domain verification email
   - `designation`, `employee_id`, `verification_status`

5. **`offers`**:
   - `offer_code`: Unique Offer ID (e.g. `OFF-2026-X821`)
   - Candidate & Company IDs, candidate name, company name
   - Compensation: `annual_ctc`
   - Document metadata: `file_name`, `document_url`, `file_hash` (SHA-256)
   - `verification_status`: `pending` | `under_review` | `verified` | `rejected` | `requires_manual_verification`
   - `qr_code_token`: Secret public look-up token

6. **`document_hashes`**:
   - SHA-256 fingerprint, perceptual hash, extracted text preview
   - Fast lookup index to alert on duplicates across candidates or recruiters

7. **`compensation` & `consent_requests`**:
   - Candidate salary components (`current_ctc`, `fixed_component`, `variable_component`, `stocks_value`, `joining_bonus`)
   - Consent request lifecycle: `pending` -> `approved` / `rejected` -> `revoked`
   - Granular field permissions: array of authorized fields with expiry timestamp

8. **`fraud_reports`, `evidence`, & `blacklist`**:
   - Complaint lifecycle: `under_investigation` -> `substantiated` / `cleared` / `appealed`
   - Evidence records supporting claims
   - Blacklist records with right-to-respond and appeal logs

9. **`audit_logs`**:
   - Immutable security trail for every login, document upload, verification, consent change, and administrative action.
