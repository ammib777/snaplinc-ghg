'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Upload,
  Table2,
  BookOpen,
  Settings,
  Leaf,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const nav = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/ingest', label: 'Data Ingestion', icon: Upload },
  { href: '/emissions', label: 'Emissions Data', icon: Table2 },
  { href: '/factors', label: 'Factor Library', icon: BookOpen },
  { href: '/settings', label: 'Settings', icon: Settings },
]

export default function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="flex flex-col w-56 min-h-screen bg-gray-900 text-gray-100 shrink-0">
      <div className="flex items-center gap-2 px-4 py-5 border-b border-gray-700">
        <Leaf className="text-emerald-400" size={22} />
        <span className="font-semibold text-lg tracking-tight">Snaplinc</span>
      </div>

      <nav className="flex-1 px-2 py-4 space-y-1">
        {nav.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
              pathname.startsWith(href)
                ? 'bg-emerald-600 text-white'
                : 'text-gray-300 hover:bg-gray-700 hover:text-white'
            )}
          >
            <Icon size={17} />
            {label}
          </Link>
        ))}
      </nav>

      <div className="px-4 py-3 border-t border-gray-700 text-xs text-gray-500">
        GHG Protocol–compliant
      </div>
    </aside>
  )
}
