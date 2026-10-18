import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  fetchCurrentUser,
  login as apiLogin,
  register as apiRegister,
  logout as apiLogout,
} from "../api/authApi";
import { onSessionExpired } from "../api/httpClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);
  const userRef = useRef(null);
  userRef.current = user;

  // Refresh-токен протух: сбрасываем пользователя. Флаг поднимаем, только если
  // сессия была — гость на первой загрузке тоже получает 401, но это не "истекло".
  useEffect(
    () =>
      onSessionExpired(() => {
        if (userRef.current) setSessionExpired(true);
        setUser(null);
      }),
    []
  );

  const clearSessionExpired = useCallback(() => setSessionExpired(false), []);

  // При загрузке приложения проверяем, есть ли активная сессия (cookie).
  // Если access протух, httpClient сам попробует refresh.
  // 401 здесь — ожидаемый, обычный случай "пользователь не залогинен",
  // а не ошибка, которую нужно показывать.
  useEffect(() => {
    let cancelled = false;
    fetchCurrentUser()
      .then((currentUser) => {
        if (!cancelled) setUser(currentUser);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setInitializing(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    await apiLogin(credentials);
    setSessionExpired(false);
    const currentUser = await fetchCurrentUser();
    setUser(currentUser);
    return currentUser;
  }, []);

  const register = useCallback(async (credentials) => {
    await apiRegister(credentials);
    setSessionExpired(false);
    const currentUser = await fetchCurrentUser();
    setUser(currentUser);
    return currentUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiLogout();
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, initializing, sessionExpired, clearSessionExpired, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth должен использоваться внутри <AuthProvider>");
  return ctx;
}
