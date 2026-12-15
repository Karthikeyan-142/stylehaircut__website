/**
 * StyleCut by Scissors - Centralized API Service
 * Handles base URLs, JWT authorization headers, JSON parsing, error normalization
 */

(function registerDomReadyHook() {
  if (window.__scDomReadyHooked) return;
  window.__scDomReadyHooked = true;
  window.__scReadyHandlers = [];
  window.__scLoadedScriptPaths = new Set();

  const origAddEventListener = document.addEventListener.bind(document);
  document.addEventListener = function(type, listener, options) {
    if (type === 'DOMContentLoaded' && typeof listener === 'function') {
      let scriptKey = '__inline__';
      try {
        if (document.currentScript && document.currentScript.src) {
          scriptKey = new URL(document.currentScript.src, window.location.href).pathname;
        }
      } catch (_) {}
      window.__scReadyHandlers.push({
        key: scriptKey,
        page: window.location.pathname,
        fn: listener
      });
    }
    return origAddEventListener(type, listener, options);
  };
})();

const isLocalStaticDev = window.location.protocol === 'file:' ||
  ((window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
    ['3000', '5500', '5501', '5173', '8080'].includes(window.location.port));

const API_BASE_URL = isLocalStaticDev
  ? 'http://localhost:8085/api'
  : '/api';

const AUTHORIZED_ADMIN_EMAIL = 'admin123@gmail.com';

const API = {
  baseUrl: API_BASE_URL,

  getToken() {
    return localStorage.getItem('stylecut_token');
  },

  setToken(token) {
    if (token) {
      localStorage.setItem('stylecut_token', token);
    } else {
      localStorage.removeItem('stylecut_token');
    }
  },

  getCurrentUser() {
    const raw = localStorage.getItem('stylecut_user');
    try {
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  },

  isAuthorizedAdmin() {
    const token = this.getToken();
    const user = this.getCurrentUser();
    if (!token || !user || !user.email) return false;
    const isExactAdminEmail = user.email.trim().toLowerCase() === AUTHORIZED_ADMIN_EMAIL;
    const hasAdminRole = user.role === 'ROLE_ADMIN' ||
      (Array.isArray(user.roles) && (user.roles.includes('ROLE_ADMIN') || user.roles.includes('ADMIN')));
    return isExactAdminEmail && hasAdminRole;
  },

  setCurrentUser(user) {
    if (user) {
      localStorage.setItem('stylecut_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('stylecut_user');
    }
  },

  logout() {
    localStorage.removeItem('stylecut_token');
    localStorage.removeItem('stylecut_user');
    window.location.href = 'login.html';
  },

  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    };

    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config = {
      ...options,
      headers
    };

    try {
      const response = await fetch(url, config);
      
      if (response.status === 401 && !endpoint.includes('/auth/')) {
        // Token expired or invalid (skip forced redirect if running static offline session)
        if (token && !token.startsWith('local-')) {
          this.logout();
        }
        const sessionErr = new Error('Session expired. Please log in again.');
        sessionErr.status = 401;
        throw sessionErr;
      }

      const contentType = response.headers.get('content-type');
      let data = null;
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      } else {
        data = await response.text();
      }

      if (!response.ok) {
        let errorMsg = (data && data.message) || data || `Request failed with status ${response.status}`;
        if (data && data.fieldErrors && typeof data.fieldErrors === 'object') {
          const firstFieldMsg = Object.values(data.fieldErrors).find(Boolean);
          if (firstFieldMsg) errorMsg = firstFieldMsg;
        }
        const apiErr = new Error(errorMsg);
        apiErr.status = response.status;
        throw apiErr;
      }

      return data;
    } catch (err) {
      console.warn(`API Error [${endpoint}]:`, err.message);
      throw err;
    }
  },

  get(endpoint) {
    return this.request(endpoint, { method: 'GET' });
  },

  post(endpoint, body) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(body)
    });
  },

  put(endpoint, body) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(body)
    });
  },

  delete(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  }
};
