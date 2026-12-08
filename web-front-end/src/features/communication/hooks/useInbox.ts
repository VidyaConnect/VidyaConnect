import { useCallback, useEffect, useState } from "react";
import { communicationService } from "../services/communicationService";
import { ConversationSummary } from "../types/communication";

export function useInbox(classId: string) {
  const [chats, setChats] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loadedClassId, setLoadedClassId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!classId) return;
    setLoading(true);
    try {
      const nextChats = await communicationService.getInbox(classId);
      setChats(nextChats);
      setError(null);
      setLoadedClassId(classId);
    } catch {
      setError("Could not load chats.");
      setLoadedClassId(classId);
    } finally {
      setLoading(false);
    }
  }, [classId]);

  useEffect(() => {
    if (!classId) return;
    let active = true;
    const refresh = async () => {
      try {
        const nextChats = await communicationService.getInbox(classId);
        if (!active) return;
        setChats(nextChats);
        setError(null);
        setLoadedClassId(classId);
      } catch {
        if (!active) return;
        setError("Could not load chats.");
        setLoadedClassId(classId);
      } finally {
        if (active) setLoading(false);
      }
    };
    void refresh();
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 5000);
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [classId]);

  const visibleChats = loadedClassId === classId ? chats : [];
  const visibleLoading = Boolean(classId) && (loading || loadedClassId !== classId);
  const visibleError = loadedClassId === classId ? error : null;
  const totalUnread = visibleChats.reduce((sum, c) => sum + c.unreadCount, 0);

  return {
    chats: visibleChats,
    loading: visibleLoading,
    error: visibleError,
    reload: load,
    totalUnread,
  };
}