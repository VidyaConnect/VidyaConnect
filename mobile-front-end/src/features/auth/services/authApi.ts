// src/features/auth/services/authApi.ts
import { apiClient } from "../../../services/api";
import type {
  LoginRequest,
  LoginResponseData,
  ApiSuccessResponse,
  RegisterParentRequest,
  User,
  School,
} from "../types/auth.types";

export async function loginUser(
  credentials: LoginRequest
): Promise<LoginResponseData> {
  const response = await apiClient.post<ApiSuccessResponse<LoginResponseData>>(
    "/auth/login",
    credentials
  );
  return response.data.data;
}

export async function registerParent(
  data: RegisterParentRequest
): Promise<User> {
  const response = await apiClient.post<ApiSuccessResponse<User>>(
    "/auth/register/parent",
    data
  );
  return response.data.data;
}

export async function getCurrentUser(): Promise<User & { school?: School | null }> {
  const response = await apiClient.get<ApiSuccessResponse<User & { school?: School | null }>>(
    "/users/me"
  );
  return response.data.data;
}