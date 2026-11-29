
import type {
  Attachment,
  ChatMessage,
  ClassCommunity,
  ClassMember,
  ConversationRef,
  ConversationSummary,
  PrivateThread,
} from "../types/communication";

import { fetchWithAuth } from "@/services/fetchWithAuth";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_COMMUNICATION_API_BASE_URL ||
  "http://localhost:3009/api/communication";

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

interface ApiCommunity {
  classId: string;
  name: string;
  teacherName?: string;
  memberCount?: number;
}

interface ApiClassMember {
  id: string;
  parentId: string;
  parentName: string;
  studentName: string;
}

interface ApiMessage {
  id: string;
  senderRole: string;
  senderName?: string;
  body?: string;
  createdAt?: string;
  sentAt?: string;
  attachments?: {
    id: string;
    name?: string;
    fileName?: string;
    sizeLabel?: string;
  }[];
  recipientCount?: number;
  readCount?: number;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetchWithAuth(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const result = (await response.json()) as ApiResponse<T>;

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Communication request failed");
  }

  return result.data;
}

function mapMessage(message: ApiMessage): ChatMessage {
  const sentAt = message.createdAt || message.sentAt;
  if (!sentAt) throw new Error("Message response is missing its timestamp.");

  return {
    id: message.id,
    senderRole:
      String(message.senderRole).toUpperCase() === "PARENT"
        ? "parent"
        : "teacher",
    senderName: message.senderName || "Unknown",
    body: message.body || "",
    sentAt,
    status: "sent",
    attachments: (message.attachments || []).map((attachment) => ({
      id: attachment.id,
      name: attachment.name || attachment.fileName || "Attachment",
      sizeLabel: attachment.sizeLabel || "",
    })),
    recipientCount: message.recipientCount,
    readCount: message.readCount,
  };
}

export const communicationService = {
  async getCommunity(classId: string): Promise<ClassCommunity> {
    const data = await apiRequest<ApiCommunity>(
      `/classes/${encodeURIComponent(classId)}`
    );

    return {
      classId: data.classId,
      name: data.name,
      title: `${data.name} Community`,
      teacherName: data.teacherName || "Teacher",
      memberCount: data.memberCount || 0,
    };
  },

  async getMembers(classId: string): Promise<ClassMember[]> {
    const data = await apiRequest<ApiClassMember[]>(
      `/classes/${encodeURIComponent(classId)}/members`
    );

    return data.map((member) => ({
      id: member.id,
      parentId: member.parentId,
      parentName: member.parentName,
      studentName: member.studentName,
      relation: "Guardian",
    }));
  },

  async getMessages(ref: ConversationRef): Promise<ChatMessage[]> {
    if (ref.kind === "community") {
      const data = await apiRequest<ApiMessage[]>(
        `/classes/${encodeURIComponent(ref.classId)}/messages`
      );

      return data.map(mapMessage);
    }

    if (!ref.threadId) throw new Error("A private thread ID is required.");
    const data = await apiRequest<ApiMessage[]>(
      `/threads/${encodeURIComponent(ref.threadId)}/messages`
    );
    return data.map(mapMessage);
  },

  async sendMessage(
    ref: ConversationRef,
    body: string,
    attachments: Attachment[]
  ): Promise<ChatMessage> {
    if (ref.kind === "community") {
      if (attachments.length > 0) {
        throw new Error(
          "File attachments are not connected yet. Please send text only."
        );
      }

      const data = await apiRequest<ApiMessage>(
        `/classes/${encodeURIComponent(ref.classId)}/messages`,
        {
          method: "POST",
          body: JSON.stringify({ body }),
        }
      );

      return mapMessage(data);
    }

    if (!ref.threadId) throw new Error("A private thread ID is required.");
    if (attachments.length > 0) {
      throw new Error(
        "File attachments are not connected yet. Please send text only."
      );
    }

    const data = await apiRequest<ApiMessage>(
      `/threads/${encodeURIComponent(ref.threadId)}/messages`,
      {
        method: "POST",
        body: JSON.stringify({ body }),
      }
    );
    return mapMessage(data);
  },

  async markCommunityMessageRead(
    classId: string,
    messageId: string
  ): Promise<void> {
    await apiRequest(
      `/classes/${encodeURIComponent(classId)}/messages/${encodeURIComponent(messageId)}/read`,
      { method: "POST" }
    );
  },

  async getInbox(classId: string): Promise<ConversationSummary[]> {
    return apiRequest<ConversationSummary[]>(
      `/classes/${encodeURIComponent(classId)}/inbox`
    );
  },

  async getThread(studentId: string): Promise<PrivateThread> {
    return apiRequest<PrivateThread>(
      `/threads?studentId=${encodeURIComponent(studentId)}`
    );
  },

  async markRead(threadId: string): Promise<void> {
    await apiRequest(
      `/threads/${encodeURIComponent(threadId)}/read`,
      { method: "POST" }
    );
  },
};
