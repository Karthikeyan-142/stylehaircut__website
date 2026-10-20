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
      const rawName = user.fullName || user.email || 'Client';
      const nameParts = rawName.trim().split(/\s+/);
      const firstName = nameParts[0] || 'Client';
      let initials = 'C';
      if (nameParts.length >= 2) {
        initials = (nameParts[0][0] + nameParts[1][0]).toUpperCase();
      } else if (nameParts[0]) {
        initials = nameParts[0].slice(0, 2).toUpperCase();
      }
      const roleName = isAdmin ? 'Admin' : 'VIP Member';

      container.innerHTML = `
        <div class="account-menu-wrapper">
          <button type="button" class="account-logo-btn" onclick="toggleAccountMenu(event)" aria-expanded="false" aria-label="Account Menu">
            <span class="account-avatar-circle" title="${escapeHtml(rawName)}">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
            </span>
            <span class="account-name-label">${escapeHtml(firstName)}</span>
            <svg class="account-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </button>

          <!-- Account Dropdown Menu -->
          <div class="account-dropdown-menu">
            <div class="account-dropdown-header">
              <div class="account-dropdown-avatar">${escapeHtml(initials)}</div>
              <div class="account-dropdown-user-info">
                <div class="account-user-name">${escapeHtml(rawName)}</div>
                <div class="account-user-email">${escapeHtml(user.email || user.phone || '')}</div>
                <span class="account-role-tag">${escapeHtml(roleName)}</span>
              </div>
            </div>

            <div class="account-dropdown-divider"></div>

            <div class="account-dropdown-links">
              <!-- Profile Detail -->
              <button type="button" class="account-menu-item" onclick="openProfileDetailsModal(event)">
                <span class="account-item-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                </span>
                <span class="account-item-label">
                  <strong>Profile Details</strong>
                  <small>View personal &amp; contact info</small>
                </span>
                <span class="account-item-arrow">&rarr;</span>
              </button>

              <!-- Booking Detail -->
              <a href="my-bookings.html" class="account-menu-item">
                <span class="account-item-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                </span>
                <span class="account-item-label">
                  <strong>Booking Details</strong>
                  <small>Upcoming visits &amp; history</small>
                </span>
                <span class="account-item-arrow">&rarr;</span>
              </a>

              <!-- Book Appointment -->
              <a href="booking.html" class="account-menu-item">
                <span class="account-item-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="6" cy="6" r="3"></circle><circle cx="6" cy="18" r="3"></circle><line x1="20" y1="4" x2="8.12" y2="15.88"></line><line x1="14.47" y1="14.48" x2="20" y2="20"></line><line x1="8.12" y1="8.12" x2="12" y2="12"></line></svg>
                </span>
                <span class="account-item-label">
                  <strong>Book Appointment</strong>
                  <small>Reserve next haircut</small>
                </span>
                <span class="account-item-arrow">&rarr;</span>
              </a>

              ${isAdmin ? `
              <!-- Admin Dashboard -->
              <a href="admin.html" class="account-menu-item">
                <span class="account-item-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
                </span>
                <span class="account-item-label">
                  <strong>Admin Dashboard</strong>
                  <small>Manage salon &amp; stylers</small>
                </span>
                <span class="account-item-arrow">&rarr;</span>
              </a>` : ''}
            </div>

            <div class="account-dropdown-divider"></div>

            <!-- Logout -->
            <div class="account-dropdown-footer">
              <button type="button" class="account-logout-btn" onclick="handleLogout()">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                  <polyline points="16 17 21 12 16 7"></polyline>
                  <line x1="21" y1="12" x2="9" y2="12"></line>
                </svg>
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      `;
    } else {
      container.innerHTML = `
        <div class="account-menu-wrapper">
          <button type="button" class="account-logo-btn" onclick="toggleAccountMenu(event)" aria-expanded="false" aria-label="Account Menu">
            <span class="account-avatar-circle guest">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
            </span>
            <span class="account-name-label">Account</span>
            <svg class="account-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </button>

          <!-- Account Dropdown Menu for Guest -->
          <div class="account-dropdown-menu">
            <div class="account-dropdown-header">
              <div class="account-dropdown-avatar" style="background:#141418; border-color:#27272A; color:#A1A1AA;">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
              </div>
              <div class="account-dropdown-user-info">
                <div class="account-user-name">Welcome to StyleCut</div>
                <div class="account-user-email">Atelier Grooming Access</div>
              </div>
            </div>

            <div class="account-dropdown-divider"></div>

            <div class="account-dropdown-links">
              <!-- Login -->
              <a href="login.html" class="account-menu-item">
                <span class="account-item-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path><polyline points="10 17 15 12 10 7"></polyline><line x1="15" y1="12" x2="3" y2="12"></line></svg>
                </span>
                <span class="account-item-label">
                  <strong>Login</strong>
                  <small>Sign in to your account</small>
                </span>
                <span class="account-item-arrow">&rarr;</span>
              </a>

              <!-- Create Account -->
              <a href="register.html" class="account-menu-item">
                <span class="account-item-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="8.5" cy="7" r="4"></circle><line x1="20" y1="8" x2="20" y2="14"></line><line x1="23" y1="11" x2="17" y2="11"></line></svg>
                </span>
                <span class="account-item-label">
                  <strong>Create Account</strong>
                  <small>Join StyleCut Atelier</small>
                </span>
                <span class="account-item-arrow">&rarr;</span>
              </a>

              <!-- Book Appointment -->
              <a href="booking.html" class="account-menu-item">
                <span class="account-item-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                </span>
                <span class="account-item-label">
                  <strong>Book Appointment</strong>
                  <small>Quick appointment reservation</small>
                </span>
                <span class="account-item-arrow">&rarr;</span>
              </a>
            </div>
          </div>
        </div>
      `;
    }
  });
}

