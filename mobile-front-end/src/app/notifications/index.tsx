import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../constants/colors";
import { useAuth } from "../../context/AuthContext";
import { getNotifications, markNotificationRead, type MobileNotification } from "../../features/notifications/services/notificationApi";

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export default function NotificationsPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const [notifications, setNotifications] = useState<MobileNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (refresh = false) => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (refresh) setRefreshing(true);
    else setLoading(true);
    try {
      const result = await getNotifications();
      setNotifications(result.notifications);
      setError(null);
    } catch (requestError) {
      setError(requestError && typeof requestError === "object" && "response" in requestError
        ? String((requestError.response as { data?: { message?: string } }).data?.message || "Please try again.")
        : "Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [authLoading, router, user]);

  useFocusEffect(useCallback(() => {
    if (!authLoading) void load();
  }, [authLoading, load]));

  const markRead = async (notification: MobileNotification) => {
    if (!notification.readAt) {
      try {
        await markNotificationRead(notification.id);
        setNotifications((current) => current.map((item) => item.id === notification.id
          ? { ...item, readAt: new Date().toISOString() }
          : item));
      } catch {
        Alert.alert("Unable to update notification", "Please try again.");
        return;
      }
    }

    if (notification.type === "CONSENT" && notification.sourceId) {
      router.push({
        pathname: "/consent/[id]",
        params: { id: notification.sourceId },
      });
    }
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={() => router.canGoBack() ? router.back() : router.replace("/home")} style={styles.backButton} hitSlop={10}>
          <Ionicons name="chevron-back" size={24} color={colors.surface} />
        </Pressable>
        <View style={styles.headerCopy}><Text style={styles.eyebrow}>PARENT PORTAL</Text><Text style={styles.headerTitle}>Notifications</Text></View>
      </View>
      {loading ? <ActivityIndicator style={styles.loader} color={colors.primary} /> : error ? (
        <View style={styles.empty}>
          <Ionicons name="cloud-offline-outline" size={34} color={colors.danger} />
          <Text style={styles.emptyTitle}>Unable to load notifications</Text>
          <Text style={styles.emptyText}>{error}</Text>
          <Pressable style={styles.retry} onPress={() => void load()}><Text style={styles.retryText}>Try again</Text></Pressable>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />}
        >
          {!notifications.length ? (
            <View style={styles.empty}>
              <View style={styles.emptyIcon}><Ionicons name="notifications-off-outline" size={34} color={colors.primary} /></View>
              <Text style={styles.emptyTitle}>No notifications yet</Text>
              <Text style={styles.emptyText}>Important updates from your school will appear here.</Text>
            </View>
          ) : notifications.map((notification) => (
            <Pressable
              key={notification.id}
              style={[styles.card, !notification.readAt && styles.unread]}
              onPress={() => void markRead(notification)}
            >
              <View style={styles.cardIcon}><Ionicons name="notifications-outline" size={19} color={colors.primary} /></View>
              <View style={styles.cardCopy}>
                <Text style={styles.cardTitle}>{notification.title}</Text>
                <Text style={styles.cardMessage}>{notification.message}</Text>
                <Text style={styles.date}>{formatDate(notification.createdAt)}</Text>
              </View>
              {!notification.readAt ? <View style={styles.dot} /> : null}
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingVertical: 13, backgroundColor: colors.header },
  backButton: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.12)" },
  headerCopy: { flex: 1 },
  eyebrow: { color: "#B7C9E8", fontSize: 9, fontWeight: "800", letterSpacing: 1.2 },
  headerTitle: { color: colors.surface, fontSize: 20, fontWeight: "900", marginTop: 1 },
  loader: { marginTop: 40 },
  content: { padding: 16, gap: 12 },
  card: { flexDirection: "row", alignItems: "flex-start", gap: 12, backgroundColor: colors.surface, borderRadius: 15, padding: 15, borderWidth: 1, borderColor: colors.border },
  unread: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  cardIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primaryLight, alignItems: "center", justifyContent: "center" },
  cardCopy: { flex: 1, gap: 4 },
  cardTitle: { color: colors.text, fontSize: 15, fontWeight: "800" },
  cardMessage: { color: colors.textSecondary, lineHeight: 20 },
  date: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary, marginTop: 4 },
  empty: { alignItems: "center", paddingHorizontal: 28, paddingVertical: 70 },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primaryLight, alignItems: "center", justifyContent: "center", marginBottom: 14 },
  emptyTitle: { color: colors.navy, fontSize: 18, fontWeight: "900", marginTop: 12 },
  emptyText: { color: colors.textSecondary, textAlign: "center", lineHeight: 20, marginTop: 7 },
  retry: { backgroundColor: colors.primary, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 11, marginTop: 16 },
  retryText: { color: colors.surface, fontWeight: "800" },
});