import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { isAbortError, setAuthToken } from '../api/httpClient';
import { authRepository } from '../repositories/authRepository';
import type { LoginCredentials, User } from '../types/auth';

const TOKEN_STORAGE_KEY = 'study-planner-token';

function readStoredToken(): string | null {
  try {
    const token = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      setAuthToken(token);
      return token;
    }
    return null;
  } catch {
    return null;
  }
}

export interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoadingSession: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => void;
}

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [token, setToken] = useState<string | null>(readStoredToken);
  const [user, setUser] = useState<User | null>(null);
  const [isLoadingSession, setIsLoadingSession] = useState<boolean>(
    () => readStoredToken() !== null,
  );

  // Відновлення сесії після перезавантаження сторінки (GET /auth/me)
  useEffect(() => {
    if (!token || user) {
      return;
    }

    const controller = new AbortController();
    let isCancelled = false;

    const restoreSession = async () => {
      setAuthToken(token);
      try {
        const currentUser = await authRepository.getMe(controller.signal);
        if (!isCancelled) {
          setUser(currentUser);
        }
      } catch (err) {
        if (isCancelled || isAbortError(err)) {
          return;
        }
        // Невалідний або прострочений токен — скидаємо сесію
        setAuthToken(null);
        setToken(null);
        setUser(null);
        try {
          window.localStorage.removeItem(TOKEN_STORAGE_KEY);
        } catch {
          // Ігноруємо помилки localStorage
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingSession(false);
        }
      }
    };

    void restoreSession();

    return () => {
      isCancelled = true;
      controller.abort();
    };
  }, [token, user]);

  const login = useCallback(async (credentials: LoginCredentials) => {
    const response = await authRepository.login(credentials);
    const nextUser: User = {
      id: response.id,
      username: response.username,
      email: response.email,
      firstName: response.firstName,
      lastName: response.lastName,
      image: response.image,
    };

    setAuthToken(response.accessToken);
    setToken(response.accessToken);
    setUser(nextUser);

    try {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, response.accessToken);
    } catch {
      // Ігноруємо помилки localStorage
    }
  }, []);

  const logout = useCallback(() => {
    setAuthToken(null);
    setToken(null);
    setUser(null);

    try {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // Ігноруємо помилки localStorage
    }
  }, []);

  const isAuthenticated = Boolean(token && user);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated,
      isLoadingSession,
      login,
      logout,
    }),
    [user, token, isAuthenticated, isLoadingSession, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
