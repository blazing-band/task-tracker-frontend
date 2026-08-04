import { request } from "./httpClient";

const EP = (window.APP_CONFIG || {}).ENDPOINTS || {};


/*export function login({ email, password }) {
  return request(EP.LOGIN || "/auth/login", {
    method: "POST", // надо почитать в чём отличие ({ email, password }) от (credentials)
    body: { email: email, password },
  });
}*/

export async function login(credentials) {
  const data = await request(EP.LOGIN, {
    method: "POST",
    body: credentials
  });
  localStorage.setItem("token", data.token);
  return data;
}


export async function register(credentials) {
  const data = await request(EP.REGISTER || "/user", {
    method: "POST",
    body: credentials,
  });
  localStorage.setItem("token", data.token);
  return data;
}

export async function logout() {
  try {
    await request(EP.LOGOUT || "/auth/sign-out", { method: "POST" });
  } finally {
    localStorage.removeItem("token");
  }
}

export function fetchCurrentUser() {
  return request(EP.CURRENT_USER || "/user", { method: "GET" });
}
