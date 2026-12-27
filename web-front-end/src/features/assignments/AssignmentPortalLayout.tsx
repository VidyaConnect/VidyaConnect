// web-front-end/src/features/assignments/AssignmentPortalLayout.tsx
'use client'

import type { ReactNode } from 'react'
import Topbar from '@/components/Topbar'
import SubNav from '@/components/SubNav'
import { teacherMenu } from '@/components/portalMenus'
import { useAuth } from '@/features/auth/hooks/userAuth'

interface AssignmentPortalLayoutProps {
  children: ReactNode
  searchValue?: string
  onSearch?: (term: string) => void
  searchPlaceholder?: string
}

export default function AssignmentPortalLayout({
  children,
  searchValue,
  onSearch,
  searchPlaceholder = 'Search...',
}: AssignmentPortalLayoutProps) {
  const { user } = useAuth()

  return (
    <div className="min-h-screen bg-[#f7f8fa] font-sans text-[#25272c]">
      <header className="sticky top-0 z-30">
        <Topbar
          userRole="teacher"
          userName={user?.fullName}
          searchValue={searchValue}
          onSearch={onSearch}
          searchPlaceholder={searchPlaceholder}
        />
        <SubNav items={teacherMenu} />
      </header>
      <main className="mx-auto w-full max-w-[1480px] px-6 pb-8 pt-8">{children}</main>
    </div>
  )
}
