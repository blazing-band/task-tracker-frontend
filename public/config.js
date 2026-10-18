/**
 * Рантайм-конфигурация Task Ledger.
 *
 * Этот файл подключается тегом <script> в index.html ДО бандла React-приложения
 * и не проходит через сборку Vite. Это значит, что его можно менять прямо на
 * сервере (в Docker-образе, в раздаваемых статических файлах и т.д.) без
 * пересборки фронтенда — например, чтобы указать другой адрес бэкенда для
 * разных окружений (dev / stage / prod).
 */
window.APP_CONFIG = {
  // Базовый адрес бэкенда. Пустая строка означает "тот же хост, что и фронтенд"
  // (полезно, если фронтенд и бэкенд раздаются с одного домена/прокси).
  API_BASE_URL: "",

  // Префикс, с которым Spring Security матчит "/api/auth/**" и т.д.
  // Если бэкенд поднят без context-path "/api" — поставьте пустую строку.
  API_PREFIX: "/api",

  // Пути эндпоинтов. Вынесены отдельно, чтобы бэкенд можно было
  // рефакторить/переименовывать, не трогая компоненты фронтенда.
  ENDPOINTS: {
    LOGIN: "/session",          // POST
    LOGOUT: "/session",         // DELETE
    REFRESH: "/session/refresh", // POST, refresh_token берётся из cookie
    REGISTER: "/user",
    CURRENT_USER: "/user",
    TASKS: "/tasks",
    TASK_EDIT: "/tasks/edit",
  },

  // Access/refresh JWT лежат в httpOnly-cookie. false = credentials "same-origin"
  // (достаточно, когда API идёт через тот же хост/прокси), true = "include" (другой домен).
  WITH_CREDENTIALS: false,

  // Значения enum Status на бэкенде для "сделано" / "не сделано".
  // Поменяйте здесь, если названия enum-констант на бэкенде другие.
  TASK_STATUS: {
    DONE: "DONE",
    NOT_DONE: "IN_PROGRESS",
  },

  // Задержка автосохранения текстовых полей в модалке задачи (мс).
  AUTOSAVE_DEBOUNCE_MS: 600,
};