function toggleAccountMenu(event) {
  if (event) {
    event.stopPropagation();
  }
  const btn = event ? event.currentTarget : document.querySelector('.account-logo-btn');
  const wrapper = btn ? btn.closest('.account-menu-wrapper') : null;
  if (!wrapper) return;
  const menu = wrapper.querySelector('.account-dropdown-menu');
  if (!menu) return;

  const isOpen = menu.classList.contains('show');
  closeAllAccountMenus();
  if (!isOpen) {
    menu.classList.add('show');
    btn.classList.add('active');
    btn.setAttribute('aria-expanded', 'true');
  }
}

function closeAllAccountMenus() {
  document.querySelectorAll('.account-dropdown-menu.show').forEach(m => m.classList.remove('show'));
  document.querySelectorAll('.account-logo-btn.active').forEach(b => {
    b.classList.remove('active');
    b.setAttribute('aria-expanded', 'false');
  });
}

function handleLogout() {
  API.logout();
}

function openProfileDetailsModal(event) {
  if (event) {
    event.stopPropagation();
    closeAllAccountMenus();
  }

  const user = API.getCurrentUser() || { fullName: 'Valued Client', email: 'client@example.com', phone: '+91 9876543210', role: 'ROLE_CUSTOMER' };
  const rawName = user.fullName || user.email || 'Client';
  const nameParts = rawName.trim().split(/\s+/);
  let initials = 'C';
  if (nameParts.length >= 2) {
    initials = (nameParts[0][0] + nameParts[1][0]).toUpperCase();
  } else if (nameParts[0]) {
    initials = nameParts[0].slice(0, 2).toUpperCase();
  }
  const isAdmin = user.role === 'ROLE_ADMIN' || (user.roles && user.roles.includes('ROLE_ADMIN'));
  const tierName = isAdmin ? 'Admin Atelier Manager' : 'VIP Atelier Member';

  let modalOverlay = document.getElementById('globalProfileModal');
  if (!modalOverlay) {
    modalOverlay = document.createElement('div');
    modalOverlay.id = 'globalProfileModal';
    modalOverlay.className = 'profile-modal-overlay';
    document.body.appendChild(modalOverlay);
  }

  modalOverlay.innerHTML = `
    <div class="profile-modal-card" onclick="event.stopPropagation()">
      <button type="button" class="profile-modal-close" onclick="closeProfileDetailsModal()" aria-label="Close Profile">&times;</button>
      
      <div class="profile-modal-hero">
        <div class="profile-modal-avatar-lg">${escapeHtml(initials)}</div>
        <h2 class="profile-modal-name">${escapeHtml(rawName)}</h2>
        <span class="profile-modal-tier-badge">✨ ${escapeHtml(tierName)}</span>
      </div>

      <div class="profile-detail-grid">
        <div class="profile-detail-row">
          <span class="profile-detail-label">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
            Full Name
          </span>
          <span class="profile-detail-val">${escapeHtml(rawName)}</span>
        </div>

        <div class="profile-detail-row">
          <span class="profile-detail-label">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
            Email Address
          </span>
          <span class="profile-detail-val">${escapeHtml(user.email || 'Not provided')}</span>
        </div>

        <div class="profile-detail-row">
          <span class="profile-detail-label">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
            Mobile (WhatsApp)
          </span>
          <span class="profile-detail-val">${escapeHtml(user.phone || '+91 9876543210')}</span>
        </div>

        <div class="profile-detail-row">
          <span class="profile-detail-label">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
            Account Status
          </span>
          <span class="profile-detail-val" style="color:#4ADE80;">Active &bull; Verified</span>
        </div>
      </div>

      <div class="profile-modal-actions">
        <a href="my-bookings.html" class="profile-modal-btn-primary">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
          <span>View Booking Details</span>
        </a>
        <button type="button" class="profile-modal-btn-secondary" onclick="closeProfileDetailsModal()">Close</button>
      </div>
    </div>
  `;

  modalOverlay.onclick = (e) => {
    if (e.target === modalOverlay) closeProfileDetailsModal();
  };

  requestAnimationFrame(() => {
    modalOverlay.classList.add('active');
  });
}

function closeProfileDetailsModal() {
  const modal = document.getElementById('globalProfileModal');
  if (modal) {
    modal.classList.remove('active');
    setTimeout(() => {
      if (!modal.classList.contains('active')) {
        modal.remove();
      }
    }, 250);
  }
}

// Global outside click and ESC key listeners
document.addEventListener('click', (e) => {
  if (!e.target.closest('.account-menu-wrapper')) {
    closeAllAccountMenus();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeAllAccountMenus();
    closeProfileDetailsModal();
  }
});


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
