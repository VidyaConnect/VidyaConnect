
'use client'

import { useEffect, useState } from 'react'
import { fetchWithAuth } from '@/services/fetchWithAuth'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import SubNav from '@/components/SubNav'
import Topbar from '@/components/Topbar'
import { teacherMenu } from '@/components/portalMenus'
import { useAuth } from '@/features/auth/hooks/userAuth'
import { useInbox } from '@/features/communication/hooks/useInbox'
import { Avatar } from '@/features/communication/components/Avatar'
import { timeAgo } from '@/features/communication/utils/format'

// Card 1 icon (Graduation cap)
const CapIcon = () => (
  <svg className="h-6 w-6 text-[#073b78]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.91a2 2 0 0 0 1.66 0z" />
    <path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5" />
  </svg>
)

// Card 2 icon (Exclamation calendar)
const AlertIcon = () => (
  <svg className="h-6 w-6 text-[#ef4444]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
    <line x1="12" y1="14" x2="12" y2="18" />
  </svg>
)

// Card 3 icon (Unread messages)
const MailIcon = () => (
  <svg className="h-6 w-6 text-[#10b981]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
    <polyline points="22,6 12,13 2,6" />
  </svg>
)

// Card 4 icon (CheckCircle)
const CheckCircleIcon = () => (
  <svg className="h-6 w-6 text-[#007c6d]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
    <polyline points="22 4 12 14.01 9 11.01" />
  </svg>
)

