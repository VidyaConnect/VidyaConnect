import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "expo-router";
import { FontAwesome } from "@expo/vector-icons";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppHeader, ScreenShell } from "../../components/layout/AppHeader";
import { BottomTabBar } from "../../components/layout/BottomTabBar";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { colors } from "../../constants/colors";
import { useAuth } from "../../context/AuthContext";
import { fetchParentAssignments, fetchParentChildren, type ParentChild } from "../../features/assignments/services/assignmentApi";
import type { ParentAssignment } from "../../types";

function assignmentState(assignment: ParentAssignment, studentId?: string) {
  const statuses = assignment.studentStatuses.filter((status) => !studentId || status.studentId === studentId);
  if (statuses.length && statuses.every((status) => status.status === "COMPLETED")) return "Completed";
  if (statuses.some((status) => status.status === "MISSING") || new Date(assignment.dueAt).getTime() < Date.now()) return "Late";
  return "To do";
}

const badgeStyle = {
  "To do": { background: colors.pendingSoft, color: colors.pendingText },
  Completed: { background: colors.markedSoft, color: colors.markedText },
  Late: { background: "#fff7ed", color: "#c2410c" }
} as const;

export default function AssignmentsPage() {
  const { user, isInitialized } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<ParentAssignment[]>([]);
  const [children, setChildren] = useState<ParentChild[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [assignments, linkedChildren] = await Promise.all([fetchParentAssignments(), fetchParentChildren()]);
      setItems(assignments);
      // Use the class roster name carried by published assignment snapshots,
      // matched by class and roll number, so parent and teacher portals agree.
      setChildren(linkedChildren.map((child) => {
        const rosterEntry = assignments.flatMap((assignment) => assignment.studentStatuses)
          .find((status) => status.studentId === child.id);
        return rosterEntry ? { ...child, name: rosterEntry.studentName } : child;
      }));
    }
    catch (err) { setError(err instanceof Error ? err.message : "Could not load assignments"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (!isInitialized) return;
    if (user?.role !== "parent") { setLoading(false); return; }
    void load();
  }, [isInitialized, user, load]);

  const studentIds = useMemo(() => [...new Set(items.flatMap((item) => item.studentStatuses.map((s) => s.studentId)))], [items]);
  const [selectedStudent, setSelectedStudent] = useState("");
  const visible = useMemo(() => items.filter((item) => !selectedStudent || item.studentStatuses.some((s) => s.studentId === selectedStudent)), [items, selectedStudent]);
  const counts = useMemo(() => ({ todo: visible.filter((a) => assignmentState(a, selectedStudent) === "To do").length, completed: visible.filter((a) => assignmentState(a, selectedStudent) === "Completed").length, late: visible.filter((a) => assignmentState(a, selectedStudent) === "Late").length }), [visible, selectedStudent]);

  if (!isInitialized || !user) {
    return <View style={[styles.gate, { paddingTop: insets.top + 24 }]}><FontAwesome name="lock" size={36} color={colors.primary} /><Text style={styles.gateTitle}>Sign in required</Text><Text style={styles.gateText}>Sign in with a parent account to view your child’s assignments.</Text><PrimaryButton label="Go to login" onPress={() => router.replace("/login")} /></View>;
  }
  if (user.role !== "parent") {
    return <View style={[styles.gate, { paddingTop: insets.top + 24 }]}><FontAwesome name="graduation-cap" size={36} color={colors.primary} /><Text style={styles.gateTitle}>Parent view only</Text><PrimaryButton label="Back to Attendance" onPress={() => router.replace("/attendance")} /></View>;
  }

  const selectedChild = children.find((child) => child.id === selectedStudent);
  const subtitle = selectedChild ? `${selectedChild.name}${selectedChild.className ? ` · ${selectedChild.className}` : ""}` : children.length ? children.map((child) => child.name).join(", ") : "Assignments shared by your child’s teachers";

  return <ScreenShell
    header={<AppHeader title="My Assignments" subtitle={subtitle} align="left" />}
    tabBar={<BottomTabBar active="assignments" />}
  >
    <ScrollView contentContainerStyle={styles.content}>
      {children.length > 1 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.childFilters}>
        <Pressable onPress={() => setSelectedStudent("")} style={[styles.childChip, !selectedStudent && styles.childChipSelected]}><Text style={[styles.childChipText, !selectedStudent && styles.childChipTextSelected]}>All children</Text></Pressable>
        {children.map((child) => <Pressable key={child.id} onPress={() => setSelectedStudent(child.id)} style={[styles.childChip, selectedStudent === child.id && styles.childChipSelected]}><Text style={[styles.childChipText, selectedStudent === child.id && styles.childChipTextSelected]}>{child.name}</Text></Pressable>)}
      </ScrollView>}
      <View style={styles.summaryRow}>{[[String(counts.todo), "To do"], [String(counts.completed), "Completed"], [String(counts.late), "Late"]].map(([number, label]) => <View key={label} style={styles.summaryCard}><Text style={styles.summaryNumber}>{number}</Text><Text style={styles.summaryLabel}>{label}</Text></View>)}</View>
      <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Assignments</Text><Text style={styles.filterText}>{visible.length} total</Text></View>
      {loading && <Text style={styles.message}>Loading assignments…</Text>}
      {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text><PrimaryButton label="Try again" onPress={() => void load()} /></View> : null}
      {!loading && !error && visible.length === 0 && <View style={styles.empty}><FontAwesome name="book" size={28} color={colors.textMuted} /><Text style={styles.emptyTitle}>No published assignments yet</Text><Text style={styles.message}>New work from your child’s teacher will appear here.</Text></View>}
      {visible.map((assignment) => {
        const state = assignmentState(assignment, selectedStudent);
        const badge = badgeStyle[state];
        const child = selectedStudent ? assignment.studentStatuses.find((s) => s.studentId === selectedStudent)?.child : null;
        const childLabel = child ? `${child.name}${child.className ? ` · ${child.className}` : ""}` : `All ${assignment.studentStatuses.length} children · ${assignment.className}`;
        return <Pressable key={assignment.id} style={styles.assignmentCard} onPress={() => router.push(selectedStudent ? `/assignments/${assignment.id}?studentId=${encodeURIComponent(selectedStudent)}` : `/assignments/${assignment.id}`)}>
          <View style={styles.cardTop}><View style={[styles.statusBadge, { backgroundColor: badge.background }]}><Text style={[styles.statusText, { color: badge.color }]}>{state}</Text></View><FontAwesome name="chevron-right" size={14} color={colors.textMuted} /></View>
          <Text style={styles.assignmentTitle}>{assignment.title}</Text>
          <Text style={styles.assignmentMeta}>{assignment.subject} · {assignment.teacherName} · {assignment.className}</Text>
          <Text style={styles.childName}>{childLabel}</Text>
          <View style={styles.dueRow}><FontAwesome name="calendar" size={14} color={colors.textSecondary} /><Text style={styles.dueText}>Due {new Date(assignment.dueAt).toLocaleDateString()}</Text></View>
        </Pressable>;
      })}
    </ScrollView>
  </ScreenShell>;
}

