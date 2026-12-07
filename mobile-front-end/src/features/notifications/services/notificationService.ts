import { apiClient } from "../../../services/api";
import type { AppNotification, NotificationPage } from "../types/notification";

// The notification service has its own address, like the calendar service.
const BASE_URL =
  process.env.EXPO_PUBLIC_NOTIFICATION_API_URL ?? "http://localhost:3007";
const API_URL = `${BASE_URL}/api/notifications`;

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message?: string;
}

async function request<T>(
  method: "get" | "patch" | "delete",
  path = "",
  params?: Record<string, number | boolean>,
): Promise<T> {
  try {
    // A full URL is used, so the default address of apiClient is ignored.
    // apiClient still adds the login token.
    const response = await apiClient.request<ApiEnvelope<T>>({
      method,
      url: `${API_URL}${path}`,
      params,
    });

    if (!response.data?.success) {
      throw new Error(response.data?.message ?? "Unexpected response");
    }

    return response.data.data;
  } catch (error) {
    const e = error as {
      response?: { data?: { message?: string } };
      message?: string;
    };
    throw new Error(e.response?.data?.message ?? e.message ?? "Request failed");
  }
}

export function getNotifications(limit = 20, page = 1): Promise<NotificationPage> {
  return request<NotificationPage>("get", "", { page, limit });
}

export async function getUnreadCount(): Promise<number> {
  const data = await request<{ unreadCount: number }>("get", "/unread-count");
  return data.unreadCount;
}

export function markNotificationAsRead(id: string): Promise<AppNotification> {
  return request<AppNotification>("patch", `/${id}/read`);
}

export function markAllNotificationsAsRead(): Promise<{ updatedCount: number }> {
  return request<{ updatedCount: number }>("patch", "/read-all");
}