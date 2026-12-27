// web-front-end/src/app/assignments/teacher/create/page.tsx
import { Suspense } from 'react'
import AssignmentCreate from '@/features/assignments/AssignmentCreate'

// Suspense is required because AssignmentCreate reads ?draft=<id> from the URL.
export default function CreateTeacherAssignmentPage() {
  return (
    <Suspense fallback={null}>
      <AssignmentCreate />
    </Suspense>
  )
}