const styles = StyleSheet.create({
  gate: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 24, alignItems: "center", justifyContent: "center", gap: 12 },
  gateTitle: { fontSize: 22, fontWeight: "800", color: colors.text },
  gateText: { fontSize: 15, lineHeight: 22, color: colors.textSecondary, textAlign: "center", marginBottom: 8 },
  content: { padding: 16, gap: 12, paddingBottom: 24 },
  childFilters: { gap: 8 }, childChip: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 9, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }, childChipSelected: { backgroundColor: colors.navy, borderColor: colors.navy }, childChipText: { color: colors.textSecondary, fontSize: 13, fontWeight: "700" }, childChipTextSelected: { color: "#fff" },
  summaryRow: { flexDirection: "row", gap: 8 }, summaryCard: { flex: 1, backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1, borderColor: colors.border, alignItems: "center", paddingVertical: 14 }, summaryNumber: { fontSize: 22, fontWeight: "800", color: colors.navy }, summaryLabel: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  sectionHeader: { marginTop: 8, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }, sectionTitle: { fontSize: 17, fontWeight: "800", color: colors.navy }, filterText: { fontSize: 13, fontWeight: "700", color: colors.primary }, assignmentCard: { backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 8 }, cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" }, statusBadge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }, statusText: { fontSize: 11, fontWeight: "800" }, assignmentTitle: { fontSize: 17, fontWeight: "800", color: colors.text }, assignmentMeta: { fontSize: 13, color: colors.textSecondary }, childName: { fontSize: 13, color: colors.navy, fontWeight: "600" }, dueRow: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 2 }, dueText: { fontSize: 13, fontWeight: "600", color: colors.textSecondary }, message: { color: colors.textSecondary, lineHeight: 21 }, errorBox: { backgroundColor: "#fff1f2", borderRadius: 12, padding: 14, gap: 12 }, errorText: { color: "#b91c1c" }, empty: { alignItems: "center", padding: 28, backgroundColor: colors.surface, borderRadius: 14, gap: 10 }, emptyTitle: { color: colors.navy, fontWeight: "800", fontSize: 16 }
});
