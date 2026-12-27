// web-front-end/src/features/assignments/AssignmentCreate.tsx
'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { CircleCheck } from 'lucide-react'
import AssignmentPortalLayout from './AssignmentPortalLayout'
import AttachmentUploader from './components/AttachmentUploader'
import {
  CalendarLink,
  ConfirmDialog,
  ErrorNotice,
  PageHeader,
  inputStyle,
  primaryButton,
  secondaryButton,
} from './components/AssignmentUI'
import { useTeacherOnly } from './hooks/useTeacherOnly'
import { assignmentService } from './services/assignmentService'
import type { Assignment, AssignmentClass, Attachment } from './types/assignment'
import { errorMessage, formatDateTime, toDateTimeInput } from './utils/assignmentHelpers'

const QUICK_DEADLINES = [
  { label: 'Tomorrow', days: 1 },
  { label: 'In 3 days', days: 3 },
  { label: 'In 1 week', days: 7 },
  { label: 'In 2 weeks', days: 14 },
]
const EMPTY_FORM = { classId: '', subject: '', title: '', description: '', dueAt: '' }

type Form = typeof EMPTY_FORM
type FormErrors = Partial<Record<keyof Form, string>>

/** Picks the subject automatically when the teacher has only one in that class. */
function onlySubject(classes: AssignmentClass[], classId: string): string {
  const subjects = classes.find((item) => item.classId === classId)?.subjects ?? []
  return subjects.length === 1 ? subjects[0] : ''
}

function validate(form: Form): FormErrors {
  const errors: FormErrors = {}
  if (!form.classId) errors.classId = 'Choose a class.'
  if (!form.subject.trim()) errors.subject = 'Choose a subject.'
  if (!form.title.trim()) errors.title = 'Give the assignment a title.'
  if (!form.description.trim()) errors.description = 'Tell students what to do.'
  if (!form.dueAt) errors.dueAt = 'Choose a deadline.'
  else if (new Date(form.dueAt).getTime() <= Date.now()) errors.dueAt = 'The deadline must be in the future.'
  return errors
}

