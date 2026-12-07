import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";

import { AppHeader, ScreenShell } from "../../components/layout/AppHeader";
import { colors } from "../../constants/colors";
import { NotificationItem } from "../../features/notifications/components/NotificationItem";
import { useNotifications } from "../../features/notifications/hooks/useNotifications";
import type { AppNotification } from "../../features/notifications/types/notification";

export default function NotificationsScreen() {
  const router = useRouter();
  const { items, unreadCount, isLoading, error, refresh, markAsRead, markAllAsRead } =
    useNotifications();
  const [refreshing, setRefreshing] = useState(false);

  async function handleRefresh() {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }

  function handlePress(item: AppNotification) {
    markAsRead(item.id);
    // TODO: open the related screen by item.type (for example attendance).
  }

  return (
    <ScreenShell
      header={
        <AppHeader
          title="Notifications"
          showBack
          onBack={() => router.back()}
          showNotificationBell={false}
        />
      }
    >
      <View style={styles.toolbar}>
        <Text style={styles.count}>{unreadCount} unread</Text>

        {unreadCount > 0 ? (
          <Pressable onPress={markAllAsRead} hitSlop={8}>
            <Text style={styles.markAll}>Mark all as read</Text>
          </Pressable>
        ) : null}
      </View>

      {isLoading && items.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : error && items.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.errorTitle}>Unable to load notifications</Text>
          <Text style={styles.hint}>{error}</Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <NotificationItem item={item} onPress={handlePress} />
          )}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
          contentContainerStyle={items.length === 0 ? styles.emptyContainer : undefined}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyTitle}>No notifications</Text>
              <Text style={styles.hint}>New notifications will appear here.</Text>
            </View>
          }
        />
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  count: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  markAll: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.primary,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  emptyContainer: {
    flexGrow: 1,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  errorTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.danger,
  },
  hint: {
    marginTop: 6,
    fontSize: 12,
    textAlign: "center",
    color: colors.textMuted,
  },
});