export default function TeacherDashboard() {
  const router = useRouter()
  const { user } = useAuth()
  const [searchTerm, setSearchTerm] = useState('')
  const [assignedClassId, setAssignedClassId] = useState<string | null>(null)
  const [classLoading, setClassLoading] = useState(true)
  const [classError, setClassError] = useState<string | null>(null)

  useEffect(() => {
    const loadAssignedClass = async () => {
      try {
        const response = await fetchWithAuth('/api/users/me/class')

        if (!response.ok) {
          const errorResult = await response.json().catch(() => null)
          throw new Error(
            errorResult?.message || 'Could not load your assigned class.'
          )
        }

        const result = await response.json()

        if (!result.classId) {
          throw new Error('No class is assigned to your account.')
        }

        setAssignedClassId(result.classId)
      } catch (error) {
        setClassError(
          error instanceof Error
            ? error.message
            : 'Could not load your assigned class.'
        )
      } finally {
        setClassLoading(false)
      }
    }

    loadAssignedClass()
  }, [])

  // Private messaging is still mock-based and separate from Community Chat.
  const { chats, totalUnread } = useInbox(assignedClassId ?? '')
  const recentChats = chats.slice(0, 2)

  const communityHref = assignedClassId
    ? `/classes/${assignedClassId}/community`
    : '#'

  const inboxHref = assignedClassId
    ? `/classes/${assignedClassId}/inbox`
    : '#'

  const teacherNavItems = teacherMenu.map((item) => {
    if (item.label === 'Community') {
      return { ...item, href: communityHref }
    }

    if (item.label === 'Messages') {
      return { ...item, href: inboxHref }
    }

    return item
  })

  return (
    <div className="min-h-screen bg-[#f7f8fa] font-sans text-[#25272c]">
      <header className="sticky top-0 z-30">
        <Topbar
          userRole="teacher"
          searchValue={searchTerm}
          onSearch={setSearchTerm}
          searchPlaceholder="Search students, classes, or records..."
        />
        <SubNav items={teacherNavItems} />
      </header>

      <main className="mx-auto w-full max-w-[1480px] px-6 pb-8 pt-8">
        {/* Welcome message */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold leading-tight text-[#003b78]">
            Good morning, {user?.fullName}
          </h1>
          <p className="mt-1.5 text-sm text-[#555962]">
            Here's what's happening in your classes today.
          </p>
        </div>

        {/* Assigned class loading/error message */}
        {classLoading && (
          <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
            Loading your assigned class...
          </div>
        )}

        {!classLoading && classError && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {classError}
          </div>
        )}

        {/* 4 Cards Grid */}
        <div className="mb-6 grid grid-cols-4 gap-4">
          {/* Card 1: My Classes */}
          <div className="flex items-center gap-4 rounded-lg border border-[#cfd4dd] bg-white p-4 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-slate-100">
              <CapIcon />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748b]">My Classes</p>
              <h2 className="text-2xl font-bold text-[#0f172a] mt-0.5">3</h2>
            </div>
          </div>

          {/* Card 2: Due Today */}
          <div className="flex items-center gap-4 rounded-lg border border-[#cfd4dd] bg-white p-4 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-red-50">
              <AlertIcon />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748b]">Due Today</p>
              <h2 className="text-2xl font-bold text-[#0f172a] mt-0.5">2</h2>
            </div>
          </div>

          {/* Card 3: Unread Messages */}
          <button
            onClick={() => assignedClassId && router.push(inboxHref)}
            disabled={!assignedClassId}
            className="flex items-center gap-4 rounded-lg border border-[#cfd4dd] bg-white p-4 text-left shadow-sm transition hover:border-[#10b981] hover:shadow disabled:cursor-not-allowed disabled:opacity-60"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-green-50">
              <MailIcon />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748b]">Unread Messages</p>
              <h2 className="text-2xl font-bold text-[#0f172a] mt-0.5">{totalUnread}</h2>
            </div>
          </button>

          {/* Card 4: Attendance */}
          <div className="flex items-center gap-4 rounded-lg border border-[#cfd4dd] bg-white p-4 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-teal-50">
              <CheckCircleIcon />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748b]">Attendance</p>
              <h2 className="text-xl font-bold text-[#007c6d] mt-0.5">Completed</h2>
            </div>
          </div>
        </div>

        {/* Action & Chart section */}
        <div className="mb-6 grid grid-cols-12 gap-6">
          {/* Action buttons */}
          <div className="col-span-4 flex flex-col gap-3">
            <button
              onClick={() => assignedClassId && router.push(communityHref)}
              disabled={!assignedClassId}
              className="flex items-center justify-center gap-2 rounded-lg bg-[#005f54] hover:bg-[#004d43] py-3 text-sm font-bold text-white shadow transition-all disabled:cursor-not-allowed disabled:opacity-60"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              Class Community
            </button>

            <button className="flex items-center justify-center gap-2 rounded-lg border-2 border-[#005f54] bg-white text-[#005f54] hover:bg-slate-50 py-3 text-sm font-bold transition-all">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              Post Assignment
            </button>

            <button
              onClick={() => router.push('/attendance/teacher')}
              className="flex items-center justify-center gap-2 rounded-lg bg-[#073b78] hover:bg-[#062f60] py-3 text-sm font-bold text-white shadow transition-all"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <circle cx="12" cy="12" r="10" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4" />
              </svg>
              Mark Attendance
            </button>
          </div>

          {/* Chart card */}
          <div className="col-span-8 rounded-lg border border-[#cfd4dd] bg-white p-5 shadow-sm flex items-center justify-around gap-6">
            <div className="relative h-28 w-28 flex items-center justify-center rounded-full" style={{
              background: 'conic-gradient(#007c6d 0% 70%, #f1f5f9 70% 100%)'
            }}>
              <div className="absolute h-[90px] w-[90px] rounded-full bg-white flex flex-col items-center justify-center shadow-inner">
                <span className="text-xl font-bold text-[#0f172a]">70%</span>
                <span className="text-[9px] font-bold text-[#64748b] uppercase tracking-wider mt-0.5">Submitted</span>
              </div>
            </div>

            <div className="flex-1">
              <h3 className="text-lg font-bold text-[#0f172a]">Assignment Completion</h3>
              <p className="mt-1.5 text-sm text-[#334155] leading-relaxed">
                <strong className="text-[#073b78]">"Mid-term History Essay"</strong> - 21/30 students have submitted their work. Deadline in 4 hours.
              </p>
              <div className="mt-3 flex gap-4">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-[#007c6d]" />
                  <span className="text-xs font-semibold text-[#64748b]">Completed</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-slate-200" />
                  <span className="text-xs font-semibold text-[#64748b]">Pending</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Classes Overview & Messages Grid */}
        <div className="grid grid-cols-12 gap-6">
          {/* Table Card */}
          <div className="col-span-8 rounded-lg border border-[#cfd4dd] bg-white shadow-sm overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#cfd4dd]">
              <h3 className="text-lg font-bold text-[#003b78]">My Classes Overview</h3>
              <button className="text-sm font-bold text-[#007c6d] hover:text-[#005f54] inline-flex items-center gap-1">
                View All &rarr;
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50 border-b border-[#cfd4dd] text-left text-[11px] font-bold uppercase tracking-wider text-[#64748b]">
                    <th className="px-5 py-3">Class Name</th>
                    <th className="px-5 py-3">Grade</th>
                    <th className="px-5 py-3">Students</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#cfd4dd]">
                  <tr className="hover:bg-slate-50">
                    <td className="px-5 py-3 text-sm font-bold text-[#1e293b]">Mathematics Advanced</td>
                    <td className="px-5 py-3 text-xs font-semibold text-[#64748b]">Grade 10-B</td>
                    <td className="px-5 py-3 text-xs font-semibold text-[#1e293b]">28</td>
                    <td className="px-5 py-3">
                      <span className="inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        ACTIVE
                      </span>
                    </td>
                  </tr>
                  <tr className="hover:bg-slate-50">
                    <td className="px-5 py-3 text-sm font-bold text-[#1e293b]">Modern World History</td>
                    <td className="px-5 py-3 text-xs font-semibold text-[#64748b]">Grade 11-A</td>
                    <td className="px-5 py-3 text-xs font-semibold text-[#1e293b]">32</td>
                    <td className="px-5 py-3">
                      <span className="inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        ACTIVE
                      </span>
                    </td>
                  </tr>
                  <tr className="hover:bg-slate-50">
                    <td className="px-5 py-3 text-sm font-bold text-[#1e293b]">Creative Writing Lab</td>
                    <td className="px-5 py-3 text-xs font-semibold text-[#64748b]">Grade 9-C</td>
                    <td className="px-5 py-3 text-xs font-semibold text-[#1e293b]">24</td>
                    <td className="px-5 py-3">
                      <span className="inline-flex rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-purple-800">
                        PENDING GRADE
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Messages & Announcements */}
          <div className="col-span-4 flex flex-col gap-6">
            {/* Messages box - private messaging mock data, not Community Chat */}
            <div className="rounded-lg border border-[#cfd4dd] bg-white p-5 shadow-sm flex flex-col">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-base font-bold text-[#0f172a]">Recent Messages</h3>
                {totalUnread > 0 && (
                  <span className="rounded bg-[#c2161c] px-2 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider">
                    {totalUnread} New
                  </span>
                )}
              </div>

              <div className="space-y-3">
                {recentChats.length === 0 && (
                  <p className="text-xs text-[#64748b]">No conversations yet.</p>
                )}
                {recentChats.map((c) => (
                  <Link
                    key={c.parentId}
                    href={`/classes/${assignedClassId}/messages/${c.parentId}`}
                    className="-m-1 flex items-start gap-3 rounded-md p-1 transition hover:bg-slate-50"
                  >
                    <Avatar name={c.parentName} size={32} />
                    <div className="min-w-0 flex-1">
                      <p className={`text-xs text-[#0f172a] ${c.unreadCount ? 'font-extrabold' : 'font-bold'}`}>
                        {c.parentName}
                      </p>
                      <p className="mt-0.5 truncate text-[10px] text-[#64748b]">{c.lastMessage}</p>
                      <span className="mt-1 block text-[9px] font-bold text-slate-400">
                        {timeAgo(c.lastMessageAt)}
                      </span>
                    </div>
                    {c.unreadCount > 0 && (
                      <span className="grid h-4 min-w-4 place-items-center rounded-full bg-[#c2161c] px-1 text-[9px] font-bold text-white">
                        {c.unreadCount}
                      </span>
                    )}
                  </Link>
                ))}
              </div>

              <button
                onClick={() => assignedClassId && router.push(inboxHref)}
                disabled={!assignedClassId}
                className="mt-4 text-center text-xs font-bold text-[#007c6d] hover:text-[#005f54] uppercase tracking-wider disabled:opacity-50"
              >
                View chats
              </button>
            </div>

            {/* School Announcements */}
            <div className="rounded-lg border border-[#cfd4dd] bg-[#073b78] p-5 text-white shadow-sm flex flex-col relative overflow-hidden">
              <div className="absolute right-[-10px] top-[-10px] opacity-10">
                <svg className="h-24 w-24" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z" />
                </svg>
              </div>
              <h3 className="text-base font-bold text-white flex items-center gap-2 mb-3">
                School Announcements
              </h3>
              <div className="space-y-3">
                <div className="bg-white/10 rounded-lg p-3 border border-white/5">
                  <span className="text-[9px] font-bold tracking-wider text-emerald-300 uppercase block">Campus Security</span>
                  <p className="text-[11px] font-semibold text-white/95 mt-1">New ID badge policy starts Monday. Please check your emails.</p>
                </div>
                <div className="bg-white/10 rounded-lg p-3 border border-white/5">
                  <span className="text-[9px] font-bold text-emerald-300 tracking-wider uppercase block">Staff Meeting</span>
                  <p className="text-[11px] font-semibold text-white/95 mt-1">Monthly general meeting scheduled for Friday at 3:30 PM in the auditorium.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
