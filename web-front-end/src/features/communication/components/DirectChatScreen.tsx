"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { communicationService } from "../services/communicationService";
import { useConversation } from "../hooks/useConversation";
import { PrivateThread } from "../types/communication";
import { ChatHeader } from "./ChatHeader";
import { ChatShell } from "./ChatShell";
import { ChatView } from "./ChatView";

export function DirectChatScreen() {
  const params = useParams();
  const classId = String(params?.classId ?? "");
  const studentId = String(params?.studentId ?? "");
  const router = useRouter();

  const [thread, setThread] = useState<PrivateThread | null>(null);
  const [threadLoading, setThreadLoading] = useState(true);
  const [threadError, setThreadError] = useState<string | null>(null);
  const [loadedStudentId, setLoadedStudentId] = useState<string | null>(null);

  useEffect(() => {
    if (!studentId) return;
    let active = true;
    const refresh = async () => {
      try {
        const nextThread = await communicationService.getThread(studentId);
        if (!active) return;
        setThread(nextThread);
        setLoadedStudentId(studentId);
        setThreadError(null);
      } catch {
        if (!active) return;
        setThread(null);
        setLoadedStudentId(studentId);
        setThreadError("Could not load this private conversation.");
      } finally {
        if (active) setThreadLoading(false);
      }
    };

    void refresh();
    return () => {
      active = false;
    };
  }, [studentId]);

  const loadThread = useCallback(async () => {
    if (!studentId) return;
    setThreadLoading(true);
    try {
      const nextThread = await communicationService.getThread(studentId);
      setThread(nextThread);
      setLoadedStudentId(studentId);
      setThreadError(null);
    } catch {
      setThread(null);
      setLoadedStudentId(studentId);
      setThreadError("Could not load this private conversation.");
    } finally {
      setThreadLoading(false);
    }
  }, [studentId]);

  const activeThread =
    loadedStudentId === studentId ? thread : null;
  const isThreadLoading =
    Boolean(studentId) &&
    (threadLoading || loadedStudentId !== studentId);

  useEffect(() => {
    if (!activeThread) return;
    void communicationService
      .markRead(activeThread.id)
      .catch(() => setThreadError("Could not mark this conversation as read."));
  }, [activeThread]);

  const convo = useConversation({
    kind: "direct",
    classId,
    threadId: activeThread?.id,
  });
  const name = activeThread?.parentName ?? "Parent";
  const error =
    !studentId
      ? "A student ID is required."
      : loadedStudentId === studentId
        ? threadError || convo.error
        : null;

  return (
    <ChatShell>
      <ChatView
        header={
          <ChatHeader
            title={name}
            subtitle={
              activeThread
                ? `Guardian of ${activeThread.studentName}`
                : "Loading..."
            }
            avatarName={name}
            onBack={() => router.push(`/classes/${classId}/inbox`)}
          />
        }
        messages={convo.messages}
        loading={isThreadLoading || convo.loading}
        error={error}
        onReload={() => {
          setThreadLoading(true);
          void loadThread();
          void convo.reload();
        }}
        onSend={convo.send}
        onRetry={convo.retry}
        composerHint={`Private conversation with ${name}. Only you and this parent can see it.`}
        emptyText={`No messages yet. Say hello to ${name}.`}
        placeholder={`Message ${name}...`}
      />
    </ChatShell>
  );
}