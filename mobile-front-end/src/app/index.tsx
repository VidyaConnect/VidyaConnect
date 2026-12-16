import { useRouter } from "expo-router";
import { FontAwesome } from "@expo/vector-icons";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { AppHeader, ScreenShell } from "../components/layout/AppHeader";
import { BottomTabBar } from "../components/layout/BottomTabBar";
import { colors } from "../constants/colors";
import { useAuth } from "../context/AuthContext";

const roleLabels = { teacher: "Teacher", parent: "Parent", "school-admin": "School Admin" } as const;

export default function HomePage() {
  const router = useRouter();
  const { user } = useAuth();

  return (
    <ScreenShell
      header={<AppHeader title="VidyaConnect" subtitle={user ? `${roleLabels[user.role]} · ${user.name}` : "School communication platform"} align="left" />}
      tabBar={<BottomTabBar active="home" />}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.welcome}>
          <Text style={styles.eyebrow}>YOUR SCHOOL, CONNECTED</Text>
          <Text style={styles.title}>{user ? `Welcome, ${user.name}` : "Welcome to VidyaConnect"}</Text>
          <Text style={styles.subtitle}>Open a module below to continue. Attendance and assignments are part of the app, alongside the other school features.</Text>
        </View>

        <Text style={styles.sectionTitle}>Your modules</Text>
        <View style={styles.grid}>
          <ModuleCard title="Announcements" description="School updates and notices" icon="bullhorn" onPress={() => router.push("/announcements")} />
          <ModuleCard title="Attendance" description="Mark or review attendance" icon="check-square" onPress={() => router.push("/attendance")} />
          <ModuleCard title="Assignments" description={user?.role === "parent" ? "Work assigned to your child" : "Assignments and student progress"} icon="book" onPress={() => router.push("/assignments")} />
          <ModuleCard title="Calendar" description="Upcoming school dates" icon="calendar" onPress={() => router.push("/calendar")} />
        </View>

        {!user ? (
          <Pressable style={styles.signIn} onPress={() => router.push("/login")}>
            <FontAwesome name="sign-in" size={17} color={colors.surface} />
            <Text style={styles.signInText}>Sign in to your account</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </ScreenShell>
  );
}

function ModuleCard({ title, description, icon, onPress }: { title: string; description: string; icon: React.ComponentProps<typeof FontAwesome>["name"]; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}>
      <View style={styles.iconWrap}><FontAwesome name={icon} size={19} color={colors.primary} /></View>
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={styles.cardDescription}>{description}</Text>
      <FontAwesome name="chevron-right" size={12} color={colors.textMuted} style={styles.chevron} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18, gap: 16, paddingBottom: 28 },
  welcome: { backgroundColor: colors.surface, padding: 18, borderRadius: 16, borderWidth: 1, borderColor: colors.border, gap: 8 },
  eyebrow: { color: colors.primary, fontWeight: "800", fontSize: 11, letterSpacing: 1 },
  title: { color: colors.navy, fontWeight: "800", fontSize: 23 },
  subtitle: { color: colors.textSecondary, lineHeight: 21, fontSize: 14 },
  sectionTitle: { color: colors.navy, fontSize: 17, fontWeight: "800", marginTop: 2 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  card: { width: "48%", flexGrow: 1, flexBasis: "45%", minHeight: 142, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 15, padding: 14, gap: 7 },
  cardPressed: { opacity: 0.75 },
  iconWrap: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: colors.primaryLight },
  cardTitle: { color: colors.navy, fontWeight: "800", fontSize: 15 },
  cardDescription: { color: colors.textSecondary, fontSize: 12, lineHeight: 17, paddingRight: 4 },
  chevron: { position: "absolute", right: 14, top: 24 },
  signIn: { marginTop: 2, backgroundColor: colors.primary, borderRadius: 12, minHeight: 50, flexDirection: "row", gap: 10, alignItems: "center", justifyContent: "center" },
  signInText: { color: colors.surface, fontWeight: "800", fontSize: 15 }
});
