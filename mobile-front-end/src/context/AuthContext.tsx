// src/context/AuthContext.tsx
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { getCurrentUser, loginUser } from "../features/auth/services/authApi";
import { refreshAccessToken, setAuthToken } from "../services/api";
import {
  getAccessToken,
  saveTokens,
  clearTokens,
} from "../features/auth/services/tokenStorage";
import type { User, School } from "../features/auth/types/auth.types";

interface AuthContextProps {
  user: User | null;
  school: School | null;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextProps | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [school, setSchool] = useState<School | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      const accessToken = await getAccessToken();
      if (!accessToken) {
        setAuthToken(null);
        if (active) setIsLoading(false);
        return;
      }

      let usableToken: string | null = accessToken;
      if (!usableToken) {
        if (active) setIsLoading(false);
        return;
      }
      setAuthToken(usableToken);

      try {
        const currentUser = await getCurrentUser();
        if (active) {
          setUser(currentUser);
          setSchool(currentUser.school ?? null);
        }
      } catch {
        usableToken = await refreshAccessToken();
        if (!usableToken) {
          await clearTokens();
          setAuthToken(null);
          if (active) setUser(null);
          return;
        }
        setAuthToken(usableToken);
        try {
          const currentUser = await getCurrentUser();
          if (active) {
            setUser(currentUser);
            setSchool(currentUser.school ?? null);
          }
        } catch {
          await clearTokens();
          setAuthToken(null);
          if (active) setUser(null);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    restoreSession().catch((restoreError) => {
      console.warn("Unable to restore the saved session.", restoreError);
      setAuthToken(null);
      if (active) setIsLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const login = async (email: string, password: string) => {
    if (!email.trim() || !password) {
      const validationError = new Error("Email and password are required");
      setError(validationError.message);
      throw validationError;
    }

    setIsLoading(true);
    setError(null);
    try {
      const data = await loginUser({ email: email.trim().toLowerCase(), password });
      await saveTokens(data.accessToken, data.refreshToken);
      setAuthToken(data.accessToken);
      setUser(data.user);
      setSchool(data.school);
    } catch (err) {
      const message = axios.isAxiosError(err)
        ? err.response?.data?.message ||
          (err.response
            ? "Invalid email or password."
            : "Cannot reach the server. Check that the backend is running.")
        : "Login failed. Please try again.";
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    await clearTokens();
    setAuthToken(null);
    setUser(null);
    setSchool(null);
  };

  const value = useMemo(
    () => ({ user, school, isLoading, error, login, logout }),
    [user, school, isLoading, error]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}