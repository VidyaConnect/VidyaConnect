import { FontAwesome } from "@expo/vector-icons";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { AppHeader, ScreenShell } from "../../components/layout/AppHeader";
import { BottomTabBar } from "../../components/layout/BottomTabBar";
import { colors } from "../../constants/colors";

export default function AnnouncementsPage() {
  return (
    <ScreenShell header={<AppHeader title="Announcements" align="left" />} tabBar={<BottomTabBar active="announcements" />}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>School announcements</Text>
        <Text style={styles.subtitle}>Keep up with important updates from your school.</Text>
        <View style={styles.empty}>
          <View style={styles.icon}><FontAwesome name="bullhorn" size={24} color={colors.primary} /></View>
          <Text style={styles.emptyTitle}>No announcements to show</Text>
          <Text style={styles.emptyText}>Published school announcements will appear here.</Text>
        </View>
        <Text style={styles.note}>This mobile app scaffold does not yet include an announcements feed.</Text>
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18, gap: 9 },
  title: { fontSize: 22, fontWeight: "800", color: colors.navy },
  subtitle: { fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  empty: { marginTop: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: 24, alignItems: "center", gap: 10 },
  icon: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primaryLight, alignItems: "center", justifyContent: "center" },
  emptyTitle: { color: colors.navy, fontWeight: "800", fontSize: 17 },
  emptyText: { color: colors.textSecondary, textAlign: "center", lineHeight: 20 },
  note: { color: colors.textMuted, fontSize: 12, marginTop: 5 }
});
