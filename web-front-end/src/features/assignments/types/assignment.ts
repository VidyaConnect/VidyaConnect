// web-front-end/src/features/assignments/types/assignment.ts
export type ProgressStatus = 'PENDING' | 'COMPLETED' | 'MISSING'
export type AssignmentState = 'DRAFT' | 'PUBLISHED'

export interface Attachment {
  fileId: string
  fileName: string
}

export interface AssignmentClass {
  classId: string
  schoolId: string
  className: string
  subjects: string[]
}

export interface StudentStatus {
  studentId: string
  studentName: string
  rollNumber: string | null
  status: ProgressStatus
  marks: number | null
  feedback: string | null
  markedAt: string | null
}

export interface Assignment {
  id: string
  classId: string
  className: string
  title: string
  description: string
  subject: string
  dueAt: string
  publishAt: string
  publishedAt: string | null
  status: AssignmentState
  attachments: Attachment[]
  studentStatuses: StudentStatus[]
}

export interface AssignmentInput {
  title: string
  subject: string
  description: string
  publishAt: string
  dueAt: string
  attachments: Attachment[]
}

export interface StudentResult {
  status: ProgressStatus
  marks: number | null
  feedback: string | null
}
