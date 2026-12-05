// src/features/auth/services/tokenStorage.ts
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const ACCESS_TOKEN_KEY = "vidyaconnect_access_token";
const REFRESH_TOKEN_KEY = "vidyaconnect_refresh_token";

const isWeb = Platform.OS === "web";

function getWebStorageValue(key: string): string | null {
  if (!isWeb || typeof localStorage === "undefined") {
    return null;
  }
  return localStorage.getItem(key);
}

function setWebStorageValue(key: string, value: string): void {
  if (isWeb && typeof localStorage !== "undefined") {
    localStorage.setItem(key, value);
  }
}

function deleteWebStorageValue(key: string): void {
  if (isWeb && typeof localStorage !== "undefined") {
    localStorage.removeItem(key);
  }
}

export async function saveTokens(
  accessToken: string,
  refreshToken: string
): Promise<void> {
  if (isWeb) {
    setWebStorageValue(ACCESS_TOKEN_KEY, accessToken);
    setWebStorageValue(REFRESH_TOKEN_KEY, refreshToken);
    return;
  }

  await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken);
  await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken);
}

export async function getAccessToken(): Promise<string | null> {
  if (isWeb) {
    return getWebStorageValue(ACCESS_TOKEN_KEY);
  }
  return SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
}

export async function getRefreshToken(): Promise<string | null> {
  if (isWeb) {
    return getWebStorageValue(REFRESH_TOKEN_KEY);
  }
  return SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
}

export async function clearTokens(): Promise<void> {
  if (isWeb) {
    deleteWebStorageValue(ACCESS_TOKEN_KEY);
    deleteWebStorageValue(REFRESH_TOKEN_KEY);
    return;
  }

  await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
  await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
}
