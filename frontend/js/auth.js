/**
 * StyleCut by Scissors - Authentication Script
 * Handles Registration, Login, Form Validation, and Session Management
 */

const LOCAL_USERS_STORAGE_KEY = 'stylecut_local_users';

function getLocalRegisteredUsers() {
  try {
    const raw = localStorage.getItem(LOCAL_USERS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function saveLocalRegisteredUsers(users) {
  localStorage.setItem(LOCAL_USERS_STORAGE_KEY, JSON.stringify(users));
}

function normalizePhoneDigits(phone) {
  return String(phone || '').replace(/[^0-9]/g, '');
}

function localPhonesMatch(provided, registered) {
  const p = normalizePhoneDigits(provided);
  const r = normalizePhoneDigits(registered);
  if (!p || !r) return false;
  if (p === r) return true;
  if (p.length >= 10 && r.length >= 10) {
    return p.slice(-10) === r.slice(-10);
  }
  return false;
}

document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const forgotSendOtpForm = document.getElementById('forgotSendOtpForm');
  const forgotVerifyOtpForm = document.getElementById('forgotVerifyOtpForm');
  const forgotResetPasswordForm = document.getElementById('forgotResetPasswordForm');

  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }

  if (registerForm) {
    registerForm.addEventListener('submit', handleRegister);
  }

  if (forgotSendOtpForm) {
    forgotSendOtpForm.addEventListener('submit', handleSendForgotOtp);
  }

  if (forgotVerifyOtpForm) {
    forgotVerifyOtpForm.addEventListener('submit', handleVerifyForgotOtp);
  }

  if (forgotResetPasswordForm) {
    forgotResetPasswordForm.addEventListener('submit', handleForgotResetPassword);
  }
});

