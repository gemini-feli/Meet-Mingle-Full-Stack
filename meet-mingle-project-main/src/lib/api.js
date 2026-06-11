/** Default matches backend `.env` PORT=5000. Override with VITE_API_BASE_URL. In dev, Vite proxies /api → backend (see vite.config.js). */
const DEFAULT_PROD_BASE = "http://localhost:5000/api";

export function getApiBaseUrl() {
  const fromEnv = import.meta.env.VITE_API_BASE_URL;
  if (fromEnv) return String(fromEnv).replace(/\/$/, "");
  if (import.meta.env.DEV) return "/api";
  return DEFAULT_PROD_BASE;
}

const BASE_URL = getApiBaseUrl();

export default BASE_URL;

export function getApiRoot() {
  return getApiBaseUrl().replace(/\/api\/?$/, "");
}

export function getToken() {
  return localStorage.getItem("token") || "";
}

export function handleUnauthorized() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.location.href = "/login";
}

export async function apiJson(path, { method = "GET", body, auth = false, headers: extra = {} } = {}) {
  const base = getApiBaseUrl();
  const finalHeaders = { ...extra };

  if (auth) {
    const token = getToken();
    if (token) finalHeaders.Authorization = `Bearer ${token}`;
  }
  if (body !== undefined && !(body instanceof FormData)) {
    finalHeaders["Content-Type"] = "application/json";
  }

  const res = await fetch(`${base}${path}`, {
    method,
    headers: finalHeaders,
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
  });

  if (res.status === 401) {
    handleUnauthorized();
    throw new Error("Unauthorized");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Request failed.");
  return data;
}
