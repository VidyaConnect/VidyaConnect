import type { SubNavItem } from './SubNav'

export const schoolAdminMenu: SubNavItem[] = [
  { label: 'Overview', href: '/dashboard/school-admin' },
  { label: 'Announcements', href: '/announcements/school-admin' },
  { label: 'Attendance', href: '/attendance/school-admin' },
  { label: 'Calendar', href: '/calendar/school-admin' },
  { label: 'Reports', href: '/attendance/school-admin' },
]

export const teacherMenu: SubNavItem[] = [
  { label: 'Overview', href: '/dashboard/teacher' },
  { label: 'Announcements', href: '/announcements/teacher-feed' },
  { label: 'Attendance', href: '/attendance/teacher' },
  { label: 'Assignments', href: '/assignments/teacher' },
  { label: 'Calendar', href: '/calendar/teacher' },
  { label: 'Reports', href: '/assignments/teacher/tracking' },
]

export const adminMenu: SubNavItem[] = [
  { label: 'Overview', href: '/dashboard/admin' },
  { label: 'Announcements', href: '/announcements/admin' },
  { label: 'School Registration', href: '/register-school/step-1' },
  { label: 'Calendar', href: '/calendar/admin' },
]

export function getPortalMenu(role: 'teacher' | 'admin' | 'school-admin'): SubNavItem[] {
  if (role === 'teacher') return teacherMenu
  if (role === 'admin') return adminMenu
  return schoolAdminMenu
}
