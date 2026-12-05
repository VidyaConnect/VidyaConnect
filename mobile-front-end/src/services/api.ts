import axios, { type InternalAxiosRequestConfig } from "axios";
import Constants from "expo-constants";
import { Platform } from "react-native";
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  saveTokens,
} from "../features/auth/services/tokenStorage";

const configuredBaseUrl =
  process.env.EXPO_PUBLIC_API_URL ||
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  Constants.expoConfig?.extra?.apiBaseUrl;

function resolveBaseUrl(url: string | undefined, defaultPort: number): string {
  const fallbackHost = Platform.OS === "android" ? "10.0.2.2" : "localhost";
  const fallback = `http://${fallbackHost}:${defaultPort}/api`;

  if (!url) {
    return fallback;
  }

  if (Platform.OS === "android" && /:\/\/localhost(?=[:/]|$)/.test(url)) {
    return url.replace("://localhost", `://${fallbackHost}`);
  }

  return url;
}

const baseUrl = resolveBaseUrl(configuredBaseUrl, 3001).replace(/\/+$/, "");
const configuredConsentBaseUrl =
  process.env.EXPO_PUBLIC_CONSENT_API_BASE_URL ||
  Constants.expoConfig?.extra?.consentApiBaseUrl ||
  undefined;
const consentBaseUrl = resolveBaseUrl(configuredConsentBaseUrl, 3005).replace(
  /:3001(\/api)?$/,
  ":3005/api"
).replace(/\/+$/, "");
const configuredNotificationBaseUrl =
  process.env.EXPO_PUBLIC_NOTIFICATION_API_BASE_URL ||
  Constants.expoConfig?.extra?.notificationApiBaseUrl ||
  undefined;
const notificationBaseUrl = resolveBaseUrl(configuredNotificationBaseUrl, 3007).replace(
  /:3001(\/api)?$/,
  ":3007/api"
).replace(/\/+$/, "");

console.info(`Using API base URL: ${baseUrl}`);
console.info(`Using consent API base URL: ${consentBaseUrl}`);
console.info(`Using notification API base URL: ${notificationBaseUrl}`);

export const apiClient = axios.create({
  baseURL: baseUrl,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

export const consentApiClient = axios.create({
  baseURL: consentBaseUrl,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

export const notificationApiClient = axios.create({
  baseURL: notificationBaseUrl,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

async function attachSavedToken(config: InternalAxiosRequestConfig) {
  if (!config.headers?.Authorization) {
    const token = await getAccessToken();
    if (token) {
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
}

apiClient.interceptors.request.use(attachSavedToken);
consentApiClient.interceptors.request.use(attachSavedToken);
notificationApiClient.interceptors.request.use(attachSavedToken);

type RetryableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

async function refreshExpiredSession() {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return null;
  try {
    const response = await axios.post<{ data: { accessToken: string; refreshToken: string } }>(
      `${baseUrl}/auth/refresh`,
      { refreshToken },
    );
    const tokens = response.data.data;
    await saveTokens(tokens.accessToken, tokens.refreshToken);
    setAuthToken(tokens.accessToken);
    return tokens.accessToken;
  } catch {
    await clearTokens();
    setAuthToken(null);
    return null;
  }
}

function attachRefreshInterceptor(client: typeof apiClient) {
  client.interceptors.response.use(
    (response) => response,
    async (error) => {
      const config = error.config as RetryableConfig | undefined;
      if (error.response?.status !== 401 || !config || config._retry) {
        return Promise.reject(error);
      }
      config._retry = true;
      const accessToken = await refreshExpiredSession();
      if (!accessToken) return Promise.reject(error);
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${accessToken}`;
      return client(config);
    },
  );
}

attachRefreshInterceptor(apiClient);
attachRefreshInterceptor(consentApiClient);
attachRefreshInterceptor(notificationApiClient);

export async function refreshAccessToken(): Promise<string | null> {
  return refreshExpiredSession();
}

// Call this after login (with the token) and after logout (with null)
export function setAuthToken(token: string | null) {
  if (token) {
    apiClient.defaults.headers.common.Authorization = `Bearer ${token}`;
    consentApiClient.defaults.headers.common.Authorization = `Bearer ${token}`;
    notificationApiClient.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete apiClient.defaults.headers.common.Authorization;
    delete consentApiClient.defaults.headers.common.Authorization;
    delete notificationApiClient.defaults.headers.common.Authorization;
  }
}