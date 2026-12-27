// web-front-end/src/features/assignments/components/StudentRow.tsx
'use client'

import { useState, type KeyboardEvent } from 'react'
import type { ProgressStatus, StudentResult, StudentStatus } from '../types/assignment'
import { errorMessage } from '../utils/assignmentHelpers'
import { ConfirmDialog, inputStyle } from './AssignmentUI'

export const studentGrid = 'lg:grid-cols-[minmax(0,1fr)_300px_100px_minmax(0,1.2fr)]'

const STATUS_OPTIONS: { value: ProgressStatus; label: string; selected: string }[] = [
  { value: 'PENDING', label: 'Waiting', selected: 'bg-slate-700 text-white' },
  { value: 'COMPLETED', label: 'Handed in', selected: 'bg-[#007c6d] text-white' },
  { value: 'MISSING', label: 'Missing', selected: 'bg-rose-700 text-white' },
]

function parseMark(text: string): number | null {
  if (!text.trim()) return null
  const mark = Number(text)
  if (!Number.isFinite(mark) || mark < 0 || mark > 100) throw new Error('Enter a mark from 0 to 100.')
  return mark
}

/** Enter jumps to the next student's mark, so a pile of papers can be entered without the mouse. */
function goToNextMark(event: KeyboardEvent<HTMLInputElement>) {
  if (event.key !== 'Enter') return
  event.preventDefault()
  const fields = Array.from(document.querySelectorAll<HTMLInputElement>('input[data-mark]'))
  const next = fields[fields.indexOf(event.currentTarget) + 1]
  if (next) next.focus()
  else event.currentTarget.blur()
}

interface StudentRowProps {
  student: StudentStatus
  disabled: boolean
  onSave: (studentId: string, change: Partial<StudentResult>) => Promise<void>
}

export default function StudentRow({ student, disabled, onSave }: StudentRowProps) {
  // null means "nothing typed": show the saved value.
  const [markText, setMarkText] = useState<string | null>(null)
  const [feedbackText, setFeedbackText] = useState<string | null>(null)
  const [pendingSaves, setPendingSaves] = useState(0)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [nextStatus, setNextStatus] = useState<ProgressStatus | null>(null)

  async function save(change: Partial<StudentResult>): Promise<boolean> {
    setPendingSaves((count) => count + 1)
    setError('')
    setSaved(false)
    try {
      await onSave(student.studentId, change)
      setSaved(true)
      return true
    } catch (err) {
      setError(errorMessage(err))
      return false
    } finally {
      setPendingSaves((count) => count - 1)
    }
  }

  async function changeStatus(status: ProgressStatus) {
    setNextStatus(null)
    if (await save({ status })) {
      if (status !== 'COMPLETED') {
        setMarkText(null)
        setFeedbackText(null)
      }
    }
  }

  function chooseStatus(status: ProgressStatus) {
    if (status === student.status) return
    const wouldLoseResults = status !== 'COMPLETED' && (student.marks !== null || student.feedback)
    if (wouldLoseResults) setNextStatus(status)
    else void changeStatus(status)
  }

  async function saveMark() {
    if (markText === null) return
    const typed = markText
    let marks: number | null
    try {
      marks = parseMark(typed)
    } catch (err) {
      setError(errorMessage(err))
      return
    }
    if (marks === student.marks) {
      setMarkText(null)
      setError('')
      return
    }
    // Only work that was handed in can have a mark, so entering one records the hand-in too.
    const success = await save({ marks, ...(marks !== null && { status: 'COMPLETED' as const }) })
    if (success) setMarkText((current) => (current === typed ? null : current))
  }

  async function saveFeedback() {
    if (feedbackText === null) return
    const typed = feedbackText
    const feedback = typed.trim() || null
    if (feedback === student.feedback) {
      setFeedbackText(null)
      return
    }
    const success = await save({ feedback, ...(feedback && { status: 'COMPLETED' as const }) })
    if (success) setFeedbackText((current) => (current === typed ? null : current))
  }

  const message = error || (pendingSaves > 0 ? 'Saving…' : saved ? 'Saved' : '')

  return (
    <li className={`grid items-center gap-x-4 gap-y-3 px-5 py-4 ${studentGrid}`}>
      <div className="min-w-0">
        <p className="font-semibold break-words text-slate-900">{student.studentName}</p>
        <p className="text-sm text-slate-600">
          {student.rollNumber ? `Roll no. ${student.rollNumber}` : 'No roll number'}
          <span
            role={error ? 'alert' : 'status'}
            className={`ml-2 font-semibold ${error ? 'text-rose-700' : 'text-[#007c6d]'}`}
          >
            {message}
          </span>
        </p>
      </div>

      <div
        role="group"
        aria-label={`Hand-in for ${student.studentName}`}
        className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1"
      >
        {STATUS_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            disabled={disabled || pendingSaves > 0}
            aria-pressed={student.status === option.value}
            onClick={() => chooseStatus(option.value)}
            className={`min-h-9 rounded-md px-2 text-sm font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#073b78] disabled:cursor-not-allowed ${
              student.status === option.value ? option.selected : 'text-slate-700 hover:bg-white'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <input
        data-mark
        inputMode="decimal"
        autoComplete="off"
        disabled={disabled}
        aria-label={`Mark out of 100 for ${student.studentName}`}
        placeholder="0–100"
        value={markText ?? student.marks?.toString() ?? ''}
        onChange={(event) => {
          setMarkText(event.target.value)
          setSaved(false)
        }}
        onKeyDown={goToNextMark}
        onBlur={saveMark}
        className={inputStyle}
      />

      <input
        autoComplete="off"
        disabled={disabled}
        aria-label={`Feedback for ${student.studentName}`}
        placeholder="Feedback (optional)"
        value={feedbackText ?? student.feedback ?? ''}
        onChange={(event) => {
          setFeedbackText(event.target.value)
          setSaved(false)
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur()
        }}
        onBlur={saveFeedback}
        className={inputStyle}
      />

      <ConfirmDialog
        open={nextStatus !== null}
        title={`Remove ${student.studentName}'s result?`}
        confirmLabel="Change and remove"
        danger
        onConfirm={() => {
          if (nextStatus) void changeStatus(nextStatus)
        }}
        onCancel={() => setNextStatus(null)}
      >
        Only work that was handed in can have a mark. Changing this will remove the saved mark and
        feedback.
      </ConfirmDialog>
    </li>
  )
}
