/**
 * @file auth-guard.js
 * @description Protects frontend pages, injects JWT Bearer token, and handles global logout
 */

(function () {
  const token = localStorage.getItem('kutumbh_token');
  if (!token) {
    window.location.replace('/login.html');
    return;
  }

  // Intercept global fetch() to automatically attach Authorization header
  const originalFetch = window.fetch;
  window.fetch = async function (resource, config = {}) {
    const url = typeof resource === 'string' ? resource : resource.url;
    if (url.startsWith('/api/v1') && !url.includes('/auth/login')) {
      config.headers = {
        ...(config.headers || {}),
        Authorization: `Bearer ${localStorage.getItem('kutumbh_token')}`,
      };
    }

    const response = await originalFetch(resource, config);
    if (response.status === 401 || response.status === 403) {
      if (!url.includes('/auth/login')) {
        localStorage.removeItem('kutumbh_token');
        localStorage.removeItem('kutumbh_user');
        window.location.replace('/login.html');
      }
    }
    return response;
  };
})();

// Global Logout Function
window.logoutUser = function () {
  localStorage.removeItem('kutumbh_token');
  localStorage.removeItem('kutumbh_user');
  sessionStorage.clear();
  window.location.replace('/login.html');
};