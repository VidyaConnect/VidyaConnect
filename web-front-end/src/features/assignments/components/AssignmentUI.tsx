// web-front-end/src/features/assignments/components/AssignmentUI.tsx
'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import Link from 'next/link'
import { ArrowLeft, CalendarDays, CircleAlert } from 'lucide-react'
import type { Stage } from '../utils/assignmentHelpers'

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#073b78]'
const buttonBase = `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`

export const primaryButton = `${buttonBase} bg-[#007c6d] text-white hover:bg-[#00665a]`
export const secondaryButton = `${buttonBase} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`
export const dangerButton = `${buttonBase} bg-rose-700 text-white hover:bg-rose-800`
export const inputStyle =
  'w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:border-[#073b78] focus:outline-2 focus:outline-[#073b78]/25 disabled:bg-slate-100 disabled:text-slate-600'

export function PageHeader({
  title,
  description,
  back = false,
  children,
}: {
  title: string
  description: string
  back?: boolean
  children?: ReactNode
}) {
  return (
    <div className="mb-6">
      {back && (
        <Link
          href="/assignments/teacher"
          className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#073b78] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden /> All assignments
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#073b78]">{title}</h1>
          <p className="mt-1 text-sm text-slate-600">{description}</p>
        </div>
        {children && <div className="flex flex-wrap gap-3">{children}</div>}
      </div>
    </div>
  )
}

/** Opens the calendar shared by the whole portal. Assignments has no calendar of its own. */
export function CalendarLink({ newTab = false }: { newTab?: boolean }) {
  return (
    <Link
      href="/calendar/teacher"
      target={newTab ? '_blank' : undefined}
      className={secondaryButton}
    >
      <CalendarDays className="h-4 w-4" aria-hidden /> Open school calendar
      {newTab && ' (new tab)'}
    </Link>
  )
}

export function ErrorNotice({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="mb-5 flex flex-wrap items-center gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
    >
      <CircleAlert className="h-5 w-5 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1">{message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="font-semibold underline">
          Try again
        </button>
      )}
    </div>
  )
}

const stageStyles: Record<Stage, { label: string; style: string }> = {
  check: { label: 'Needs checking', style: 'bg-amber-100 text-amber-900' },
  open: { label: 'Open', style: 'bg-emerald-100 text-emerald-900' },
  waiting: { label: 'Not live yet', style: 'bg-sky-100 text-sky-900' },
  draft: { label: 'Draft', style: 'bg-slate-200 text-slate-800' },
  finished: { label: 'Finished', style: 'bg-slate-100 text-slate-700' },
}

export function StageBadge({ stage }: { stage: Stage }) {
  const { label, style } = stageStyles[stage]
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${style}`}>
      {label}
    </span>
  )
}

/** Buttons that switch which items a list shows, each with its count. */
export function FilterTabs<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: { id: T; label: string; count: number }[]
  value: T
  onChange: (id: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const selected = option.id === value
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.id)}
            className={`min-h-10 rounded-lg border px-3.5 text-sm font-semibold transition-colors ${focusRing} ${
              selected
                ? 'border-[#073b78] bg-[#073b78] text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {option.label} <span className="ml-1 tabular-nums">{option.count}</span>
          </button>
        )
      })}
    </div>
  )
}

export function HandInBar({
  handedIn,
  missing,
  total,
}: {
  handedIn: number
  missing: number
  total: number
}) {
  const percent = (value: number) => `${total ? (value / total) * 100 : 0}%`
  return (
    <div className="flex h-2 overflow-hidden rounded-full bg-slate-200" aria-hidden>
      <div className="bg-[#007c6d]" style={{ width: percent(handedIn) }} />
      <div className="bg-rose-500" style={{ width: percent(missing) }} />
    </div>
  )
}

export function ConfirmDialog({
  open,
  title,
  confirmLabel,
  busy = false,
  danger = false,
  error,
  onConfirm,
  onCancel,
  children,
}: {
  open: boolean
  title: string
  confirmLabel: string
  busy?: boolean
  danger?: boolean
  error?: string
  onConfirm: () => void
  onCancel: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onCancel()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-900/50"
    >
      <h2 className="text-lg font-bold">{title}</h2>
      <div className="mt-2 text-sm leading-relaxed text-slate-700">{children}</div>
      {error && (
        <p role="alert" className="mt-3 text-sm font-semibold text-rose-700">
          {error}
        </p>
      )}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button type="button" disabled={busy} onClick={onCancel} className={secondaryButton}>
          Cancel
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onConfirm}
          className={danger ? dangerButton : primaryButton}
        >
          {busy ? 'Please wait…' : confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
