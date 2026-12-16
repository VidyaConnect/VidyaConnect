import axios from "axios";
import Constants from "expo-constants";
import { Platform } from "react-native";

const expoExtra = Constants.expoConfig?.extra || Constants.manifest?.extra || {};
const localServiceHost = Platform.OS === "android" ? "http://10.0.2.2" : "http://localhost";

const baseUrl =
  Constants.manifest?.extra?.apiBaseUrl ||
  process.env.API_BASE_URL ||
  "http://localhost:3001/api";

export const apiClient = axios.create({
  baseURL: baseUrl,
  headers: {
    "Content-Type": "application/json"
  }
});

export const assignmentApiClient = axios.create({
  baseURL: process.env.ASSIGNMENT_API_BASE_URL || expoExtra.assignmentApiBaseUrl || `${localServiceHost}:3004`,
  headers: { "Content-Type": "application/json" }
});

export const authApiClient = axios.create({
  baseURL: process.env.AUTH_API_BASE_URL || expoExtra.authApiBaseUrl || `${localServiceHost}:3001/api`,
  headers: { "Content-Type": "application/json" }
});

export const schoolUserApiClient = axios.create({
  baseURL: process.env.SCHOOL_USER_API_BASE_URL || expoExtra.schoolUserApiBaseUrl || `${localServiceHost}:3001/api`,
  headers: { "Content-Type": "application/json" }
});

export const fileApiClient = axios.create({
  baseURL: process.env.FILE_API_BASE_URL || expoExtra.fileApiBaseUrl || `${localServiceHost}:3006`,
  headers: { "Content-Type": "application/json" }
});

export function setApiToken(token: string | null) {
  for (const client of [apiClient, assignmentApiClient, authApiClient, schoolUserApiClient, fileApiClient]) {
    if (token) client.defaults.headers.common.Authorization = `Bearer ${token}`;
    else delete client.defaults.headers.common.Authorization;
  }
}
