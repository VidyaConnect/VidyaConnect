import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { authApiClient, setApiToken } from "../services/api";
import { UserProfile, UserRole } from "../types";

interface AuthContextProps {
  user: UserProfile | null;
  isInitialized: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextProps | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const [token, profile] = await Promise.all([
          AsyncStorage.getItem("accessToken"),
          AsyncStorage.getItem("userProfile")
        ]);
        if (token && profile) {
          setApiToken(token);
          setUser(JSON.parse(profile) as UserProfile);
        }
      } catch {
        await AsyncStorage.multiRemove(["accessToken", "refreshToken", "userProfile"]);
        setApiToken(null);
      } finally {
        setIsInitialized(true);
      }
    })();
  }, []);

  const login = async (email: string, password: string) => {
    const response = await authApiClient.post("/auth/login", { email, password });
    const result = response.data?.data;
    if (!result?.accessToken || !result?.user) throw new Error("Sign-in response was incomplete");
    const rawRole = String(result.user.role).toUpperCase();
    const role: UserRole = rawRole === "PARENT" ? "parent" : rawRole === "TEACHER" ? "teacher" : "school-admin";
    const profile: UserProfile = { id: result.user.id, name: result.user.fullName, role };
    await Promise.all([
      AsyncStorage.setItem("accessToken", result.accessToken),
      AsyncStorage.setItem("refreshToken", result.refreshToken || ""),
      AsyncStorage.setItem("userProfile", JSON.stringify(profile))
    ]);
    setApiToken(result.accessToken);
    setUser(profile);
  };

  const logout = async () => {
    await AsyncStorage.multiRemove(["accessToken", "refreshToken", "userProfile"]);
    setApiToken(null);
    setUser(null);
  };

  const value = useMemo(
    () => ({ user, isInitialized, login, logout }),
    [user, isInitialized]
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
