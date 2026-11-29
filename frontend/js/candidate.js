/**
 * Recruitment Offer Verification & Fraud Prevention Platform
 * Candidate Portal Logic (candidate.js)
 */

async function loadCandidateDashboard() {
  try {
    const res = await apiCall('/candidates/summary');
    const data = res.data;

    // Update KPI metric counters
    const totalOffersEl = document.getElementById('stat-total-offers');
    const verifiedOffersEl = document.getElementById('stat-verified-offers');
    const pendingOffersEl = document.getElementById('stat-pending-offers');
    const flaggedOffersEl = document.getElementById('stat-flagged-offers');
    const pendingConsentsEl = document.getElementById('stat-pending-consents');

    if (totalOffersEl) totalOffersEl.textContent = data.stats.totalOffers;
    if (verifiedOffersEl) verifiedOffersEl.textContent = data.stats.verifiedCount;
    if (pendingOffersEl) pendingOffersEl.textContent = data.stats.pendingCount;
    if (flaggedOffersEl) flaggedOffersEl.textContent = data.stats.flaggedCount;
    if (pendingConsentsEl) pendingConsentsEl.textContent = data.stats.pendingConsentRequests;

    // Accessibility Announcement
    if (typeof announceToScreenReader === 'function') {
      announceToScreenReader(`Candidate dashboard updated: ${data.stats.totalOffers} total offers, ${data.stats.verifiedCount} verified, ${data.stats.pendingConsentRequests} consent requests pending.`);
    }

    // Render Recent Offers Table
    const recentTableBody = document.getElementById('recent-offers-table-body');
    if (recentTableBody) {
      if (data.recentOffers.length === 0) {
        recentTableBody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:2rem;color:#64748b;">No offer letters uploaded yet. Click "Upload Offer" to verify your first document.</td></tr>`;
      } else {
        recentTableBody.innerHTML = data.recentOffers.map(offer => `
          <tr>
            <td><strong>${escapeHtml(offer.offer_code)}</strong></td>
            <td>${escapeHtml(offer.company_name)}</td>
            <td>${escapeHtml(offer.job_designation)}</td>
            <td><strong>${formatCurrency(offer.annual_ctc)}</strong></td>
            <td>${renderStatusBadge(offer.verification_status)}</td>
            <td>
              <button class="btn btn-sm btn-outline" onclick="viewOfferDetails('${offer.id}')">View</button>
            </td>
          </tr>
        `).join('');
      }
    }

    // Render Recent Consent Requests
    const consentContainer = document.getElementById('recent-consents-container');
    if (consentContainer) {
      if (data.recentConsentRequests.length === 0) {
        consentContainer.innerHTML = `<div style="text-align:center;padding:1.5rem;color:#64748b;">No compensation access requests pending.</div>`;
      } else {
        consentContainer.innerHTML = data.recentConsentRequests.map(req => `
          <div style="border: 1px solid var(--border-color); border-radius: var(--radius-sm); padding: 1rem; margin-bottom: 0.75rem; display: flex; justify-content: space-between; align-items: center;">
            <div>
              <div style="font-weight: 600; color: var(--secondary);">${escapeHtml(req.purpose || 'Verification Review')}</div>
              <div style="font-size: 0.8rem; color: var(--text-muted);">Status: ${renderStatusBadge(req.status)} • Requested Fields: ${(req.fields_requested || []).join(', ')}</div>
            </div>
            <div>
              <a href="/candidate/consent-requests.html" class="btn btn-sm btn-outline">Review</a>
            </div>
          </div>
        `).join('');
      }
    }
  } catch (err) {
    showToast('Failed to load dashboard data: ' + err.message, 'danger');
  }
}

/**
 * Load all candidate offers for my-offers.html
 */
