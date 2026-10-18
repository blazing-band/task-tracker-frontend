const cfg = window.APP_CONFIG || {};
const BASE = (cfg.API_BASE_URL || "") + (cfg.API_PREFIX || "");
const EP = cfg.ENDPOINTS || {};

export class ApiError extends Error {
  constructor(message, status, fieldErrors) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    // { fieldName: "текст ошибки" } — для отрисовки под конкретными полями формы
    this.fieldErrors = fieldErrors || null;
  }
}

let refreshPromise = null;
const sessionExpiredListeners = new Set();

/** Подписка на "refresh-токен протух": возвращает функцию отписки. */
export function onSessionExpired(listener) {
  sessionExpiredListeners.add(listener);
  return () => sessionExpiredListeners.delete(listener);
}

function buildUrl(path, params) {
  let url = BASE + path;
  if (params) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) query.append(key, value);
    });
    const qs = query.toString();
    if (qs) url += "?" + qs;
  }
  return url;
}

// Access и refresh токены живут в httpOnly-cookie: JS их не видит, браузер шлёт их сам.
async function send(url, { method, body }) {
  try {
    return await fetch(url, {
      method,
      credentials: cfg.WITH_CREDENTIALS === false ? "same-origin" : "include",
      headers: body !== undefined ? { "Content-Type": "application/json" } : {},
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (networkError) {
    throw new ApiError(
      "Не удалось связаться с сервером. Проверьте подключение.",
      0,
      null,
    );
  }
}

async function readJson(response) {
  if (response.status === 204) return null;
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * Запрашивает новую пару access/refresh. Параллельные 401 ждут один и тот же запрос,
 * чтобы refresh-токен не был израсходован дважды (если бэкенд его ротирует).
 */
function refreshTokens() {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      // Бэкенд читает refresh_token из cookie и ставит новые cookie в ответе.
      const response = await send(BASE + (EP.REFRESH || "/session/refresh"), {
        method: "POST",
      });
      if (!response.ok) {
        throw new ApiError("Сессия истекла.", response.status, null);
      }
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

function expireSession() {
  sessionExpiredListeners.forEach((listener) => listener());
}

/**
 * Универсальный запрос к API.
 * @param {string} path - путь эндпоинта (см. window.APP_CONFIG.ENDPOINTS)
 * @param {object} options
 * @param {"GET"|"POST"|"PATCH"|"DELETE"} [options.method]
 * @param {object} [options.body] - будет сериализован в JSON
 * @param {object} [options.params] - query-параметры
 * @param {boolean} [options.skipRefresh] - не пытаться обновить токен на 401 (логин/регистрация)
 */
export async function request(
  path,
  { method = "GET", body, params, skipRefresh = false } = {},
) {
  const url = buildUrl(path, params);

  let response = await send(url, { method, body });

  if (response.status === 401 && !skipRefresh) {
    try {
      await refreshTokens();
    } catch (refreshError) {
      // Сетевую ошибку не считаем протухшей сессией — пусть пользователь повторит.
      if (refreshError instanceof ApiError && refreshError.status === 0)
        throw refreshError;
      expireSession();
      throw new ApiError("Сессия истекла. Войдите заново.", 401, null);
    }
    response = await send(url, { method, body });
    if (response.status === 401) {
      expireSession();
      throw new ApiError("Сессия истекла. Войдите заново.", 401, null);
    }
  }

  const data = await readJson(response);

  if (!response.ok) {
    throw new ApiError(
      extractMessage(data, response.status),
      response.status,
      extractFieldErrors(data),
    );
  }

  return data;
}

function extractMessage(data, status) {
  if (data) {
    if (typeof data.message === "string" && data.message.trim())
      return data.message;
    if (typeof data.error === "string" && data.error.trim()) return data.erro;
  }
  if (status === 401) return "Неверный email или пароль.";
  if (status === 409) return "Такой пользователь уже существует.";
  if (status === 403) return "Доступ запрещён.";
  if (status === 404) return "Не найдено.";
  return "Что-то пошло не так. Попробуйте ещё раз.";
}

function extractFieldErrors(data) {
  if (!data) return null;

  // Формат вида { "email": "Invalid email!", "password": "..." }
  if (
    data.errors &&
    !Array.isArray(data.errors) &&
    typeof data.errors === "object"
  ) {
    return data.errors;
  }
  // Формат вида { fieldErrors: { email: "..." } }
  if (data.fieldErrors && typeof data.fieldErrors === "object") {
    return data.fieldErrors;
  }
  // Стандартный список Spring: [{ field, defaultMessage }]
  if (Array.isArray(data.errors)) {
    const collected = {};
    data.errors.forEach((entry) => {
      const field = entry.field || entry.objectName;
      const msg = entry.defaultMessage || entry.message;
      if (field && msg) collected[field] = msg;
    });
    return Object.keys(collected).length ? collected : null;
  }
  return null;
}
