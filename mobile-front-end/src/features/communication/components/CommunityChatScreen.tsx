import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { colors } from "../../../constants/colors";
import {
  communicationApi,
  CommunityMember,
  getCommunicationErrorMessage,
} from "../services/communicationApi";
import { ChatListItem, ChatMessage } from "../types/communication";
import { buildChatItems } from "../utils/buildChatItems";
import { ChatComposer } from "./ChatComposer";
import { ChatHeader } from "./ChatHeader";
import { DateSeparator } from "./DateSeparator";
import { MessageBubble } from "./MessageBubble";

export function CommunityChatScreen({ classId }: { classId: string }) {
  const router = useRouter();
  const listRef = useRef<FlatList<ChatListItem>>(null);
  const [community, setCommunity] = useState<Awaited<
    ReturnType<typeof communicationApi.getCommunity>
  > | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [members, setMembers] = useState<CommunityMember[]>([]);
  const [membersVisible, setMembersVisible] = useState(false);
  const [membersLoading, setMembersLoading] = useState(false);
  const [membersError, setMembersError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [info, list] = await Promise.all([
        communicationApi.getCommunity(classId),
        communicationApi.getCommunityMessages(classId),
      ]);
      await communicationApi.markCommunityRead(classId);
      setCommunity(info);
      setMessages(list);
    } catch (loadError) {
      setError(getCommunicationErrorMessage(loadError, "Could not load this class community."));
    } finally {
      setLoading(false);
    }
  }, [classId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const list = await communicationApi.getCommunityMessages(classId);
        await communicationApi.markCommunityRead(classId);
        if (active) {
          setMessages(list);
          setError("");
        }
      } catch (refreshError) {
        if (active) {
          setError(getCommunicationErrorMessage(refreshError, "Could not refresh this class community."));
        }
      }
    };
    const interval = setInterval(() => void refresh(), 5000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [classId]);

  const sendMessage = useCallback(async (body: string) => {
    const text = body.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      const saved = await communicationApi.sendCommunityMessage(classId, text);
      setMessages((current) => [...current, saved]);
    } catch (sendError) {
      Alert.alert(
        "Message not sent",
        getCommunicationErrorMessage(sendError, "Could not send your message.")
      );
    } finally {
      setSending(false);
    }
  }, [classId, sending]);

  const loadMembers = useCallback(async () => {
    setMembersVisible(true);
    setMembersLoading(true);
    setMembersError("");
    try {
      setMembers(await communicationApi.getCommunityMembers(classId));
    } catch (loadError) {
      setMembersError(
        getCommunicationErrorMessage(loadError, "Could not load community members.")
      );
    } finally {
      setMembersLoading(false);
    }
  }, [classId]);

  const items = useMemo(() => buildChatItems(messages), [messages]);
  const scrollToEnd = () => listRef.current?.scrollToEnd({ animated: true });

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ChatHeader
        title={community ? `${community.name} Community` : "Class Community"}
        subtitle={
          community
            ? `${community.memberCount} families${community.teacherName ? ` · ${community.teacherName}` : ""}`
            : " "
        }
        onTitlePress={loadMembers}
        onBack={() => {
          if (router.canGoBack()) router.back();
          else router.replace("/home");
        }}
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable onPress={load} style={styles.retryButton}>
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          onContentSizeChange={scrollToEnd}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <Text style={styles.empty}>No community messages yet. Start the conversation.</Text>
          }
          renderItem={({ item }) =>
            item.type === "date" ? (
              <DateSeparator label={item.label} />
            ) : (
              <MessageBubble
                message={item.message}
                onRetry={() => undefined}
                showSenderName
              />
            )
          }
        />
      )}

      <ChatComposer
        onSend={sendMessage}
        disabled={loading || !!error || sending}
        allowAttachments={false}
      />

      <Modal
        visible={membersVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setMembersVisible(false)}
      >
        <View style={styles.modalRoot}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setMembersVisible(false)}
            accessibilityLabel="Close community members"
          />
          <View style={styles.membersPanel}>
            <View style={styles.membersHeader}>
              <View style={styles.membersHeading}>
                <Text style={styles.membersTitle}>Community members</Text>
                <Text style={styles.membersSubtitle}>
                  {members.length} linked families
                </Text>
              </View>
              <Pressable
                onPress={() => setMembersVisible(false)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Close community members"
              >
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </Pressable>
            </View>

            {membersLoading ? (
              <ActivityIndicator color={colors.primary} style={styles.membersStatus} />
            ) : membersError ? (
              <View style={styles.membersStatus}>
                <Text style={styles.membersError}>{membersError}</Text>
                <Pressable onPress={loadMembers} style={styles.retryButton}>
                  <Text style={styles.retryText}>Try again</Text>
                </Pressable>
              </View>
            ) : members.length === 0 ? (
              <Text style={styles.membersEmpty}>No community members found.</Text>
            ) : (
              <FlatList
                data={members}
                keyExtractor={(member) => member.id}
                renderItem={({ item }) => (
                  <View style={styles.memberRow}>
                    <View style={styles.memberAvatar}>
                      <Ionicons name="person" size={18} color={colors.primaryDark} />
                    </View>
                    <View style={styles.memberDetails}>
                      <Text style={styles.memberName}>{item.parentName}</Text>
                      <Text style={styles.memberStudent}>Student: {item.studentName}</Text>
                    </View>
                  </View>
                )}
              />
            )}
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.chatBackground },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14, padding: 24 },
  listContent: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12, flexGrow: 1 },
  empty: { textAlign: "center", color: colors.textSecondary, marginTop: 40, fontSize: 14 },
  errorText: { color: colors.danger, fontSize: 15, textAlign: "center" },
  retryButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.primary,
  },
  retryText: { color: colors.surface, fontWeight: "700" },
  modalRoot: { flex: 1, justifyContent: "flex-end" },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  membersPanel: {
    maxHeight: "75%",
    minHeight: 280,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 28,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    backgroundColor: colors.surface,
  },
  membersHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 14,
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  membersHeading: { gap: 3 },
  membersTitle: { color: colors.text, fontSize: 18, fontWeight: "800" },
  membersSubtitle: { color: colors.textSecondary, fontSize: 13 },
  membersStatus: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  membersError: { color: colors.danger, textAlign: "center", fontSize: 14 },
  membersEmpty: { flex: 1, textAlign: "center", textAlignVertical: "center", color: colors.textSecondary },
  memberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  memberAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primaryLight,
  },
  memberDetails: { flex: 1, gap: 3 },
  memberName: { color: colors.text, fontSize: 15, fontWeight: "700" },
  memberStudent: { color: colors.textSecondary, fontSize: 13 },
});
