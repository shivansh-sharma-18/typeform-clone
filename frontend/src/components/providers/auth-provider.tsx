"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  ApiError,
  changePasswordApi,
  fetchMeApi,
  loginApi,
  logoutApi,
  setCsrfToken,
  setUnauthorizedHandler,
  signupApi,
} from "@/lib/api";
import type { UserProfile } from "@/types/form";

interface AuthContextValue {
  user: UserProfile | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  signup: (
    name: string,
    email: string,
    password: string
  ) => Promise<UserProfile>;
  logout: () => Promise<void>;
  changePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setCsrfToken(null);
      setUser(null);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchMeApi()
      .then(({ user: loadedUser, csrfToken }) => {
        if (cancelled) return;
        setCsrfToken(csrfToken);
        setUser(loadedUser);
      })
      .catch((err) => {
        if (cancelled) return;
        setCsrfToken(null);
        setUser(null);
        if (!(err instanceof ApiError && err.status === 401)) {
          // Network or server error during initial session check; keep unauthenticated state
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<UserProfile> => {
      const { user: loggedInUser, csrfToken } = await loginApi({
        email,
        password,
      });
      setCsrfToken(csrfToken);
      setUser(loggedInUser);
      return loggedInUser;
    },
    []
  );

  const signup = useCallback(
    async (
      name: string,
      email: string,
      password: string
    ): Promise<UserProfile> => {
      const { user: signedUpUser, csrfToken } = await signupApi({
        name,
        email,
        password,
      });
      setCsrfToken(csrfToken);
      setUser(signedUpUser);
      return signedUpUser;
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await logoutApi();
    } finally {
      setCsrfToken(null);
      setUser(null);
    }
  }, []);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      const { user: updatedUser, csrfToken } = await changePasswordApi({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCsrfToken(csrfToken);
      setUser(updatedUser);
    },
    []
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      login,
      signup,
      logout,
      changePassword,
    }),
    [user, isLoading, login, signup, logout, changePassword]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return context;
}
