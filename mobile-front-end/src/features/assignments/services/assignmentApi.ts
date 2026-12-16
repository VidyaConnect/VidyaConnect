import { assignmentApiClient, fileApiClient, schoolUserApiClient } from "../../../services/api";
import type { ParentAssignment } from "../../../types";

export async function fetchParentAssignments(): Promise<ParentAssignment[]> {
  const response = await assignmentApiClient.get<{ success: boolean; data: ParentAssignment[] }>("/assignments/parent");
  return response.data.data;
}

export interface ParentChild {
  id: string;
  name: string;
  classId: string | null;
  className: string | null;
  gradeLevel: string | null;
}

export async function fetchParentChildren(): Promise<ParentChild[]> {
  const response = await schoolUserApiClient.get<{ success: boolean; data: { children: ParentChild[] } }>("/users/me/children-classes");
  return response.data.data.children;
}

export async function fetchAssignmentAttachmentUrl(fileId: string): Promise<string> {
  const response = await fileApiClient.get<{ success: boolean; data: { downloadUrl: string } }>(`/files/${encodeURIComponent(fileId)}/download-url`);
  return response.data.data.downloadUrl;
}