export default function AssignmentCreate() {
  const ready = useTeacherOnly()
  const requestedDraftId = useSearchParams().get('draft')

  const [classes, setClasses] = useState<AssignmentClass[]>([])
  const [form, setForm] = useState<Form>(EMPTY_FORM)
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [draftId, setDraftId] = useState<string | null>(null)
  const [posted, setPosted] = useState<Assignment | null>(null)

  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [errors, setErrors] = useState<FormErrors>({})
  const [saveError, setSaveError] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [changed, setChanged] = useState(false)
  const [draftSaved, setDraftSaved] = useState(false)

  const selectedClass = classes.find((item) => item.classId === form.classId)
  const className = selectedClass?.className ?? ''
  const subjects = selectedClass?.subjects ?? []

  useEffect(() => {
    if (!ready) return
    let active = true
    Promise.all([
      assignmentService.getClasses(),
      requestedDraftId ? assignmentService.get(requestedDraftId) : null,
    ])
      .then(([myClasses, draft]) => {
        if (!active) return
        if (draft && draft.status !== 'DRAFT') {
          throw new Error('This assignment is already posted, so it can no longer be edited.')
        }
        setClasses(myClasses)
        if (draft) {
          const draftSubjects = myClasses.find((item) => item.classId === draft.classId)?.subjects ?? []
          setDraftId(draft.id)
          setAttachments(draft.attachments.map(({ fileId, fileName }) => ({ fileId, fileName })))
          setForm({
            classId: draft.classId,
            subject: draftSubjects.includes(draft.subject) ? draft.subject : '',
            title: draft.title,
            description: draft.description,
            dueAt: toDateTimeInput(new Date(draft.dueAt)),
          })
        } else if (myClasses.length === 1) {
          // With several classes the teacher must choose, so work never goes to the wrong one.
          const { classId } = myClasses[0]
          setForm((current) => ({ ...current, classId, subject: onlySubject(myClasses, classId) }))
        }
      })
      .catch((err: unknown) => {
        if (active) setLoadError(errorMessage(err))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [ready, requestedDraftId, attempt])

  // Warn before the browser tab is closed or refreshed with unsaved work.
  useEffect(() => {
    if (!changed) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [changed])

  function markChanged() {
    setChanged(true)
    setDraftSaved(false)
  }

  function update(field: keyof Form, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    markChanged()
  }

  function changeClass(classId: string) {
    update('classId', classId)
    // Subjects depend on the class, so the old choice may not be valid any more.
    update('subject', onlySubject(classes, classId))
  }

  function setQuickDeadline(days: number) {
    const date = new Date()
    date.setDate(date.getDate() + days)
    // Keep a time the teacher already picked; otherwise use the start of the school day.
    const time = form.dueAt.split('T')[1] ?? '08:00'
    update('dueAt', `${toDateTimeInput(date).split('T')[0]}T${time}`)
  }

  function formIsValid(): boolean {
    const found = validate(form)
    setErrors(found)
    setSaveError('')
    const firstField = Object.keys(EMPTY_FORM).find((field) => found[field as keyof Form])
    if (firstField) document.getElementById(`assignment-${firstField}`)?.focus()
    return !firstField
  }

  async function save(publish: boolean) {
    setSaving(true)
    setSaveError('')
    try {
      const input = {
        subject: form.subject.trim(),
        title: form.title.trim(),
        description: form.description.trim(),
        dueAt: new Date(form.dueAt).toISOString(),
        // This form always posts immediately. Five minutes earlier allows for a small clock
        // difference with the server, which would otherwise treat it as scheduled for later.
        publishAt: new Date(Date.now() - 5 * 60_000).toISOString(),
        attachments,
      }
      const saved = draftId
        ? await assignmentService.updateDraft(draftId, input)
        : await assignmentService.create(form.classId, input)
      // Remember the draft first: if posting fails, trying again will not create a second copy.
      setDraftId(saved.id)
      if (publish) setPosted(await assignmentService.publish(saved.id))
      setDraftSaved(!publish)
      setChanged(false)
      setConfirming(false)
    } catch (err) {
      setSaveError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  function startAnother() {
    const classId = classes.length === 1 ? classes[0].classId : ''
    setForm({ ...EMPTY_FORM, classId, subject: onlySubject(classes, classId) })
    setAttachments([])
    setDraftId(null)
    setPosted(null)
    setDraftSaved(false)
    // Drop ?draft=<id> so a refresh does not try to open the posted assignment.
    window.history.replaceState(null, '', '/assignments/teacher/create')
  }

  if (posted) {
    return (
      <AssignmentPortalLayout>
        <section
          role="status"
          className="mx-auto max-w-xl rounded-xl border border-slate-200 bg-white p-8 text-center sm:p-10"
        >
          <CircleCheck className="mx-auto h-12 w-12 text-[#007c6d]" aria-hidden />
          <h1 className="mt-4 text-xl font-bold text-slate-900">Assignment posted</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            “{posted.title}” was posted to {posted.className}. It is due{' '}
            {formatDateTime(posted.dueAt)}. When students bring their work, record it on the hand-ins
            page.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={startAnother} className={secondaryButton}>
              Create another
            </button>
            <Link
              href={`/assignments/teacher/tracking?assignmentId=${encodeURIComponent(posted.id)}`}
              className={secondaryButton}
            >
              Go to hand-ins
            </Link>
            <Link href="/assignments/teacher" className={primaryButton}>
              All assignments
            </Link>
          </div>
        </section>
      </AssignmentPortalLayout>
    )
  }

  const noClasses = !loading && !loadError && classes.length === 0
  const canEdit = !loading && !loadError && classes.length > 0

  return (
    <AssignmentPortalLayout>
      <div className="mx-auto w-full">
        <PageHeader
          back
          title={requestedDraftId ? 'Continue your draft' : 'Create an assignment'}
          description="Fill in the three sections below, then post it to your class."
        />

        {loading && <p className="py-10 text-center text-sm text-slate-600">Loading…</p>}
        {loadError && (
          <ErrorNotice
            message={loadError}
            onRetry={() => {
              setLoading(true)
              setLoadError('')
              setAttempt((count) => count + 1)
            }}
          />
        )}
        {noClasses && (
          <ErrorNotice message="You are not assigned to teach a subject in any class yet. Ask your school administrator to assign one, then come back here." />
        )}

        {canEdit && (
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault()
              if (formIsValid()) setConfirming(true)
            }}
          >
            <Section number={1} title="Class and subject">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  id="classId"
                  label="Class"
                  error={errors.classId}
                  hint={draftId ? 'The class cannot be changed after saving a draft.' : undefined}
                >
                  <select
                    {...fieldProps('classId', errors.classId)}
                    disabled={draftId !== null}
                    value={form.classId}
                    onChange={(event) => changeClass(event.target.value)}
                  >
                    <option value="">Choose a class</option>
                    {classes.map((item) => (
                      <option key={item.classId} value={item.classId}>
                        {item.className}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field id="subject" label="Subject" error={errors.subject}>
                  <select
                    {...fieldProps('subject', errors.subject)}
                    disabled={!form.classId}
                    value={form.subject}
                    onChange={(event) => update('subject', event.target.value)}
                  >
                    <option value="">{form.classId ? 'Choose a subject' : 'Choose a class first'}</option>
                    {subjects.map((subject) => (
                      <option key={subject} value={subject}>
                        {subject}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            </Section>

            <Section number={2} title="What students should do">
              <Field id="title" label="Title" error={errors.title}>
                <input
                  {...fieldProps('title', errors.title)}
                  placeholder="Example: Quadratic equations practice"
                  value={form.title}
                  onChange={(event) => update('title', event.target.value)}
                />
              </Field>
              <Field id="description" label="Instructions" error={errors.description}>
                <textarea
                  {...fieldProps('description', errors.description)}
                  rows={6}
                  placeholder="Example: Complete questions 1 to 10 on page 42. Write your answers on paper and show your working."
                  value={form.description}
                  onChange={(event) => update('description', event.target.value)}
                />
              </Field>
              <div>
                <p className="mb-2 text-sm font-semibold text-slate-800">
                  Worksheets or files <span className="font-normal text-slate-600">(optional)</span>
                </p>
                <AttachmentUploader
                  attachments={attachments}
                  uploading={uploading}
                  disabled={saving}
                  onUploadingChange={setUploading}
                  onAdd={(file) => {
                    setAttachments((all) => [...all, file])
                    markChanged()
                  }}
                  onRemove={(fileId) => {
                    setAttachments((all) => all.filter((file) => file.fileId !== fileId))
                    markChanged()
                  }}
                />
              </div>
            </Section>

            <Section number={3} title="When it is due">
              <div className="flex flex-wrap gap-2">
                {QUICK_DEADLINES.map(({ label, days }) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setQuickDeadline(days)}
                    className="min-h-10 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {label}
                  </button>
                ))}
              </div>
              <Field
                id="dueAt"
                label="Deadline"
                error={errors.dueAt}
                hint="Students hand in their answer sheets to you at school by this time."
              >
                <input
                  {...fieldProps('dueAt', errors.dueAt)}
                  type="datetime-local"
                  value={form.dueAt}
                  onChange={(event) => update('dueAt', event.target.value)}
                />
              </Field>
              <CalendarLink newTab />
            </Section>

            {saveError && !confirming && <ErrorNotice message={saveError} />}
            <div className="flex flex-wrap items-center justify-end gap-3">
              <p role="status" className="mr-auto text-sm text-slate-600">
                {draftSaved
                  ? 'Draft saved. You can find it under Drafts.'
                  : 'Complete every section to save or post.'}
              </p>
              <button
                type="button"
                disabled={saving || uploading}
                onClick={() => {
                  if (formIsValid()) void save(false)
                }}
                className={secondaryButton}
              >
                {saving && !confirming ? 'Saving…' : 'Save draft'}
              </button>
              <button type="submit" disabled={saving || uploading} className={primaryButton}>
                Review and post
              </button>
            </div>
          </form>
        )}
      </div>

      <ConfirmDialog
        open={confirming}
        title="Post this assignment?"
        confirmLabel="Post now"
        busy={saving}
        error={saveError}
        onConfirm={() => save(true)}
        onCancel={() => setConfirming(false)}
      >
        <dl className="my-4 grid grid-cols-[80px_minmax(0,1fr)] gap-y-2 rounded-lg bg-slate-50 p-4">
          <dt className="text-slate-600">Title</dt>
          <dd className="font-semibold break-words">{form.title}</dd>
          <dt className="text-slate-600">Class</dt>
          <dd className="font-semibold">{className}</dd>
          <dt className="text-slate-600">Deadline</dt>
          <dd className="font-semibold">{form.dueAt && formatDateTime(form.dueAt)}</dd>
          <dt className="text-slate-600">Files</dt>
          <dd className="font-semibold">{attachments.length || 'None'}</dd>
        </dl>
        After posting, you cannot edit or delete it.
      </ConfirmDialog>
    </AssignmentPortalLayout>
  )
}

function fieldProps(id: keyof Form, error?: string) {
  return {
    id: `assignment-${id}`,
    'aria-invalid': Boolean(error),
    'aria-describedby': `assignment-${id}-note`,
    className: `${inputStyle} ${error ? '!border-rose-600' : ''}`,
  }
}

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: keyof Form
  label: string
  error?: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div>
      <label htmlFor={`assignment-${id}`} className="mb-2 block text-sm font-semibold text-slate-800">
        {label}
      </label>
      {children}
      <p
        id={`assignment-${id}-note`}
        className={`mt-1.5 text-sm ${error ? 'font-semibold text-rose-700' : 'text-slate-600'}`}
      >
        {error || hint}
      </p>
    </div>
  )
}

function Section({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <section className="mb-5 rounded-xl border border-slate-200 bg-white p-6">
      <h2 className="mb-5 flex items-center gap-3 font-bold text-slate-900">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#073b78] text-sm text-white">
          {number}
        </span>
        {title}
      </h2>
      <div className="space-y-5">{children}</div>
    </section>
  )
}
