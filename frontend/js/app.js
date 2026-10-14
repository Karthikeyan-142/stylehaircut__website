/**
 * StyleCut by Scissors - Shared Application Utilities & UI Logic
 */

document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  renderAuthState();
  initStickyHeader();
});

function initNavbar() {
  const hamburger = document.querySelector('.hamburger');
  const mobileMenu = document.querySelector('.mobile-menu');

  if (hamburger && mobileMenu) {
    hamburger.addEventListener('click', () => {
      mobileMenu.classList.toggle('open');
      const isOpen = mobileMenu.classList.contains('open');
      hamburger.setAttribute('aria-expanded', isOpen);
    });

    // Close on outside click
    document.addEventListener('click', (e) => {
      if (!hamburger.contains(e.target) && !mobileMenu.contains(e.target) && mobileMenu.classList.contains('open')) {
        mobileMenu.classList.remove('open');
      }
    });
  }
}

function initStickyHeader() {
  const header = document.querySelector('.header');
  if (header) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 20) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }
    });
  }
}

function renderAuthState() {
  const user = API.getCurrentUser();
  const authContainers = document.querySelectorAll('.nav-auth-state');

  authContainers.forEach(container => {
    if (user) {
      const isAdmin = user.role === 'ROLE_ADMIN' || (user.roles && user.roles.includes('ROLE_ADMIN'));
      container.innerHTML = `
        <div style="display:flex; align-items:center; gap:12px;">
          ${isAdmin ? '<a href="admin.html" class="btn btn-outline btn-sm">Admin</a>' : ''}
          <a href="my-bookings.html" class="btn btn-outline btn-sm">My Bookings</a>
          <button id="logoutBtn" class="btn btn-secondary btn-sm" onclick="handleLogout()">Logout (${escapeHtml(user.fullName || user.email)})</button>
        </div>
      `;
    } else {
      container.innerHTML = `
        <div style="display:flex; align-items:center; gap:8px;">
          <a href="login.html" class="btn btn-outline btn-sm">Login</a>
          <a href="booking.html" class="btn btn-primary btn-sm">Book Appointment</a>
        </div>
      `;
    }
  });
}

function handleLogout() {
  API.logout();
}

function showToast(message, type = 'info') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `
    <span>${escapeHtml(message)}</span>
    <button class="toast-close" onclick="this.parentElement.remove()">&times;</button>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    if (toast.parentElement) {
      toast.remove();
    }
  }, 4000);
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
