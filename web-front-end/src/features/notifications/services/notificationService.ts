import { fetchWithAuth } from '@/services/fetchWithAuth';

import type {
  AppNotification,
  NotificationPage,
} from '../types/notification';

// Same pattern as announcementService.ts: a relative URL that the web app
// forwards to the notification service (see the rewrite/proxy step).
const API_URL = '/api/notifications';

type ApiEnvelope<T> = {
  success: boolean;
  data: T;
  message?: string;
};

function getAuthHeaders(): Record<string, string> {
  // Read the token saved at login (browser only)
  const token =
    typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(url: string, init: RequestInit = {}): Promise<T> {
  let response: Response;

  try {
    response = await fetchWithAuth(url, {
      ...init,
      headers: {
        ...getAuthHeaders(),
        ...((init.headers as Record<string, string>) || {}),
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown network error';
    throw new Error('Network error: Could not reach notification service. ' + message);
  }

  const rawText = await response.text();
  let payload: ApiEnvelope<T> | null = null;

  try {
    payload = rawText ? (JSON.parse(rawText) as ApiEnvelope<T>) : null;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw new Error(payload?.message || rawText || 'Request failed');
  }

  if (!payload || payload.success !== true) {
    throw new Error(payload?.message || 'Unexpected API response');
  }

  return payload.data;
}

export function getNotifications(limit = 10, page = 1): Promise<NotificationPage> {
  return request<NotificationPage>(`${API_URL}?page=${page}&limit=${limit}`, {
    method: 'GET',
  });
}

export async function getUnreadCount(): Promise<number> {
  const data = await request<{ unreadCount: number }>(`${API_URL}/unread-count`, {
    method: 'GET',
  });
  return data.unreadCount;
}

export function markNotificationAsRead(id: string): Promise<AppNotification> {
  return request<AppNotification>(`${API_URL}/${id}/read`, { method: 'PATCH' });
}

export function markAllNotificationsAsRead(): Promise<{ updatedCount: number }> {
  return request<{ updatedCount: number }>(`${API_URL}/read-all`, {
    method: 'PATCH',
  });
}

export function deleteNotification(id: string): Promise<null> {
  return request<null>(`${API_URL}/${id}`, { method: 'DELETE' });
}