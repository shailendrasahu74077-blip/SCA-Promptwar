/**
 * Recruitment Offer Verification & Fraud Prevention Platform
 * Public QR Verification Client (verification.js)
 */

document.addEventListener('DOMContentLoaded', async () => {
  const urlParams = new URLSearchParams(window.location.search);
  const token = urlParams.get('token');

  const loadingEl = document.getElementById('verify-loading');
  const resultCard = document.getElementById('verify-result-card');
  const errorCard = document.getElementById('verify-error-card');

  if (!token) {
    if (loadingEl) loadingEl.style.display = 'none';
    if (errorCard) {
      errorCard.style.display = 'block';
      document.getElementById('error-message').textContent = 'No verification token provided. Please scan a valid verified QR code.';
    }
    return;
  }

  try {
    const res = await fetch(`/api/offers/verify/${encodeURIComponent(token)}`);
    const json = await res.json();

    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Verification record not found.');
    }

    const v = json.data.verification;

    if (loadingEl) loadingEl.style.display = 'none';
    if (resultCard) {
      resultCard.style.display = 'block';

      document.getElementById('verify-offer-code').textContent = v.offerCode;
      document.getElementById('verify-company-name').textContent = v.companyName;
      document.getElementById('verify-candidate-name').textContent = v.candidateMaskedName;
      document.getElementById('verify-designation').textContent = v.jobDesignation;
      document.getElementById('verify-department').textContent = v.department || 'N/A';
      document.getElementById('verify-issue-date').textContent = formatDate(v.issueDate);
      document.getElementById('verify-status-badge').innerHTML = renderStatusBadge(v.verificationStatus);

      // Issuer confirmation details
      const issuerStatusEl = document.getElementById('verify-issuer-status');
      if (issuerStatusEl) {
        issuerStatusEl.innerHTML = v.isIssuerConfirmed
          ? '<span style="color:#059669;font-weight:600;">✓ Confirmed by Official Corporate Issuer</span>'
          : '<span style="color:#d97706;font-weight:600;">⚠️ Direct Issuer Confirmation Pending</span>';
      }

      // Company registered status
      const companyRegEl = document.getElementById('verify-company-status');
      if (companyRegEl) {
        companyRegEl.innerHTML = v.isCompanyRegisteredAndVerified
          ? '<span style="color:#059669;font-weight:600;">✓ Verified Corporate Identity</span>'
          : '<span style="color:#64748b;">Registered on platform</span>';
      }

      // Digital digest preview
      const hashEl = document.getElementById('verify-hash-digest');
      if (hashEl && v.sha256DigestPreview) {
        hashEl.textContent = v.sha256DigestPreview;
      }
    }
  } catch (err) {
    if (loadingEl) loadingEl.style.display = 'none';
    if (errorCard) {
      errorCard.style.display = 'block';
      document.getElementById('error-message').textContent = err.message || 'Invalid or revoked verification token.';
    }
  }
});
