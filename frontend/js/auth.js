/**
 * Recruitment Offer Verification & Fraud Prevention Platform
 * Authentication & Session Management (auth.js)
 */

function getToken() {
  return localStorage.getItem('token');
}

function getUser() {
  const raw = localStorage.getItem('user');
  try {
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function setAuth(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}

function clearAuth() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = '/login.html';
}

function getDashboardRouteForRole(role) {
  switch (role) {
    case 'candidate': return '/candidate/dashboard.html';
    case 'hr': return '/hr/dashboard.html';
    case 'company': return '/company/dashboard.html';
    case 'admin': return '/admin/dashboard.html';
    default: return '/';
  }
}

/**
 * Guard page access by required role
 */
function requireAuth(allowedRoles = []) {
  const token = getToken();
  const user = getUser();

  if (!token || !user) {
    clearAuth();
    return false;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    showToast(`Access restricted to ${allowedRoles.join(' / ')}. Redirecting...`, 'danger');
    setTimeout(() => {
      window.location.href = getDashboardRouteForRole(user.role);
    }, 1200);
    return false;
  }

  // Populate UI user information in sidebar if elements exist
  const userNameEl = document.querySelector('.user-meta-name');
  const userEmailEl = document.querySelector('.user-meta-email');
  const userAvatarEl = document.querySelector('.user-avatar');

  if (userNameEl && user) {
    const displayName = user.profile?.full_name || user.profile?.name || user.email.split('@')[0];
    userNameEl.textContent = displayName;
    if (userAvatarEl) {
      userAvatarEl.textContent = displayName[0].toUpperCase();
    }
  }
  if (userEmailEl && user) {
    userEmailEl.textContent = user.email;
  }

  return true;
}

/**
 * 1-Click Demo Credentials Autofill
 */
function fillDemoCredentials(role) {
  const emailInput = document.getElementById('login-email');
  const passwordInput = document.getElementById('login-password');

  if (!emailInput || !passwordInput) return;

  switch (role) {
    case 'candidate':
      emailInput.value = 'rahul.sharma@example.com';
      passwordInput.value = 'Candidate@123';
      break;
    case 'hr':
      emailInput.value = 'hr@infosys-demo.com';
      passwordInput.value = 'HRpass@123';
      break;
    case 'company':
      emailInput.value = 'admin@techcorp.com';
      passwordInput.value = 'Company@123';
      break;
    case 'admin':
      emailInput.value = 'admin@recruitment-trust.org';
      passwordInput.value = 'Admin@123';
      break;
  }

  showToast(`Autofilled demo credentials for ${role.toUpperCase()}`, 'info');
}

/**
 * Handle Login Form Submit
 */
async function handleLoginSubmit(event) {
  event.preventDefault();
  const submitBtn = event.target.querySelector('button[type="submit"]');
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  if (!email || !password) {
    showToast('Please enter both email and password.', 'warning');
    return;
  }

  try {
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = 'Signing in...';
    }

    const res = await apiCall('/auth/login', 'POST', { email, password });
    setAuth(res.data.token, res.data.user);
    showToast('Login successful! Redirecting to dashboard...', 'success');

    setTimeout(() => {
      window.location.href = getDashboardRouteForRole(res.data.user.role);
    }, 800);
  } catch (err) {
    showToast(err.message || 'Login failed. Please check your credentials.', 'danger');
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'Sign In';
    }
  }
}

/**
 * Handle Registration Form Submit
 */
async function handleRegisterSubmit(event) {
  event.preventDefault();
  const submitBtn = event.target.querySelector('button[type="submit"]');

  const fullName = document.getElementById('reg-fullname').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value;
  const role = document.getElementById('reg-role').value;
  const phone = document.getElementById('reg-phone')?.value.trim();
  const companyName = document.getElementById('reg-company')?.value.trim();
  const designation = document.getElementById('reg-designation')?.value.trim();

  if (!fullName || !email || !password || !role) {
    showToast('Please fill in all required fields.', 'warning');
    return;
  }

  try {
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = 'Creating Account...';
    }

    const res = await apiCall('/auth/register', 'POST', {
      fullName,
      email,
      password,
      role,
      phone,
      companyName,
      designation
    });

    setAuth(res.data.token, res.data.user);
    showToast('Registration successful! Redirecting to dashboard...', 'success');

    setTimeout(() => {
      window.location.href = getDashboardRouteForRole(res.data.user.role);
    }, 1000);
  } catch (err) {
    showToast(err.message || 'Registration failed.', 'danger');
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'Create Account';
    }
  }
}