async function loadCandidateOffers() {
  const container = document.getElementById('offers-list-container');
  if (!container) return;

  try {
    container.innerHTML = '<div style="text-align:center;padding:2rem;">Loading your verified offers...</div>';
    const res = await apiCall('/candidates/offers');
    const offers = res.data.offers;

    if (offers.length === 0) {
      if (typeof announceToScreenReader === 'function') announceToScreenReader('No offer letters found in your registry.');
      container.innerHTML = `
        <div style="text-align:center;padding:3.5rem 1.5rem;background:#fff;border-radius:var(--radius-md);border:1px solid var(--border-color);">
          <div style="font-size:2.5rem;color:var(--text-muted);margin-bottom:1rem;">📄</div>
          <h3>No Offer Letters Found</h3>
          <p style="color:var(--text-muted);margin-bottom:1.5rem;">Upload your recruitment offer letters to trigger duplicate verification and get QR trust badges.</p>
          <a href="/candidate/upload-offer.html" class="btn btn-primary">Upload Offer Letter</a>
        </div>
      `;
      return;
    }

    container.innerHTML = offers.map(offer => {
      const isVerified = offer.verification_status === 'verified';
      const isFlagged = offer.verification_status === 'requires_manual_verification';

      return `
        <div class="card" style="margin-bottom: 1.5rem;">
          <div class="card-header" style="background:#ffffff;">
            <div>
              <span style="font-weight:700;font-size:1.1rem;color:var(--secondary);">${escapeHtml(offer.company_name)}</span>
              <span style="font-size:0.85rem;color:var(--text-muted);margin-left:0.75rem;">${escapeHtml(offer.offer_code)}</span>
            </div>
            <div>
              ${renderStatusBadge(offer.verification_status)}
            </div>
          </div>
          <div class="card-body">
            ${isFlagged ? `
              <div class="alert-box alert-warning">
                <div>⚠️ <strong>Duplicate / Integrity Notice:</strong> This document matched an existing document checksum in the registry. An authorized HR representative or administrator will manually inspect the letterhead and issuer.</div>
              </div>
            ` : ''}
            <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(200px, 1fr));gap:1rem;margin-bottom:1.25rem;">
              <div>
                <span class="stat-label">Role / Designation</span>
                <div style="font-weight:600;font-size:1rem;">${escapeHtml(offer.job_designation)}</div>
              </div>
              <div>
                <span class="stat-label">Department</span>
                <div style="font-weight:600;font-size:1rem;">${escapeHtml(offer.department || 'General')}</div>
              </div>
              <div>
                <span class="stat-label">Annual CTC</span>
                <div style="font-weight:700;font-size:1.15rem;color:var(--primary);">${formatCurrency(offer.annual_ctc)}</div>
              </div>
              <div>
                <span class="stat-label">Issue Date</span>
                <div style="font-weight:600;">${formatDate(offer.issue_date)}</div>
              </div>
            </div>

            <div style="background:var(--bg-alt);padding:0.75rem 1rem;border-radius:var(--radius-sm);font-size:0.8rem;color:var(--text-muted);display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;">
              <span><strong>SHA-256 Digest:</strong> <code>${offer.fileHash ? offer.fileHash.substring(0, 24) + '...' : 'Recorded'}</code></span>
              <span><strong>Uploaded:</strong> ${formatDateTime(offer.created_at)}</span>
            </div>
          </div>
          <div class="card-footer" style="display:flex;align-items:center;justify-content:space-between;">
            <div>
              ${isVerified ? `
                <button class="btn btn-sm btn-primary" onclick="showQrModal('${offer.id}')">
                  <span>📱 View QR Verification Code</span>
                </button>
              ` : `
                <span style="font-size:0.8rem;color:var(--text-muted);">QR Code unlocks upon official verification</span>
              `}
            </div>
            <div>
              <button class="btn btn-sm btn-outline" onclick="viewOfferDetails('${offer.id}')">Full Report</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  } catch (err) {
    container.innerHTML = `<div class="alert-box alert-danger">Failed to load offers: ${escapeHtml(err.message)}</div>`;
  }
}

/**
 * Show QR Code Verification Modal
 */
async function showQrModal(offerId) {
  try {
    const res = await apiCall(`/offers/${offerId}`);
    const offer = res.data.offer;
    const qrCode = res.data.qrCode;

    const modal = document.getElementById('qr-modal');
    if (!modal) return;

    document.getElementById('modal-offer-code').textContent = offer.offer_code;
    document.getElementById('modal-company-name').textContent = offer.company_name;
    document.getElementById('modal-qr-img').src = qrCode || '';

    const verifyLink = `${window.location.origin}/verification/verify.html?token=${encodeURIComponent(offer.qr_code_token)}`;
    const linkEl = document.getElementById('modal-verify-link');
    if (linkEl) {
      linkEl.href = verifyLink;
      linkEl.textContent = verifyLink;
    }

    modal.classList.add('active');
  } catch (err) {
    showToast('Failed to fetch QR details: ' + err.message, 'danger');
  }
}

/**
 * Load Candidate Compensation Profile
 */
async function loadCandidateCompensation() {
  try {
    const res = await apiCall('/candidates/compensation');
    const comp = res.data.compensation;
    const verifiedOffer = res.data.verifiedOffer;

    const ctcInput = document.getElementById('comp-ctc');
    const fixedInput = document.getElementById('comp-fixed');
    const variableInput = document.getElementById('comp-variable');
    const stocksInput = document.getElementById('comp-stocks');
    const bonusInput = document.getElementById('comp-bonus');
    const statusBadge = document.getElementById('comp-status-badge');

    if (ctcInput) ctcInput.value = comp.current_ctc || 0;
    if (fixedInput) fixedInput.value = comp.fixed_component || 0;
    if (variableInput) variableInput.value = comp.variable_component || 0;
    if (stocksInput) stocksInput.value = comp.stocks_value || 0;
    if (bonusInput) bonusInput.value = comp.joining_bonus || 0;

    if (statusBadge) {
      statusBadge.innerHTML = comp.is_verified
        ? '<span class="badge badge-verified">✓ Verified against Issued Offer</span>'
        : '<span class="badge badge-pending">Self-Reported (Unverified)</span>';
    }

    const verifiedOfferNotice = document.getElementById('verified-offer-notice');
    if (verifiedOfferNotice && verifiedOffer) {
      verifiedOfferNotice.innerHTML = `
        <div class="alert-box alert-success">
          <div>Verified through official offer letter <strong>${escapeHtml(verifiedOffer.offer_code)}</strong> issued by <strong>${escapeHtml(verifiedOffer.company_name)}</strong> on ${formatDate(verifiedOffer.issue_date)}.</div>
        </div>
      `;
    }
  } catch (err) {
    showToast('Failed to load compensation details: ' + err.message, 'danger');
  }
}

/**
 * Save Compensation Profile
 */
async function handleCompensationSubmit(event) {
  event.preventDefault();
  const currentCtc = document.getElementById('comp-ctc').value;
  const fixedComponent = document.getElementById('comp-fixed').value;
  const variableComponent = document.getElementById('comp-variable').value;
  const stocksValue = document.getElementById('comp-stocks').value;
  const joiningBonus = document.getElementById('comp-bonus').value;

  try {
    await apiCall('/candidates/compensation', 'PUT', {
      currentCtc,
      fixedComponent,
      variableComponent,
      stocksValue,
      joiningBonus
    });

    showToast('Compensation profile updated successfully.', 'success');
  } catch (err) {
    showToast('Failed to update compensation: ' + err.message, 'danger');
  }
}

/**
 * Load Consent Requests for Candidate
 */
async function loadConsentRequests() {
  const container = document.getElementById('consent-requests-table-body');
  if (!container) return;

  try {
    const res = await apiCall('/consent/history');
    const requests = res.data.requests;

    if (requests.length === 0) {
      container.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:2rem;color:#64748b;">No compensation access requests found.</td></tr>`;
      return;
    }

    container.innerHTML = requests.map(req => {
      const isPending = req.status === 'pending';
      const isApproved = req.status === 'approved';

      return `
        <tr>
          <td><strong>${escapeHtml(req.request_code)}</strong></td>
          <td>
            <strong>${escapeHtml(req.companyName)}</strong>
            <div style="font-size:0.75rem;color:var(--text-muted);">${escapeHtml(req.hrName)} (${escapeHtml(req.hrEmail)})</div>
          </td>
          <td style="max-width:240px;">
            <div style="font-size:0.85rem;">${escapeHtml(req.purpose || 'Verification check')}</div>
            <div style="font-size:0.75rem;color:var(--primary);margin-top:0.25rem;">Requested: ${(req.fields_requested || []).join(', ')}</div>
          </td>
          <td>${renderStatusBadge(req.status)}</td>
          <td>${formatDate(req.expires_at)}</td>
          <td>
            ${isPending ? `
              <div style="display:flex;gap:0.35rem;">
                <button class="btn btn-sm btn-success" onclick="openApproveModal('${req.id}', '${escapeHtml(req.companyName)}')">Grant</button>
                <button class="btn btn-sm btn-danger" onclick="rejectConsent('${req.id}')">Decline</button>
              </div>
            ` : isApproved ? `
              <button class="btn btn-sm btn-danger" onclick="revokeConsent('${req.id}')">Revoke Access</button>
            ` : `
              <span style="font-size:0.8rem;color:var(--text-muted);">-</span>
            `}
          </td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    container.innerHTML = `<tr><td colspan="6" style="color:var(--danger);text-align:center;">Failed to load consent requests: ${escapeHtml(err.message)}</td></tr>`;
  }
}

function openApproveModal(requestId, companyName) {
  const modal = document.getElementById('approve-consent-modal');
  if (!modal) return;
  document.getElementById('approve-req-id').value = requestId;
  document.getElementById('approve-company-name').textContent = companyName;
  modal.classList.add('active');
}

async function submitConsentApproval() {
  const requestId = document.getElementById('approve-req-id').value;
  const approvedFields = [];

  if (document.getElementById('grant-ctc').checked) approvedFields.push('annual_ctc');
  if (document.getElementById('grant-fixed').checked) approvedFields.push('fixed_component');
  if (document.getElementById('grant-variable').checked) approvedFields.push('variable_component');
  if (document.getElementById('grant-stocks').checked) approvedFields.push('stocks_value');
  if (document.getElementById('grant-bonus').checked) approvedFields.push('joining_bonus');

  try {
    await apiCall('/consent/approve', 'POST', {
      requestId,
      approvedFields,
      expiresInDays: 30
    });

    showToast('Permission granted with field-level access control.', 'success');
    document.getElementById('approve-consent-modal').classList.remove('active');
    loadConsentRequests();
  } catch (err) {
    showToast('Failed to approve consent: ' + err.message, 'danger');
  }
}

async function rejectConsent(requestId) {
  if (!confirm('Are you sure you want to decline this compensation access request?')) return;
  try {
    await apiCall('/consent/reject', 'POST', { requestId });
    showToast('Consent request declined.', 'info');
    loadConsentRequests();
  } catch (err) {
    showToast('Failed to decline consent: ' + err.message, 'danger');
  }
}

async function revokeConsent(requestId) {
  if (!confirm('Are you sure you want to immediately revoke access to your compensation data? The recruiter will no longer be able to view these details.')) return;
  try {
    await apiCall('/consent/revoke', 'POST', { requestId });
    showToast('Compensation access revoked immediately.', 'warning');
    loadConsentRequests();
  } catch (err) {
    showToast('Failed to revoke access: ' + err.message, 'danger');
  }
}

/**
 * Handle Fraud Reporting Form
 */
async function handleFraudReportSubmit(event) {
  event.preventDefault();
  const form = event.target;
  const submitBtn = form.querySelector('button[type="submit"]');

  const formData = new FormData(form);

  try {
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Submitting Complaint...';
    }

    const res = await apiCall('/fraud/report', 'POST', formData, true);
    showToast('Fraud complaint submitted! Platform administrators have been alerted.', 'success');
    form.reset();

    // Reload reports list if present
    loadMyFraudReports();
  } catch (err) {
    showToast('Failed to submit report: ' + err.message, 'danger');
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit Fraud Complaint';
    }
  }
}

async function loadMyFraudReports() {
  const container = document.getElementById('my-fraud-reports-container');
  if (!container) return;

  try {
    const res = await apiCall('/fraud/my-reports');
    const reports = res.data.reports;

    if (reports.length === 0) {
      container.innerHTML = `<div style="text-align:center;padding:2rem;color:var(--text-muted);">You have not filed any fraud reports.</div>`;
      return;
    }

    container.innerHTML = reports.map(r => `
      <div class="card" style="margin-bottom:1rem;">
        <div class="card-header" style="background:#fff;">
          <div>
            <strong>${escapeHtml(r.reported_entity_name)}</strong>
            <span style="font-size:0.8rem;color:var(--text-muted);margin-left:0.5rem;">${escapeHtml(r.complaint_code)}</span>
          </div>
          <div>${renderStatusBadge(r.status)}</div>
        </div>
        <div class="card-body">
          <div style="font-size:0.85rem;color:var(--text-muted);margin-bottom:0.5rem;">Category: <strong>${escapeHtml(r.category)}</strong> • Type: ${escapeHtml(r.reported_entity_type)}</div>
          <p style="font-size:0.9rem;">${escapeHtml(r.description)}</p>
          ${r.final_decision ? `
            <div style="margin-top:0.75rem;padding:0.75rem;background:var(--bg-alt);border-radius:var(--radius-sm);font-size:0.85rem;">
              <strong>Official Decision:</strong> ${escapeHtml(r.final_decision)}
            </div>
          ` : ''}
        </div>
      </div>
    `).join('');
  } catch (err) {
    container.innerHTML = `<div class="alert-box alert-danger">${escapeHtml(err.message)}</div>`;
  }
}
