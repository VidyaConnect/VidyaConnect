// web-front-end/src/app/assignments/teacher/tracking/page.tsx
import { Suspense } from 'react'
import AssignmentTracking from '@/features/assignments/AssignmentTracking'

// Suspense is required because AssignmentTracking reads ?assignmentId=<id> from the URL.
export default function TeacherAssignmentTrackingPage() {
  return (
    <Suspense fallback={null}>
      <AssignmentTracking />
    </Suspense>
  )
}
