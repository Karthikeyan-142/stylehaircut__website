/**
 * StyleCut by Scissors - Centralized API Service
 * Handles base URLs, JWT authorization headers, JSON parsing, error normalization
 */

const API_BASE_URL = window.location.origin.includes(':5500') || window.location.origin.includes(':3000') || window.location.protocol === 'file:'
  ? 'http://localhost:8085/api'
  : '/api';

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
    return raw ? JSON.parse(raw) : null;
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
        // Token expired or invalid
        this.logout();
        throw new Error('Session expired. Please log in again.');
      }

      const contentType = response.headers.get('content-type');
      let data = null;
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      } else {
        data = await response.text();
      }

      if (!response.ok) {
        const errorMsg = (data && data.message) || data || `Request failed with status ${response.status}`;
        throw new Error(errorMsg);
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
