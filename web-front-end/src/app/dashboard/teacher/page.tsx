'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import SubNav from '@/components/SubNav'
import Topbar from '@/components/Topbar'
import { teacherMenu } from '@/components/portalMenus'
import { useAuth } from '@/features/auth/hooks/userAuth'
import { assignmentService, type Assignment } from '@/features/assignments/services/assignmentService'
import { attendanceService } from '@/features/attendance/services/attendanceService'
import type { AttendanceSummary } from '@/features/attendance/types'

export default function TeacherDashboard() {
  const router = useRouter()
  const { user, isInitialized } = useAuth()
  const [items, setItems] = useState<Assignment[]>([])
  const [attendance, setAttendance] = useState<AttendanceSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isInitialized) return
    if (!user || user.role !== 'TEACHER') { router.replace('/login'); return }
    setLoading(true)
    Promise.allSettled([assignmentService.list(), attendanceService.getDailySummary()]).then(([assignments, summary]) => {
      if (assignments.status === 'fulfilled') setItems(assignments.value)
      else setError('Assignments could not be loaded. Please try again.')
      if (summary.status === 'fulfilled') setAttendance(summary.value)
    }).finally(() => setLoading(false))
  }, [isInitialized, user, router])

  const published = items.filter(a => a.status === 'PUBLISHED')
  const pending = items.flatMap(a => a.studentStatuses || []).filter(s => s.status === 'PENDING').length
  const completed = items.flatMap(a => a.studentStatuses || []).filter(s => s.status === 'COMPLETED').length
  const missing = items.flatMap(a => a.studentStatuses || []).filter(s => s.status === 'MISSING').length
  const classes = useMemo(() => [...new Set(items.map(a => a.className).filter(Boolean))], [items])
  const upcoming = [...published].sort((a,b)=>new Date(a.dueAt).getTime()-new Date(b.dueAt).getTime()).slice(0,6)

  return <div className="min-h-screen bg-slate-50 text-slate-900"><header className="sticky top-0 z-30"><Topbar userRole="teacher" userName={user?.fullName} searchPlaceholder="Search students, classes, or records..."/><SubNav items={teacherMenu}/></header>
    <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold text-teal-700">Teacher overview</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-[#073b78]">Welcome, {user?.fullName || 'Teacher'}</h1><p className="mt-2 text-sm text-slate-600">A current view of your classes, assignment progress, and today’s attendance.</p></div><button onClick={()=>router.push('/attendance/teacher')} className="rounded-lg bg-[#073b78] px-4 py-2.5 text-sm font-semibold text-white">Take attendance</button></div>
      {error&&<p role="alert" className="mb-5 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">{error}</p>}
      <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Published assignments" value={published.length} detail={`${items.length-published.length} draft${items.length-published.length===1?'':'s'} in your list`}/><Metric label="Awaiting review" value={pending} detail="Student records marked pending" tone="amber"/><Metric label="Work completed" value={completed} detail="Student records marked complete" tone="teal"/><Metric label="Attendance today" value={attendance?`${attendance.percentage}%`:'—'} detail={attendance?`${attendance.presentToday} present · ${attendance.absentToday} absent · ${attendance.notMarkedToday} unmarked`:'Live class summary'} /></section>
      <section className="mb-6 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-xl border bg-white shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3 border-b p-5"><div><h2 className="text-lg font-bold text-[#073b78]">Assignment progress</h2><p className="mt-1 text-sm text-slate-500">Published tasks and recorded student status</p></div><div className="flex gap-2"><button onClick={()=>router.push('/assignments/teacher/tracking')} className="rounded-lg border px-3 py-2 text-sm font-semibold">Submissions</button><button onClick={()=>router.push('/assignments/teacher/create')} className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white">+ Post assignment</button></div></div>
          {loading?<p className="p-6 text-sm text-slate-500">Loading your assignments…</p>:upcoming.length===0?<Empty text="No published assignments yet. Create one to start tracking student progress."/>:<div className="divide-y">{upcoming.map(a=>{const statuses=a.studentStatuses||[];const done=statuses.filter(s=>s.status==='COMPLETED').length;const due=new Date(a.dueAt);return <article key={a.id} className="flex flex-wrap items-center justify-between gap-4 p-5"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{a.title}</h3><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">Published</span></div><p className="mt-1 text-sm text-slate-500">{[a.subject,a.className].filter(Boolean).join(' · ')||'Class not specified'} · due {Number.isNaN(due.getTime())?'Date unavailable':due.toLocaleDateString()}</p><p className="mt-1 text-xs text-slate-500">{done} complete · {statuses.filter(s=>s.status==='PENDING').length} pending · {statuses.filter(s=>s.status==='MISSING').length} missing</p></div><button onClick={()=>router.push(`/assignments/teacher/tracking?assignmentId=${encodeURIComponent(a.id)}`)} className="shrink-0 text-sm font-semibold text-teal-800">View progress →</button></article>})}</div>}
        </div>
        <div className="space-y-5"><div className="rounded-xl border bg-white p-5 shadow-sm"><h2 className="text-lg font-bold text-[#073b78]">Your teaching snapshot</h2><div className="mt-4 grid grid-cols-2 gap-3"><div className="rounded-lg bg-slate-50 p-4"><p className="text-xs text-slate-500">Assigned classes</p><p className="mt-1 text-2xl font-bold">{classes.length || '—'}</p></div><div className="rounded-lg bg-slate-50 p-4"><p className="text-xs text-slate-500">Missing work</p><p className="mt-1 text-2xl font-bold text-rose-700">{missing}</p></div></div>{classes.length>0&&<div className="mt-4 flex flex-wrap gap-2">{classes.map(name=><span key={name} className="rounded-full border px-3 py-1.5 text-xs font-medium text-slate-700">{name}</span>)}</div>}<p className="mt-4 text-xs text-slate-500">Class names and work status come from your assignment records.</p></div>
          <div className="rounded-xl border bg-white p-5 shadow-sm"><h2 className="text-lg font-bold text-[#073b78]">Quick links</h2><div className="mt-4 space-y-2"><QuickLink title="Attendance" desc="Mark today’s register" onClick={()=>router.push('/attendance/teacher')}/><QuickLink title="Announcements" desc="School and platform updates" onClick={()=>router.push('/announcements/teacher-feed')}/><QuickLink title="Assignment calendar" desc="See upcoming deadlines" onClick={()=>router.push('/assignments/teacher/calendar')}/><QuickLink title="Class calendar" desc="View scheduled events" onClick={()=>router.push('/calendar/teacher')}/></div></div></div>
      </section>
    </main>
  </div>
}

function Metric({label,value,detail,tone='blue'}:{label:string;value:string|number;detail:string;tone?:'blue'|'teal'|'amber'}) { const colors={blue:'text-[#073b78]',teal:'text-teal-700',amber:'text-amber-700'};return <div className="rounded-xl border bg-white p-5 shadow-sm"><p className="text-sm font-medium text-slate-500">{label}</p><p className={`mt-3 text-3xl font-bold ${colors[tone]}`}>{value}</p><p className="mt-2 text-xs text-slate-500">{detail}</p></div> }
function QuickLink({title,desc,onClick}:{title:string;desc:string;onClick:()=>void}) { return <button onClick={onClick} className="flex w-full items-center justify-between rounded-lg border p-3 text-left hover:border-teal-300 hover:bg-teal-50"><span><span className="block text-sm font-semibold">{title}</span><span className="mt-0.5 block text-xs text-slate-500">{desc}</span></span><span className="text-teal-800">→</span></button> }
function Empty({text}:{text:string}) { return <p className="p-6 text-sm text-slate-500">{text}</p> }
