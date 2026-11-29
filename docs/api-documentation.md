# REST API Documentation

Base URL: `/api`

All protected endpoints require the HTTP Authorization header:
```http
Authorization: Bearer <jwt_token>
```

---

## 1. Authentication Endpoints

### Register User
- **POST** `/api/auth/register`
- **Body**:
  ```json
  {
    "email": "user@example.com",
    "password": "Password123",
    "role": "candidate", // candidate | hr | company | admin
    "fullName": "Jane Doe",
    "companyName": "Tech Corp", // for hr / company
    "phone": "+91 9876543210"
  }
  ```
- **Response**: `{ "success": true, "token": "...", "user": {...} }`

### Login
- **POST** `/api/auth/login`
- **Body**: `{ "email": "...", "password": "..." }`
- **Response**: `{ "success": true, "token": "...", "user": {...} }`

### Current User Profile
- **GET** `/api/auth/me`
- **Response**: `{ "success": true, "user": {...}, "profile": {...} }`

---

## 2. Offer Management & Upload

### Upload Offer Document
- **POST** `/api/offers/upload`
- **Content-Type**: `multipart/form-data`
- **Fields**:
  - `file`: PDF / JPG / PNG document
  - `companyName`: string
  - `jobDesignation`: string
  - `department`: string
  - `annualCtc`: number
  - `joiningDate`: YYYY-MM-DD
  - `issueDate`: YYYY-MM-DD
  - `issuingAuthority`: string
  - `offerCode`: optional custom code
- **Response**: `{ "success": true, "offer": {...}, "duplicateWarning": boolean }`

### Check Duplicate Hash
- **POST** `/api/offers/check-duplicate`
- **Body**: `{ "sha256": "..." }`
- **Response**: `{ "isDuplicate": boolean, "matches": [...] }`

### Get Offer Details
- **GET** `/api/offers/:id`
- **Response**: `{ "success": true, "offer": {...}, "verifications": [...] }`

### Public QR Verification Look-up
- **GET** `/api/offers/verify/:token`
- **Public endpoint (No Auth required)**
- **Response**: Non-sensitive verified metadata for public validation.

---

## 3. HR Verification Endpoints

### List Pending Verifications
- **GET** `/api/hr/verification-requests`
- **Response**: `{ "success": true, "requests": [...] }`

### Submit Offer Verification Decision
- **POST** `/api/offers/:id/verify`
- **Body**:
  ```json
  {
    "status": "verified", // verified | rejected | requires_manual_verification
    "notes": "Verified against internal HR records",
    "isIssuerConfirmed": true,
    "digitalSignatureValid": true
  }
  ```

---

## 4. Compensation & Consent Matrix

### Candidate Get Compensation
- **GET** `/api/candidates/compensation`
- **Response**: `{ "success": true, "compensation": {...} }`

### Update Compensation Profile
- **PUT** `/api/candidates/compensation`
- **Body**: `{ "currentCtc": 1800000, "fixedComponent": 1500000, ... }`

### HR Request Compensation Access
- **POST** `/api/consent/request`
- **Body**:
  ```json
  {
    "candidateId": "...",
    "fields": ["annual_ctc", "fixed_component", "joining_bonus"],
    "purpose": "Hiring background evaluation"
  }
  ```

### Candidate Approve/Reject/Revoke
- **POST** `/api/consent/approve` (`requestId`, `approvedFields`)
- **POST** `/api/consent/reject` (`requestId`)
- **POST** `/api/consent/revoke` (`requestId`)
- **GET** `/api/consent/history`

---

## 5. Fraud Reporting & Blacklist

### Submit Fraud Complaint
- **POST** `/api/fraud/report`
- **Body**:
  ```json
  {
    "reportedEntityName": "FakeTech Solutions",
    "reportedEntityType": "agency",
    "category": "Recruitment Fee Scam",
    "description": "Asked for Rs 25,000 security deposit for offer letter.",
    "entityWebsite": "http://fake-tech-scam.com",
    "entityEmail": "hr@fake-tech-scam.com"
  }
  ```

### Admin Fraud Queue & Decision
- **GET** `/api/admin/fraud-reports`
- **POST** `/api/admin/fraud/:id/review`
- **POST** `/api/admin/fraud/:id/decision`
  - Changes status to `substantiated`, `cleared`, or `appealed`. Automatically registers substantiated entities on the Blacklist.

### Public & Admin Blacklist
- **GET** `/api/admin/blacklist`
- **Response**: `{ "success": true, "blacklist": [...] }`
