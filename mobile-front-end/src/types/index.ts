export type UserRole = "teacher" | "parent" | "school-admin";

export interface UserProfile {
  id: string;
  name: string;
  role: UserRole;
}

export interface ParentAssignment {
  id: string;
  title: string;
  subject: string;
  description: string;
  className: string;
  teacherName: string;
  dueAt: string;
  attachments: { fileId: string; fileName: string }[];
  studentStatuses: {
    studentId: string;
    studentName: string;
    rollNumber: string | null;
    status: "PENDING" | "COMPLETED" | "MISSING";
    marks: number | null;
    feedback: string | null;
    child: { id: string; name: string; classId: string | null; className: string | null } | null;
  }[];
}
