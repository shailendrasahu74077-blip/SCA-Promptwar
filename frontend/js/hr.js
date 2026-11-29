/**
 * Recruitment Offer Verification & Fraud Prevention Platform
 * HR Portal Logic (hr.js)
 */

async function loadHRDashboard() {
  try {
    const res = await apiCall('/hr/dashboard');
    const data = res.data;

    const pendingEl = document.getElementById('hr-stat-pending');
    const verifiedEl = document.getElementById('hr-stat-verified');
    const flaggedEl = document.getElementById('hr-stat-flagged');
    const consentsEl = document.getElementById('hr-stat-consents');

    if (pendingEl) pendingEl.textContent = data.stats.pendingVerifications;
    if (verifiedEl) verifiedEl.textContent = data.stats.verifiedOffersCount;
    if (flaggedEl) flaggedEl.textContent = data.stats.flaggedOffersCount;
    if (consentsEl) consentsEl.textContent = data.stats.myConsentRequestsCount;

    // Load recent queue
    const queueBody = document.getElementById('hr-recent-queue-body');
    if (queueBody) {
      if (data.recentQueue.length === 0) {
        queueBody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:2rem;color:#64748b;">No pending offers requiring verification.</td></tr>`;
      } else {
        queueBody.innerHTML = data.recentQueue.map(offer => `
          <tr>
            <td><strong>${escapeHtml(offer.offer_code)}</strong></td>
            <td>${escapeHtml(offer.candidate_name)}</td>
            <td>${escapeHtml(offer.company_name)}</td>
            <td>${escapeHtml(offer.job_designation)}</td>
            <td>${renderStatusBadge(offer.verification_status)}</td>
            <td>
              <button class="btn btn-sm btn-primary" onclick="openVerificationModal('${offer.id}')">Verify</button>
            </td>
          </tr>
        `).join('');
      }
    }
  } catch (err) {
    showToast('Failed to load HR dashboard: ' + err.message, 'danger');
  }
}

/**
 * Load full verification queue for verify-offer.html
 */