async function handleLogin(e) {
  e.preventDefault();
  const emailInput = document.getElementById('loginEmail');
  const passwordInput = document.getElementById('loginPassword');
  const submitBtn = document.getElementById('loginSubmitBtn');

  const rawEmail = emailInput.value.trim();
  const email = rawEmail.toLowerCase();
  const password = passwordInput.value;

  if (!email || !password) {
    showToast('Please enter both email and password.');
    return;
  }

  const isExactAdminEmail = email === 'admin123@gmail.com';
  if (isExactAdminEmail && password !== 'admin123') {
    showToast('Invalid admin email or password.');
    return;
  }

  const btnSpan = submitBtn.querySelector('span');
  const resetSubmitBtn = () => {
    submitBtn.disabled = false;
    if (btnSpan) btnSpan.textContent = 'Continue';
    else submitBtn.innerText = 'Log In';
  };

  submitBtn.disabled = true;
  if (btnSpan) {
    btnSpan.textContent = 'Authenticating...';
  } else {
    submitBtn.innerText = 'Authenticating...';
  }

  const completeLoginRedirect = (userObj, token) => {
    API.setToken(token);
    API.setCurrentUser(userObj);
    showToast('Login successful!');

    setTimeout(() => {
      if (API.isAuthorizedAdmin()) {
        window.location.href = 'admin.html';
      } else {
        const requestedRedirect = new URLSearchParams(window.location.search).get('redirect');
        const safeRedirect = (requestedRedirect && !requestedRedirect.toLowerCase().includes('admin'))
          ? requestedRedirect
          : 'my-bookings.html';
        window.location.href = safeRedirect;
      }
    }, 450);
  };

  try {
    const res = await API.post('/auth/login', { email, password });
    const allowAdmin = isExactAdminEmail && password === 'admin123' &&
      (res.role === 'ROLE_ADMIN' || (res.roles && res.roles.includes('ROLE_ADMIN')));

    const userObj = {
      id: res.id,
      fullName: res.fullName,
      email: res.email || email,
      phone: res.phone,
      role: allowAdmin ? 'ROLE_ADMIN' : 'ROLE_CUSTOMER',
      roles: allowAdmin ? ['ROLE_ADMIN'] : ['ROLE_CUSTOMER']
    };
    completeLoginRedirect(userObj, res.token);
  } catch (err) {
    // If the backend responded with an HTTP error (e.g. 401/400), never bypass with offline fallback
    if (typeof err.status === 'number') {
      showToast(err.message || 'Invalid email or password.');
      resetSubmitBtn();
      return;
    }

    // Pure offline / static hosting fallback (backend unreachable): strictly match credentials
    if (isExactAdminEmail && password === 'admin123') {
      completeLoginRedirect({
        id: 1,
        fullName: 'Scissors Administrator',
        email: 'admin123@gmail.com',
        phone: '+919876543999',
        role: 'ROLE_ADMIN',
        roles: ['ROLE_ADMIN']
      }, 'local-admin-token-' + Date.now());
      return;
    }

    const registeredUsers = getLocalRegisteredUsers();
    const matchedUser = registeredUsers.find(
      u => u.email === email && u.password === password
    );
    if (matchedUser) {
      completeLoginRedirect({
        id: matchedUser.id || Date.now(),
        fullName: matchedUser.fullName,
        email: matchedUser.email,
        phone: matchedUser.phone,
        role: 'ROLE_CUSTOMER',
        roles: ['ROLE_CUSTOMER']
      }, 'local-customer-token-' + Date.now());
      return;
    }

    showToast('Invalid email or password. Please register first or check your credentials.');
    resetSubmitBtn();
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const fullName = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const normalizedEmail = email.toLowerCase();
  const phone = document.getElementById('regPhone').value.trim();
  const password = document.getElementById('regPassword').value;
  const confirmPassword = document.getElementById('regConfirmPassword').value;
  const submitBtn = document.getElementById('registerSubmitBtn');

  if (!fullName || !email || !phone || !password) {
    showToast('All fields are required.');
    return;
  }

  if (normalizedEmail === 'admin123@gmail.com') {
    showToast('This email is reserved for Admin login. Please use Sign In.');
    return;
  }

  if (password !== confirmPassword) {
    showToast('Passwords do not match.');
    return;
  }

  if (password.length < 6) {
    showToast('Password must be at least 6 characters long.');
    return;
  }

  const regBtnSpan = submitBtn.querySelector('span');
  const resetRegBtn = () => {
    submitBtn.disabled = false;
    if (regBtnSpan) regBtnSpan.textContent = 'Create Account';
    else submitBtn.innerText = 'Create Account';
  };

  submitBtn.disabled = true;
  if (regBtnSpan) {
    regBtnSpan.textContent = 'Creating Account...';
  } else {
    submitBtn.innerText = 'Creating Account...';
  }

  try {
    await API.post('/auth/register', {
      fullName,
      email: normalizedEmail,
      phone,
      password
    });

    showToast('Registration successful! Please log in.');
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 1000);

  } catch (err) {
    // If backend rejected (e.g. duplicate email/phone or validation error), show error and stop
    if (typeof err.status === 'number') {
      showToast(err.message || 'Registration failed. Email or phone may already exist.');
      resetRegBtn();
      return;
    }

    // Pure offline / static hosting fallback (backend unreachable)
    const users = getLocalRegisteredUsers();
    if (users.some(u => u.email === normalizedEmail)) {
      showToast('Email is already registered.');
      resetRegBtn();
      return;
    }
    if (users.some(u => u.phone === phone)) {
      showToast('Phone number is already registered.');
      resetRegBtn();
      return;
    }
    users.push({
      id: Date.now(),
      fullName,
      email: normalizedEmail,
      phone,
      password,
      role: 'ROLE_CUSTOMER'
    });
    saveLocalRegisteredUsers(users);

    showToast('Registration successful! Please log in.');
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 1000);
  }
}

const forgotOtpState = {
  email: '',
  otp: '',
  verified: false,
  localOtp: null,
  localExpiresAt: 0
};

function resetForgotOtpFlowState() {
  forgotOtpState.email = '';
  forgotOtpState.otp = '';
  forgotOtpState.verified = false;
  forgotOtpState.localOtp = null;
  forgotOtpState.localExpiresAt = 0;
}

