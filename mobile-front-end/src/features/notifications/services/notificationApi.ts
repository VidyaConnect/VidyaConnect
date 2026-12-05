import { notificationApiClient } from "../../../services/api";

export type MobileNotification = {
  id: string;
  title: string;
  message: string;
  type: string;
  sourceId: string | null;
  readAt: string | null;
  createdAt: string;
};

type NotificationResponse = {
  notifications: MobileNotification[];
  unreadCount: number;
};

export async function getNotifications() {
  const response = await notificationApiClient.get<{ data: NotificationResponse }>("/notifications");
  return response.data.data;
}

export async function markNotificationRead(id: string) {
  await notificationApiClient.patch(`/notifications/${id}/read`);
}
