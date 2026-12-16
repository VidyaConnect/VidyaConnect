'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import SubNav from '@/components/SubNav'
import Topbar from '@/components/Topbar'
import { schoolAdminMenu } from '@/components/portalMenus'
import { useAuth } from '@/features/auth/hooks/userAuth'
import { attendanceService } from '@/features/attendance/services/attendanceService'
import type { AttendanceSummary } from '@/features/attendance/types'
import { getAnnouncements } from '@/features/announcements/services/announcementService'
import type { Announcement } from '@/features/announcements/types/announcement'

export default function SchoolAdminDashboard() {
  const router = useRouter()
  const { user, isInitialized } = useAuth()
  const [summary, setSummary] = useState<AttendanceSummary | null>(null)
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isInitialized) return
    if (!user || user.role !== 'SCHOOL_ADMIN') { router.replace('/login'); return }
    Promise.allSettled([attendanceService.getAdminOverview(), getAnnouncements()]).then((results) => {
      const [attendance, news] = results
      if (attendance.status === 'fulfilled') {
        const total = attendance.value.present + attendance.value.absent + attendance.value.late + attendance.value.notMarked
        setSummary({ presentToday: attendance.value.present, absentToday: attendance.value.absent, lateToday: attendance.value.late, notMarkedToday: attendance.value.notMarked, totalEnrollment: total, percentage: total ? Math.round((attendance.value.present + attendance.value.late) / total * 100) : 0 })
      }
      if (news.status === 'fulfilled') setAnnouncements(news.value.slice(0, 4))
      if (attendance.status === 'rejected' && news.status === 'rejected') setError('Dashboard data could not be loaded. Please try again.')
    })
  }, [isInitialized, user, router])

  const attendance = summary ? `${summary.percentage}%` : '—'
  return <div className="min-h-screen bg-slate-50 text-slate-900">
    <header className="sticky top-0 z-30"><Topbar userRole="school-admin" userName={user?.fullName} searchPlaceholder="Search students, teachers, or classes..."/><SubNav items={schoolAdminMenu}/></header>
    <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold text-teal-700">School overview</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-[#073b78]">Welcome, {user?.fullName || 'School administrator'}</h1><p className="mt-2 text-sm text-slate-600">Today’s attendance and the latest updates for your school.</p></div><p className="rounded-lg border bg-white px-3 py-2 text-sm text-slate-600">{new Intl.DateTimeFormat(undefined,{dateStyle:'medium'}).format(new Date())}</p></div>
      {error && <p role="alert" className="mb-5 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">{error}</p>}
      <section aria-label="School attendance summary" className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Attendance today" value={attendance} detail={summary ? `${summary.presentToday + summary.lateToday} present or late` : 'Live school summary'} tone="teal"/>
        <Metric label="Absent today" value={summary?.absentToday ?? '—'} detail="Based on attendance records"/>
        <Metric label="Not marked" value={summary?.notMarkedToday ?? '—'} detail="Classes still to complete attendance" tone="amber"/>
        <Metric label="Classes tracked" value={summary ? summary.totalEnrollment : '—'} detail="Students included in today’s summary"/>
      </section>
      <section className="mb-6 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-xl border bg-white p-5 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold text-[#073b78]">Attendance by class</h2><p className="mt-1 text-sm text-slate-500">Live completion status for today</p></div><button onClick={()=>router.push('/attendance/school-admin')} className="rounded-lg bg-[#073b78] px-4 py-2 text-sm font-semibold text-white">Open attendance</button></div>
          {summary ? <div className="mt-5 space-y-4">{[ {label:'Present',value:summary.presentToday,color:'bg-emerald-600'}, {label:'Absent',value:summary.absentToday,color:'bg-rose-500'}, {label:'Late',value:summary.lateToday,color:'bg-amber-500'}, {label:'Not marked',value:summary.notMarkedToday,color:'bg-slate-400'} ].map(row=><div key={row.label}><div className="mb-1 flex justify-between text-sm"><span className="font-medium">{row.label}</span><span className="text-slate-500">{row.value}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full ${row.color}`} style={{width:`${summary.totalEnrollment?Math.min(100,row.value/summary.totalEnrollment*100):0}%`}}/></div></div>)}</div> : <Empty text="Attendance summary will appear when records are available."/>}
        </div>
        <div className="rounded-xl border bg-white p-5 shadow-sm"><div className="flex items-center justify-between gap-2"><div><h2 className="text-lg font-bold text-[#073b78]">School actions</h2><p className="mt-1 text-sm text-slate-500">Shortcuts to active tools</p></div></div><div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2"><Action title="Review attendance" desc="Classes and absence follow-up" onClick={()=>router.push('/attendance/school-admin')}/><Action title="School calendar" desc="View upcoming school events" onClick={()=>router.push('/calendar/school-admin')}/><Action title="Manage announcements" desc="Share updates with your community" onClick={()=>router.push('/announcements/school-admin')}/><Action title="Review reports" desc="Open attendance reports" onClick={()=>router.push('/attendance/school-admin')}/></div></div>
      </section>
      <section className="rounded-xl border bg-white shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3 border-b p-5"><div><h2 className="text-lg font-bold text-[#073b78]">Recent announcements</h2><p className="mt-1 text-sm text-slate-500">Latest updates available to your school</p></div><button onClick={()=>router.push('/announcements/school-admin')} className="rounded-lg border px-4 py-2 text-sm font-semibold text-slate-700">View announcements</button></div>{announcements.length ? <div className="divide-y">{announcements.map(item=><article key={item.id} className="flex flex-wrap items-start justify-between gap-3 p-5"><div><h3 className="font-semibold">{item.title}</h3><p className="mt-1 line-clamp-2 text-sm text-slate-600">{item.content}</p></div><time className="shrink-0 text-xs text-slate-500">{new Date(item.createdAt).toLocaleDateString()}</time></article>)}</div> : <Empty text="No announcements to show yet."/>}</section>
    </main>
  </div>
}

function Metric({label,value,detail,tone='blue'}:{label:string;value:string|number;detail:string;tone?:'blue'|'teal'|'amber'}) { const colors={blue:'text-[#073b78]',teal:'text-teal-700',amber:'text-amber-700'}; return <div className="rounded-xl border bg-white p-5 shadow-sm"><p className="text-sm font-medium text-slate-500">{label}</p><p className={`mt-3 text-3xl font-bold ${colors[tone]}`}>{value}</p><p className="mt-2 text-xs text-slate-500">{detail}</p></div> }
function Action({title,desc,onClick}:{title:string;desc:string;onClick:()=>void}) { return <button onClick={onClick} className="rounded-lg border border-slate-200 p-4 text-left transition hover:border-teal-300 hover:bg-teal-50"><span className="font-semibold text-slate-800">{title} →</span><span className="mt-1 block text-xs text-slate-500">{desc}</span></button> }
function Empty({text}:{text:string}) { return <p className="p-6 text-sm text-slate-500">{text}</p> }
