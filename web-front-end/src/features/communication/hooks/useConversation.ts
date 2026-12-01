import { useCallback, useEffect, useRef, useState } from "react";
import { communicationService } from "../services/communicationService";
import { Attachment, ChatMessage, ConversationRef } from "../types/communication";
import { formatFileSize } from "../utils/format";

const TEACHER_NAME = "Mrs. Silva"; // TODO: read from your auth context

export function useConversation({ kind, classId, threadId }: ConversationRef) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loadedConversation, setLoadedConversation] = useState<string | null>(null);
  const pending = useRef(new Map<string, { body: string; attachments: Attachment[] }>());
  const conversationKey =
    kind === "community" ? `community:${classId}` : `direct:${threadId ?? ""}`;

  const load = useCallback(async () => {
    if (kind === "direct" && !threadId) return;
    setLoading(true);
    try {
      const nextMessages = await communicationService.getMessages({
        kind,
        classId,
        threadId
      });
      setMessages(nextMessages);
      setError(null);
      setLoadedConversation(conversationKey);
    } catch {
      setError("Could not load this conversation.");
      setLoadedConversation(conversationKey);
    } finally {
      setLoading(false);
    }
  }, [kind, classId, threadId, conversationKey]);

  useEffect(() => {
    if (kind === "direct" && !threadId) return;
    let active = true;
    const refresh = async () => {
      try {
        const nextMessages = await communicationService.getMessages({
          kind,
          classId,
          threadId
        });
        if (!active) return;
        setMessages(nextMessages);
        setError(null);
        setLoadedConversation(conversationKey);
      } catch {
        if (!active) return;
        setError("Could not load this conversation.");
        setLoadedConversation(conversationKey);
      } finally {
        if (active) setLoading(false);
      }
    };

    void refresh();
    return () => {
      active = false;
    };
  }, [kind, classId, threadId, conversationKey]);

  const deliver = useCallback(
    async (localId: string) => {
      const payload = pending.current.get(localId);
      if (!payload) return;
      try {
        // TODO (real API): upload files to the file service first, then send their ids.
        const saved = await communicationService.sendMessage(
          { kind, classId, threadId },
          payload.body,
          payload.attachments
        );
        pending.current.delete(localId);
        setMessages((prev) => prev.map((m) => (m.id === localId ? saved : m)));
      } catch {
        setMessages((prev) =>
          prev.map((m) => (m.id === localId ? { ...m, status: "failed" } : m))
        );
      }
    },
    [kind, classId, threadId]
  );

  const send = useCallback(
    (text: string, files: File[]) => {
      const body = text.trim();
      if (!body && files.length === 0) return;
      if (kind === "direct" && !threadId) return;

      const attachments: Attachment[] = files.map((f, i) => ({
        id: `att-${Date.now()}-${i}`,
        name: f.name,
        sizeLabel: formatFileSize(f.size)
      }));
      const localId = `local-${Date.now()}`;
      pending.current.set(localId, { body, attachments });

      setMessages((prev) => [
        ...prev,
        {
          id: localId,
          senderRole: "teacher",
          senderName: TEACHER_NAME,
          body,
          sentAt: new Date().toISOString(),
          status: "sending",
          attachments
        }
      ]);
      void deliver(localId);
    },
    [deliver, kind, threadId]
  );

  const retry = useCallback(
    (messageId: string) => {
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, status: "sending" } : m))
      );
      void deliver(messageId);
    },
    [deliver]
  );

  const isReady = loadedConversation === conversationKey;
  const visibleMessages = isReady ? messages : [];
  const visibleError = isReady ? error : null;
  const visibleLoading =
    kind === "direct" && !threadId
      ? false
      : loading || !isReady;

  return {
    messages: visibleMessages,
    loading: visibleLoading,
    error: visibleError,
    reload: load,
    send,
    retry
  };
}