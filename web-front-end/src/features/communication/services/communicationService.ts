
import type {
  Attachment,
  ChatMessage,
  ClassCommunity,
  ClassMember,
  ConversationRef,
  ConversationSummary,
} from "../types/communication";

import {
  mockDirectMessagesPerera,
  mockInboxSeed,
  mockMembers,
} from "../data/mockCommunity";

import { fetchWithAuth } from "@/services/fetchWithAuth";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_COMMUNICATION_API_BASE_URL ||
  "http://localhost:3009/api/communication";

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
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

function mapMessage(message: any): ChatMessage {
  return {
    id: message.id,
    senderRole:
      String(message.senderRole).toUpperCase() === "PARENT"
        ? "parent"
        : "teacher",
    senderName: message.senderName || "Unknown",
    body: message.body || "",
    sentAt: message.createdAt || message.sentAt,
    status: "sent",
    attachments: [],
    recipientCount: message.recipientCount,
    readCount: message.readCount,
  };
}

// Existing private-chat mock data is retained until its API integration.
const inboxState = mockInboxSeed.map((item) => ({ ...item }));

const wait = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

export const communicationService = {
  async getCommunity(classId: string): Promise<ClassCommunity> {
    const data = await apiRequest<any>(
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
    const data = await apiRequest<any[]>(
      `/classes/${encodeURIComponent(classId)}/members`
    );

    return data.map((member) => ({
      id: member.id,
      parentName: member.parentName,
      studentName: member.studentName,
      relation: "Guardian",
    }));
  },

  async getMessages(ref: ConversationRef): Promise<ChatMessage[]> {
    if (ref.kind === "community") {
      const data = await apiRequest<any[]>(
        `/classes/${encodeURIComponent(ref.classId)}/messages`
      );

      return data.map(mapMessage);
    }

    // Private parent-teacher chat remains unchanged for now.
    await wait(300);
    return ref.parentId === "p-perera"
      ? mockDirectMessagesPerera
      : [];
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

      const data = await apiRequest<any>(
        `/classes/${encodeURIComponent(ref.classId)}/messages`,
        {
          method: "POST",
          body: JSON.stringify({ body }),
        }
      );

      return mapMessage(data);
    }

    // Existing private-chat mock sending is retained.
    await wait(500);

    const preview = body || attachments[0]?.name || "Attachment";
    const row = inboxState.find(
      (item) => item.parentId === ref.parentId
    );

    if (row) {
      row.lastMessage = `You: ${preview}`;
      row.lastMessageAt = new Date().toISOString();
    }

    return {
      id: `srv-${Date.now()}`,
      senderRole: "teacher",
      senderName: "Mrs. Silva",
      body,
      sentAt: new Date().toISOString(),
      status: "sent",
      attachments,
    };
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
    await wait(200);

    return inboxState
      .map((item) => {
        const member = mockMembers.find(
          (person) => person.id === item.parentId
        );

        if (!member) return null;

        return {
          parentId: item.parentId,
          parentName: member.parentName,
          studentName: member.studentName,
          relation: member.relation,
          lastMessage: item.lastMessage,
          lastMessageAt: item.lastMessageAt,
          unreadCount: item.unreadCount,
        };
      })
      .filter((item): item is ConversationSummary => item !== null)
      .sort(
        (a, b) =>
          new Date(b.lastMessageAt).getTime() -
          new Date(a.lastMessageAt).getTime()
      );
  },

  async markRead(classId: string, parentId: string): Promise<void> {
    const row = inboxState.find((item) => item.parentId === parentId);
    if (row) row.unreadCount = 0;
  },

  async getMember(
    classId: string,
    parentId: string
  ): Promise<ClassMember> {
    await wait(200);

    const found = mockMembers.find((member) => member.id === parentId);

    if (!found) throw new Error("Member not found");

    return found;
  },
};