async function loadVerificationQueue(filterStatus = '') {
  const tableBody = document.getElementById('verification-queue-table-body');
  if (!tableBody) return;

  try {
    tableBody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:2rem;">Loading verification requests...</td></tr>`;
    const endpoint = filterStatus ? `/hr/verification-requests?status=${filterStatus}` : '/hr/verification-requests';
    const res = await apiCall(endpoint);
    const requests = res.data.requests;

    if (requests.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:2.5rem;color:#64748b;">No offers found matching this filter.</td></tr>`;
      return;
    }

    tableBody.innerHTML = requests.map(offer => {
      const isDuplicate = offer.hasDuplicateAlert;

      return `
        <tr>
          <td><strong>${escapeHtml(offer.offer_code)}</strong></td>
          <td>
            <strong>${escapeHtml(offer.candidate_name)}</strong>
            <div style="font-size:0.75rem;color:var(--text-muted);">${formatDate(offer.issue_date)}</div>
          </td>
          <td>${escapeHtml(offer.company_name)}</td>
          <td>${escapeHtml(offer.job_designation)}</td>
          <td><strong>${formatCurrency(offer.annual_ctc)}</strong></td>
          <td>
            ${renderStatusBadge(offer.verification_status)}
            ${isDuplicate ? `<span class="badge badge-flagged" style="margin-left:0.25rem;">⚠️ Duplicate Alert</span>` : ''}
          </td>
          <td>
            <div style="display:flex;gap:0.35rem;">
              <button class="btn btn-sm btn-primary" onclick="openVerificationModal('${offer.id}')">Inspect</button>
              ${offer.candidate_id ? `
                <button class="btn btn-sm btn-outline" title="Request Salary Access" onclick="openConsentRequestModal('${offer.candidate_id}', '${escapeHtml(offer.candidate_name)}')">🔐 CTC</button>
              ` : ''}
            </div>
          </td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    tableBody.innerHTML = `<tr><td colspan="7" style="color:var(--danger);text-align:center;">Failed to load queue: ${escapeHtml(err.message)}</td></tr>`;
  }
}

/**
 * Open Offer Verification Modal
 */
async function openVerificationModal(offerId) {
  try {
    const res = await apiCall(`/offers/${offerId}`);
    const offer = res.data.offer;
    const duplicate = res.data.duplicateAnalysis;

    const modal = document.getElementById('verify-modal');
    if (!modal) return;

    document.getElementById('verify-offer-id').value = offer.id;
    document.getElementById('modal-verify-offercode').textContent = offer.offer_code;
    document.getElementById('modal-verify-candidate').textContent = offer.candidate_name;
    document.getElementById('modal-verify-company').textContent = offer.company_name;
    document.getElementById('modal-verify-designation').textContent = offer.job_designation;
    document.getElementById('modal-verify-ctc').textContent = formatCurrency(offer.annual_ctc);
    document.getElementById('modal-verify-hash').textContent = offer.file_hash || 'SHA-256 Digest';

    // Duplicate alert banner inside modal
    const alertBox = document.getElementById('modal-duplicate-alert');
    if (alertBox) {
      if (duplicate && duplicate.flagged) {
        alertBox.style.display = 'block';
        alertBox.innerHTML = `⚠️ <strong>Duplicate Warning:</strong> This offer matches ${duplicate.matchCount} prior document record(s) in the platform cryptographic ledger. Examine original issuer credentials closely.`;
      } else {
        alertBox.style.display = 'none';
      }
    }

    modal.classList.add('active');
  } catch (err) {
    showToast('Failed to load offer verification: ' + err.message, 'danger');
  }
}

/**
 * Submit Verification Decision
 */
async function submitVerificationDecision() {
  const offerId = document.getElementById('verify-offer-id').value;
  const status = document.getElementById('verify-decision-status').value;
  const notes = document.getElementById('verify-decision-notes').value;
  const isIssuerConfirmed = document.getElementById('verify-issuer-confirmed').checked;
  const digitalSignatureValid = document.getElementById('verify-signature-valid').checked;
  const tamperingDetected = document.getElementById('verify-tampering-detected').checked;

  try {
    await apiCall(`/offers/${offerId}/verify`, 'POST', {
      status,
      notes,
      isIssuerConfirmed,
      digitalSignatureValid,
      tamperingDetected
    });

    showToast(`Verification decision recorded: ${status.toUpperCase()}`, 'success');
    document.getElementById('verify-modal').classList.remove('active');

    // Refresh views
    if (typeof loadVerificationQueue === 'function') loadVerificationQueue();
    if (typeof loadHRDashboard === 'function') loadHRDashboard();
  } catch (err) {
    showToast('Failed to record verification: ' + err.message, 'danger');
  }
}

/**
 * Open Consent Access Request Modal
 */
function openConsentRequestModal(candidateId, candidateName) {
  const modal = document.getElementById('request-consent-modal');
  if (!modal) return;
  document.getElementById('consent-candidate-id').value = candidateId;
  document.getElementById('consent-candidate-name').textContent = candidateName;
  modal.classList.add('active');
}

/**
 * Submit Compensation Access Request
 */
async function submitCompensationRequest() {
  const candidateId = document.getElementById('consent-candidate-id').value;
  const purpose = document.getElementById('consent-purpose').value;

  const fields = [];
  if (document.getElementById('req-field-ctc').checked) fields.push('annual_ctc');
  if (document.getElementById('req-field-fixed').checked) fields.push('fixed_component');
  if (document.getElementById('req-field-variable').checked) fields.push('variable_component');
  if (document.getElementById('req-field-stocks').checked) fields.push('stocks_value');
  if (document.getElementById('req-field-bonus').checked) fields.push('joining_bonus');

  if (fields.length === 0) {
    showToast('Please select at least one compensation field to request.', 'warning');
    return;
  }

  try {
    await apiCall('/consent/request', 'POST', {
      candidateId,
      fields,
      purpose
    });

    showToast('Compensation access request sent to candidate.', 'success');
    document.getElementById('request-consent-modal').classList.remove('active');
  } catch (err) {
    showToast('Failed to request compensation access: ' + err.message, 'danger');
  }
}
