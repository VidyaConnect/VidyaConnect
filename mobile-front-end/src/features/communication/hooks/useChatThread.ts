import { useCallback, useEffect, useRef, useState } from "react";
import {
  communicationApi,
  getCommunicationErrorMessage,
} from "../services/communicationApi";
import { Attachment, ChatMessage, ChatThreadInfo, PickedFile } from "../types/communication";
import { formatFileSize } from "../utils/buildChatItems";

function mergeMessages(current: ChatMessage[], incoming: ChatMessage[]) {
  const incomingIds = new Set(incoming.map((message) => message.id));
  const pendingMessages = current.filter(
    (message) => message.id.startsWith("local-") && !incomingIds.has(message.id)
  );
  return [...incoming, ...pendingMessages];
}

export function useChatThread(studentId: string) {
  const [thread, setThread] = useState<ChatThreadInfo | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadedThreadId = useRef<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const info = await communicationApi.getThread(studentId);
      const list = await communicationApi.getMessages(info.id);
      setThread(info);
      setMessages((current) =>
        loadedThreadId.current === info.id ? mergeMessages(current, list) : list
      );
      loadedThreadId.current = info.id;
    } catch (loadError) {
      setError(getCommunicationErrorMessage(loadError, "Could not load this conversation."));
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!thread?.id) return;
    let active = true;
    const refresh = async () => {
      try {
        const nextMessages = await communicationApi.getMessages(thread.id);
        if (active) {
          setMessages((current) =>
            loadedThreadId.current === thread.id
              ? mergeMessages(current, nextMessages)
              : nextMessages
          );
          loadedThreadId.current = thread.id;
          setError(null);
        }
      } catch (refreshError) {
        if (active) {
          setError(getCommunicationErrorMessage(refreshError, "Could not refresh this conversation."));
        }
      }
    };
    const interval = setInterval(() => void refresh(), 5000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [thread?.id]);

  const deliver = useCallback(
    async (local: ChatMessage) => {
      try {
        if (!thread) return;
        const saved = await communicationApi.sendMessage(
          thread.id,
          local.body,
          local.attachments ?? []
        );
        setMessages((prev) => [
          ...prev.filter((message) => message.id !== local.id && message.id !== saved.id),
          saved,
        ]);
      } catch (deliveryError) {
        const detail = getCommunicationErrorMessage(
          deliveryError,
          "Could not send this message."
        );
        setMessages((prev) =>
          prev.map((m) =>
            m.id === local.id
              ? { ...m, status: "failed", deliveryNote: detail }
              : m
          )
        );
      }
    },
    [thread]
  );

  const sendMessage = useCallback(
    async (body: string, files: PickedFile[] = []) => {
      const text = body.trim();
      if (!text && files.length === 0) return;

      const attachments: Attachment[] = files.map((f, i) => ({
        id: `att-${Date.now()}-${i}`,
        name: f.name,
        sizeLabel: formatFileSize(f.size),
        uri: f.uri,
        mimeType: f.mimeType
      }));

      const local: ChatMessage = {
        id: `local-${Date.now()}`,
        threadId: thread?.id ?? studentId,
        senderRole: "parent",
        senderName: "You",
        body: text,
        sentAt: new Date().toISOString(),
        status: "sending",
        attachments
      };
      setMessages((prev) => [...prev, local]);
      await deliver(local);
    },
    [studentId, thread?.id, deliver]
  );

  const retryMessage = useCallback(
    async (messageId: string) => {
      const target = messages.find((m) => m.id === messageId);
      if (!target) return;
      const retrying: ChatMessage = { ...target, status: "sending" };
      setMessages((prev) => prev.map((m) => (m.id === messageId ? retrying : m)));
      await deliver(retrying);
    },
    [messages, deliver]
  );

  return { thread, messages, loading, error, reload: load, sendMessage, retryMessage };
}