'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import SubNav from '@/components/SubNav'
import Topbar from '@/components/Topbar'
import { adminMenu } from '@/components/portalMenus'
import { useAuth } from '@/features/auth/hooks/userAuth'
import { getAnnouncements } from '@/features/announcements/services/announcementService'
import type { Announcement } from '@/features/announcements/types/announcement'

export default function SuperAdminDashboard() {
  const router = useRouter()
  const { user, isInitialized } = useAuth()
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isInitialized) return
    if (!user || user.role !== 'ADMIN') { router.replace('/login'); return }
    getAnnouncements().then(setAnnouncements).catch(() => setError('Platform announcements could not be loaded.'))
  }, [isInitialized, user, router])

  return <div className="min-h-screen bg-slate-50 text-slate-900">
    <header className="sticky top-0 z-30"><Topbar userRole="admin" userName={user?.fullName} searchPlaceholder="Search schools, users, or logs..."/><SubNav items={adminMenu}/></header>
    <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold text-teal-700">Platform administration</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-[#073b78]">Platform overview</h1><p className="mt-2 text-sm text-slate-600">Manage school onboarding, platform announcements, and shared calendar events.</p></div><button onClick={()=>router.push('/announcements/admin/create')} className="rounded-lg bg-[#073b78] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-900">Create platform announcement</button></div>
      <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <SummaryCard label="School onboarding" value="Manage requests" detail="Review and process school applications" action="Open registration" onClick={()=>router.push('/register-school/step-1')} tone="blue"/>
        <SummaryCard label="Platform announcements" value={announcements.length} detail="Announcements returned by the platform service" action="Manage announcements" onClick={()=>router.push('/announcements/admin')} tone="teal"/>
        <SummaryCard label="Platform calendar" value="Open calendar" detail="Review network wide events" action="View calendar" onClick={()=>router.push('/calendar/admin')} tone="slate"/>
      </section>
      <section className="mb-6 grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <div className="rounded-xl border bg-white p-5 shadow-sm"><div className="flex items-center justify-between gap-3"><div><h2 className="text-lg font-bold text-[#073b78]">Administration shortcuts</h2><p className="mt-1 text-sm text-slate-500">Available platform controls</p></div></div><div className="mt-5 grid gap-3 sm:grid-cols-2">{[
          {title:'Register a school',desc:'Start the school registration workflow',href:'/register-school/step-1'},
          {title:'School registration',desc:'Open registration information and status',href:'/register-school/success'},
          {title:'Publish an announcement',desc:'Send a platform wide update',href:'/announcements/admin/create'},
          {title:'Platform calendar',desc:'View and manage events',href:'/calendar/admin'},
        ].map(x=><button key={x.title} onClick={()=>router.push(x.href)} className="rounded-lg border p-4 text-left transition hover:border-teal-300 hover:bg-teal-50"><span className="font-semibold">{x.title} →</span><span className="mt-1 block text-xs text-slate-500">{x.desc}</span></button>)}</div></div>
        <div className="rounded-xl border bg-white p-5 shadow-sm"><div><h2 className="text-lg font-bold text-[#073b78]">Platform status</h2><p className="mt-1 text-sm text-slate-500">Current configured tools</p></div><div className="mt-5 space-y-3">{[['School registration','Available'],['Announcements','Connected'],['Calendar','Available']].map(([name,status])=><div key={name} className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3"><span className="text-sm font-medium">{name}</span><span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">{status}</span></div>)}</div><p className="mt-4 text-xs text-slate-500">Operational health, user totals, audit events, and school counts are not exposed by the current dashboard API.</p></div>
      </section>
      <section className="rounded-xl border bg-white shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3 border-b p-5"><div><h2 className="text-lg font-bold text-[#073b78]">Recent platform announcements</h2><p className="mt-1 text-sm text-slate-500">Most recent items from the announcement service</p></div><button onClick={()=>router.push('/announcements/admin')} className="rounded-lg border px-4 py-2 text-sm font-semibold">View all</button></div>{error&&<p role="alert" className="m-5 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">{error}</p>}{announcements.length ? <div className="divide-y">{announcements.slice(0,5).map(item=><article key={item.id} className="flex flex-wrap justify-between gap-3 p-5"><div><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{item.title}</h3><span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600">{item.status}</span></div><p className="mt-1 line-clamp-2 text-sm text-slate-600">{item.content}</p></div><time className="text-xs text-slate-500">{new Date(item.createdAt).toLocaleDateString()}</time></article>)}</div> : !error ? <p className="p-6 text-sm text-slate-500">No platform announcements available yet.</p> : null}</section>
    </main>
  </div>
}

function SummaryCard({label,value,detail,action,onClick,tone}:{label:string;value:string|number;detail:string;action:string;onClick:()=>void;tone:'blue'|'teal'|'slate'}) { const colors={blue:'text-[#073b78]',teal:'text-teal-700',slate:'text-slate-800'}; return <div className="rounded-xl border bg-white p-5 shadow-sm"><p className="text-sm font-medium text-slate-500">{label}</p><p className={`mt-3 text-2xl font-bold ${colors[tone]}`}>{value}</p><p className="mt-2 text-xs text-slate-500">{detail}</p><button onClick={onClick} className="mt-5 text-sm font-semibold text-teal-800 hover:text-teal-950">{action} →</button></div> }