function showForgotInline(msg, type = 'error') {
  const inlineMsgEl = document.getElementById('forgotInlineMsg');
  if (inlineMsgEl) {
    inlineMsgEl.className = `forgot-inline-msg ${type}`;
    inlineMsgEl.textContent = msg;
  }
  if (typeof showToast === 'function') showToast(msg);
}

async function resendForgotOtp() {
  const emailEl = document.getElementById('forgotEmail');
  if (!emailEl || !emailEl.value.trim()) {
    if (typeof setForgotStep === 'function') setForgotStep(1);
    return;
  }
  await handleSendForgotOtp(new Event('submit'));
}

async function handleSendForgotOtp(e) {
  if (e && e.preventDefault) e.preventDefault();
  const emailEl = document.getElementById('forgotEmail');
  const sendBtn = document.getElementById('forgotSendOtpBtn');
  const demoBox = document.getElementById('forgotDemoOtpBox');
  const otpInputEl = document.getElementById('forgotOtpInput');

  const email = (emailEl ? emailEl.value : '').trim().toLowerCase();
  if (!email || !email.includes('@')) {
    showForgotInline('Please enter a valid registered email address.');
    return;
  }

  if (email === 'admin123@gmail.com') {
    showForgotInline('Admin credentials are fixed and cannot be reset from the customer portal.');
    return;
  }

  const btnSpan = sendBtn ? sendBtn.querySelector('span') : null;
  if (sendBtn) sendBtn.disabled = true;
  if (btnSpan) btnSpan.textContent = 'Sending OTP...';

  const resetBtn = () => {
    if (sendBtn) sendBtn.disabled = false;
    if (btnSpan) btnSpan.textContent = 'Send OTP to Mail';
  };

  const onOtpSent = (msg, simulatedDemoOtp = null) => {
    forgotOtpState.email = email;
    forgotOtpState.otp = '';
    forgotOtpState.verified = false;

    if (demoBox) {
      if (simulatedDemoOtp) {
        demoBox.style.display = 'block';
        demoBox.innerHTML = `Simulated Mail Inbox (<strong>${email}</strong>)<br>Your 6-digit OTP is: <strong>${simulatedDemoOtp}</strong>`;
      } else {
        demoBox.style.display = 'none';
        demoBox.innerHTML = '';
      }
    }
    if (otpInputEl) otpInputEl.value = '';
    if (typeof setForgotStep === 'function') setForgotStep(2);
    showForgotInline(msg, 'success');
    resetBtn();
    if (otpInputEl) setTimeout(() => otpInputEl.focus(), 60);
  };

  try {
    const res = await API.post('/auth/forgot-password/send-otp', { email });
    onOtpSent(
      (res && res.message) || `OTP sent to ${email}.`,
      (res && res.simulated && res.demoOtp) ? res.demoOtp : null
    );
  } catch (err) {
    if (typeof err.status === 'number') {
      showForgotInline(err.message || 'Could not send OTP to this email.');
      resetBtn();
      return;
    }

    // Pure offline / static hosting fallback
    const users = getLocalRegisteredUsers();
    if (!users.some(u => u.email === email)) {
      showForgotInline('No registered account found with this email.');
      resetBtn();
      return;
    }
    const generatedOtp = String(Math.floor(100000 + Math.random() * 900000));
    forgotOtpState.localOtp = generatedOtp;
    forgotOtpState.localExpiresAt = Date.now() + 10 * 60 * 1000;
    onOtpSent('OTP generated for your email (offline simulated inbox).', generatedOtp);
  }
}

