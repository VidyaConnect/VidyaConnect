import type { ComponentProps } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { FontAwesome } from "@expo/vector-icons";

import { colors } from "../../../constants/colors";
import type { AppNotification, NotificationType } from "../types/notification";

type FaName = ComponentProps<typeof FontAwesome>["name"];

const TYPE_ICONS: Record<NotificationType, FaName> = {
  ANNOUNCEMENT: "bullhorn",
  ATTENDANCE: "calendar-check-o",
  CONSENT_FORM: "file-text-o",
  ASSIGNMENT: "book",
  LINK_REQUEST: "link",
  SCHOOL_REQUEST: "university",
};

function timeAgo(dateString: string) {
  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const minutes = Math.floor((Date.now() - date.getTime()) / 60000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min${minutes === 1 ? "" : "s"} ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;

  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

interface NotificationItemProps {
  item: AppNotification;
  onPress: (item: AppNotification) => void;
}

export function NotificationItem({ item, onPress }: NotificationItemProps) {
  return (
    <Pressable
      onPress={() => onPress(item)}
      style={[styles.row, !item.isRead && styles.rowUnread]}
    >
      <View style={styles.iconWrap}>
        <FontAwesome
          name={TYPE_ICONS[item.type] ?? "bell"}
          size={16}
          color={colors.primary}
        />
      </View>

      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.time}>{timeAgo(item.createdAt)}</Text>
        </View>

        <Text style={styles.message} numberOfLines={3}>
          {item.message}
        </Text>
      </View>

      {!item.isRead ? <View style={styles.dot} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowUnread: {
    backgroundColor: colors.primaryLight,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  content: {
    flex: 1,
  },
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  title: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
  },
  time: {
    fontSize: 11,
    color: colors.textMuted,
  },
  message: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textSecondary,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 6,
    backgroundColor: colors.primary,
  },
});