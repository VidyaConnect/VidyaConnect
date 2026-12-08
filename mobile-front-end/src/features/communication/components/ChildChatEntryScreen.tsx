import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { AppHeader, ScreenShell } from "../../../components/layout/AppHeader";
import { colors } from "../../../constants/colors";
import {
  getMyChildren,
  MyChild,
} from "../../children/services/childrenApi";
import { setSelectedChild, useSelectedChild } from "../../children/hooks/selectedChild";
import { getCommunicationErrorMessage } from "../services/communicationApi";

type Destination = "messages" | "communities";

export function ChildChatEntryScreen({ destination }: { destination: Destination }) {
  const router = useRouter();
  const selectedChild = useSelectedChild();
  const [children, setChildren] = useState<MyChild[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const openForChild = useCallback((child: MyChild) => {
    if (destination === "communities") {
      if (!child.classId) {
        setError(`${child.name ?? "This child"} is not assigned to a class yet.`);
        return;
      }
      setSelectedChild({ id: child.id, name: child.name ?? "" });
      router.replace(`/communities/${encodeURIComponent(child.classId)}` as never);
      return;
    }
    setSelectedChild({ id: child.id, name: child.name ?? "" });
    router.replace(`/messages/${encodeURIComponent(child.id)}` as never);
  }, [destination, router]);

  const loadChildren = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const linked = (await getMyChildren()).filter((child) => child.status === "LINKED");
      setChildren(linked);

      const chosen =
        linked.find((child) => child.id === selectedChild?.id) ??
        (linked.length === 1 ? linked[0] : null);
      if (chosen) {
        openForChild(chosen);
      }
    } catch (loadError) {
      setError(getCommunicationErrorMessage(loadError, "Could not load your linked children."));
    } finally {
      setLoading(false);
    }
  }, [openForChild, selectedChild?.id]);

  useEffect(() => {
    loadChildren();
  }, [loadChildren]);

  const title = destination === "messages" ? "Messages" : "Communities";
  const subtitle =
    destination === "messages"
      ? "Open your child's private teacher chat"
      : "Open your child's class community";

  return (
    <ScreenShell
      header={
        <AppHeader
          title={title}
          subtitle={subtitle}
          showBack
          onBack={() => {
            if (router.canGoBack()) router.back();
            else router.replace("/home");
          }}
          align="left"
        />
      }
    >
      <ScrollView contentContainerStyle={styles.content}>
        {loading ? <ActivityIndicator size="large" color={colors.primary} /> : null}

        {!loading && error ? (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>{error}</Text>
            <Pressable onPress={loadChildren} style={styles.action}>
              <Text style={styles.actionText}>Try again</Text>
            </Pressable>
          </View>
        ) : null}

        {!loading && !error && children.length === 0 ? (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>No linked children were found.</Text>
            <Pressable onPress={() => router.push("/children")} style={styles.action}>
              <Text style={styles.actionText}>View My Children</Text>
            </Pressable>
          </View>
        ) : null}

        {!loading &&
        children.length > 1 &&
        (!children.some((child) => child.id === selectedChild?.id) ||
          (destination === "communities" && !!error)) ? (
          <View style={styles.selection}>
            <Text style={styles.heading}>Choose a child</Text>
            <Text style={styles.description}>
              Select which child’s {destination === "messages" ? "teacher chat" : "class community"} to open.
            </Text>
            {children.map((child) => (
              <Pressable
                key={child.id}
                onPress={() => openForChild(child)}
                style={styles.childButton}
              >
                <View style={styles.childText}>
                  <Text style={styles.childName}>{child.name}</Text>
                  <Text style={styles.childClass}>
                    {child.grade ?? child.school}
                    {destination === "communities" && !child.classId
                      ? " · No class assigned"
                      : ""}
                  </Text>
                </View>
                <Text style={styles.chevron}>›</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: "center", padding: 20, gap: 14 },
  notice: {
    alignItems: "center",
    gap: 14,
    padding: 22,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  noticeText: { color: colors.text, fontSize: 15, textAlign: "center" },
  action: {
    borderRadius: 10,
    backgroundColor: colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  actionText: { color: colors.surface, fontSize: 14, fontWeight: "700" },
  selection: { gap: 12 },
  heading: { color: colors.text, fontSize: 20, fontWeight: "800" },
  description: { color: colors.textSecondary, fontSize: 14, lineHeight: 20 },
  childButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  childText: { flex: 1, gap: 4 },
  childName: { color: colors.text, fontSize: 16, fontWeight: "700" },
  childClass: { color: colors.textSecondary, fontSize: 13 },
  chevron: { color: colors.primary, fontSize: 28, paddingLeft: 12 },
});
