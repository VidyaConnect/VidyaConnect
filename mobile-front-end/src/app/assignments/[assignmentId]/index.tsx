import { useEffect, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { FontAwesome } from "@expo/vector-icons";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { AppHeader, ScreenShell } from "../../../components/layout/AppHeader";
import { colors } from "../../../constants/colors";
import { fetchAssignmentAttachmentUrl, fetchParentAssignments } from "../../../features/assignments/services/assignmentApi";
import type { ParentAssignment } from "../../../types";

export default function AssignmentDetailPage() {
  const { assignmentId, studentId } = useLocalSearchParams<{ assignmentId: string; studentId?: string }>();
  const router = useRouter();
  const [assignment, setAssignment] = useState<ParentAssignment | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchParentAssignments().then((items) => {
      if (active) setAssignment(items.find((item) => item.id === assignmentId) ?? null);
    }).catch((err: unknown) => {
      if (active) setError(err instanceof Error ? err.message : "Could not load assignment");
    });
    return () => { active = false; };
  }, [assignmentId]);

  const status = assignment?.studentStatuses.find((item) => item.studentId === studentId) ?? assignment?.studentStatuses[0];
  return <ScreenShell
    header={<AppHeader title="Assignment Details" subtitle={assignment?.subject} showBack onBack={() => router.back()} align="left" />}
  >
    <ScrollView contentContainerStyle={styles.content}>
      {error ? <View style={styles.card}><Text style={styles.error}>{error}</Text></View> : null}
      {assignment ? <>
        <Text style={styles.title}>{assignment.title}</Text>
        <Text style={styles.meta}>{assignment.subject} · {assignment.teacherName} · {assignment.className}</Text>
        <View style={styles.infoRow}><FontAwesome name="calendar" size={16} color={colors.primary} /><Text style={styles.infoText}>Due {new Date(assignment.dueAt).toLocaleString()}</Text></View>
        {status && <View style={styles.card}><Text style={styles.cardTitle}>{status.child?.name ?? status.studentName}</Text><Text style={styles.description}>Status: {status.status === "COMPLETED" ? "Completed" : status.status === "MISSING" || new Date(assignment.dueAt).getTime() < Date.now() ? "Late" : "To do"}</Text>{status.marks != null && <Text style={styles.description}>Mark: {status.marks}</Text>}{status.feedback && <Text style={styles.description}>Teacher feedback: {status.feedback}</Text>}</View>}
        <View style={styles.card}><Text style={styles.cardTitle}>Instructions</Text><Text style={styles.description}>{assignment.description}</Text></View>
        <View style={styles.card}><Text style={styles.cardTitle}>Supporting materials</Text>{assignment.attachments.length ? assignment.attachments.map((file) => <Pressable key={file.fileId} style={styles.fileRow} onPress={async () => { try { await Linking.openURL(await fetchAssignmentAttachmentUrl(file.fileId)); } catch { setError("Could not open this file. Please try again."); } }}><FontAwesome name="file-pdf-o" size={18} color={colors.danger} /><Text style={styles.fileName}>{file.fileName}</Text><FontAwesome name="external-link" size={14} color={colors.primary} /></Pressable>) : <Text style={styles.description}>No supporting files attached.</Text>}</View>
        <Text style={styles.note}>Students complete work at home and hand answer sheets in at school. Online submission is not enabled.</Text>
      </> : !error ? <View style={styles.card}><Text style={styles.cardTitle}>Loading assignment…</Text></View> : null}
    </ScrollView>
  </ScreenShell>;
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12 }, title: { fontSize: 24, fontWeight: "800", color: colors.navy }, meta: { fontSize: 14, color: colors.textSecondary }, infoRow: { flexDirection: "row", alignItems: "center", gap: 8, marginVertical: 4 }, infoText: { fontSize: 14, fontWeight: "700", color: colors.text }, card: { backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 10 }, cardTitle: { fontSize: 16, fontWeight: "800", color: colors.navy }, description: { fontSize: 14, lineHeight: 21, color: colors.textSecondary }, fileRow: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.background, borderRadius: 10, padding: 12 }, fileName: { flex: 1, fontSize: 14, fontWeight: "600", color: colors.text }, note: { fontSize: 13, lineHeight: 19, color: colors.textSecondary }, error: { color: "#b91c1c" }
});
