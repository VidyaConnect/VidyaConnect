import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../constants/colors";
import { useAuth } from "../../context/AuthContext";
import { getParentConsentForms, type ParentConsentForm } from "../../features/consent/services/consentApi";

type Filter = "ALL" | "PENDING" | "ACCEPTED" | "DECLINED" | "EXPIRED";

function isExpired(form: ParentConsentForm) {
  return !form.responseStatus && (form.formStatus === "CLOSED" || new Date(form.deadline).getTime() <= Date.now());
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export default function ConsentFormsPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const [forms, setForms] = useState<ParentConsentForm[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("ALL");

  const loadForms = useCallback(async (isRefresh = false) => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      setForms(await getParentConsentForms());
      setError(null);
    } catch (error) {
      const message = error && typeof error === "object" && "response" in error
        ? String((error.response as { data?: { message?: string } }).data?.message || "")
        : "";
      if (message.toLowerCase().includes("token") || message.toLowerCase().includes("authorization")) {
        router.replace("/login");
        return;
      }
      setError(message || "Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [authLoading, router, user]);

  useFocusEffect(useCallback(() => {
    if (!authLoading) void loadForms();
  }, [authLoading, loadForms]));

  const filteredForms = useMemo(() => forms.filter((form) => {
    if (filter === "ALL") return true;
    if (filter === "EXPIRED") return isExpired(form);
    if (filter === "PENDING") return !form.responseStatus && !isExpired(form);
    return form.responseStatus === filter;
  }), [filter, forms]);

  const counts = useMemo(() => ({
    total: forms.length,
    pending: forms.filter((form) => !form.responseStatus && !isExpired(form)).length,
    accepted: forms.filter((form) => form.responseStatus === "ACCEPTED").length,
    declined: forms.filter((form) => form.responseStatus === "DECLINED").length,
    expired: forms.filter(isExpired).length,
  }), [forms]);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/home");
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={goBack} hitSlop={10} style={styles.backButton}><Ionicons name="chevron-back" size={24} color={colors.surface} /></Pressable>
        <View style={styles.headerCopy}>
          <Text style={styles.headerEyebrow}>PARENT PORTAL</Text>
          <Text style={styles.headerTitle}>Consent Forms</Text>
        </View>
        <View style={styles.headerIcon}><Ionicons name="document-text-outline" size={22} color={colors.surface} /></View>
      </View>
      {loading ? <ActivityIndicator style={styles.loader} color={colors.primary} /> : error ? (
        <View style={styles.errorState}>
          <View style={styles.errorIcon}><Ionicons name="cloud-offline-outline" size={32} color={colors.danger} /></View>
          <Text style={styles.emptyTitle}>Unable to load consent forms</Text>
          <Text style={styles.emptyText}>{error}</Text>
          <Pressable style={styles.retryButton} onPress={() => void loadForms()}>
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadForms(true)} />}
        >
          <View style={styles.hero}>
            <View style={styles.heroIcon}><Ionicons name="shield-checkmark-outline" size={28} color={colors.surface} /></View>
            <View style={styles.heroCopy}>
              <Text style={styles.heroTitle}>Your child’s permissions</Text>
              <Text style={styles.heroText}>Review school activities and respond securely in one place.</Text>
            </View>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.summaryRow}>
            <Summary label="Total" value={counts.total} color={colors.primary} icon="documents-outline" />
            <Summary label="Pending" value={counts.pending} color={colors.warning} icon="time-outline" />
            <Summary label="Accepted" value={counts.accepted} color={colors.success} />
            <Summary label="Declined" value={counts.declined} color={colors.danger} />
            <Summary label="Expired" value={counts.expired} color={colors.textSecondary} />
          </ScrollView>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
            {(["ALL", "PENDING", "ACCEPTED", "DECLINED", "EXPIRED"] as Filter[]).map((value) => (
              <Pressable key={value} onPress={() => setFilter(value)} style={[styles.filter, filter === value && styles.filterActive]}>
                <Text style={[styles.filterText, filter === value && styles.filterTextActive]}>{value[0] + value.slice(1).toLowerCase()}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <Pressable style={styles.historyLink} onPress={() => router.push("/consent/history")}>
            <Ionicons name="time-outline" size={16} color={colors.primary} />
            <Text style={styles.historyLinkText}>View response history</Text>
            <Ionicons name="chevron-forward" size={15} color={colors.primary} />
          </Pressable>
          {!filteredForms.length ? <EmptyState filtered={Boolean(forms.length)} /> : filteredForms.map((form) => {
            const key = `${form.id}:${form.studentId}`;
            const expired = isExpired(form);
            return (
              <Pressable key={key} style={styles.card} onPress={() => router.push({
                pathname: "/consent/[id]",
                params: form.studentId
                  ? { id: form.id, studentId: form.studentId }
                  : { id: form.id },
              })}>
                <View style={styles.cardHeader}>
                  <Text style={styles.title} numberOfLines={2}>{form.title}</Text>
                  <StatusBadge form={form} expired={expired} />
                </View>
                <Text style={styles.child}><Ionicons name="person-outline" size={14} /> {form.studentName || "Your child"}</Text>
                <Text style={styles.description} numberOfLines={2}>{form.description}</Text>
                <Text style={styles.deadline}><Ionicons name="calendar-outline" size={14} /> Response deadline: {formatDate(form.deadline)}</Text>
                <Text style={styles.viewDetails}>View details <Ionicons name="chevron-forward" size={14} /></Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

function Summary({ label, value, color, icon = "ellipse-outline" }: { label: string; value: number; color: string; icon?: React.ComponentProps<typeof Ionicons>["name"] }) {
  return <View style={styles.summary}><View style={[styles.summaryIcon, { backgroundColor: `${color}18` }]}><Ionicons name={icon} size={15} color={color} /></View><Text style={[styles.summaryValue, { color }]}>{value}</Text><Text style={styles.summaryLabel}>{label}</Text></View>;
}

function StatusBadge({ form, expired }: { form: ParentConsentForm; expired: boolean }) {
  const status = expired ? "EXPIRED" : form.responseStatus || "PENDING";
  const style = status === "ACCEPTED" ? styles.accepted : status === "DECLINED" ? styles.declined : status === "EXPIRED" ? styles.expired : styles.pending;
  const icon = status === "ACCEPTED" ? "checkmark-circle-outline" : status === "DECLINED" ? "close-circle-outline" : status === "EXPIRED" ? "time-outline" : "alert-circle-outline";
  return <View style={[styles.statusBadge, style]}><Ionicons name={icon} size={13} /><Text style={styles.statusText}>{status[0] + status.slice(1).toLowerCase()}</Text></View>;
}

function EmptyState({ filtered }: { filtered: boolean }) {
  return <View style={styles.emptyState}><View style={styles.emptyIcon}><Ionicons name={filtered ? "filter-outline" : "document-text-outline"} size={34} color={colors.primary} /></View><Text style={styles.emptyTitle}>{filtered ? "Nothing here yet" : "No consent forms yet"}</Text><Text style={styles.emptyText}>{filtered ? "Try another status filter to see more forms." : "When your child’s school sends a consent request, it will appear here."}</Text></View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingVertical: 13, backgroundColor: colors.header },
  backButton: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.12)" },
  headerCopy: { flex: 1 },
  headerEyebrow: { color: "#B7C9E8", fontSize: 9, fontWeight: "800", letterSpacing: 1.2 },
  headerTitle: { color: colors.surface, fontSize: 20, fontWeight: "900", marginTop: 1 },
  headerIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.12)" },
  loader: { marginTop: 40 },
  content: { padding: 16, paddingBottom: 30, gap: 14 },
  hero: { flexDirection: "row", alignItems: "center", backgroundColor: colors.primary, borderRadius: 18, padding: 17, gap: 13, shadowColor: colors.primary, shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 3 },
  heroIcon: { width: 52, height: 52, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.16)", alignItems: "center", justifyContent: "center" },
  heroCopy: { flex: 1, gap: 4 },
  heroTitle: { color: colors.surface, fontSize: 17, fontWeight: "900" },
  heroText: { color: "#D6F4EF", fontSize: 12, lineHeight: 18 },
  summaryRow: { flexDirection: "row", gap: 8 },
  summary: { width: 76, backgroundColor: colors.surface, borderRadius: 14, paddingVertical: 10, alignItems: "center", borderWidth: 1, borderColor: colors.border },
  summaryIcon: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  summaryValue: { fontSize: 19, fontWeight: "900" },
  summaryLabel: { color: colors.textSecondary, fontSize: 10, marginTop: 2 },
  filters: { gap: 8, paddingVertical: 2 },
  filter: { borderWidth: 1, borderColor: colors.border, borderRadius: 20, paddingHorizontal: 13, paddingVertical: 8, backgroundColor: colors.surface },
  filterActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { color: colors.textSecondary, fontSize: 12, fontWeight: "700" },
  filterTextActive: { color: colors.surface },
  emptyState: { alignItems: "center", paddingHorizontal: 28, paddingVertical: 58 },
  errorState: { alignItems: "center", paddingHorizontal: 28, paddingVertical: 70 },
  errorIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.dangerSoft, alignItems: "center", justifyContent: "center", marginBottom: 14 },
  retryButton: { backgroundColor: colors.primary, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 11, marginTop: 16 },
  retryText: { color: colors.surface, fontWeight: "800" },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primaryLight, alignItems: "center", justifyContent: "center", marginBottom: 14 },
  emptyTitle: { color: colors.navy, fontSize: 18, fontWeight: "900" },
  emptyText: { color: colors.textSecondary, textAlign: "center", lineHeight: 20, marginTop: 7 },
  card: { backgroundColor: colors.surface, borderRadius: 17, padding: 16, gap: 10, borderWidth: 1, borderColor: colors.border, shadowColor: colors.navy, shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  title: { flex: 1, color: colors.text, fontSize: 17, lineHeight: 22, fontWeight: "900" },
  cardHeader: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  child: { color: colors.primary, fontWeight: "700" },
  description: { color: colors.text, lineHeight: 21 },
  instructions: { color: colors.textSecondary, fontStyle: "italic" },
  deadline: { color: colors.textSecondary, fontSize: 12 },
  viewDetails: { color: colors.primary, fontWeight: "900", fontSize: 13, alignSelf: "flex-end" },
  historyLink: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 4 },
  historyLinkText: { color: colors.primary, fontWeight: "800", fontSize: 13 },
  statusBadge: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 20, paddingHorizontal: 9, paddingVertical: 5 },
  statusText: { fontSize: 11, fontWeight: "900" },
  accepted: { color: colors.success, backgroundColor: colors.successSoft },
  declined: { color: colors.danger, backgroundColor: colors.dangerSoft },
  pending: { color: colors.warning, backgroundColor: colors.warningSoft },
  expired: { color: colors.textSecondary, backgroundColor: colors.mutedSoft },
});
