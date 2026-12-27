// web-front-end/src/features/assignments/AssignmentTracking.tsx
'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Download } from 'lucide-react'
import AssignmentPortalLayout from './AssignmentPortalLayout'
import {
  CalendarLink,
  ConfirmDialog,
  ErrorNotice,
  FilterTabs,
  HandInBar,
  PageHeader,
  StageBadge,
  inputStyle,
  primaryButton,
  secondaryButton,
} from './components/AssignmentUI'
import StudentRow, { studentGrid } from './components/StudentRow'
import { useAssignments } from './hooks/useAssignments'
import { assignmentService } from './services/assignmentService'
import type { Assignment, ProgressStatus, StudentResult, StudentStatus } from './types/assignment'
import {
  averageMark,
  countStudents,
  describeDeadline,
  errorMessage,
  formatDateTime,
  getStage,
  isLive,
  sortByUrgency,
} from './utils/assignmentHelpers'

type StudentFilter = 'ALL' | ProgressStatus

export default function AssignmentTracking() {
  const router = useRouter()
  const requestedId = useSearchParams().get('assignmentId')
  const { assignments, setAssignments, loading, error, reload } = useAssignments()
  const [now] = useState(() => Date.now())
  const [search, setSearch] = useState('')

  const posted = sortByUrgency(assignments, now).filter((item) => item.status === 'PUBLISHED')
  const selected = requestedId ? posted.find((item) => item.id === requestedId) : posted[0]

  function replaceStudent(assignmentId: string, updated: StudentStatus) {
    setAssignments((all) =>
      all.map((item) =>
        item.id !== assignmentId
          ? item
          : {
              ...item,
              studentStatuses: item.studentStatuses.map((student) =>
                student.studentId === updated.studentId ? updated : student,
              ),
            },
      ),
    )
  }

  return (
    <AssignmentPortalLayout
      searchValue={search}
      onSearch={setSearch}
      searchPlaceholder="Search students by name or roll number..."
    >
      <PageHeader
        back
        title="Hand-ins and marks"
        description="Record the answer sheets students give you at school. Changes save automatically."
      >
        <CalendarLink />
      </PageHeader>

      {error && <ErrorNotice message={error} onRetry={reload} />}
      {loading && <p className="py-10 text-center text-sm text-slate-600">Loading hand-ins…</p>}

      {!loading && !error && posted.length === 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <h2 className="font-bold text-slate-900">Nothing to record yet</h2>
          <p className="mt-1 mb-6 text-sm text-slate-600">
            Post an assignment first. Your students will then be listed here.
          </p>
          <Link href="/assignments/teacher/create" className={primaryButton}>
            Create assignment
          </Link>
        </section>
      )}

      {!loading && posted.length > 0 && (
        <>
          <label htmlFor="assignment-picker" className="mb-2 block text-sm font-semibold text-slate-800">
            Assignment
          </label>
          <select
            id="assignment-picker"
            value={selected?.id ?? ''}
            onChange={(event) => {
              setSearch('')
              router.replace(
                `/assignments/teacher/tracking?assignmentId=${encodeURIComponent(event.target.value)}`,
              )
            }}
            className={`${inputStyle} mb-5 font-semibold`}
          >
            {!selected && <option value="">Choose an assignment</option>}
            {posted.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title} | {item.className} | {describeDeadline(item.dueAt, now)}
              </option>
            ))}
          </select>
          {selected ? (
            <HandInList
              key={selected.id}
              assignment={selected}
              now={now}
              search={search}
              onStudentSaved={(student) => replaceStudent(selected.id, student)}
            />
          ) : (
            <ErrorNotice message="That assignment was not found. Choose another one from the list above." />
          )}
        </>
      )}
    </AssignmentPortalLayout>
  )
}

