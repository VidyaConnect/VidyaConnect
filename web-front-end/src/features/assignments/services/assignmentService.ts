// web-front-end/src/features/assignments/services/assignmentService.ts
import { fetchWithAuth } from '@/services/fetchWithAuth'
import type {
  Assignment,
  AssignmentClass,
  AssignmentInput,
  Attachment,
  StudentResult,
} from '../types/assignment'

const FILE_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
}

export const MAX_ATTACHMENTS = 10
export const MAX_FILE_BYTES = 10 * 1024 * 1024
export const ACCEPTED_FILES = Object.keys(FILE_TYPES)
  .map((extension) => `.${extension}`)
  .join(',')

async function readError(response: Response): Promise<string> {
  if (response.status >= 500) {
    return 'The server could not complete this. Please try again in a moment. If it keeps happening, tell your school administrator.'
  }
  try {
    const body = await response.json()
    return body.error || body.message || 'Something went wrong. Please try again.'
  } catch {
    return 'Something went wrong. Please try again.'
  }
}

async function send(url: string, init: RequestInit = {}): Promise<Response> {
  let response: Response
  try {
    response = await fetchWithAuth(url, { ...init, cache: 'no-store' })
  } catch {
    throw new Error('Could not reach the server. Check your internet connection and try again.')
  }
  if (!response.ok) throw new Error(await readError(response))
  return response
}

async function request<T>(path: string, method = 'GET', payload?: unknown): Promise<T> {
  const response = await send(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: payload === undefined ? undefined : JSON.stringify(payload),
  })
  const body = await response.json()
  return body.data as T
}

const assignmentPath = (id: string) => `/api/assignments/${encodeURIComponent(id)}`

export const assignmentService = {
  getClasses: () => request<AssignmentClass[]>('/api/assignment-classes'),
  list: () => request<Assignment[]>('/api/assignments'),
  get: (id: string) => request<Assignment>(assignmentPath(id)),
  create: (classId: string, input: AssignmentInput) =>
    request<Assignment>('/api/assignments', 'POST', { ...input, classId }),
  updateDraft: (id: string, input: AssignmentInput) =>
    request<Assignment>(assignmentPath(id), 'PATCH', input),
  deleteDraft: (id: string) =>
    request<{ id: string; deleted: boolean }>(assignmentPath(id), 'DELETE'),
  publish: (id: string) => request<Assignment>(`${assignmentPath(id)}/publish`, 'POST'),
  saveStudentResult: (id: string, studentId: string, result: StudentResult) =>
    request<Assignment>(
      `${assignmentPath(id)}/students/${encodeURIComponent(studentId)}/status`,
      'PATCH',
      result,
    ),

  async uploadFile(file: File): Promise<Attachment> {
    const type = FILE_TYPES[file.name.split('.').pop()?.toLowerCase() ?? '']
    if (!type) throw new Error(`${file.name}: only PDF, Word, PNG and JPG files can be attached.`)
    if (file.size === 0) throw new Error(`${file.name} is empty.`)
    if (file.size > MAX_FILE_BYTES) throw new Error(`${file.name} is larger than 10 MB.`)

    const form = new FormData()
    // Some computers do not report a type for Word files, so set it from the extension.
    form.append('file', file.type === type ? file : new File([file], file.name, { type }))
    const response = await send('/api/files/upload', { method: 'POST', body: form })
    const body = await response.json()
    return { fileId: body.data.fileId, fileName: body.data.fileName }
  },

  async downloadFile({ fileId, fileName }: Attachment): Promise<void> {
    const response = await send(`/api/files/download/${encodeURIComponent(fileId)}`)
    const url = URL.createObjectURL(await response.blob())
    const link = document.createElement('a')
    link.href = url
    link.download = fileName
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  },
}
