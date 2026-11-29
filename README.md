# Recruitment Offer Verification & Fraud Prevention Platform

AI-Powered Recruitment Trust, Offer Verification & Fraud Prevention Ecosystem

![Project Status](https://img.shields.io/badge/Status-Development-blue)
![Frontend](https://img.shields.io/badge/Frontend-HTML%20%7C%20CSS%20%7C%20JavaScript-orange)
![Backend](https://img.shields.io/badge/Backend-Node.js%20%7C%20Express-green)
![Database](https://img.shields.io/badge/Database-PostgreSQL-blue)
![Future AI](https://img.shields.io/badge/Future%20AI-Python%20%7C%20Machine%20Learning-purple)

---

## 1. Project Overview

The Recruitment Offer Verification & Fraud Prevention Platform is a centralized digital ecosystem designed to establish trust and transparency between job candidates, HR professionals, and organizations.

The platform enables users to upload, verify, manage, and securely share recruitment offer information while identifying fake, manipulated, and duplicate offer letters.

It also introduces consent-based compensation sharing, fraud reporting, company verification, and an evidence-backed blacklist mechanism to prevent recruitment-related fraud.

The platform will initially be developed using HTML, CSS, JavaScript, and Node.js, with a modular backend architecture that allows future integration of Artificial Intelligence, Machine Learning, OCR, and intelligent document verification services.

### Main Objectives

- Prevent fake recruitment offer letters.
- Detect duplicate and manipulated documents.
- Verify companies and authorized HR professionals.
- Enable secure and consent-based salary sharing.
- Establish a centralized recruitment fraud reporting system.
- Maintain an evidence-backed fraud intelligence database.
- Provide transparency and accountability in recruitment processes.
- Build a scalable foundation for future AI-powered verification.

---

## 2. User Roles

The platform will support four primary user roles.

### 2.1 Candidate

Candidates can

- Register and log in securely.
- Create and manage their profiles.
- Upload recruitment offer letters.
- View document verification results.
- Check duplicate document alerts.
- Maintain verified compensation information.
- Approve or reject salary-sharing requests.
- Revoke previously granted access.
- Report fake companies and recruiters.
- Track submitted fraud complaints.
- Generate QR-based verification links for verified offers.

### 2.2 HR Professional

HR professionals can

- Register and verify their professional identity.
- Associate their accounts with registered companies.
- Verify candidate-submitted offer information.
- Request permission to access compensation information.
- Validate employment and offer details.
- Report suspicious recruitment activities.
- View authorized verification records.
- Track verification requests.

### 2.3 Company / Organization

Companies can

- Register their organizations.
- Verify corporate identity.
- Manage authorized HR accounts.
- Upload and register issued offer letters.
- Generate unique offer identification numbers.
- Verify whether an offer was genuinely issued.
- Manage employment verification requests.
- Monitor recruitment fraud reports associated with their organization.

### 2.4 Super Administrator

Administrators can

- Manage candidates, HR professionals, and companies.
- Review company verification requests.
- Monitor uploaded offer letters.
- Investigate recruitment fraud complaints.
- Review supporting evidence.
- Manage substantiated fraud records.
- Maintain the fraud intelligence database.
- Handle appeals and disputes.
- Monitor platform activities through audit logs.

---

## 3. Core Features

### 3.1 User Authentication and Authorization

Implement secure authentication with

- User registration and login.
- Email verification.
- Password hashing.
- Role-based access control (RBAC).
- JWT-based authentication.
- Secure password reset.
- Session management.

Each user should access only the features and information permitted by their role.

### 3.2 Offer Letter Upload and Verification

Candidates and authorized companies can upload offer letters.

Supported file formats

- PDF
- JPG
- JPEG
- PNG

The platform should extract and store relevant information

- Candidate name
- Company name
- Job designation
- Department
- Annual CTC
- Joining date
- Offer ID
- Issuing authority
- Document issue date

Verification should include

1. Document format validation.
2. Company identity verification.
3. Offer ID validation.
4. Digital signature validation where available.
5. Document consistency checks.
6. Issuer confirmation.
7. Verification status generation.

Verification statuses

- Pending
- Under Review
- Verified
- Rejected
- Requires Manual Verification

Important: AI-generated analysis alone must not establish whether an offer is genuine. Company confirmation or reliable issuer evidence should be used for authoritative verification.

### 3.3 Duplicate Offer Letter Detection

The system should identify previously uploaded documents.

Implement

- SHA-256 document hashing.
- Perceptual image hashing.
- Extracted-text comparison.
- Document fingerprinting.
- Similarity detection.

The system should flag matching or similar documents for further investigation rather than automatically classifying them as fraudulent.

### 3.4 Company Verification

Each organization should have

- Unique Company ID.
- Registered company name.
- Official website.
- Corporate email domain.
- Registration information.
- Authorized HR representatives.
- Verification status.

Company verification should be performed using appropriate official records and authorized verification methods.

### 3.5 Consent-Based Compensation Sharing

Candidates should have complete control over their compensation information.

Features

- Verified compensation profile.
- HR access requests.
- Approve or reject sharing requests.
- Field-level information sharing.
- Access expiration.
- Consent revocation.
- Access history.
- Secure compensation storage.

Only the information explicitly authorized by the candidate should be disclosed.

### 3.6 Fraud Reporting System

Users should be able to report

- Fake offer letters.
- Fake recruitment agencies.
- Fraudulent HR representatives.
- Fake company websites.
- Salary manipulation.
- Forged signatures.
- Recruitment fee scams.

Each complaint should have

- Unique Complaint ID.
- Reporter ID.
- Reported entity.
- Complaint description.
- Evidence references.
- Submission timestamp.
- Investigation status.
- Reviewer details.
- Final decision.

### 3.7 Evidence-Backed Blacklist

Create a centralized recruitment fraud intelligence database.

Possible records include

- Substantiated fraudulent organizations.
- Confirmed fraudulent recruitment agencies.
- Confirmed impersonation domains.
- Fraudulent offer identifiers.
- Confirmed fraudulent recruiter accounts.

Blacklist statuses

| Status | Description |
| --- | --- |
| Under Investigation | Complaint received and pending review |
| Substantiated | Evidence supports the fraud allegation |
| Cleared | Allegation not substantiated |
| Appealed | Decision is being challenged |

No person or organization should be blacklisted solely because a complaint has been submitted.

Include evidence review, the right to respond, appeal mechanisms, access restrictions, and periodic record review.

### 3.8 QR-Based Offer Verification

Generate a unique QR code for every verified offer.

When someone scans the QR code, they should be redirected to a secure verification page displaying

- Offer ID.
- Company name.
- Verification status.
- Verification date.
- Issuer confirmation status.

Never expose confidential compensation or personal documents through a public QR code.

### 3.9 Audit Logs

Maintain a tamper-evident record of important activities

- User login.
- Document upload.
- Document verification.
- Compensation access.
- Consent approval.
- Consent revocation.
- Fraud complaint submission.
- Administrator decisions.

---

## 4. Technology Stack

The platform should use a modular architecture.

### Initial Development Stack

| Component | Technology | Purpose |
| --- | --- | --- |
| Frontend | HTML5 | Website structure |
| Styling | CSS3 | Responsive UI |
| Frontend Logic | JavaScript ES6+ | Interactions |
| Backend | Node.js | Server-side logic |
| API Framework | Express.js | REST APIs |
| Database | PostgreSQL | Structured data |
| File Storage | Local storage initially | Development documents |
| Authentication | JWT + bcrypt | Authentication |
| QR Generation | qrcode.js | QR verification |
| Document Hashing | Node.js Crypto | Duplicate detection |
| Version Control | Git + GitHub | Source management |

### Future AI Integration

| Component | Technology | Purpose |
| --- | --- | --- |
| AI Backend | Python | AI services |
| OCR | PaddleOCR / Tesseract | Text extraction |
| Document Analysis | OpenCV | Image and document analysis |
| AI Models | Gemini API / Ollama | Intelligent document analysis |
| ML Framework | Scikit-learn | Fraud pattern detection |
| Deep Learning | PyTorch | Advanced document analysis |
| Similarity Search | Sentence Transformers | Text similarity |

The AI services should operate independently from the main Node.js backend through REST APIs.

---

## 5. System Architecture

```text
                 USERS
                   │
       +-----------+-----------+
       │           │           │
   Candidate      HR        Company
       │           │           │
       +-----------+-----------+
                   │
             FRONTEND
          HTML + CSS + JS
                   │
                   │
              REST APIs
                   │
          NODE.JS + EXPRESS
                   │
        +----------+----------+
        │          │          │
    PostgreSQL   Storage    Security
        │          │          │
        +----------+----------+
                   │
             AI INTEGRATION
                   │
              PYTHON API
                   │
       +-----------+-----------+
       │           │           │
      OCR       AI/ML      Similarity
       │           │           │
       +-----------+-----------+
                   │
          VERIFICATION ENGINE
                   │
         RESULTS AND REPORTS
```

The architecture separates frontend, backend, database, file storage, and AI services to make future upgrades easier.

---

## 6. Project Folder Structure

```text
recruitment-verification-platform
│
├── frontend
│   │
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   │
│   ├── candidate
│   │   ├── dashboard.html
│   │   ├── upload-offer.html
│   │   ├── my-offers.html
│   │   ├── compensation.html
│   │   ├── consent-requests.html
│   │   └── report-fraud.html
│   │
│   ├── hr
│   │   ├── dashboard.html
│   │   ├── verify-offer.html
│   │   └── verification-requests.html
│   │
│   ├── company
│   │   ├── dashboard.html
│   │   ├── company-profile.html
│   │   ├── manage-hr.html
│   │   └── issued-offers.html
│   │
│   ├── admin
│   │   ├── dashboard.html
│   │   ├── manage-users.html
│   │   ├── company-verification.html
│   │   ├── fraud-reports.html
│   │   ├── evidence-review.html
│   │   └── blacklist.html
│   │
│   ├── verification
│   │   └── verify.html
│   │
│   ├── assets
│   │   ├── images
│   │   ├── icons
│   │   └── fonts
│   │
│   ├── css
│   │   ├── style.css
│   │   ├── dashboard.css
│   │   ├── forms.css
│   │   └── responsive.css
│   │
│   └── js
│       ├── main.js
│       ├── auth.js
│       ├── candidate.js
│       ├── hr.js
│       ├── company.js
│       ├── admin.js
│       ├── upload.js
│       └── verification.js
│
├── backend
│   │
│   ├── server.js
│   ├── config
│   │   ├── database.js
│   │   └── environment.js
│   │
│   ├── routes
│   │   ├── auth.routes.js
│   │   ├── candidate.routes.js
│   │   ├── hr.routes.js
│   │   ├── company.routes.js
│   │   ├── offer.routes.js
│   │   ├── consent.routes.js
│   │   ├── fraud.routes.js
│   │   └── admin.routes.js
│   │
│   ├── controllers
│   ├── services
│   ├── middleware
│   ├── models
│   ├── utils
│   │
│   └── uploads
│
├── ai-service
│   │
│   ├── app.py
│   ├── requirements.txt
│   │
│   ├── ocr
│   ├── document_analysis
│   ├── fraud_detection
│   ├── similarity
│   └── models
│
├── database
│   ├── schema.sql
│   └── migrations
│
├── docs
│   ├── architecture.md
│   ├── api-documentation.md
│   └── database-design.md
│
├── .env.example
├── .gitignore
└── README.md
```

---

## 7. Database Design

Create the following primary database tables.

| Table | Description |
| --- | --- |
| users | All registered users |
| candidates | Candidate-specific information |
| companies | Organization records |
| hr_profiles | HR professional information |
| company_hr | Company and HR relationships |
| offers | Uploaded and issued offers |
| offer_verifications | Verification history |
| document_hashes | Duplicate detection |
| compensation | Verified salary information |
| consent_requests | Compensation-sharing permissions |
| fraud_reports | Fraud complaints |
| evidence | Supporting evidence references |
| blacklist | Substantiated fraud records |
| audit_logs | Platform activity history |
| notifications | User notifications |

### Important Relationships

- One user can have one candidate or HR profile depending on their role.
- One company can have multiple authorized HR representatives.
- One candidate can have multiple offer records.
- One offer can have multiple verification attempts.
- One candidate can have multiple compensation-sharing requests.
- One fraud complaint can have multiple evidence records.
- Every administrative decision should be linked to an authorized reviewer.

---

## 8. API Design

Use REST APIs for communication between the frontend and backend.

### Authentication

```http
POST /api/auth/register
POST /api/auth/login
POST /api/auth/logout
POST /api/auth/forgot-password
```

### Candidate

```http
GET    /api/candidates/profile
PUT    /api/candidates/profile
GET    /api/candidates/offers
POST   /api/candidates/offers/upload
GET    /api/candidates/compensation
```

### Offer Verification

```http
POST   /api/offers/upload
GET    /api/offers/:id
POST   /api/offers/:id/verify
GET    /api/offers/:id/status
POST   /api/offers/check-duplicate
GET    /api/offers/verify/:token
```

### Company

```http
POST   /api/companies/register
GET    /api/companies/profile
POST   /api/companies/verify
POST   /api/companies/offers
GET    /api/companies/offers
```

### Compensation Consent

```http
POST   /api/consent/request
POST   /api/consent/approve
POST   /api/consent/reject
POST   /api/consent/revoke
GET    /api/consent/history
```

### Fraud Reporting

```http
POST   /api/fraud/report
GET    /api/fraud/my-reports
GET    /api/admin/fraud-reports
POST   /api/admin/fraud/:id/review
POST   /api/admin/fraud/:id/decision
```

### AI Integration (Future)

```http
POST   /api/ai/extract-text
POST   /api/ai/analyze-document
POST   /api/ai/detect-fraud
POST   /api/ai/document-similarity
GET    /api/ai/analysis/:id
```

All APIs must implement authentication, authorization, input validation, and appropriate rate limits.

---

## 9. AI Integration Roadmap

AI will be added as an independent service so that it does not interfere with the core platform.

### Phase 1 OCR

Extract text from uploaded offer letters using Python and PaddleOCR.

### Phase 2 Document Analysis

Use AI to identify

- Missing information.
- Inconsistent company details.
- Suspicious formatting.
- Unusual salary patterns.
- Possible document manipulation.

### Phase 3 Duplicate Detection

Combine

- SHA-256 hashing.
- Perceptual hashing.
- Text similarity.
- Semantic similarity.

### Phase 4 Fraud Risk Analysis

Develop an ML model that evaluates suspicious patterns and generates a risk score.

### Phase 5 Intelligent Verification Assistant

Integrate Gemini API or Ollama to produce understandable document analysis reports.

AI must provide risk indicators, not independently issue legal or fraud determinations. Company confirmation and human review remain important.

---

## 10. Security Requirements

Security must be considered from the beginning.

- Use HTTPS in production.
- Hash passwords with bcrypt or Argon2.
- Implement role-based authorization.
- Validate file extensions and actual file types.
- Set maximum upload sizes.
- Scan uploaded documents for malware.
- Store confidential documents outside publicly accessible directories.
- Encrypt sensitive information at rest and in transit.
- Implement secure JWT/session handling.
- Use rate limiting.
- Prevent SQL injection and XSS.
- Implement CSRF protection where applicable.
- Maintain immutable or tamper-evident audit logs.
- Restrict administrator access.
- Maintain consent and data-retention policies.
- Support account and personal-data deletion requests as legally applicable.

For deployment in India, consider the Digital Personal Data Protection Act, 2023, applicable rules, and other relevant legal requirements.

---

## 11. UI/UX Design Guidelines

The website should have a modern, professional, enterprise-level interface.

### Design Direction

- Modern SaaS dashboard.
- Clean typography.
- Professional blue, white, and dark navy palette.
- Responsive layouts.
- Consistent sidebar navigation.
- Interactive cards and tables.
- Clear verification status indicators.
- Accessible forms and notifications.

### Main Pages

1. Landing Page (`index.html`)
2. Login Page (`login.html`)
3. Registration Page (`register.html`)
4. Candidate Dashboard (`candidate/dashboard.html`)
5. HR Dashboard (`hr/dashboard.html`)
6. Company Dashboard (`company/dashboard.html`)
7. Admin Dashboard (`admin/dashboard.html`)
8. Offer Upload Page (`candidate/upload-offer.html`)
9. Offer Verification Page (`hr/verify-offer.html`)
10. Compensation Sharing Page (`candidate/compensation.html`)
11. Fraud Reporting Page (`candidate/report-fraud.html`)
12. Blacklist Management Page (`admin/blacklist.html`)
13. QR Verification Page (`verification/verify.html`)

---

## 12. Installation and Setup

### Prerequisites

Install

- Node.js (v18+ LTS)
- npm
- PostgreSQL (or use embedded SQLite development adapter)
- Git
- VS Code

Python can be installed when starting AI service development.

### Step 1: Install Backend Dependencies

```bash
cd backend
npm install
```

### Step 2: Configure Environment Variables

Create `.env` inside `backend/` from `.env.example`:

```env
PORT=5000
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/recruitment_platform
JWT_SECRET=super_secret_jwt_key_recruitment_verification_2026
NODE_ENV=development
AI_SERVICE_URL=http://localhost:8000
```

### Step 3: Run Database Schema (Optional if using Postgres)

```sql
CREATE DATABASE recruitment_platform;
\c recruitment_platform;
\i database/schema.sql
```

*Note: The backend includes an integrated DB engine with seed demo accounts, working out of the box with zero external setup needed.*

### Step 4: Start Backend

```bash
npm run dev
# or
node server.js
```

The server serves both the REST API on `http://localhost:5000/api` and the complete Frontend UI directly on `http://localhost:5000`.

### Step 5: Start Python AI Microservice (Optional)

```bash
cd ai-service
pip install -r requirements.txt
python app.py
```

Runs on `http://localhost:8000`.

---

## 13. Pre-Configured Demo Credentials

The system comes seeded with realistic demo users for each role:

- **Super Admin:** `admin@recruitment-trust.org` / `Admin@123`
- **Candidate:** `rahul.sharma@example.com` / `Candidate@123`
- **HR Professional:** `hr@infosys-demo.com` / `HRpass@123`
- **Company Account:** `admin@techcorp.com` / `Company@123`

---

## 14. License

This project is currently intended for educational, research, and hackathon development purposes.
