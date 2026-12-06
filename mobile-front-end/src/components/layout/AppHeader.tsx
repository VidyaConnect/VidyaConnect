import { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { FontAwesome } from "@expo/vector-icons";
import { colors } from "../../constants/colors";
import { useNotifications } from "../../features/notifications/hooks/useNotifications";

type FaName = React.ComponentProps<typeof FontAwesome>["name"];

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  leftIcon?: FaName;
  // Overrides what the bell does. By default it opens the notifications screen.
  onNotificationPress?: () => void;
  // Set to false on the notifications screen itself.
  showNotificationBell?: boolean;
  align?: "center" | "left";
}

export function AppHeader({
  title,
  subtitle,
  showBack = false,
  onBack,
  leftIcon,
  onNotificationPress,
  showNotificationBell = true,
  align = "center"
}: AppHeaderProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { unreadCount } = useNotifications();
  const isLeft = align === "left";

  function handleBellPress() {
    if (onNotificationPress) {
      onNotificationPress();
      return;
    }
    router.push("/notifications");
  }

  return (
    <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) }]}>
      <StatusBar style="light" />
      <View style={[styles.side, isLeft && styles.sideAuto]}>
        {showBack ? (
          <Pressable onPress={onBack} hitSlop={12} style={styles.iconBtn}>
            <FontAwesome name="arrow-left" size={20} color={colors.surface} />
          </Pressable>
        ) : leftIcon ? (
          <FontAwesome name={leftIcon} size={20} color={colors.surface} />
        ) : (
          <View style={styles.iconSpacer} />
        )}
      </View>

      <View style={[styles.center, isLeft && styles.centerLeft]}>
        <Text style={[styles.title, isLeft && styles.titleLeft]} numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.subtitle, isLeft && styles.titleLeft]}>{subtitle}</Text>
        ) : null}
      </View>

      <View style={[styles.side, styles.sideRight]}>
        {showNotificationBell ? (
          <Pressable onPress={handleBellPress} hitSlop={12} style={styles.iconBtn}>
            <FontAwesome name="bell" size={20} color={colors.surface} />
            {unreadCount > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {unreadCount > 99 ? "99+" : unreadCount}
                </Text>
              </View>
            ) : null}
          </Pressable>
        ) : (
          <View style={styles.iconSpacer} />
        )}
      </View>
    </View>
  );
}

interface ScreenShellProps {
  children: ReactNode;
  header: ReactNode;
  footer?: ReactNode;
  tabBar?: ReactNode;
}

export function ScreenShell({ children, header, footer, tabBar }: ScreenShellProps) {
  return (
    <View style={styles.shell}>
      {header}
      <View style={styles.body}>{children}</View>
      {footer}
      {tabBar}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    backgroundColor: colors.background
  },
  body: {
    flex: 1
  },
  header: {
    backgroundColor: colors.header,
    paddingHorizontal: 16,
    paddingBottom: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  side: {
    width: 40,
    alignItems: "center",
    justifyContent: "center"
  },
  sideAuto: {
    width: "auto"
  },
  sideRight: {
    alignItems: "flex-end"
  },
  center: {
    flex: 1,
    alignItems: "center"
  },
  centerLeft: {
    alignItems: "flex-start"
  },
  title: {
    color: colors.surface,
    fontSize: 17,
    fontWeight: "700",
    textAlign: "center"
  },
  titleLeft: {
    textAlign: "left"
  },
  subtitle: {
    color: "#c5d4e8",
    fontSize: 12,
    marginTop: 2,
    textAlign: "center"
  },
  iconBtn: {
    padding: 4
  },
  iconSpacer: {
    width: 22,
    height: 22
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -6,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 3,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.danger
  },
  badgeText: {
    color: colors.surface,
    fontSize: 10,
    fontWeight: "700"
  }
});