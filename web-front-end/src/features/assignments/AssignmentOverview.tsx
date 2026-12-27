// web-front-end/src/features/assignments/AssignmentOverview.tsx
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ClipboardList, Pencil, Plus, Trash2 } from 'lucide-react'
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
import { useAssignments } from './hooks/useAssignments'
import { assignmentService } from './services/assignmentService'
import type { Assignment } from './types/assignment'
import {
  countStudents,
  describeDeadline,
  errorMessage,
  formatDateTime,
  getStage,
  sortByUrgency,
  type Stage,
} from './utils/assignmentHelpers'

type Tab = 'all' | 'check' | 'open' | 'draft' | 'finished'

const tabStages: Record<Tab, Stage[]> = {
  all: ['check', 'open', 'waiting', 'draft', 'finished'],
  check: ['check'],
  open: ['open', 'waiting'],
  draft: ['draft'],
  finished: ['finished'],
}
const tabLabels: Record<Tab, string> = {
  all: 'All',
  check: 'Needs checking',
  open: 'Open',
  draft: 'Drafts',
  finished: 'Finished',
}

export default function AssignmentOverview() {
  const { assignments, setAssignments, loading, error, reload } = useAssignments()
  const [now] = useState(() => Date.now())
  const [tab, setTab] = useState<Tab>('all')
  const [classId, setClassId] = useState('')
  const [search, setSearch] = useState('')
  const [draftToDelete, setDraftToDelete] = useState<Assignment | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const classes = [...new Map(assignments.map((item) => [item.classId, item.className]))]
  const term = search.trim().toLowerCase()
  const matching = sortByUrgency(assignments, now).filter(
    (item) =>
      (!classId || item.classId === classId) &&
      `${item.title} ${item.subject} ${item.className}`.toLowerCase().includes(term),
  )
  const inTab = (id: Tab) => matching.filter((item) => tabStages[id].includes(getStage(item, now)))
  const visible = inTab(tab)

  async function deleteDraft() {
    if (!draftToDelete) return
    setDeleting(true)
    setDeleteError('')
    try {
      await assignmentService.deleteDraft(draftToDelete.id)
      setAssignments((all) => all.filter((item) => item.id !== draftToDelete.id))
      setDraftToDelete(null)
    } catch (err) {
      setDeleteError(errorMessage(err))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <AssignmentPortalLayout
      searchValue={search}
      onSearch={setSearch}
      searchPlaceholder="Search assignments by title, subject or class..."
    >
      <PageHeader
        title="Assignments"
        description="Set homework for your classes, then record who handed it in and their marks."
      >
        <CalendarLink />
        <Link href="/assignments/teacher/create" className={primaryButton}>
          <Plus className="h-4 w-4" aria-hidden /> Create assignment
        </Link>
      </PageHeader>

      {error && <ErrorNotice message={error} onRetry={reload} />}
      {loading && <p className="py-10 text-center text-sm text-slate-600">Loading your assignments…</p>}
      {!loading && !error && assignments.length === 0 && <FirstAssignmentGuide />}

      {!loading && assignments.length > 0 && (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <FilterTabs<Tab>
              label="Filter assignments"
              value={tab}
              onChange={setTab}
              options={(Object.keys(tabLabels) as Tab[]).map((id) => ({
                id,
                label: tabLabels[id],
                count: inTab(id).length,
              }))}
            />
            {classes.length > 1 && (
              <select
                aria-label="Filter by class"
                value={classId}
                onChange={(event) => setClassId(event.target.value)}
                className={`${inputStyle} sm:!w-60`}
              >
                <option value="">All my classes</option>
                {classes.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {visible.length === 0 ? (
            <p className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
              {term || classId
                ? 'No assignments match your search or class.'
                : tab === 'check'
                  ? 'Nothing needs checking. You are up to date.'
                  : 'No assignments here.'}
            </p>
          ) : (
            <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
              {visible.map((item) => (
                <AssignmentRow
                  key={item.id}
                  assignment={item}
                  now={now}
                  onDelete={() => {
                    setDeleteError('')
                    setDraftToDelete(item)
                  }}
                />
              ))}
            </ul>
          )}
        </>
      )}

      <ConfirmDialog
        open={draftToDelete !== null}
        title="Delete this draft?"
        confirmLabel="Delete draft"
        danger
        busy={deleting}
        error={deleteError}
        onConfirm={deleteDraft}
        onCancel={() => setDraftToDelete(null)}
      >
        “{draftToDelete?.title}” will be removed permanently. It has not been posted to your class.
      </ConfirmDialog>
    </AssignmentPortalLayout>
  )
}

function AssignmentRow({
  assignment,
  now,
  onDelete,
}: {
  assignment: Assignment
  now: number
  onDelete: () => void
}) {
  const stage = getStage(assignment, now)
  const counts = countStudents(assignment.studentStatuses)
  const trackingUrl = `/assignments/teacher/tracking?assignmentId=${encodeURIComponent(assignment.id)}`

  return (
    <li className="grid items-center gap-4 p-5 md:grid-cols-[minmax(0,1fr)_200px_220px]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-semibold break-words text-slate-900">{assignment.title}</h2>
          <StageBadge stage={stage} />
        </div>
        <p className="mt-1 text-sm text-slate-600">
          {assignment.className} · {assignment.subject}
        </p>
        <p className="mt-1 text-sm text-slate-600">
          <span className={stage === 'check' ? 'font-semibold text-amber-800' : 'font-semibold text-slate-800'}>
            {describeDeadline(assignment.dueAt, now)}
          </span>{' '}
          ({formatDateTime(assignment.dueAt)})
        </p>
      </div>

      <div className="text-sm text-slate-600">
        {stage === 'draft' && 'Not posted to the class yet'}
        {stage === 'waiting' && `Set to go live ${formatDateTime(assignment.publishAt)}`}
        {stage !== 'draft' && stage !== 'waiting' && (
          <>
            <p className="mb-1.5">
              <strong className="text-slate-900">
                {counts.handedIn} of {counts.total}
              </strong>{' '}
              handed in
            </p>
            <HandInBar {...counts} />
          </>
        )}
      </div>

      <div className="flex gap-2 md:justify-end">
        {stage === 'draft' ? (
          <>
            <Link
              href={`/assignments/teacher/create?draft=${encodeURIComponent(assignment.id)}`}
              className={secondaryButton}
            >
              <Pencil className="h-4 w-4" aria-hidden /> Continue
            </Link>
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Delete draft ${assignment.title}`}
              className={`${secondaryButton} !px-3 hover:!text-rose-700`}
            >
              <Trash2 className="h-4 w-4" aria-hidden />
            </button>
          </>
        ) : (
          <Link href={trackingUrl} className={stage === 'check' ? primaryButton : secondaryButton}>
            {stage === 'check' || stage === 'open' ? 'Record hand-ins' : 'View details'}
          </Link>
        )}
      </div>
    </li>
  )
}

function FirstAssignmentGuide() {
  const steps = [
    ['Create it', 'Choose a class, write the instructions and set a deadline.'],
    ['Students do the work at home', 'They bring their answer sheets to you at school.'],
    ['Record the results', 'Tick who handed in, then add marks and feedback.'],
  ]
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-8 sm:p-10">
      <ClipboardList className="h-9 w-9 text-[#007c6d]" aria-hidden />
      <h2 className="mt-4 text-lg font-bold text-slate-900">You have no assignments yet</h2>
      <p className="mt-1 text-sm text-slate-600">Here is how it works:</p>
      <ol className="mt-6 grid gap-6 md:grid-cols-3">
        {steps.map(([title, text], index) => (
          <li key={title} className="flex gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#073b78] text-sm font-bold text-white">
              {index + 1}
            </span>
            <div>
              <h3 className="font-semibold text-slate-900">{title}</h3>
              <p className="mt-1 text-sm text-slate-600">{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <Link href="/assignments/teacher/create" className={`${primaryButton} mt-8`}>
        <Plus className="h-4 w-4" aria-hidden /> Create your first assignment
      </Link>
    </section>
  )
}