async function handleVerifyForgotOtp(e) {
  e.preventDefault();
  const otpInputEl = document.getElementById('forgotOtpInput');
  const verifyBtn = document.getElementById('forgotVerifyOtpBtn');
  const newPassEl = document.getElementById('forgotNewPassword');

  const email = forgotOtpState.email || (document.getElementById('forgotEmail')?.value || '').trim().toLowerCase();
  const otp = (otpInputEl ? otpInputEl.value : '').trim();

  if (!/^\d{6}$/.test(otp)) {
    showForgotInline('Please enter the 6-digit numeric OTP sent to your email.');
    return;
  }

  const btnSpan = verifyBtn ? verifyBtn.querySelector('span') : null;
  if (verifyBtn) verifyBtn.disabled = true;
  if (btnSpan) btnSpan.textContent = 'Verifying...';

  const resetBtn = () => {
    if (verifyBtn) verifyBtn.disabled = false;
    if (btnSpan) btnSpan.textContent = 'Verify OTP';
  };

  const onOtpVerified = (msg) => {
    forgotOtpState.otp = otp;
    forgotOtpState.verified = true;
    if (typeof setForgotStep === 'function') setForgotStep(3);
    showForgotInline(msg, 'success');
    resetBtn();
    if (newPassEl) setTimeout(() => newPassEl.focus(), 60);
  };

  try {
    const res = await API.post('/auth/forgot-password/verify-otp', { email, otp });
    onOtpVerified((res && res.message) || 'OTP verified! You may now change your password.');
  } catch (err) {
    if (typeof err.status === 'number') {
      showForgotInline(err.message || 'Invalid or expired OTP.');
      resetBtn();
      return;
    }

    // Pure offline / static hosting fallback
    if (!forgotOtpState.localOtp || Date.now() > forgotOtpState.localExpiresAt) {
      showForgotInline('OTP has expired. Please click Resend OTP.');
      resetBtn();
      return;
    }
    if (otp !== forgotOtpState.localOtp) {
      showForgotInline('Invalid OTP code. Please check your mail and try again.');
      resetBtn();
      return;
    }
    onOtpVerified('OTP verified! You may now change your password.');
  }
}

async function handleForgotResetPassword(e) {
  e.preventDefault();
  const newPassEl = document.getElementById('forgotNewPassword');
  const confirmEl = document.getElementById('forgotConfirmPassword');
  const submitBtn = document.getElementById('forgotSubmitBtn');

  const email = forgotOtpState.email;
  const otp = forgotOtpState.otp;
  const newPassword = newPassEl ? newPassEl.value : '';
  const confirmPassword = confirmEl ? confirmEl.value : '';

  if (!email || !otp || !forgotOtpState.verified) {
    showForgotInline('Please verify your email OTP first.');
    if (typeof setForgotStep === 'function') setForgotStep(1);
    return;
  }

  if (newPassword.length < 6) {
    showForgotInline('New password must be at least 6 characters long.');
    return;
  }

  if (newPassword !== confirmPassword) {
    showForgotInline('New passwords do not match.');
    return;
  }

  const btnSpan = submitBtn ? submitBtn.querySelector('span') : null;
  if (submitBtn) submitBtn.disabled = true;
  if (btnSpan) btnSpan.textContent = 'Updating...';

  const resetBtn = () => {
    if (submitBtn) submitBtn.disabled = false;
    if (btnSpan) btnSpan.textContent = 'Change Password';
  };

  const onResetSuccess = (msg) => {
    showForgotInline(msg, 'success');
    const loginEmailEl = document.getElementById('loginEmail');
    const loginPassEl = document.getElementById('loginPassword');
    if (loginEmailEl) loginEmailEl.value = email;
    if (loginPassEl) loginPassEl.value = '';
    resetForgotOtpFlowState();
    setTimeout(() => {
      if (typeof closeForgotModal === 'function') closeForgotModal();
      resetBtn();
      if (loginPassEl) loginPassEl.focus();
    }, 700);
  };

  try {
    const res = await API.post('/auth/forgot-password/reset', { email, otp, newPassword });
    onResetSuccess((res && res.message) || 'Password changed successfully. Please sign in with your new password.');
  } catch (err) {
    if (typeof err.status === 'number') {
      showForgotInline(err.message || 'Could not update password. Please verify OTP again.');
      resetBtn();
      return;
    }

    // Pure offline / static hosting fallback
    const users = getLocalRegisteredUsers();
    const userIdx = users.findIndex(u => u.email === email);
    if (userIdx === -1) {
      showForgotInline('No registered account found with this email.');
      resetBtn();
      return;
    }
    users[userIdx].password = newPassword;
    saveLocalRegisteredUsers(users);
    onResetSuccess('Password changed successfully. Please sign in with your new password.');
  }
}
