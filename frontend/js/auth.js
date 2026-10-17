/**
 * StyleCut by Scissors - Authentication Script
 * Handles Registration, Login, Form Validation, and Session Management
 */

document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');

  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }

  if (registerForm) {
    registerForm.addEventListener('submit', handleRegister);
  }
});

async function handleLogin(e) {
  e.preventDefault();
  const emailInput = document.getElementById('loginEmail');
  const passwordInput = document.getElementById('loginPassword');
  const submitBtn = document.getElementById('loginSubmitBtn');

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  if (!email || !password) {
    showToast('Please enter both email and password.');
    return;
  }

  const btnSpan = submitBtn.querySelector('span');
  submitBtn.disabled = true;
  if (btnSpan) {
    btnSpan.textContent = 'Authenticating...';
  } else {
    submitBtn.innerText = 'Authenticating...';
  }

  try {
    const res = await API.post('/auth/login', { email, password });
    API.setToken(res.token);
    API.setCurrentUser({
      id: res.id,
      fullName: res.fullName,
      email: res.email,
      phone: res.phone,
      role: res.role,
      roles: res.roles || [res.role]
    });

    showToast('Login successful!');
    
    // Redirect based on role or previous intent
    setTimeout(() => {
      if (res.role === 'ROLE_ADMIN' || (res.roles && res.roles.includes('ROLE_ADMIN'))) {
        window.location.href = 'admin.html';
      } else {
        const redirect = new URLSearchParams(window.location.search).get('redirect') || 'my-bookings.html';
        window.location.href = redirect;
      }
    }, 500);

  } catch (err) {
    showToast(err.message || 'Login failed. Please check your credentials.');
    submitBtn.disabled = false;
    if (btnSpan) {
      btnSpan.textContent = 'Continue';
    } else {
      submitBtn.innerText = 'Log In';
    }
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const fullName = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const phone = document.getElementById('regPhone').value.trim();
  const password = document.getElementById('regPassword').value;
  const confirmPassword = document.getElementById('regConfirmPassword').value;
  const submitBtn = document.getElementById('registerSubmitBtn');

  if (!fullName || !email || !phone || !password) {
    showToast('All fields are required.');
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
  submitBtn.disabled = true;
  if (regBtnSpan) {
    regBtnSpan.textContent = 'Creating Account...';
  } else {
    submitBtn.innerText = 'Creating Account...';
  }

  try {
    const res = await API.post('/auth/register', {
      fullName,
      email,
      phone,
      password
    });

    showToast('Registration successful! Please log in.');
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 1000);

  } catch (err) {
    showToast(err.message || 'Registration failed. Email or phone may already exist.');
    submitBtn.disabled = false;
    if (regBtnSpan) {
      regBtnSpan.textContent = 'Create Account';
    } else {
      submitBtn.innerText = 'Create Account';
    }
  }
}
