import { consentApiClient } from "../../../services/api";

export type ParentConsentForm = {
  id: string;
  title: string;
  description: string;
  instructions: string | null;
  audience: string;
  formStatus: "ACTIVE" | "CLOSED";
  deadline: string;
  publishedAt: string | null;
  studentId: string | null;
  studentName: string | null;
  responseStatus: "ACCEPTED" | "DECLINED" | null;
  respondedAt: string | null;
  remarks: string | null;
};

export async function getParentConsentForms(): Promise<ParentConsentForm[]> {
  const response = await consentApiClient.get<{ data: ParentConsentForm[] }>(
    "/consent-forms/parent",
    { params: { _ts: Date.now() } },
  );
  return response.data.data;
}

export async function getParentConsentForm(formId: string, studentId: string | null): Promise<ParentConsentForm> {
  const response = await consentApiClient.get<{ data: ParentConsentForm }>(
    `/consent-forms/parent/${formId}`,
    { params: { studentId } },
  );
  return response.data.data;
}

export async function getParentConsentHistory(): Promise<ParentConsentForm[]> {
  const response = await consentApiClient.get<{ data: ParentConsentForm[] }>(
    "/consent-forms/parent/history",
  );
  return response.data.data;
}

export async function respondToConsentForm(
  formId: string,
  studentId: string,
  status: "ACCEPTED" | "DECLINED",
  remarks?: string,
): Promise<{ id: string; formId: string; studentId: string; status: "ACCEPTED" | "DECLINED"; remarks: string | null; respondedAt: string | null }> {
  const response = await consentApiClient.post<{ data: { id: string; formId: string; studentId: string; status: "ACCEPTED" | "DECLINED"; remarks: string | null; respondedAt: string | null } }>(
    `/consent-forms/${formId}/response`,
    { studentId, status, remarks: remarks?.trim() || undefined },
  );
  return response.data.data;
}
