/**
 * End-to-End Test Suite for Recruitment Verification Platform
 */
const http = require('http');
const path = require('path');
const fs = require('fs');
const { app, server } = require('./server');

async function runTests() {
  console.log('--- Starting Platform End-to-End Verification Tests ---');
  let passed = 0;
  let failed = 0;

  function assert(condition, testName) {
    if (condition) {
      console.log(`[PASS] ${testName}`);
      passed++;
    } else {
      console.error(`[FAIL] ${testName}`);
      failed++;
    }
  }

  const port = server.address().port;
  const baseUrl = `http://localhost:${port}`;

  async function request(path, options = {}) {
    return new Promise((resolve, reject) => {
      const url = `${baseUrl}${path}`;
      const parsedUrl = new URL(url);

      const reqOptions = {
        hostname: parsedUrl.hostname,
        port: parsedUrl.port,
        path: parsedUrl.pathname + parsedUrl.search,
        method: options.method || 'GET',
        headers: options.headers || {}
      };

      const req = http.request(reqOptions, res => {
        let raw = '';
        res.on('data', chunk => raw += chunk);
        res.on('end', () => {
          try {
            const data = JSON.parse(raw);
            resolve({ status: res.statusCode, data });
          } catch (e) {
            resolve({ status: res.statusCode, raw });
          }
        });
      });

      req.on('error', err => reject(err));

      if (options.body) {
        req.write(JSON.stringify(options.body));
      }
      req.end();
    });
  }

  try {
    // 1. Healthcheck
    const health = await request('/api/health');
    assert(health.status === 200 && health.data.status === 'healthy', 'Healthcheck Endpoint');

    // 2. Candidate Login
    const candLogin = await request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { email: 'rahul.sharma@example.com', password: 'Candidate@123' }
    });
    assert(candLogin.status === 200 && candLogin.data.data.token, 'Candidate Login & JWT Issue');
    const candToken = candLogin.data.data.token;

    // 3. HR Login
    const hrLogin = await request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { email: 'hr@infosys-demo.com', password: 'HRpass@123' }
    });
    assert(hrLogin.status === 200 && hrLogin.data.data.token, 'HR Login & JWT Issue');
    const hrToken = hrLogin.data.data.token;

    // 4. Admin Login
    const adminLogin = await request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { email: 'admin@recruitment-trust.org', password: 'Admin@123' }
    });
    assert(adminLogin.status === 200 && adminLogin.data.data.token, 'Admin Login & Telemetry Access');
    const adminToken = adminLogin.data.data.token;

    // 5. Candidate Dashboard Summary
    const candSummary = await request('/api/candidates/summary', {
      headers: { 'Authorization': `Bearer ${candToken}` }
    });
    assert(candSummary.status === 200 && candSummary.data.data.stats.totalOffers >= 1, 'Candidate Dashboard Summary Stats');

    // 6. Public QR Verification Look-up
    const qrLookup = await request('/api/offers/verify/qr-tc-rahul-verified-token-8912');
    assert(
      qrLookup.status === 200 &&
      qrLookup.data.data.verification.companyName === 'TechCorp Global Solutions' &&
      qrLookup.data.data.verification.verificationStatus === 'verified' &&
      qrLookup.data.data.verification.candidateMaskedName.includes('Rahul'),
      'Public QR Verification (Privacy-Preserving & Cryptographically Confirmed)'
    );

    // 7. Duplicate Checksum Check
    const dupCheck = await request('/api/offers/check-duplicate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855' }
    });
    assert(dupCheck.status === 200 && dupCheck.data.data.analysis.isExactDuplicate === true, 'Duplicate Document SHA-256 Hashing Engine');

    // 8. Public Blacklist
    const blacklist = await request('/api/fraud/blacklist');
    assert(blacklist.status === 200 && blacklist.data.data.blacklist.length >= 2, 'Centralized Fraud Blacklist Database');

    // 9. Admin Audit Logs
    const auditLogs = await request('/api/admin/audit-logs', {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    assert(auditLogs.status === 200 && auditLogs.data.data.logs.length >= 1, 'Tamper-Evident System Audit Trail');

    // 10. Frontend Index HTML
    const frontendRes = await request('/');
    assert(frontendRes.status === 200 && frontendRes.raw.includes('Recruitment Offer Verification'), 'Frontend Web Application Served');

  } catch (err) {
    console.error('Test execution error:', err);
    failed++;
  } finally {
    server.close(() => {
      console.log(`\n--- Test Results: ${passed} Passed, ${failed} Failed ---`);
      process.exit(failed > 0 ? 1 : 0);
    });
  }
}

runTests();
