/**
 * Recruitment Offer Verification & Fraud Prevention Platform
 * Company Portal Logic (company.js)
 */

async function loadCompanyDashboard() {
  try {
    const res = await apiCall('/companies/dashboard');
    const data = res.data;

    const totalIssuedEl = document.getElementById('comp-stat-issued');
    const verifiedEl = document.getElementById('comp-stat-verified');
    const hrCountEl = document.getElementById('comp-stat-hrs');
    const fraudEl = document.getElementById('comp-stat-fraud');

    if (totalIssuedEl) totalIssuedEl.textContent = data.stats.totalIssuedOffers;
    if (verifiedEl) verifiedEl.textContent = data.stats.verifiedOffersCount;
    if (hrCountEl) hrCountEl.textContent = data.stats.authorizedHRCount;
    if (fraudEl) fraudEl.textContent = data.stats.fraudAlertsCount;

    // Load recent issued offers
    const tableBody = document.getElementById('company-issued-offers-body');
    if (tableBody) {
      if (data.recentOffers.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:2rem;color:#64748b;">No offers issued yet. Pre-register offers directly to prevent recruitment forgery.</td></tr>`;
      } else {
        tableBody.innerHTML = data.recentOffers.map(offer => `
          <tr>
            <td><strong>${escapeHtml(offer.offer_code)}</strong></td>
            <td>${escapeHtml(offer.candidate_name)}</td>
            <td>${escapeHtml(offer.job_designation)}</td>
            <td><strong>${formatCurrency(offer.annual_ctc)}</strong></td>
            <td>${renderStatusBadge(offer.verification_status)}</td>
            <td>${formatDate(offer.issue_date)}</td>
          </tr>
        `).join('');
      }
    }
  } catch (err) {
    showToast('Failed to load company dashboard: ' + err.message, 'danger');
  }
}

/**
 * Handle Direct Company Offer Registration
 */
async function handleIssueOfferSubmit(event) {
  event.preventDefault();
  const form = event.target;
  const submitBtn = form.querySelector('button[type="submit"]');

  const candidateName = document.getElementById('issue-cand-name').value.trim();
  const candidateEmail = document.getElementById('issue-cand-email').value.trim();
  const jobDesignation = document.getElementById('issue-designation').value.trim();
  const department = document.getElementById('issue-department').value.trim();
  const annualCtc = document.getElementById('issue-ctc').value;
  const joiningDate = document.getElementById('issue-joining-date').value;
  const issueDate = document.getElementById('issue-date').value;
  const issuingAuthority = document.getElementById('issue-authority').value.trim();

  try {
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Registering Offer...';
    }

    const res = await apiCall('/companies/offers', 'POST', {
      candidateName,
      candidateEmail,
      jobDesignation,
      department,
      annualCtc,
      joiningDate,
      issueDate,
      issuingAuthority
    });

    showToast('Official offer registered in immutable ledger! QR code generated.', 'success');
    form.reset();

    // Show generated QR code modal
    const qrModal = document.getElementById('issued-qr-modal');
    if (qrModal) {
      document.getElementById('issued-modal-offercode').textContent = res.data.offer.offer_code;
      document.getElementById('issued-modal-qr-img').src = res.data.qrCode;
      qrModal.classList.add('active');
    }

    if (typeof loadCompanyDashboard === 'function') loadCompanyDashboard();
  } catch (err) {
    showToast('Failed to register offer: ' + err.message, 'danger');
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Register & Issue Offer';
    }
  }
}

/**
 * Load Company Authorized HRs
 */
async function loadCompanyHRs() {
  const tableBody = document.getElementById('company-hrs-table-body');
  if (!tableBody) return;

  try {
    const res = await apiCall('/companies/hrs');
    const hrs = res.data.hrs;

    if (hrs.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:2rem;color:#64748b;">No HR personnel associated yet.</td></tr>`;
      return;
    }

    tableBody.innerHTML = hrs.map(hr => `
      <tr>
        <td><strong>${escapeHtml(hr.full_name)}</strong></td>
        <td>${escapeHtml(hr.official_email)}</td>
        <td>${escapeHtml(hr.designation)}</td>
        <td>${escapeHtml(hr.employee_id || 'N/A')}</td>
        <td>${renderStatusBadge(hr.verification_status)}</td>
      </tr>
    `).join('');
  } catch (err) {
    tableBody.innerHTML = `<tr><td colspan="5" style="color:var(--danger);text-align:center;">Failed to load HRs: ${escapeHtml(err.message)}</td></tr>`;
  }
}
