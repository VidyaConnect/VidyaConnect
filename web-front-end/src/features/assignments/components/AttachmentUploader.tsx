// web-front-end/src/features/assignments/components/AttachmentUploader.tsx
'use client'

import { useRef, useState } from 'react'
import { FileText, Upload, X } from 'lucide-react'
import { ACCEPTED_FILES, MAX_ATTACHMENTS, assignmentService } from '../services/assignmentService'
import type { Attachment } from '../types/assignment'
import { errorMessage } from '../utils/assignmentHelpers'
import { secondaryButton } from './AssignmentUI'

interface AttachmentUploaderProps {
  attachments: Attachment[]
  uploading: boolean
  disabled?: boolean
  onAdd: (file: Attachment) => void
  onRemove: (fileId: string) => void
  onUploadingChange: (uploading: boolean) => void
}

export default function AttachmentUploader({
  attachments,
  uploading,
  disabled = false,
  onAdd,
  onRemove,
  onUploadingChange,
}: AttachmentUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [errors, setErrors] = useState<string[]>([])
  const full = attachments.length >= MAX_ATTACHMENTS

  async function upload(files: File[]) {
    const room = MAX_ATTACHMENTS - attachments.length
    const problems =
      files.length > room ? [`Only ${MAX_ATTACHMENTS} files are allowed, so some were not added.`] : []
    setErrors([])
    onUploadingChange(true)
    for (const file of files.slice(0, room)) {
      try {
        onAdd(await assignmentService.uploadFile(file))
      } catch (err) {
        problems.push(errorMessage(err))
      }
    }
    setErrors(problems)
    onUploadingChange(false)
  }

  return (
    <div>
      {attachments.length > 0 && (
        <ul className="mb-3 space-y-2">
          {attachments.map((file) => (
            <li
              key={file.fileId}
              className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 py-1 pr-1 pl-3 text-sm"
            >
              <FileText className="h-4 w-4 shrink-0 text-slate-500" aria-hidden />
              <span className="min-w-0 flex-1 truncate">{file.fileName}</span>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onRemove(file.fileId)}
                aria-label={`Remove ${file.fileName}`}
                className="rounded-md p-2.5 text-slate-600 hover:bg-rose-100 hover:text-rose-800"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        ref={inputRef}
        type="file"
        multiple
        hidden
        accept={ACCEPTED_FILES}
        onChange={(event) => {
          const files = Array.from(event.target.files ?? [])
          event.target.value = ''
          if (files.length) void upload(files)
        }}
      />
      <button
        type="button"
        disabled={disabled || uploading || full}
        onClick={() => inputRef.current?.click()}
        className={secondaryButton}
      >
        <Upload className="h-4 w-4" aria-hidden /> {uploading ? 'Uploading…' : 'Add files'}
      </button>
      <p className="mt-2 text-xs text-slate-600">
        PDF, Word, PNG or JPG. Up to {MAX_ATTACHMENTS} files, 10 MB each.
      </p>
      {errors.map((message) => (
        <p key={message} role="alert" className="mt-2 text-sm text-rose-700">
          {message}
        </p>
      ))}
    </div>
  )
}
