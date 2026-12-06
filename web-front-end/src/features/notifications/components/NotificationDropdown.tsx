'use client';

import { useEffect } from 'react';
import Link from 'next/link';

import { useAuth } from '@/features/auth/hooks/userAuth';
import { useNotifications } from '@/context/NotificationContext';
import type { BellItem } from '@/features/notifications/types/notification';

function timeAgo(dateString: string) {
  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const diff = Date.now() - date.getTime();

  const minutes = Math.floor(diff / (1000 * 60));

  if (minutes < 1) {
    return 'Just now';
  }

  if (minutes < 60) {
    return `${minutes} min${minutes === 1 ? '' : 's'} ago`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  }

  const days = Math.floor(hours / 24);

  return `${days} day${days === 1 ? '' : 's'} ago`;
}

function ItemContent({ item }: { item: BellItem }) {
  return (
    <div className="flex gap-3">
      <div
        className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
          item.isRead ? 'bg-slate-300' : 'bg-blue-500'
        }`}
      />

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="line-clamp-1 text-sm font-semibold text-slate-900">
            {item.title}
          </p>

          <span className="shrink-0 text-[10px] text-slate-400">
            {timeAgo(item.createdAt)}
          </span>
        </div>

        <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">
          {item.message}
        </p>

        {item.source === 'announcement' && (
          <span className="mt-1 inline-block text-[10px] font-medium uppercase tracking-wide text-slate-400">
            Announcement
          </span>
        )}
      </div>
    </div>
  );
}

export default function NotificationDropdown({
  onClose,
}: {
  onClose: () => void;
}) {
  const {
    items,
    unreadCount,
    isLoading,
    error,
    markAsRead,
    markAllAsRead,
    refreshNotifications,
  } = useNotifications();

  // Fetch fresh data every time the dropdown is opened.
  useEffect(() => {
    void refreshNotifications();
  }, [refreshNotifications]);

  // The footer link goes to the announcements page of the user's own role.
  const { user } = useAuth();
  const announcementsHref =
    user?.role === 'TEACHER'
      ? '/announcements/teacher-feed'
      : user?.role === 'SCHOOL_ADMIN'
        ? '/announcements'
        : null;

  const recentItems = items.slice(0, 8);

  return (
    <div className="absolute right-0 top-12 z-50 w-90 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Notifications
          </h3>

          <p className="text-xs text-slate-500">{unreadCount} unread</p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllAsRead}
            className="text-xs font-medium text-blue-600 hover:text-blue-800"
          >
            Mark all as read
          </button>
        )}
      </div>

      {isLoading && (
        <div className="p-6 text-center text-sm text-slate-500">
          Loading notifications...
        </div>
      )}

      {!isLoading && error && (
        <div className="p-5 text-center">
          <p className="text-sm font-medium text-red-600">
            Unable to load notifications
          </p>

          <p className="mt-1 text-xs text-slate-500">{error}</p>
        </div>
      )}

      {!isLoading && !error && recentItems.length === 0 && (
        <div className="p-8 text-center">
          <p className="text-sm font-medium text-slate-700">No notifications</p>

          <p className="mt-1 text-xs text-slate-400">
            New notifications will appear here.
          </p>
        </div>
      )}

      {!isLoading && !error && recentItems.length > 0 && (
        <div className="max-h-105 overflow-y-auto">
          {recentItems.map((item) => {
            const rowClass = `block w-full border-b border-slate-100 px-4 py-3 text-left transition hover:bg-slate-50 ${
              item.isRead ? '' : 'bg-blue-50/40'
            }`;

            if (item.href) {
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  onClick={() => {
                    markAsRead(item);
                    onClose();
                  }}
                  className={rowClass}
                >
                  <ItemContent item={item} />
                </Link>
              );
            }

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => markAsRead(item)}
                className={rowClass}
              >
                <ItemContent item={item} />
              </button>
            );
          })}
        </div>
      )}

      {announcementsHref && (
        <div className="border-t border-slate-100 px-4 py-3">
          <Link
            href={announcementsHref}
            onClick={onClose}
            className="block text-center text-xs font-semibold text-blue-600 hover:text-blue-800"
          >
            View all announcements
          </Link>
        </div>
      )}
    </div>
  );
}