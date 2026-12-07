import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AppState } from "react-native";

import {
  getNotifications,
  getUnreadCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "../services/notificationService";
import type { AppNotification } from "../types/notification";

const POLL_INTERVAL_MS = 15000;

interface NotificationContextValue {
  items: AppNotification[];
  unreadCount: number;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
}

const EMPTY: NotificationContextValue = {
  items: [],
  unreadCount: 0,
  isLoading: false,
  error: null,
  refresh: async () => {},
  markAsRead: () => {},
  markAllAsRead: () => {},
};

const NotificationContext = createContext<NotificationContextValue | null>(null);

// userKey = the logged-in user's ID, or null when nobody is logged in.
export function NotificationProvider({
  userKey,
  children,
}: {
  userKey: string | null;
  children: ReactNode;
}) {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Used to ignore answers that arrive after the user has changed.
  const activeKey = useRef<string | null>(null);

  const refresh = useCallback(async () => {
    if (!userKey) {
      return;
    }

    const keyAtStart = userKey;
    const [listResult, countResult] = await Promise.allSettled([
      getNotifications(20),
      getUnreadCount(),
    ]);

    if (activeKey.current !== keyAtStart) {
      return;
    }

    if (listResult.status === "fulfilled") {
      setItems(listResult.value.items);
    }

    if (countResult.status === "fulfilled") {
      setUnreadCount(countResult.value);
    }

    if (listResult.status === "rejected" && countResult.status === "rejected") {
      setError(
        listResult.reason instanceof Error
          ? listResult.reason.message
          : "Unable to load notifications.",
      );
    } else {
      setError(null);
    }
  }, [userKey]);

  useEffect(() => {
    activeKey.current = userKey;

    // Clear everything when the user changes or logs out.
    setItems([]);
    setUnreadCount(0);
    setError(null);

    if (!userKey) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    void refresh().finally(() => {
      if (activeKey.current === userKey) {
        setIsLoading(false);
      }
    });

    const timer = setInterval(() => {
      if (AppState.currentState === "active") {
        void refresh();
      }
    }, POLL_INTERVAL_MS);

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void refresh();
      }
    });

    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [userKey, refresh]);

  const markAsRead = useCallback(
    (id: string) => {
      const target = items.find((n) => n.id === id);
      if (!target || target.isRead) {
        return;
      }

      // Update the screen at once, then tell the server.
      setItems((current) =>
        current.map((n) =>
          n.id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n,
        ),
      );
      setUnreadCount((count) => Math.max(0, count - 1));

      markNotificationAsRead(id).catch(() => {
        void refresh();
      });
    },
    [items, refresh],
  );

  const markAllAsRead = useCallback(() => {
    setItems((current) => current.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);

    markAllNotificationsAsRead().catch(() => {
      void refresh();
    });
  }, [refresh]);

  const value = useMemo<NotificationContextValue>(
    () => ({ items, unreadCount, isLoading, error, refresh, markAsRead, markAllAsRead }),
    [items, unreadCount, isLoading, error, refresh, markAsRead, markAllAsRead],
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

// Outside the provider this returns an empty state, so a screen never crashes.
export function useNotifications(): NotificationContextValue {
  return useContext(NotificationContext) ?? EMPTY;
}