'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronDown, Plus, LogOut, User } from 'lucide-react'
import { useClientContext } from '@/contexts/ClientContext'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import type { ReportingYear } from '@/lib/types'

export default function Header() {
  const router = useRouter()
  const supabase = createClient()
  const {
    clients,
    activeClient,
    activeYear,
    reportingYears,
    setActiveClient,
    setActiveYear,
  } = useClientContext()

  const [clientOpen, setClientOpen] = useState(false)
  const [yearOpen, setYearOpen] = useState(false)

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  const statusBadge = (status: ReportingYear['status']) => {
    const map: Record<string, string> = {
      draft: 'bg-gray-200 text-gray-700',
      in_review: 'bg-yellow-100 text-yellow-800',
      verified: 'bg-green-100 text-green-800',
      published: 'bg-blue-100 text-blue-800',
    }
    return map[status] ?? 'bg-gray-100 text-gray-600'
  }

  return (
    <header className="sticky top-0 z-30 flex items-center gap-3 px-6 py-3 bg-white border-b border-gray-200 shadow-sm">
      {/* Client switcher */}
      <div className="relative">
        <button
          onClick={() => { setClientOpen(!clientOpen); setYearOpen(false) }}
          className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-gray-300 bg-white text-sm font-medium hover:bg-gray-50 transition-colors min-w-[160px]"
        >
          <span className="truncate max-w-[140px]">
            {activeClient?.name ?? 'Select Client'}
          </span>
          <ChevronDown size={14} className="shrink-0 text-gray-400" />
        </button>

        {clientOpen && (
          <div className="absolute top-full left-0 mt-1 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-50 py-1">
            {clients.map((c) => (
              <button
                key={c.id}
                className={cn(
                  'w-full text-left px-4 py-2 text-sm hover:bg-gray-50 transition-colors',
                  activeClient?.id === c.id && 'bg-emerald-50 text-emerald-700 font-medium'
                )}
                onClick={() => {
                  setActiveClient(c)
                  setClientOpen(false)
                }}
              >
                <div className="font-medium">{c.name}</div>
                {c.industry && (
                  <div className="text-xs text-gray-400">{c.industry}</div>
                )}
              </button>
            ))}
            <div className="border-t border-gray-100 mt-1">
              <button
                className="w-full text-left px-4 py-2 text-sm text-emerald-600 hover:bg-gray-50 flex items-center gap-2"
                onClick={() => {
                  setClientOpen(false)
                  router.push('/settings?tab=clients')
                }}
              >
                <Plus size={14} />
                Add new client
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Year switcher */}
      {activeClient && (
        <div className="relative">
          <button
            onClick={() => { setYearOpen(!yearOpen); setClientOpen(false) }}
            className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-gray-300 bg-white text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            <span>{activeYear ? activeYear.year : 'Select Year'}</span>
            {activeYear && (
              <span className={cn('text-xs px-1.5 py-0.5 rounded', statusBadge(activeYear.status))}>
                {activeYear.status}
              </span>
            )}
            <ChevronDown size={14} className="text-gray-400" />
          </button>

          {yearOpen && (
            <div className="absolute top-full left-0 mt-1 w-52 bg-white border border-gray-200 rounded-lg shadow-lg z-50 py-1">
              {reportingYears.map((y) => (
                <button
                  key={y.id}
                  className={cn(
                    'w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center justify-between',
                    activeYear?.id === y.id && 'bg-emerald-50 text-emerald-700'
                  )}
                  onClick={() => {
                    setActiveYear(y)
                    setYearOpen(false)
                  }}
                >
                  <span className="font-medium">{y.year}{y.base_year && ' (Base)'}</span>
                  <span className={cn('text-xs px-1.5 py-0.5 rounded', statusBadge(y.status))}>
                    {y.status}
                  </span>
                </button>
              ))}
              <div className="border-t border-gray-100 mt-1">
                <button
                  className="w-full text-left px-4 py-2 text-sm text-emerald-600 hover:bg-gray-50 flex items-center gap-2"
                  onClick={() => {
                    setYearOpen(false)
                    router.push('/settings?tab=years')
                  }}
                >
                  <Plus size={14} />
                  Add reporting year
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="flex-1" />

      {/* User menu */}
      <button
        onClick={handleLogout}
        className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900 rounded-md hover:bg-gray-100 transition-colors"
        title="Sign out"
      >
        <User size={15} />
        <LogOut size={15} />
      </button>
    </header>
  )
}
