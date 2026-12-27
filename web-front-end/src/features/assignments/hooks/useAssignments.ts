// web-front-end/src/features/assignments/hooks/useAssignments.ts
'use client'

import { useEffect, useState } from 'react'
import { assignmentService } from '../services/assignmentService'
import type { Assignment } from '../types/assignment'
import { errorMessage } from '../utils/assignmentHelpers'
import { useTeacherOnly } from './useTeacherOnly'

export function useAssignments() {
  const ready = useTeacherOnly()
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!ready) return
    let active = true
    assignmentService
      .list()
      .then((items) => {
        if (active) setAssignments(items)
      })
      .catch((err: unknown) => {
        if (active) setError(errorMessage(err))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [ready, attempt])

  function reload() {
    setLoading(true)
    setError('')
    setAttempt((count) => count + 1)
  }

  return { assignments, setAssignments, loading, error, reload }
}
