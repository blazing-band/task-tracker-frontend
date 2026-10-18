import { request } from "./httpClient";

const EP = (window.APP_CONFIG || {}).ENDPOINTS || {};

// Токены бэкенд кладёт в httpOnly-cookie, поэтому здесь их не читаем и не храним.
// skipRefresh: 401 на логине — это "неверный пароль", а не протухший access.

export function login(credentials) {
  return request(EP.LOGIN || "/session", {
    method: "POST",
    body: credentials,
    skipRefresh: true,
  });
}

export function register(credentials) {
  return request(EP.REGISTER || "/user", {
    method: "POST",
    body: credentials,
    skipRefresh: true,
  });
}

export function logout() {
  return request(EP.LOGOUT || "/session", { method: "DELETE", skipRefresh: true });
}

export function fetchCurrentUser() {
  return request(EP.CURRENT_USER || "/user", { method: "GET" });
}
