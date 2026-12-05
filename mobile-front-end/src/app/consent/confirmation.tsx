import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "../../constants/colors";

function formatDate(value: string | undefined) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export default function ConsentConfirmationPage() {
  const router = useRouter();
  const params = useLocalSearchParams<{ status?: string; title?: string; studentName?: string; respondedAt?: string }>();
  const accepted = params.status === "ACCEPTED";
  const submittedDate = formatDate(params.respondedAt);

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>PARENT PORTAL</Text>
        <Text style={styles.headerTitle}>Response submitted</Text>
      </View>
      <View style={styles.content}>
        <View style={[styles.icon, { backgroundColor: accepted ? colors.successSoft : colors.dangerSoft }]}>
          <Ionicons name={accepted ? "checkmark-circle-outline" : "close-circle-outline"} size={54} color={accepted ? colors.success : colors.danger} />
        </View>
        <Text style={styles.title}>{accepted ? "Consent Accepted" : "Response Submitted"}</Text>
        <Text style={styles.message}>
          {accepted ? "Consent accepted successfully." : "Your response has been submitted successfully."}
        </Text>
        <View style={styles.card}>
          <Text style={styles.formTitle}>{params.title || "Consent form"}</Text>
          <Text style={styles.child}>{params.studentName || "Your child"}</Text>
          {submittedDate ? <Text style={styles.date}>Submitted {submittedDate}</Text> : null}
        </View>
        <Pressable style={styles.button} onPress={() => router.replace("/consent")}>
          <Text style={styles.buttonText}>Return to Consent Forms</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { backgroundColor: colors.header, paddingHorizontal: 20, paddingVertical: 18 },
  eyebrow: { color: "#B7C9E8", fontSize: 9, fontWeight: "800", letterSpacing: 1.2 },
  headerTitle: { color: colors.surface, fontSize: 20, fontWeight: "900", marginTop: 2 },
  content: { flex: 1, alignItems: "center", padding: 24, paddingTop: 72 },
  icon: { width: 96, height: 96, borderRadius: 48, alignItems: "center", justifyContent: "center" },
  title: { color: colors.navy, fontSize: 23, fontWeight: "900", textAlign: "center", marginTop: 20 },
  message: { color: colors.textSecondary, textAlign: "center", marginTop: 8, lineHeight: 21 },
  card: { width: "100%", backgroundColor: colors.surface, borderRadius: 16, padding: 18, marginTop: 28, borderWidth: 1, borderColor: colors.border, gap: 7 },
  formTitle: { color: colors.text, fontSize: 16, fontWeight: "800" },
  child: { color: colors.primary, fontWeight: "700" },
  date: { color: colors.textSecondary, fontSize: 12 },
  button: { width: "100%", alignItems: "center", backgroundColor: colors.primary, borderRadius: 11, paddingVertical: 14, marginTop: 20 },
  buttonText: { color: colors.surface, fontWeight: "800" },
});
