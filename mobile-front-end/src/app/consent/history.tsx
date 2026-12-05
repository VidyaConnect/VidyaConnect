import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../constants/colors";
import { useAuth } from "../../context/AuthContext";
import { getParentConsentHistory, type ParentConsentForm } from "../../features/consent/services/consentApi";

function formatDate(value: string | null) {
  if (!value) return "Date unavailable";
  return new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export default function ConsentHistoryPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const [forms, setForms] = useState<ParentConsentForm[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (refresh = false) => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (refresh) setRefreshing(true);
    else setLoading(true);
    try {
      setForms(await getParentConsentHistory());
    } catch (error) {
      const message = error && typeof error === "object" && "response" in error
        ? String((error.response as { data?: { message?: string } }).data?.message || "")
        : "";
      Alert.alert("Unable to load response history", message || "Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [authLoading, router, user]);

  useFocusEffect(useCallback(() => {
    if (!authLoading) void load();
  }, [authLoading, load]));

  const history = useMemo(() => [...forms].sort((a, b) => {
    const first = a.respondedAt ? new Date(a.respondedAt).getTime() : 0;
    const second = b.respondedAt ? new Date(b.respondedAt).getTime() : 0;
    return second - first;
  }), [forms]);

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={() => router.canGoBack() ? router.back() : router.replace("/consent")} style={styles.backButton} hitSlop={10}>
          <Ionicons name="chevron-back" size={24} color={colors.surface} />
        </Pressable>
        <View style={styles.headerCopy}><Text style={styles.eyebrow}>PARENT PORTAL</Text><Text style={styles.headerTitle}>Response History</Text></View>
      </View>
      {loading ? <ActivityIndicator style={styles.loader} color={colors.primary} /> : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />}
        >
          {!history.length ? (
            <View style={styles.empty}>
              <View style={styles.emptyIcon}><Ionicons name="time-outline" size={34} color={colors.primary} /></View>
              <Text style={styles.emptyTitle}>No responses yet</Text>
              <Text style={styles.emptyText}>Your submitted consent responses will appear here.</Text>
            </View>
          ) : history.map((form) => {
            const accepted = form.responseStatus === "ACCEPTED";
            return (
              <Pressable key={`${form.id}:${form.studentId}`} style={styles.card} onPress={() => router.push({ pathname: "/consent/[id]", params: { id: form.id, studentId: form.studentId } })}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle} numberOfLines={2}>{form.title}</Text>
                  <Text style={[styles.status, { color: accepted ? colors.success : colors.danger }]}>{accepted ? "Accepted" : "Declined"}</Text>
                </View>
                <Text style={styles.child}>{form.studentName || "Your child"}</Text>
                <Text style={styles.meta}>Submitted {formatDate(form.respondedAt)}</Text>
                {form.remarks ? <Text style={styles.remarks} numberOfLines={2}>Remarks: {form.remarks}</Text> : null}
              </Pressable>
            );
          })}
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
  empty: { alignItems: "center", paddingHorizontal: 28, paddingVertical: 70 },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primaryLight, alignItems: "center", justifyContent: "center", marginBottom: 14 },
  emptyTitle: { color: colors.navy, fontSize: 18, fontWeight: "900" },
  emptyText: { color: colors.textSecondary, textAlign: "center", lineHeight: 20, marginTop: 7 },
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, gap: 8, borderWidth: 1, borderColor: colors.border },
  cardHeader: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  cardTitle: { flex: 1, color: colors.text, fontSize: 16, fontWeight: "900" },
  status: { fontWeight: "900" },
  child: { color: colors.primary, fontWeight: "700" },
  meta: { color: colors.textSecondary, fontSize: 12 },
  remarks: { color: colors.text, lineHeight: 19 },
});
