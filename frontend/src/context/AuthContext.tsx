import {
  createContext,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { registerApiAuthHandlers } from "../services/api.ts";
import { authService } from "../services/authService.ts";
import type {
  AuthResponse,
  LoginPayload,
  RegisterPayload,
  User,
} from "../types/auth.ts";

/**
 * Token persistence uses sessionStorage so sessions remain scoped to the current
 * browser tab without requiring backend HttpOnly cookie changes.
 * Security note: Any browser-accessible storage (sessionStorage/localStorage)
 * is readable by JavaScript in the same origin and therefore vulnerable to XSS;
 * strict CSP, HTML escaping, and avoiding dangerouslySetInnerHTML remain essential.
 */
const AUTH_TOKEN_STORAGE_KEY = "realestate_auth_token";

const readStoredToken = (): string | null => {
  try {
    const token = window.sessionStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
    return token && token.trim().length > 0 ? token : null;
  } catch {
    return null;
  }
};

const writeStoredToken = (token: string | null): void => {
  try {
    if (token) {
      window.sessionStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
    } else {
      window.sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota/privacy-mode errors; in-memory state remains intact.
  }
};

export interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<AuthResponse>;
  register: (payload: RegisterPayload) => Promise<AuthResponse>;
  logout: () => void;
  refreshUser: () => Promise<User | null>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [token, setToken] = useState<string | null>(() => readStoredToken());
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() =>
    Boolean(readStoredToken())
  );

  // Monotonically increments on every login/logout/session change so stale
  // /auth/me responses can never restore a logged-out or superseded session.
  const authEpochRef = useRef(0);
  const tokenRef = useRef<string | null>(token);

  const clearSession = useCallback(() => {
    authEpochRef.current += 1;
    tokenRef.current = null;
    writeStoredToken(null);
    setToken(null);
    setUser(null);
    setIsLoading(false);
  }, []);

  const applyAuthenticatedSession = useCallback(
    (nextToken: string, nextUser: User) => {
      authEpochRef.current += 1;
      tokenRef.current = nextToken;
      writeStoredToken(nextToken);
      setToken(nextToken);
      setUser(nextUser);
      setIsLoading(false);
    },
    []
  );

  // Register before child useEffect hooks run, without mutating refs during render.
  useLayoutEffect(() => {
    tokenRef.current = token;
    registerApiAuthHandlers({
      getToken: () => tokenRef.current,
      onUnauthorized: clearSession,
    });
  }, [token, clearSession]);

  useEffect(() => {
    const initialToken = tokenRef.current;
    if (!initialToken) {
      setIsLoading(false);
      return;
    }

    const requestEpoch = authEpochRef.current;

    const restoreSession = async () => {
      try {
        const response = await authService.getMe();
        if (authEpochRef.current !== requestEpoch) {
          return;
        }
        setUser(response.user);
      } catch {
        if (authEpochRef.current !== requestEpoch) {
          return;
        }
        tokenRef.current = null;
        writeStoredToken(null);
        setToken(null);
        setUser(null);
      } finally {
        if (authEpochRef.current === requestEpoch) {
          setIsLoading(false);
        }
      }
    };

    void restoreSession();
  }, []);

  const login = useCallback(
    async (payload: LoginPayload): Promise<AuthResponse> => {
      const response = await authService.login(payload);
      applyAuthenticatedSession(response.token, response.user);
      return response;
    },
    [applyAuthenticatedSession]
  );

  const register = useCallback(
    async (payload: RegisterPayload): Promise<AuthResponse> => {
      const response = await authService.register(payload);
      applyAuthenticatedSession(response.token, response.user);
      return response;
    },
    [applyAuthenticatedSession]
  );

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    if (!tokenRef.current) {
      return null;
    }

    const requestEpoch = authEpochRef.current;
    try {
      const response = await authService.getMe();
      if (authEpochRef.current !== requestEpoch) {
        return null;
      }
      setUser(response.user);
      return response.user;
    } catch {
      if (authEpochRef.current === requestEpoch) {
        clearSession();
      }
      return null;
    }
  }, [clearSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      isLoading,
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, token, isLoading, login, register, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
