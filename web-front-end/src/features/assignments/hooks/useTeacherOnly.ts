// web-front-end/src/features/assignments/hooks/useTeacherOnly.ts
'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/features/auth/hooks/userAuth'

/** Sends anyone who is not a signed-in teacher to login. Returns true once it is safe to load data. */
export function useTeacherOnly(): boolean {
  const router = useRouter()
  const { user, isInitialized } = useAuth()
  const isTeacher = user?.role === 'TEACHER'

  useEffect(() => {
    if (isInitialized && !isTeacher) router.replace('/login')
  }, [isInitialized, isTeacher, router])

  return isInitialized && isTeacher
}
