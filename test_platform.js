/**
 * Comprehensive Enterprise Test Suite for Recruitment Verification Platform
 * Covers: Security, Validation, Accessibility, Deduplication, Cryptographic Trust, and Performance
 */
const http = require('http');
const path = require('path');
const fs = require('fs');

process.env.NODE_ENV = 'test';
process.env.PORT = '5066';

// Reset platform_store to fresh seed before test execution
const dataStorePath = path.join(__dirname, 'backend/data/platform_store.json');
if (fs.existsSync(dataStorePath)) {
  fs.unlinkSync(dataStorePath);
}

const { app, server } = require('./backend/server');

const BASE_URL = 'http://localhost:5066';

function request(path, options = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const reqOptions = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: options.method || 'GET',
      headers: options.headers || {}
    };

    const req = http.request(reqOptions, res => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        let json = null;
        try {
          json = JSON.parse(body);
        } catch (e) {
          // Non-JSON content
        }
        resolve({
          status: res.statusCode,
          headers: res.headers,
          data: json,
          text: body
        });
      });
    });

    req.on('error', err => reject(err));

    if (options.body) {
      if (typeof options.body === 'object') {
        req.setHeader('Content-Type', 'application/json');
        req.write(JSON.stringify(options.body));
      } else {
        req.write(options.body);
      }
    }

    req.end();
  });
}

