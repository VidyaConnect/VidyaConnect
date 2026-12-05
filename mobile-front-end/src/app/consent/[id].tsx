import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../constants/colors";
import { useAuth } from "../../context/AuthContext";
import { getParentConsentForm, respondToConsentForm, type ParentConsentForm } from "../../features/consent/services/consentApi";

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function errorMessage(error: unknown) {
  if (!error || typeof error !== "object" || !("response" in error)) return "Please try again.";
  return String((error.response as { data?: { message?: string } }).data?.message || "Please try again.");
}

export default function ConsentFormDetailsPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const { id, studentId } = useLocalSearchParams<{ id: string; studentId?: string }>();
  const [form, setForm] = useState<ParentConsentForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [remarks, setRemarks] = useState("");
  const goBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace("/consent");
  }, [router]);

  const loadForm = useCallback(async (isRefresh = false) => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const match = await getParentConsentForm(id, studentId || null);
      setForm(match);
      setRemarks(match.remarks || "");
    } catch (error) {
      const message = errorMessage(error);
      if (message.toLowerCase().includes("token") || message.toLowerCase().includes("authorization")) {
        router.replace("/login");
      } else {
        Alert.alert("Unable to load consent form", message, [{ text: "OK", onPress: goBack }]);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [authLoading, goBack, id, router, studentId, user]);

  useFocusEffect(useCallback(() => {
    if (!authLoading) void loadForm();
  }, [authLoading, loadForm]));

  const expired = Boolean(form && !form.responseStatus && (form.formStatus === "CLOSED" || new Date(form.deadline).getTime() <= Date.now()));
  const canRespond = Boolean(form && form.studentId && !form.responseStatus && !expired);

  const submit = (status: "ACCEPTED" | "DECLINED") => {
    if (!form || submitting || !canRespond) return;
    const title = status === "ACCEPTED" ? "Confirm acceptance" : "Confirm decline";
    const message = status === "ACCEPTED"
      ? "You are accepting this consent request for your child."
      : "You are declining this consent request for your child.";
    Alert.alert(title, message, [
      { text: "Cancel", style: "cancel" },
      { text: status === "ACCEPTED" ? "Confirm Acceptance" : "Confirm Decline", style: status === "DECLINED" ? "destructive" : "default", onPress: () => void submitResponse(status) },
    ]);
  };

  const submitResponse = async (status: "ACCEPTED" | "DECLINED") => {
    if (!form?.studentId) return;
    setSubmitting(true);
    try {
      const updated = await respondToConsentForm(form.id, form.studentId, status, remarks);
      router.replace({
        pathname: "/consent/confirmation",
        params: {
          status,
          title: form.title,
          studentName: form.studentName || "Your child",
          respondedAt: updated.respondedAt || new Date().toISOString(),
        },
      });
    } catch (error) {
      Alert.alert("Unable to submit response", errorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <View style={styles.center}><ActivityIndicator color={colors.primary} /></View>;
  if (!form) return null;

  const status = expired ? "Expired" : form.responseStatus === "ACCEPTED" ? "Accepted" : form.responseStatus === "DECLINED" ? "Declined" : "Pending";
  const statusColor = status === "Accepted" ? colors.success : status === "Declined" ? colors.danger : status === "Expired" ? colors.textSecondary : colors.warning;

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={styles.header}>
        <Pressable onPress={goBack} hitSlop={10} style={styles.backButton}><Ionicons name="chevron-back" size={24} color={colors.surface} /></Pressable>
        <View style={styles.headerCopy}><Text style={styles.headerEyebrow}>FORM DETAILS</Text><Text style={styles.headerTitle}>Consent Form</Text></View>
        <View style={styles.headerIcon}><Ionicons name="document-text-outline" size={22} color={colors.surface} /></View>
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadForm(true)} />}
      >
        <View style={styles.card}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>{form.title}</Text>
            <Text style={[styles.status, { color: statusColor }]}>{status}</Text>
          </View>
          <InfoRow icon="person-outline" label="For" value={form.studentName || "Your child"} />
          <InfoRow icon="people-outline" label="Audience" value={form.audience} />
          <InfoRow icon="calendar-outline" label="Response deadline" value={formatDate(form.deadline)} />
          {form.publishedAt ? <InfoRow icon="cloud-done-outline" label="Published" value={formatDate(form.publishedAt)} /> : null}
        </View>

        <Section title="About this activity" text={form.description} />
        {form.instructions ? <Section title="Instructions" text={form.instructions} /> : null}

        {form.responseStatus ? (
          <View style={styles.responseCard}>
            <Text style={styles.sectionTitle}>Previous response</Text>
            <Text style={[styles.responseStatus, { color: statusColor }]}>{form.responseStatus === "ACCEPTED" ? "Accepted" : "Declined"}</Text>
            {form.respondedAt ? <Text style={styles.meta}>Submitted {formatDate(form.respondedAt)}</Text> : null}
            {form.remarks ? <Text style={styles.remarks}>Remarks: {form.remarks}</Text> : null}
          </View>
        ) : null}

        {canRespond ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Your response</Text>
            <Text style={styles.help}>Please respond before the deadline. Remarks are optional.</Text>
            <TextInput
              value={remarks}
              onChangeText={setRemarks}
              placeholder="Add optional remarks"
              placeholderTextColor={colors.textMuted}
              multiline
              maxLength={500}
              style={styles.input}
            />
            <View style={styles.actions}>
              <Pressable disabled={submitting} style={[styles.button, styles.declineButton]} onPress={() => submit("DECLINED")}>
                {submitting ? <ActivityIndicator color={colors.danger} /> : <Text style={styles.declineText}>Decline Consent</Text>}
              </Pressable>
              <Pressable disabled={submitting} style={[styles.button, styles.acceptButton]} onPress={() => submit("ACCEPTED")}>
                {submitting ? <ActivityIndicator color={colors.surface} /> : <Text style={styles.acceptText}>Accept Consent</Text>}
              </Pressable>
            </View>
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ComponentProps<typeof Ionicons>["name"]; label: string; value: string }) {
  return <View style={styles.infoRow}><Ionicons name={icon} size={18} color={colors.primary} /><Text style={styles.infoLabel}>{label}</Text><Text style={styles.infoValue}>{value}</Text></View>;
}

function Section({ title, text }: { title: string; text: string }) {
  return <View style={styles.section}><Text style={styles.sectionTitle}>{title}</Text><Text style={styles.body}>{text}</Text></View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  header: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingVertical: 13, backgroundColor: colors.header },
  backButton: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.12)" },
  headerCopy: { flex: 1 },
  headerEyebrow: { color: "#B7C9E8", fontSize: 9, fontWeight: "800", letterSpacing: 1.2 },
  headerTitle: { color: colors.surface, fontSize: 20, fontWeight: "900", marginTop: 1 },
  headerIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.12)" },
  content: { padding: 16, gap: 14 },
  card: { backgroundColor: colors.surface, borderRadius: 17, padding: 17, gap: 12, borderWidth: 1, borderColor: colors.border, shadowColor: colors.navy, shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  titleRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  title: { flex: 1, color: colors.text, fontSize: 21, fontWeight: "900" },
  status: { fontWeight: "800", paddingTop: 3 },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  infoLabel: { color: colors.textSecondary, fontSize: 13 },
  infoValue: { flex: 1, color: colors.text, fontSize: 13, fontWeight: "700", textAlign: "right" },
  section: { backgroundColor: colors.surface, borderRadius: 14, padding: 16, gap: 8 },
  sectionTitle: { color: colors.navy, fontSize: 16, fontWeight: "800" },
  body: { color: colors.text, lineHeight: 22 },
  responseCard: { backgroundColor: colors.primaryLight, borderRadius: 14, padding: 16, gap: 6 },
  responseStatus: { fontSize: 18, fontWeight: "900" },
  meta: { color: colors.textSecondary, fontSize: 12 },
  remarks: { color: colors.text, marginTop: 4 },
  help: { color: colors.textSecondary, fontSize: 13 },
  input: { minHeight: 88, borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 12, color: colors.text, textAlignVertical: "top" },
  actions: { flexDirection: "row", gap: 10 },
  button: { flex: 1, alignItems: "center", borderRadius: 10, paddingVertical: 13 },
  declineButton: { backgroundColor: colors.dangerSoft, borderWidth: 1, borderColor: colors.danger },
  acceptButton: { backgroundColor: colors.primary },
  declineText: { color: colors.danger, fontWeight: "800", textAlign: "center" },
  acceptText: { color: colors.surface, fontWeight: "800", textAlign: "center" },
});