function HandInList({
  assignment,
  now,
  search,
  onStudentSaved,
}: {
  assignment: Assignment
  now: number
  search: string
  onStudentSaved: (student: StudentStatus) => void
}) {
  const [filter, setFilter] = useState<StudentFilter>('ALL')
  const [bulkStatus, setBulkStatus] = useState<'COMPLETED' | 'MISSING' | null>(null)
  const [bulkSaving, setBulkSaving] = useState(false)
  const [bulkError, setBulkError] = useState('')
  const [fileError, setFileError] = useState('')

  // The API replaces a student's whole result each time. Saves for one student therefore run one
  // after another, each starting from the last saved result, so a mark and feedback entered
  // quickly cannot overwrite each other.
  const lastSaved = useRef(new Map<string, StudentStatus>())
  const queues = useRef(new Map<string, Promise<void>>())

  const students = assignment.studentStatuses
  const counts = countStudents(students)
  const live = isLive(assignment, now)
  const term = search.trim().toLowerCase()
  const visible = students.filter(
    (student) =>
      (filter === 'ALL' || student.status === filter) &&
      `${student.studentName} ${student.rollNumber ?? ''}`.toLowerCase().includes(term),
  )

  function saveStudent(studentId: string, change: Partial<StudentResult>): Promise<void> {
    const run = async () => {
      const current =
        lastSaved.current.get(studentId) ?? students.find((student) => student.studentId === studentId)
      if (!current) throw new Error('This student is no longer on the list.')
      const status = change.status ?? current.status
      const handedIn = status === 'COMPLETED'
      const merged = { marks: current.marks, feedback: current.feedback, ...change }
      const result = await assignmentService.saveStudentResult(assignment.id, studentId, {
        status,
        marks: handedIn ? merged.marks : null,
        feedback: handedIn ? merged.feedback : null,
      })
      const updated = result.studentStatuses.find((student) => student.studentId === studentId)
      if (!updated) throw new Error('This student is no longer on the list.')
      lastSaved.current.set(studentId, updated)
      onStudentSaved(updated)
    }
    const previous = queues.current.get(studentId) ?? Promise.resolve()
    const next = previous.catch(() => undefined).then(run)
    queues.current.set(studentId, next)
    return next
  }

  async function saveAllWaiting() {
    if (!bulkStatus) return
    setBulkSaving(true)
    setBulkError('')
    try {
      for (const student of students.filter((item) => item.status === 'PENDING')) {
        await saveStudent(student.studentId, { status: bulkStatus })
      }
      setBulkStatus(null)
    } catch (err) {
      setBulkError(`Some students were not updated. ${errorMessage(err)}`)
    } finally {
      setBulkSaving(false)
    }
  }

  function askBulk(status: 'COMPLETED' | 'MISSING') {
    setBulkError('')
    setBulkStatus(status)
  }

  return (
    <>
      <section className="mb-5 rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-lg font-bold break-words text-slate-900">{assignment.title}</h2>
          <StageBadge stage={getStage(assignment, now)} />
        </div>
        <p className="mt-1 text-sm text-slate-600">
          {assignment.className} · {assignment.subject} · {describeDeadline(assignment.dueAt, now)} (
          {formatDateTime(assignment.dueAt)})
        </p>
        <div className="mt-5 flex flex-wrap justify-between gap-2 text-sm text-slate-700">
          <span>
            <strong>
              {counts.handedIn} of {counts.total}
            </strong>{' '}
            handed in
            {counts.missing > 0 && `, ${counts.missing} missing`}
          </span>
          <span>
            Average mark: <strong>{averageMark(students) ?? 'none yet'}</strong>
          </span>
        </div>
        <div className="mt-2">
          <HandInBar {...counts} />
        </div>
        <details className="mt-5 text-sm">
          <summary className="cursor-pointer font-semibold text-[#073b78]">
            Show instructions and files
          </summary>
          <p className="mt-3 leading-relaxed break-words whitespace-pre-wrap text-slate-700">
            {assignment.description}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {assignment.attachments.map((file) => (
              <button
                key={file.fileId}
                type="button"
                onClick={() => {
                  setFileError('')
                  assignmentService
                    .downloadFile(file)
                    .catch((err: unknown) => setFileError(errorMessage(err)))
                }}
                className={secondaryButton}
              >
                <Download className="h-4 w-4" aria-hidden /> {file.fileName}
              </button>
            ))}
          </div>
          {fileError && (
            <p role="alert" className="mt-2 text-rose-700">
              {fileError}
            </p>
          )}
        </details>
      </section>

      {!live && (
        <p className="mb-5 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
          This assignment is not live yet, so hand-ins cannot be recorded.
        </p>
      )}

      {students.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
          No students were on the class list when this assignment was created, so there is nothing to
          record.
        </p>
      ) : (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5">
            <FilterTabs<StudentFilter>
              label="Filter students"
              value={filter}
              onChange={setFilter}
              options={[
                { id: 'ALL', label: 'All', count: counts.total },
                { id: 'PENDING', label: 'Waiting', count: counts.waiting },
                { id: 'COMPLETED', label: 'Handed in', count: counts.handedIn },
                { id: 'MISSING', label: 'Missing', count: counts.missing },
              ]}
            />
            {live && counts.waiting > 0 && (
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => askBulk('COMPLETED')} className={secondaryButton}>
                  Mark all waiting as handed in
                </button>
                {new Date(assignment.dueAt).getTime() <= now && (
                  <button type="button" onClick={() => askBulk('MISSING')} className={secondaryButton}>
                    Mark all waiting as missing
                  </button>
                )}
              </div>
            )}
          </div>

          <div
            aria-hidden
            className={`hidden gap-4 border-b border-slate-200 bg-slate-50 px-5 py-3 text-sm font-semibold text-slate-700 lg:grid ${studentGrid}`}
          >
            <span>Student</span>
            <span>Hand-in</span>
            <span>Mark</span>
            <span>Feedback</span>
          </div>

          {visible.length === 0 ? (
            <p className="p-10 text-center text-sm text-slate-600">No students to show here.</p>
          ) : (
            <ul className="divide-y divide-slate-200">
              {visible.map((student) => (
                <StudentRow
                  key={student.studentId}
                  student={student}
                  disabled={!live || bulkSaving}
                  onSave={saveStudent}
                />
              ))}
            </ul>
          )}
          <p className="border-t border-slate-200 bg-slate-50 px-5 py-3 text-sm text-slate-600">
            Tip: type a mark and press Enter to move to the next student. Entering a mark also records
            the work as handed in.
          </p>
        </section>
      )}

      <ConfirmDialog
        open={bulkStatus !== null}
        title={
          bulkStatus === 'MISSING'
            ? `Mark ${counts.waiting} students as missing?`
            : `Mark ${counts.waiting} students as handed in?`
        }
        confirmLabel="Yes, mark them"
        busy={bulkSaving}
        error={bulkError}
        onConfirm={saveAllWaiting}
        onCancel={() => setBulkStatus(null)}
      >
        This changes every student in this assignment who is still waiting. You can correct individual
        students afterwards.
      </ConfirmDialog>
    </>
  )
}