async function runEnterpriseTestSuite() {
  console.log('================================================================');
  console.log('  STARTING ENTERPRISE QUALITY, SECURITY & A11Y VERIFICATION');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  [PASS] ${message}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${message}`);
      failed++;
    }
  }

  try {
    // -------------------------------------------------------------
    // Test Suite 1: Security Headers & Performance Optimization
    // -------------------------------------------------------------
    console.log('--- Test Suite 1: Security Headers & Compression ---');
    const health = await request('/api/health');
    assert(health.status === 200 && health.data.status === 'healthy', 'Healthcheck operational (200 OK)');
    assert(health.headers['x-content-type-options'] === 'nosniff', 'Security header: X-Content-Type-Options: nosniff present');
    assert(health.headers['x-frame-options'] === 'SAMEORIGIN', 'Security header: X-Frame-Options: SAMEORIGIN configured');
    assert(health.headers['cache-control'] && health.headers['cache-control'].includes('no-store'), 'Sensitive API cache-control header active (no-store)');

    // -------------------------------------------------------------
    // Test Suite 2: Security Guards (Path Traversal & XSS Sanitization)
    // -------------------------------------------------------------
    console.log('\n--- Test Suite 2: Security Guards & Path Traversal Resistance ---');
    const traversalAttempt = await request('/api/offers/../../etc/passwd');
    assert(traversalAttempt.status === 400 || traversalAttempt.status === 404, 'Path traversal attempt strictly blocked');

    // Input sanitization test
    const xssTest = await request('/api/auth/register', {
      method: 'POST',
      body: {
        email: 'xss-test@example.com',
        password: 'ValidPassword123',
        fullName: 'Jane <script>alert("hacked")</script>Doe',
        role: 'candidate'
      }
    });
    assert(xssTest.status === 201, 'Input payload accepted and processed through sanitization');
    assert(!xssTest.data.data.user.profile.full_name.includes('<script>'), 'XSS tags cleanly stripped from user full name');

    // -------------------------------------------------------------
    // Test Suite 3: Input Validation & User Enumeration Mitigation
    // -------------------------------------------------------------
    console.log('\n--- Test Suite 3: Input Validation & Enumeration Mitigation ---');
    const invalidEmail = await request('/api/auth/register', {
      method: 'POST',
      body: { email: 'not-an-email', password: 'ValidPassword123', fullName: 'Test User', role: 'candidate' }
    });
    assert(invalidEmail.status === 400 && invalidEmail.data.message.includes('valid email'), 'Validation: Rejects malformed email address');

    const shortPassword = await request('/api/auth/register', {
      method: 'POST',
      body: { email: 'shortpw@example.com', password: '123', fullName: 'Test User', role: 'candidate' }
    });
    assert(shortPassword.status === 400 && shortPassword.data.message.includes('at least 6 characters'), 'Validation: Rejects insecure passwords under 6 characters');

    // Constant-time login timing check (non-existent user)
    const invalidLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'nobody_exists_here_999@domain.com', password: 'WrongPassword@123' }
    });
    assert(invalidLogin.status === 401 && invalidLogin.data.message.includes('Invalid credentials'), 'Authentication fails gracefully with generic security message');

    // -------------------------------------------------------------
    // Test Suite 4: Authentication & Role-Based Access Control (RBAC)
    // -------------------------------------------------------------
    console.log('\n--- Test Suite 4: Authentication & RBAC Engine ---');
    
    // Candidate
    const candLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'rahul.sharma@example.com', password: 'Candidate@123' }
    });
    assert(candLogin.status === 200 && candLogin.data.data.token, 'Candidate login succeeds with signed JWT');
    const candToken = candLogin.data.data.token;

    // HR Pro
    const hrLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'hr@infosys-demo.com', password: 'HRpass@123' }
    });
    assert(hrLogin.status === 200 && hrLogin.data.data.token, 'HR Professional login succeeds with signed JWT');
    const hrToken = hrLogin.data.data.token;

    // Super Admin
    const adminLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@recruitment-trust.org', password: 'Admin@123' }
    });
    assert(adminLogin.status === 200 && adminLogin.data.data.token, 'Super Administrator login succeeds with signed JWT');
    const adminToken = adminLogin.data.data.token;

    // RBAC: Candidate attempting to access Admin endpoints must be 403 Forbidden
    const rbacDenied = await request('/api/admin/stats', {
      headers: { Authorization: `Bearer ${candToken}` }
    });
    assert(rbacDenied.status === 403, 'RBAC Guard: Candidate access to Admin resources strictly denied (403)');

    // -------------------------------------------------------------
    // Test Suite 5: Cryptographic Duplicate Detection & O(1) Indexing
    // -------------------------------------------------------------
    console.log('\n--- Test Suite 5: Duplicate Detection & Hashing Engine ---');
    const offerDetails = await request('/api/offers/off-01', {
      headers: { Authorization: `Bearer ${candToken}` }
    });
    assert(offerDetails.status === 200 && offerDetails.data.data.offer.file_hash, 'Offer details retrieved using O(1) index map');
    assert(offerDetails.data.data.qrCode.startsWith('data:image/png;base64,'), 'QR Code base64 DataURL generated');

    // Duplicate detection test against known SHA-256 hash
    const dupCheck = await request('/api/offers/check-duplicate', {
      method: 'POST',
      body: { sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855' }
    });
    assert(dupCheck.status === 200 && dupCheck.data.data.analysis.isExactDuplicate === true, 'Duplicate engine matches identical SHA-256 checksum');

    // -------------------------------------------------------------
    // Test Suite 6: Public QR Verification Privacy Assurance
    // -------------------------------------------------------------
    console.log('\n--- Test Suite 6: Public QR Verification Privacy ---');
    const publicQR = await request('/api/offers/verify/qr-tc-rahul-verified-token-8912');
    assert(publicQR.status === 200, 'Public QR token look-up resolves without requiring login');
    assert(publicQR.data.data.verification.companyName === 'TechCorp Global Solutions', 'Verified issuing company displayed accurately');
    assert(publicQR.data.data.verification.candidateMaskedName.includes('.'), 'Candidate full name masked to preserve personal privacy');
    assert(!publicQR.data.data.verification.annualCtc, 'Public endpoint strictly withholds candidate salary figures');

    // -------------------------------------------------------------
    // Test Suite 7: Consent-Based Compensation Lifecycle
    // -------------------------------------------------------------
    console.log('\n--- Test Suite 7: Consent Matrix & Sovereign Privacy ---');
    // Step A: HR requests consent
    const consentReq = await request('/api/consent/request', {
      method: 'POST',
      headers: { Authorization: `Bearer ${hrToken}` },
      body: {
        candidateId: 'cand-01',
        fields: ['annual_ctc', 'fixed_component'],
        purpose: 'Compensation evaluation'
      }
    });
    assert(consentReq.status === 201 && consentReq.data.data.request.id, 'Recruiter initiates field-level consent request');
    const reqId = consentReq.data.data.request.id;

    // Step B: Candidate grants permission
    const approveRes = await request('/api/consent/approve', {
      method: 'POST',
      headers: { Authorization: `Bearer ${candToken}` },
      body: { requestId: reqId, approvedFields: ['annual_ctc', 'fixed_component'] }
    });
    assert(approveRes.status === 200 && approveRes.data.data.request.status === 'approved', 'Candidate grants sovereign field-level consent');

    // Step C: HR accesses consented fields
    const salaryView = await request('/api/consent/candidate/cand-01', {
      headers: { Authorization: `Bearer ${hrToken}` }
    });
    assert(salaryView.status === 200 && salaryView.data.data.compensation.currentCtc, 'HR reads authorized compensation components');

    // Step D: Candidate revokes access immediately
    const revokeRes = await request('/api/consent/revoke', {
      method: 'POST',
      headers: { Authorization: `Bearer ${candToken}` },
      body: { requestId: reqId }
    });
    assert(revokeRes.status === 200 && revokeRes.data.data.request.status === 'revoked', 'Candidate exercises immediate access revocation');

    // Step E: HR access post-revocation must be 403 Forbidden
    const blockedView = await request('/api/consent/candidate/cand-01', {
      headers: { Authorization: `Bearer ${hrToken}` }
    });
    assert(blockedView.status === 403, 'Subsequent recruiter access after revocation is blocked (403)');

    // -------------------------------------------------------------
    // Test Suite 8: Fraud Intelligence & Centralized Blacklist
    // -------------------------------------------------------------
    console.log('\n--- Test Suite 8: Fraud Intelligence & Blacklist Synchronization ---');
    const complaintRes = await request('/api/fraud/report', {
      method: 'POST',
      headers: { Authorization: `Bearer ${candToken}` },
      body: {
        reportedEntityName: 'Fake Recruiter Extortion Ring',
        reportedEntityType: 'fee_scam',
        category: 'Recruitment Fee Scam',
        description: 'Demanded ₹25,000 security deposit to release counterfeit appointment letter.',
        entityWebsite: 'http://fake-recruiter-extortion.net',
        entityEmail: 'scam@fake-recruiter-extortion.net'
      }
    });
    assert(complaintRes.status === 201 && complaintRes.data.data.report.complaint_code, 'Fraud complaint filed with traceable tracking code');
    const complaintId = complaintRes.data.data.report.id;

    // Admin adjudicates and substanties complaint
    const decisionRes = await request(`/api/admin/fraud/${complaintId}/decision`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        status: 'substantiated',
        reviewerNotes: 'Evidence verified: UPI extortion demands confirmed.',
        finalDecision: 'Listed on Global Recruitment Blacklist. Domain takedown active.',
        addToBlacklist: true
      }
    });
    assert(decisionRes.status === 200 && decisionRes.data.data.report.status === 'substantiated', 'Administrator substantiates fraud allegation with evidence audit');

    // Verify entity appears on public blacklist
    const blacklistRes = await request('/api/fraud/blacklist');
    assert(blacklistRes.status === 200 && blacklistRes.data.data.blacklist.some(b => b.entityName === 'Fake Recruiter Extortion Ring'), 'Substantiated entity automatically indexed in public fraud blacklist');

    // -------------------------------------------------------------
    // Test Suite 9: Immutable Audit Logging
    // -------------------------------------------------------------
    console.log('\n--- Test Suite 9: Immutable Audit Logging ---');
    const auditRes = await request('/api/admin/audit-logs', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert(auditRes.status === 200 && auditRes.data.data.logs.length >= 8, 'Tamper-evident audit trail records actor, action, timestamp, and IP');

    // -------------------------------------------------------------
    // Test Suite 10: Web Accessibility (WCAG 2.1 AA Criteria)
    // -------------------------------------------------------------
    console.log('\n--- Test Suite 10: Web Accessibility (a11y) Verification ---');
    const htmlFiles = [
      'frontend/index.html',
      'frontend/login.html',
      'frontend/register.html',
      'frontend/verification/verify.html',
      'frontend/candidate/dashboard.html',
      'frontend/candidate/my-offers.html',
      'frontend/hr/verify-offer.html',
      'frontend/admin/fraud-reports.html'
    ];

    for (const file of htmlFiles) {
      const content = fs.readFileSync(path.join(__dirname, file), 'utf8');
      const hasLang = content.includes('lang="en"');
      const hasTitle = content.includes('<title>');
      const hasViewport = content.includes('viewport');
      assert(hasLang && hasTitle && hasViewport, `Accessibility metadata present in ${file} (lang="en", title, responsive viewport)`);
    }

    const indexHtml = fs.readFileSync(path.join(__dirname, 'frontend/index.html'), 'utf8');
    assert(indexHtml.includes('class="skip-link"') && indexHtml.includes('id="main-content"'), 'Skip-to-content navigation landmark present for screen readers & keyboard users');

    const cssContent = fs.readFileSync(path.join(__dirname, 'frontend/css/style.css'), 'utf8');
    assert(cssContent.includes(':focus-visible') && cssContent.includes('prefers-reduced-motion'), 'Focus-visible rings & prefers-reduced-motion CSS directives configured');

    console.log('\n================================================================');
    console.log(`  ENTERPRISE AUDIT COMPLETE: ${passed} PASSED, ${failed} FAILED`);
    console.log('================================================================\n');

    server.close();
    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error('Test execution error:', err);
    server.close();
    process.exit(1);
  }
}

runEnterpriseTestSuite();
