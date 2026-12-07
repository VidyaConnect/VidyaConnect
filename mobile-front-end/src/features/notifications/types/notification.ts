export type NotificationType =
  | "ASSIGNMENT"
  | "ATTENDANCE"
  | "SCHOOL_REQUEST"
  | "LINK_REQUEST"
  | "CONSENT_FORM"
  | "ANNOUNCEMENT";

// A notification as returned by the notification service.
export interface AppNotification {
  id: string;
  type: NotificationType;
  eventType: string;
  title: string;
  message: string;
  entityType: string | null;
  entityId: string | null;
  schoolId: string | null;
  metadata: Record<string, unknown> | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationPage {
  items: AppNotification[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}