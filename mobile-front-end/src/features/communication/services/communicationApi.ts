import axios from "axios";
import { apiClient } from "../../../services/api";
import { Attachment, ChatMessage, ChatThreadInfo } from "../types/communication";

type ApiResponse<T> = { success: boolean; data: T };

type CommunityInfo = {
  classId: string;
  name: string;
  gradeLevel: string;
  teacherName: string | null;
  memberCount: number;
  studentCount: number;
};

export type CommunityMember = {
  id: string;
  parentId: string;
  parentName: string;
  studentName: string;
};

type ServerMessage = {
  id: string;
  threadId?: string;
  conversationId?: string;
  senderRole: string;
  senderName: string;
  senderUserId?: string;
  body: string;
  sentAt?: string;
  createdAt?: string;
  status?: ChatMessage["status"];
  isMine?: boolean;
  attachments?: Array<{
    id: string;
    name: string;
    sizeLabel: string;
    mimeType?: string;
    fileId?: string;
  }>;
};

function getCommunicationBaseUrl() {
  const configuredUrl = process.env.EXPO_PUBLIC_COMMUNICATION_API_BASE_URL;
  if (configuredUrl) return configuredUrl.replace(/\/$/, "");

  const apiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (!apiBaseUrl) {
    throw new Error("Set EXPO_PUBLIC_API_BASE_URL or EXPO_PUBLIC_COMMUNICATION_API_BASE_URL.");
  }

  const url = new URL(apiBaseUrl);
  url.port = "3009";
  url.pathname = "/api/communication";
  url.search = "";
  return url.toString().replace(/\/$/, "");
}

const communicationClient = axios.create({ timeout: 15000 });
communicationClient.interceptors.request.use((config) => {
  config.baseURL = getCommunicationBaseUrl();
  const authorization = apiClient.defaults.headers.common.Authorization;
  if (authorization) config.headers.Authorization = String(authorization);
  return config;
});

function mapMessage(message: ServerMessage, threadId: string): ChatMessage {
  const senderRole = message.senderRole.toLowerCase() === "parent" ? "parent" : "teacher";
  const sentAt = message.sentAt ?? message.createdAt;
  if (!sentAt) throw new Error("The communication service returned a message without a timestamp.");
  return {
    id: message.id,
    threadId,
    senderRole,
    senderName: message.senderName,
    body: message.body,
    sentAt,
    status: message.status ?? "sent",
    isMine: message.isMine ?? senderRole === "parent",
    attachments: (message.attachments ?? []).map((attachment) => ({
      id: attachment.id,
      name: attachment.name,
      sizeLabel: attachment.sizeLabel,
      mimeType: attachment.mimeType,
      fileId: attachment.fileId,
    })),
  };
}

export function getCommunicationErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

export const communicationApi = {
  async getThread(studentId: string): Promise<ChatThreadInfo> {
    const response = await communicationClient.get<ApiResponse<ChatThreadInfo>>(
      "/threads",
      { params: { studentId } }
    );
    return response.data.data;
  },

  async getMessages(threadId: string): Promise<ChatMessage[]> {
    const response = await communicationClient.get<ApiResponse<ServerMessage[]>>(
      `/threads/${encodeURIComponent(threadId)}/messages`
    );
    return response.data.data.map((message) => mapMessage(message, threadId));
  },

  async sendMessage(
    threadId: string,
    body: string,
    attachments: Attachment[] = []
  ): Promise<ChatMessage> {
    if (attachments.length > 0) {
      throw new Error("File attachments are not available in mobile chat yet.");
    }
    const response = await communicationClient.post<ApiResponse<ServerMessage>>(
      `/threads/${encodeURIComponent(threadId)}/messages`,
      { body }
    );
    return mapMessage(response.data.data, threadId);
  },

  async getCommunity(classId: string): Promise<CommunityInfo> {
    const response = await communicationClient.get<ApiResponse<CommunityInfo>>(
      `/classes/${encodeURIComponent(classId)}`
    );
    return response.data.data;
  },

  async getCommunityMembers(classId: string): Promise<CommunityMember[]> {
    const response = await communicationClient.get<ApiResponse<CommunityMember[]>>(
      `/classes/${encodeURIComponent(classId)}/members`
    );
    return response.data.data;
  },

  async getCommunityMessages(classId: string): Promise<ChatMessage[]> {
    const response = await communicationClient.get<ApiResponse<ServerMessage[]>>(
      `/classes/${encodeURIComponent(classId)}/messages`
    );
    return response.data.data.map((message) =>
      mapMessage(message, classId)
    );
  },

  async sendCommunityMessage(classId: string, body: string): Promise<ChatMessage> {
    const response = await communicationClient.post<ApiResponse<ServerMessage>>(
      `/classes/${encodeURIComponent(classId)}/messages`,
      { body }
    );
    return mapMessage({ ...response.data.data, isMine: true }, classId);
  },
};
