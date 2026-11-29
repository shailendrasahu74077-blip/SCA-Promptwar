/**
 * Recruitment Offer Verification & Fraud Prevention Platform
 * Super Administrator Portal Logic (admin.js)
 */

async function loadAdminDashboard() {
  try {
    const res = await apiCall('/admin/stats');
    const data = res.data;

    const usersEl = document.getElementById('admin-stat-users');
    const offersEl = document.getElementById('admin-stat-offers');
    const fraudEl = document.getElementById('admin-stat-fraud');
    const blacklistEl = document.getElementById('admin-stat-blacklist');

    if (usersEl) usersEl.textContent = data.stats.totalUsers;
    if (offersEl) offersEl.textContent = data.stats.totalOffers;
    if (fraudEl) fraudEl.textContent = data.stats.totalReports;
    if (blacklistEl) blacklistEl.textContent = data.stats.blacklistCount;

    // Load recent audit logs
    const auditBody = document.getElementById('admin-recent-audit-body');
    if (auditBody) {
      auditBody.innerHTML = data.recentAuditLogs.map(log => `
        <tr>
          <td><span style="font-family:monospace;font-size:0.75rem;">${formatDateTime(log.created_at)}</span></td>
          <td><strong>${escapeHtml(log.action)}</strong></td>
          <td>${escapeHtml(log.user_email || 'System')}</td>
          <td><span class="badge badge-under_review">${escapeHtml(log.entity_type || 'SYSTEM')}</span></td>
          <td><span style="font-family:monospace;font-size:0.75rem;">${escapeHtml(log.ip_address)}</span></td>
        </tr>
      `).join('');
    }

    // Load recent fraud investigations
    const fraudBody = document.getElementById('admin-recent-fraud-body');
    if (fraudBody) {
      fraudBody.innerHTML = data.recentFraudReports.map(rep => `
        <tr>
          <td><strong>${escapeHtml(rep.complaint_code)}</strong></td>
          <td>${escapeHtml(rep.reported_entity_name)}</td>
          <td>${escapeHtml(rep.category)}</td>
          <td>${renderStatusBadge(rep.status)}</td>
          <td>
            <a href="/admin/fraud-reports.html" class="btn btn-sm btn-outline">Review</a>
          </td>
        </tr>
      `).join('');
    }
  } catch (err) {
    showToast('Failed to load admin telemetry: ' + err.message, 'danger');
  }
}

/**
 * Load User Management Table
 */
async function loadUsersManagement() {
  const tableBody = document.getElementById('admin-users-table-body');
  if (!tableBody) return;

  try {
    const res = await apiCall('/admin/users');
    const users = res.data.users;

    tableBody.innerHTML = users.map(u => `
      <tr>
        <td><strong>${escapeHtml(u.displayName)}</strong></td>
        <td>${escapeHtml(u.email)}</td>
        <td><span class="badge badge-verified" style="text-transform:uppercase;">${escapeHtml(u.role)}</span></td>
        <td>${escapeHtml(u.phone || 'N/A')}</td>
        <td>${u.isVerified ? '<span style="color:var(--success);font-weight:600;">✓ Active</span>' : '<span style="color:var(--warning);">Pending</span>'}</td>
        <td>${formatDate(u.createdAt)}</td>
      </tr>
    `).join('');
  } catch (err) {
    tableBody.innerHTML = `<tr><td colspan="6" style="color:var(--danger);text-align:center;">Failed to load users: ${escapeHtml(err.message)}</td></tr>`;
  }
}

/**
 * Load Fraud Reports for Investigation
 */
