# System Architecture & Technical Specifications

## 1. System Overview

The **Recruitment Offer Verification & Fraud Prevention Platform** is engineered to establish cryptographic trust, duplicate detection, and authoritative verification in hiring ecosystems.

```
+-----------------------------------------------------------------------------------+
|                                  USER TIERS                                       |
|      +----------------+   +-------------------+   +-----------------------+       |
|      |   Candidate    |   |  HR Professional  |   | Company / Organization|       |
|      +-------+--------+   +---------+---------+   +-----------+-----------+       |
|              |                      |                         |                   |
|              +----------------------+-------------------------+                   |
|                                     |                                             |
|                                     v                                             |
|                     +-------------------------------+                             |
|                     | Super Administrator & Audits  |                             |
|                     +---------------+---------------+                             |
+-------------------------------------|---------------------------------------------+
                                      |
                                      v
+-----------------------------------------------------------------------------------+
|                                PRESENTATION TIER                                  |
|  - Modern Responsive Web UI (HTML5, Vanilla CSS3, Modern ES6+ JavaScript)          |
|  - Role-Scoped Portals: Candidate, HR, Company, Super Admin, Public QR Verifier   |
|  - Dynamic Real-Time Client-Side Validation, QR Rendering & Modals                |
+-------------------------------------+---------------------------------------------+
                                      | HTTPS / REST JSON
                                      v
+-----------------------------------------------------------------------------------+
|                              APPLICATION BACKEND                                  |
|   Node.js + Express.js High-Performance REST API Service                          |
|   ├── Authentication Engine: JWT Tokens, bcrypt Password Hashing, RBAC Middleware |
|   ├── Document Ingestion: Multer Streaming, SHA-256 Hashing, MIME Validation      |
|   ├── Duplicate Engine: Exact SHA-256 matching, Text Fingerprint Normalization     |
|   ├── Offer Verification Workflow: State machine (Pending -> Verified/Rejected)   |
|   ├── Consent Matrix: Field-level compensation access grant & revocation control   |
|   ├── Fraud & Blacklist Intelligence: Sub-investigation, Evidence, Appeals       |
|   └── Immutable Audit Engine: Action-level tamper-evident timestamped ledger      |
+-------------------+-----------------+-----------------------+---------------------+
                    |                 |                       |
                    v                 v                       v
+-----------------------+  +---------------------+  +-------------------------------+
|     DATA STORAGE      |  |  DOCUMENT STORAGE   |  |     AI / ML MICROSERVICE      |
| - PostgreSQL RDBMS    |  | - Encrypted Local   |  | Python FastAPI / Flask        |
| - Fallback SQLite/JSON|  |   Secure Storage    |  | - PaddleOCR / Tesseract OCR   |
|   Storage Engine      |  | - Immutable Hashes  |  | - Document Tampering Detector|
| - Relational Integrity|  | - Hash Fingerprints |  | - Salary Anomaly Model (ML)   |
+-----------------------+  +---------------------+  +-------------------------------+
```

---

## 2. Security Architecture

1. **Role-Based Access Control (RBAC)**:
   - Candidates can only inspect their own offers and approve/reject their own compensation requests.
   - HR professionals can verify candidate submissions, request consent, and report fraud.
   - Companies can verify issued offers, authorize HR staff, and track company fraud reports.
   - Super Administrators review disputes, manage the evidence-backed blacklist, and inspect system audit logs.

2. **Document Duplicate Detection Engine**:
   - Every file uploaded produces a cryptographically secure **SHA-256 digest**.
   - If an identical file hash has previously been submitted by another user or flagged as fraudulent, the platform immediately alerts HR and Candidates without silently dropping or pre-judging.
   - Text fingerprint extraction allows fuzzy similarity checks.

3. **Consent-Based Compensation Architecture**:
   - Zero confidential compensation leakage through public QR codes.
   - HR requests access for specific fields (e.g. `annual_ctc`, `fixed_component`, `variable_component`, `joining_bonus`).
   - Candidate has real-time granular toggle control and instantaneous revocation rights.

4. **Tamper-Evident QR Code Verification**:
   - Verified offers receive an encrypted UUID token.
   - Public scan yields only non-sensitive verification facts: Company Name, Candidate Name initial, Job Title, Issuing Authority, Verification Status, and Timestamp.
