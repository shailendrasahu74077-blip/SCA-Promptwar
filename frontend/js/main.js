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

/**
 * Accessible Screen Reader Live Announcements (WCAG 2.1 AA)
 */
function announceToScreenReader(message, assertive = false) {
  let announcer = document.getElementById('sr-announcer');
  if (!announcer) {
    announcer = document.createElement('div');
    announcer.id = 'sr-announcer';
    announcer.className = 'sr-only';
    announcer.style.cssText = 'position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;';
    document.body.appendChild(announcer);
  }
  announcer.setAttribute('aria-live', assertive ? 'assertive' : 'polite');
  announcer.textContent = '';
  setTimeout(() => {
    announcer.textContent = message;
  }, 50);
}

// Mobile sidebar toggle handler & Accessibility Keyboard Traps (WCAG 2.1 AA)
document.addEventListener('DOMContentLoaded', () => {
  const menuBtn = document.querySelector('.mobile-menu-btn');
  const sidebar = document.querySelector('.sidebar');
  if (menuBtn && sidebar) {
    menuBtn.addEventListener('click', () => {
      const isOpen = sidebar.classList.toggle('mobile-open');
      menuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
  }

  // Accessibility: Highlight current page with aria-current="page"
  const currentPath = window.location.pathname;
  document.querySelectorAll('.sidebar-nav a, nav a').forEach(link => {
    const href = link.getAttribute('href');
    if (href && currentPath.endsWith(href)) {
      link.setAttribute('aria-current', 'page');
    }
  });

  // Track trigger element when opening modals
  let lastActiveElement = null;

  // Accessibility: Modal Keyboard Focus Trapping
  document.addEventListener('keydown', (e) => {
    const activeModal = document.querySelector('.modal-backdrop.active');
    if (!activeModal) return;

    if (e.key === 'Escape') {
      activeModal.classList.remove('active');
      if (lastActiveElement && typeof lastActiveElement.focus === 'function') {
        lastActiveElement.focus();
      }
      return;
    }

    if (e.key === 'Tab') {
      const focusableSelectors = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
      const focusables = Array.from(activeModal.querySelectorAll(focusableSelectors))
        .filter(el => !el.disabled && el.offsetParent !== null);

      if (focusables.length === 0) return;

      const firstElement = focusables[0];
      const lastElement = focusables[focusables.length - 1];

      if (e.shiftKey) {
        // Shift + Tab: backwards
        if (document.activeElement === firstElement) {
          e.preventDefault();
          lastElement.focus();
        }
      } else {
        // Tab: forwards
        if (document.activeElement === lastElement) {
          e.preventDefault();
          firstElement.focus();
        }
      }
    }
  });

  // Accessibility: Close modal on backdrop click outside dialog
  document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        backdrop.classList.remove('active');
        if (lastActiveElement && typeof lastActiveElement.focus === 'function') {
          lastActiveElement.focus();
        }
      }
    });
  });
});
