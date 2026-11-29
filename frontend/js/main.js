/**
 * Recruitment Offer Verification & Fraud Prevention Platform
 * Global Frontend Helpers & API Client (main.js)
 */

const API_BASE = '/api';

/**
 * Global Toast Notifications with Screen Reader Support
 */
function showToast(message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.setAttribute('role', 'status');
    container.setAttribute('aria-live', 'polite');
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', 'alert');
  toast.innerHTML = `
    <span>${escapeHtml(message)}</span>
    <button aria-label="Close notification" style="margin-left:auto;background:none;border:none;color:#fff;cursor:pointer;font-size:1.1rem;padding:0.25rem;" onclick="this.parentElement.remove()">&times;</button>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 4500);
}

/**
 * Unified API Request wrapper
 */
async function apiCall(endpoint, method = 'GET', body = null, isFormData = false) {
  const token = localStorage.getItem('token');
  const headers = {};

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    method,
    headers,
  };

  if (body) {
    if (isFormData) {
      config.body = body; // Let browser set multipart boundary
    } else {
      headers['Content-Type'] = 'application/json';
      config.body = JSON.stringify(body);
    }
  }

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, config);
    const data = await res.json();

    if (!res.ok) {
      if (res.status === 401 && !window.location.pathname.includes('login.html') && !window.location.pathname.includes('index.html')) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login.html';
      }
      throw new Error(data.message || 'API request failed');
    }

    return data;
  } catch (err) {
    console.error(`[API Error ${endpoint}]:`, err.message);
    throw err;
  }
}

/**
 * Format Currency (INR Default)
 */
function formatCurrency(amount, currency = 'INR') {
  if (amount === undefined || amount === null) return '₹0';
  const num = Number(amount);
  if (isNaN(num)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currency,
    maximumFractionDigits: 0
  }).format(num);
}

/**
 * Format Date to readable string
 */
function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch (e) {
    return dateStr;
  }
}

/**
 * Format DateTime to readable string
 */
function formatDateTime(dateStr) {
  if (!dateStr) return 'N/A';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (e) {
    return dateStr;
  }
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Status Badge HTML Generator
 */
function renderStatusBadge(status) {
  const normalized = (status || 'pending').toLowerCase();
  let label = normalized.replace(/_/g, ' ');
  let badgeClass = `badge-${normalized}`;

  if (normalized === 'verified') badgeClass = 'badge-verified';
  else if (normalized === 'pending') badgeClass = 'badge-pending';
  else if (normalized === 'under_review') badgeClass = 'badge-under_review';
  else if (normalized === 'rejected') badgeClass = 'badge-rejected';
  else if (normalized === 'requires_manual_verification' || normalized === 'flagged') badgeClass = 'badge-flagged';
  else if (normalized === 'substantiated') badgeClass = 'badge-substantiated';

  return `<span class="badge ${badgeClass}">${escapeHtml(label)}</span>`;
}

// Mobile sidebar toggle handler & Accessibility Keyboard Traps
document.addEventListener('DOMContentLoaded', () => {
  const menuBtn = document.querySelector('.mobile-menu-btn');
  const sidebar = document.querySelector('.sidebar');
  if (menuBtn && sidebar) {
    menuBtn.addEventListener('click', () => {
      sidebar.classList.toggle('mobile-open');
    });
  }

  // Accessibility: Close modals on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const activeModals = document.querySelectorAll('.modal-backdrop.active');
      activeModals.forEach(m => m.classList.remove('active'));
    }
  });

  // Accessibility: Close modal on backdrop click outside dialog
  document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        backdrop.classList.remove('active');
      }
    });
  });
});
