// web-front-end/src/features/assignments/utils/assignmentHelpers.ts
import type { Assignment, StudentStatus } from '../types/assignment'

/**
 * What an assignment means to the teacher right now:
 * - check:    deadline passed and some students are still not recorded
 * - open:     students are working on it
 * - waiting:  posted with a future date, not visible to families yet
 * - draft:    saved but not posted to the class
 * - finished: deadline passed and every student is recorded
 */
export type Stage = 'check' | 'open' | 'waiting' | 'draft' | 'finished'

const STAGE_ORDER: Record<Stage, number> = { check: 0, open: 1, waiting: 2, draft: 3, finished: 4 }

export function getStage(assignment: Assignment, now: number): Stage {
  if (assignment.status === 'DRAFT') return 'draft'
  if (!isLive(assignment, now)) return 'waiting'
  if (new Date(assignment.dueAt).getTime() > now) return 'open'
  return countStudents(assignment.studentStatuses).waiting > 0 ? 'check' : 'finished'
}

/** The backend only accepts hand-ins and marks once publishedAt is set. */
export function isLive(assignment: Assignment, now: number): boolean {
  return (
    assignment.status === 'PUBLISHED' &&
    assignment.publishedAt !== null &&
    new Date(assignment.publishedAt).getTime() <= now
  )
}

/** Most urgent first; finished work is listed newest first. */
export function sortByUrgency(assignments: Assignment[], now: number): Assignment[] {
  return [...assignments].sort((a, b) => {
    const stageA = getStage(a, now)
    const stageB = getStage(b, now)
    if (stageA !== stageB) return STAGE_ORDER[stageA] - STAGE_ORDER[stageB]
    const difference = new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime()
    return stageA === 'finished' ? -difference : difference
  })
}

export function countStudents(students: StudentStatus[]) {
  const handedIn = students.filter((student) => student.status === 'COMPLETED').length
  const missing = students.filter((student) => student.status === 'MISSING').length
  return { total: students.length, handedIn, missing, waiting: students.length - handedIn - missing }
}

export function averageMark(students: StudentStatus[]): string | null {
  const marks = students.flatMap((student) => (student.marks === null ? [] : [student.marks]))
  if (!marks.length) return null
  return (marks.reduce((sum, mark) => sum + mark, 0) / marks.length).toFixed(1)
}

export function formatDateTime(value: string): string {
  return new Date(value).toLocaleString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
}

/** "Due today", "Due in 3 days", "Was due yesterday"... counted in calendar days. */
export function describeDeadline(dueAt: string, now: number): string {
  const due = new Date(dueAt)
  const today = new Date(now)
  const days = Math.round(
    (new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime() -
      new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) /
      86_400_000,
  )
  const prefix = due.getTime() > now ? 'Due' : 'Was due'
  if (days === 0) return `${prefix} today`
  if (days === 1) return 'Due tomorrow'
  if (days === -1) return 'Was due yesterday'
  return days > 0 ? `Due in ${days} days` : `Was due ${-days} days ago`
}

/** Converts a date to the local "YYYY-MM-DDTHH:mm" text a datetime-local input needs. */
export function toDateTimeInput(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.'
}
