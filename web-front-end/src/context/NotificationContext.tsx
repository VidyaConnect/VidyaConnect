'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { useAuth } from '@/features/auth/hooks/userAuth';
import { getAnnouncements } from '@/features/announcements/services/announcementService';
import type { Announcement } from '@/features/announcements/types/announcement';
import {
  getNotifications,
  getUnreadCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '@/features/notifications/services/notificationService';
import type {
  AppNotification,
  BellItem,
  NotificationType,
} from '@/features/notifications/types/notification';

// Each role opens its own announcements page.
// The system admin has no announcement notifications.
const ANNOUNCEMENT_ROUTES: Record<string, string> = {
  TEACHER: '/announcements/teacher-feed',
  SCHOOL_ADMIN: '/announcements',
};

// Only these roles see announcements in the bell.
const ANNOUNCEMENT_ROLES = ['TEACHER', 'SCHOOL_ADMIN'];

// Stopgap until announcements are sent as real notification events:
// show only recent announcements, and not too many.
const ANNOUNCEMENT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_ANNOUNCEMENTS = 10;

// Where a click on a notification goes. null = just mark it as read.
// TODO: SCHOOL_REQUEST for ADMIN, once that page exists.
function getNotificationHref(
  type: NotificationType,
  role: string | undefined,
): string | null {
  if (type === 'LINK_REQUEST' && (role === 'TEACHER' || role === 'SCHOOL_ADMIN')) {
    return '/parent-requests/teacher';
  }

  return null;
}

interface NotificationContextValue {
  items: BellItem[];
  unreadCount: number;
  isLoading: boolean;
  error: string | null;
  markAsRead: (item: BellItem) => void;
  markAllAsRead: () => void;
  refreshNotifications: () => Promise<void>;
}

const NotificationContext =
  createContext<NotificationContextValue | undefined>(undefined);

const POLL_INTERVAL_MS = 15000;

// Announcements are not stored in the notification service yet,
// so their read state is still kept in this browser.
const READ_STORAGE_KEY = 'vidyaconnect_read_notifications';

function getReadIds(): string[] {
  if (typeof window === 'undefined') {
    return [];
  }

  try {
    const stored = window.localStorage.getItem(READ_STORAGE_KEY);

    if (!stored) {
      return [];
    }

    const parsed = JSON.parse(stored);

    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

function saveReadIds(ids: string[]) {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(ids));
}

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [serverUnreadCount, setServerUnreadCount] = useState(0);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { user } = useAuth();
  const role = user?.role;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setReadIds(getReadIds());
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const refreshNotifications = useCallback(async () => {
    const [notificationsResult, countResult, announcementsResult] =
      await Promise.allSettled([
        getNotifications(10),
        getUnreadCount(),
        getAnnouncements(),
      ]);

    if (notificationsResult.status === 'fulfilled') {
      setNotifications(notificationsResult.value.items);
    }

    if (countResult.status === 'fulfilled') {
      setServerUnreadCount(countResult.value);
    }

    if (announcementsResult.status === 'fulfilled') {
      const oldest = Date.now() - ANNOUNCEMENT_WINDOW_MS;

      setAnnouncements(
        announcementsResult.value
          .filter(
            (announcement) =>
              announcement.status === 'published' &&
              new Date(announcement.publishDate).getTime() >= oldest,
          )
          .sort(
            (a, b) =>
              new Date(b.publishDate).getTime() -
              new Date(a.publishDate).getTime(),
          )
          .slice(0, MAX_ANNOUNCEMENTS),
      );
    }

    const allFailed =
      notificationsResult.status === 'rejected' &&
      countResult.status === 'rejected' &&
      announcementsResult.status === 'rejected';

    if (allFailed) {
      const reason = notificationsResult.reason;
      setError(
        reason instanceof Error ? reason.message : 'Unable to load notifications.',
      );
    } else {
      setError(null);
    }

    setIsLoading(false);
  }, []);

  useEffect(() => {
    const initialLoad = window.setTimeout(() => {
      void refreshNotifications();
    }, 0);

    const interval = window.setInterval(() => {
      void refreshNotifications();
    }, POLL_INTERVAL_MS);

    return () => {
      window.clearTimeout(initialLoad);
      window.clearInterval(interval);
    };
  }, [refreshNotifications]);

  // Only teachers and school admins see announcements in the bell.
  const visibleAnnouncements = useMemo(
    () =>
      role && ANNOUNCEMENT_ROLES.includes(role) ? announcements : [],
    [announcements, role],
  );

  const markAsRead = useCallback(
    (item: BellItem) => {
      if (item.isRead) {
        return;
      }

      if (item.source === 'announcement') {
        setReadIds((current) => {
          if (current.includes(item.id)) {
            return current;
          }

          const updated = [...current, item.id];
          saveReadIds(updated);
          return updated;
        });
        return;
      }

      // Update the screen immediately, then tell the server.
      setNotifications((current) =>
        current.map((notification) =>
          notification.id === item.id
            ? { ...notification, isRead: true, readAt: new Date().toISOString() }
            : notification,
        ),
      );
      setServerUnreadCount((count) => Math.max(0, count - 1));

      markNotificationAsRead(item.id).catch(() => {
        void refreshNotifications();
      });
    },
    [refreshNotifications],
  );

  const markAllAsRead = useCallback(() => {
    setNotifications((current) =>
      current.map((notification) => ({ ...notification, isRead: true })),
    );
    setServerUnreadCount(0);

    setReadIds((current) => {
      const allIds = visibleAnnouncements.map((announcement) => announcement.id);
      const updated = Array.from(new Set([...current, ...allIds]));
      saveReadIds(updated);
      return updated;
    });

    markAllNotificationsAsRead().catch(() => {
      void refreshNotifications();
    });
  }, [visibleAnnouncements, refreshNotifications]);

  const items = useMemo<BellItem[]>(() => {
    const fromNotifications = notifications.map(
      (notification): BellItem => ({
        key: `n:${notification.id}`,
        source: 'notification',
        id: notification.id,
        title: notification.title,
        message: notification.message,
        createdAt: notification.createdAt,
        isRead: notification.isRead,
        href: getNotificationHref(notification.type, role),
        type: notification.type,
      }),
    );

    const fromAnnouncements = visibleAnnouncements.map(
      (announcement): BellItem => ({
        key: `a:${announcement.id}`,
        source: 'announcement',
        id: announcement.id,
        title: announcement.title,
        message: announcement.content,
        createdAt: announcement.publishDate,
        isRead: readIds.includes(announcement.id),
        href: (role && ANNOUNCEMENT_ROUTES[role]) || null,
      }),
    );

    return [...fromNotifications, ...fromAnnouncements].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [notifications, visibleAnnouncements, readIds, role]);

  const unreadCount = useMemo(() => {
    const unreadAnnouncements = visibleAnnouncements.filter(
      (announcement) => !readIds.includes(announcement.id),
    ).length;

    return serverUnreadCount + unreadAnnouncements;
  }, [serverUnreadCount, visibleAnnouncements, readIds]);

  const value = useMemo<NotificationContextValue>(
    () => ({
      items,
      unreadCount,
      isLoading,
      error,
      markAsRead,
      markAllAsRead,
      refreshNotifications,
    }),
    [
      items,
      unreadCount,
      isLoading,
      error,
      markAsRead,
      markAllAsRead,
      refreshNotifications,
    ],
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);

  if (!context) {
    throw new Error('useNotifications must be used inside NotificationProvider');
  }

  return context;
}