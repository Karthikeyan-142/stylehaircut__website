const ApiClient = (() => {
  const TOKEN_KEY = "jobpilot_jwt";
  const USER_KEY = "jobpilot_user";

  function getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  function setSession(authResp) {
    localStorage.setItem(TOKEN_KEY, authResp.token);
    localStorage.setItem(USER_KEY, JSON.stringify({
      email: authResp.email,
      fullName: authResp.fullName,
      role: authResp.role
    }));
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  function getUser() {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY));
    } catch {
      return null;
    }
  }

  async function request(url, options = {}) {
    const headers = new Headers(options.headers || {});
    const token = getToken();
    if (token) {
      headers.set("Authorization", "Bearer " + token);
    }
    if (!(options.body instanceof FormData) && !headers.has("Content-Type") && options.body) {
      headers.set("Content-Type", "application/json");
    }

    const res = await fetch(url, { ...options, headers });
    if (res.status === 401 || res.status === 403) {
      if (!url.startsWith("/api/auth/")) {
        clearSession();
        window.dispatchEvent(new CustomEvent("auth:required"));
      }
    }

    const contentType = res.headers.get("content-type") || "";
    const payload = contentType.includes("application/json") ? await res.json() : await res.text();
    if (!res.ok) {
      const msg = (payload && payload.message) ? payload.message : `Request failed (${res.status})`;
      throw new Error(msg);
    }
    return payload;
  }

  async function fetchBlobUrl(url) {
    const headers = {};
    const token = getToken();
    if (token) {
      headers["Authorization"] = "Bearer " + token;
    }
    const res = await fetch(url, { headers });
    if (!res.ok) return null;
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  }

  return {
    getToken,
    setSession,
    clearSession,
    getUser,
    request,
    fetchBlobUrl
  };
})();