async function loadAdminFraudReports() {
  const tableBody = document.getElementById('admin-fraud-table-body');
  if (!tableBody) return;

  try {
    const res = await apiCall('/admin/fraud-reports');
    const reports = res.data.reports;

    if (reports.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:2rem;color:#64748b;">No active fraud reports.</td></tr>`;
      return;
    }

    tableBody.innerHTML = reports.map(r => `
      <tr>
        <td><strong>${escapeHtml(r.complaint_code)}</strong></td>
        <td>
          <strong>${escapeHtml(r.reported_entity_name)}</strong>
          <div style="font-size:0.75rem;color:var(--text-muted);">${escapeHtml(r.reported_entity_type)} • ${escapeHtml(r.entity_website || 'No website')}</div>
        </td>
        <td>${escapeHtml(r.category)}</td>
        <td style="max-width:280px;font-size:0.825rem;">${escapeHtml(r.description)}</td>
        <td>${renderStatusBadge(r.status)}</td>
        <td>${formatDate(r.created_at)}</td>
        <td>
          <button class="btn btn-sm btn-primary" onclick="openFraudReviewModal('${r.id}')">Investigate</button>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    tableBody.innerHTML = `<tr><td colspan="7" style="color:var(--danger);text-align:center;">Failed to load fraud reports: ${escapeHtml(err.message)}</td></tr>`;
  }
}

/**
 * Open Fraud Investigation Review Modal
 */
let currentFraudReportsList = [];
async function openFraudReviewModal(reportId) {
  try {
    const res = await apiCall('/admin/fraud-reports');
    currentFraudReportsList = res.data.reports;
    const report = currentFraudReportsList.find(r => r.id === reportId);

    if (!report) return;

    const modal = document.getElementById('fraud-review-modal');
    if (!modal) return;

    document.getElementById('modal-report-id').value = report.id;
    document.getElementById('modal-fraud-code').textContent = report.complaint_code;
    document.getElementById('modal-fraud-entity').textContent = report.reported_entity_name;
    document.getElementById('modal-fraud-category').textContent = report.category;
    document.getElementById('modal-fraud-desc').textContent = report.description;

    const evidenceListEl = document.getElementById('modal-fraud-evidence');
    if (evidenceListEl) {
      if (report.evidence && report.evidence.length > 0) {
        evidenceListEl.innerHTML = report.evidence.map(e => `
          <div style="padding:0.5rem;background:var(--bg-alt);border-radius:var(--radius-sm);margin-bottom:0.35rem;font-size:0.8rem;">
            📎 <strong>${escapeHtml(e.file_name)}</strong>: ${escapeHtml(e.description || '')}
          </div>
        `).join('');
      } else {
        evidenceListEl.innerHTML = '<span style="color:var(--text-muted);font-size:0.8rem;">No attached documents.</span>';
      }
    }

    modal.classList.add('active');
  } catch (err) {
    showToast('Failed to open report: ' + err.message, 'danger');
  }
}

/**
 * Finalize Fraud Complaint Decision
 */
async function submitFraudDecision() {
  const reportId = document.getElementById('modal-report-id').value;
  const status = document.getElementById('decision-status').value;
  const reviewerNotes = document.getElementById('decision-notes').value;
  const finalDecision = document.getElementById('decision-action').value;
  const addToBlacklist = document.getElementById('decision-blacklist-check').checked;

  try {
    await apiCall(`/admin/fraud/${reportId}/decision`, 'POST', {
      status,
      reviewerNotes,
      finalDecision,
      addToBlacklist
    });

    showToast('Fraud investigation finalized and logged.', 'success');
    document.getElementById('fraud-review-modal').classList.remove('active');
    loadAdminFraudReports();
  } catch (err) {
    showToast('Failed to record decision: ' + err.message, 'danger');
  }
}

/**
 * Load Blacklist Intelligence
 */
async function loadBlacklist() {
  const tableBody = document.getElementById('blacklist-table-body');
  if (!tableBody) return;

  try {
    const res = await apiCall('/admin/blacklist');
    const blacklist = res.data.blacklist;

    if (blacklist.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:2rem;color:#64748b;">No blacklisted entities recorded.</td></tr>`;
      return;
    }

    tableBody.innerHTML = blacklist.map(b => `
      <tr>
        <td><strong>${escapeHtml(b.entity_name)}</strong></td>
        <td>${escapeHtml(b.entity_type)}</td>
        <td><code>${escapeHtml(b.domain_or_website || 'N/A')}</code></td>
        <td>${renderStatusBadge(b.status)}</td>
        <td style="max-width:260px;font-size:0.825rem;">${escapeHtml(b.reason)}</td>
        <td>${escapeHtml(b.appeal_status || 'No Appeal Filed')}</td>
        <td>
          <button class="btn btn-sm btn-outline" onclick="openAppealModal('${b.id}', '${escapeHtml(b.entity_name)}')">Dispute</button>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    tableBody.innerHTML = `<tr><td colspan="7" style="color:var(--danger);text-align:center;">Failed to load blacklist: ${escapeHtml(err.message)}</td></tr>`;
  }
}

function openAppealModal(id, name) {
  const modal = document.getElementById('appeal-modal');
  if (!modal) return;
  document.getElementById('appeal-id').value = id;
  document.getElementById('appeal-entity-name').textContent = name;
  modal.classList.add('active');
}

async function submitAppealReview() {
  const id = document.getElementById('appeal-id').value;
  const appealStatus = document.getElementById('appeal-review-status').value;
  const appealNotes = document.getElementById('appeal-review-notes').value;
  const newStatus = document.getElementById('appeal-new-status').value;

  try {
    await apiCall(`/admin/blacklist/${id}/appeal`, 'PUT', {
      appealStatus,
      appealNotes,
      newStatus
    });

    showToast('Appeal decision processed.', 'success');
    document.getElementById('appeal-modal').classList.remove('active');
    loadBlacklist();
  } catch (err) {
    showToast('Failed to update appeal: ' + err.message, 'danger');
  }
}

/**
 * Load System Audit Logs
 */
async function loadAuditLogs() {
  const tableBody = document.getElementById('audit-logs-table-body');
  if (!tableBody) return;

  try {
    const res = await apiCall('/admin/audit-logs');
    const logs = res.data.logs;

    tableBody.innerHTML = logs.map(l => `
      <tr>
        <td><span style="font-family:monospace;font-size:0.75rem;">${formatDateTime(l.created_at)}</span></td>
        <td><strong>${escapeHtml(l.action)}</strong></td>
        <td>${escapeHtml(l.user_email || 'System')}</td>
        <td><span class="badge badge-under_review">${escapeHtml(l.entity_type || 'SYSTEM')}</span></td>
        <td><code>${escapeHtml(l.entity_id || '-')}</code></td>
        <td><span style="font-family:monospace;font-size:0.75rem;">${escapeHtml(l.ip_address)}</span></td>
      </tr>
    `).join('');
  } catch (err) {
    tableBody.innerHTML = `<tr><td colspan="6" style="color:var(--danger);text-align:center;">Failed to load audit logs: ${escapeHtml(err.message)}</td></tr>`;
  }
}
