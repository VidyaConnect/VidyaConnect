import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { FontAwesome } from "@expo/vector-icons";
import { colors } from "../../constants/colors";

export type TabKey = "home" | "announcements" | "attendance" | "assignments" | "classes" | "messages" | "calendar" | "more";

interface BottomTabBarProps {
  active: TabKey;
  onChange?: (tab: TabKey) => void;
}

const tabs: {
  key: TabKey;
  label: string;
  icon: React.ComponentProps<typeof FontAwesome>["name"];
  route: string;
}[] = [
  { key: "home", label: "Home", icon: "home", route: "/" },
  { key: "announcements", label: "Announcements", icon: "bullhorn", route: "/announcements" },
  { key: "attendance", label: "Attendance", icon: "check-square", route: "/attendance" },
  { key: "assignments", label: "Assignments", icon: "book", route: "/assignments" },
  { key: "classes", label: "Classes", icon: "users", route: "/classes" },
  { key: "messages", label: "Messages", icon: "comments", route: "/messages" },
  { key: "calendar", label: "Calendar", icon: "calendar", route: "/calendar" },
  { key: "more", label: "More", icon: "ellipsis-h", route: "/profile" }
];

export function BottomTabBar({ active, onChange }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
        {tabs.map((tab) => {
          const isActive = active === tab.key;
          const color = isActive ? colors.primary : colors.textMuted;
          return (
            <Pressable
              key={tab.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={tab.label}
              style={styles.item}
              onPress={() => onChange ? onChange(tab.key) : router.replace(tab.route as never)}
            >
              <FontAwesome name={tab.icon} size={18} color={color} />
              <Text numberOfLines={1} style={[styles.label, { color }]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8
  },
  tabs: {
    flexDirection: "row",
    paddingHorizontal: 4
  },
  item: {
    width: 76,
    alignItems: "center",
    gap: 4
  },
  label: {
    fontSize: 9,
    fontWeight: "600"
  }
});
