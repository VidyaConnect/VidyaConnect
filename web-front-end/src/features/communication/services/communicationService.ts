
import type {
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
  status?: "sent" | "read";
  attachments?: {
    id: string;
    name?: string;
    fileName?: string;
    sizeLabel?: string;
    mimeType?: string;
    fileId?: string;
    sizeBytes?: number;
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
    status: message.status || "sent",
    attachments: (message.attachments || []).map((attachment) => ({
      id: attachment.id,
      name: attachment.name || attachment.fileName || "Attachment",
      sizeLabel:
        attachment.sizeLabel ||
        (attachment.sizeBytes ? `${Math.round(attachment.sizeBytes / 1024)} KB` : ""),
      fileId: attachment.fileId,
      mimeType: attachment.mimeType,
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
    files: File[]
  ): Promise<ChatMessage> {
    if (ref.kind === "community") {
      if (files.length > 0) {
        throw new Error(
          "File attachments are only available in private chats."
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
    const attachments = await Promise.all(files.map((file) => uploadAttachment(file)));

    const data = await apiRequest<ApiMessage>(
      `/threads/${encodeURIComponent(ref.threadId)}/messages`,
      {
        method: "POST",
        body: JSON.stringify({
          body,
          attachments: attachments.map((attachment) => ({
            fileId: attachment.fileId,
            fileName: attachment.name,
            mimeType: attachment.mimeType,
            sizeBytes: attachment.sizeBytes,
          })),
        }),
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

async function uploadAttachment(file: File): Promise<{
  fileId: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
}> {
  const form = new FormData();
  const extension = file.name.split(".").pop()?.toLowerCase();
  const mimeType =
    file.type ||
    (extension === "pdf"
      ? "application/pdf"
      : extension === "png"
        ? "image/png"
        : extension === "jpg" || extension === "jpeg"
          ? "image/jpeg"
          : extension === "doc"
            ? "application/msword"
            : extension === "docx"
              ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              : "");
  if (!mimeType) throw new Error(`${file.name}: file type is not supported.`);
  const uploadFile =
    file.type === mimeType ? file : new File([file], file.name, { type: mimeType });
  form.append("file", uploadFile);
  const response = await fetchWithAuth("/api/files/upload", {
    method: "POST",
    body: form,
  });
  const result = (await response.json()) as ApiResponse<{
    fileId: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
  }>;
  if (!response.ok || !result.success) {
    throw new Error(result.message || "Could not upload attachment");
  }
  return {
    fileId: result.data.fileId,
    name: result.data.fileName,
    mimeType: result.data.mimeType,
    sizeBytes: result.data.sizeBytes,
  };
}
