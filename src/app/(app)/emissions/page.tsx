'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState, useMemo } from 'react'
import { createClient as _createClient } from '@/lib/supabase/client'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const createClient = () => _createClient() as any
import { useClientContext } from '@/contexts/ClientContext'
import EntryDrawer from '@/components/emissions/EntryDrawer'
import {
  ChevronDown,
  ChevronRight,
  Download,
  Search,
} from 'lucide-react'
import { cn, formatNumber, scopeBgClass, verificationBadgeClass } from '@/lib/utils'
import type { Entry } from '@/lib/types'
import * as XLSX from 'xlsx'

type ScopeFilter = 'all' | '1' | '2' | '3'
type StatusFilter = 'all' | 'pending' | 'approved' | 'flagged' | 'excluded'

export default function EmissionsPage() {
  const supabase = createClient()
  const { activeClient, activeYear } = useClientContext()
  const [entries, setEntries] = useState<Entry[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedEntry, setSelectedEntry] = useState<Entry | null>(null)
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set())
  const [search, setSearch] = useState('')
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')

  const fetchEntries = async () => {
    if (!activeClient || !activeYear) return
    setLoading(true)
    const { data } = await supabase
      .from('entries')
      .select('*')
      .eq('client_id', activeClient.id)
      .eq('reporting_year_id', activeYear.id)
      .order('created_at', { ascending: false })
    setEntries((data ?? []) as Entry[])
    setLoading(false)
  }

  useEffect(() => {
    fetchEntries()
  }, [activeClient?.id, activeYear?.id])

  const handleStatusChange = async (
    id: string,
    status: Entry['verification_status'],
    notes?: string
  ) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from('entries')
      .update({
        verification_status: status,
        verified_at: status === 'approved' ? new Date().toISOString() : null,
        notes: notes ?? null,
      })
      .eq('id', id)

    if (!error) {
      setEntries((prev) =>
        prev.map((e) =>
          e.id === id
            ? {
                ...e,
                verification_status: status,
                verified_at:
                  status === 'approved' ? new Date().toISOString() : null,
                notes: notes ?? e.notes,
              }
            : e
        )
      )
      setSelectedEntry((prev) =>
        prev?.id === id
          ? {
              ...prev,
              verification_status: status,
              verified_at:
                status === 'approved' ? new Date().toISOString() : null,
              notes: notes ?? prev.notes,
            }
          : prev
      )
    }
  }

  const filtered = useMemo(() => {
    return entries.filter((e) => {
      if (scopeFilter !== 'all' && String(e.scope) !== scopeFilter) return false
      if (statusFilter !== 'all' && e.verification_status !== statusFilter) return false
      if (search) {
        const q = search.toLowerCase()
        if (
          !e.description.toLowerCase().includes(q) &&
          !e.category.toLowerCase().includes(q)
        )
          return false
      }
      return true
    })
  }, [entries, scopeFilter, statusFilter, search])

  // Group by scope then category
  const grouped = useMemo(() => {
    const map = new Map<string, Entry[]>()
    filtered.forEach((e) => {
      const key = `${e.scope}||${e.category}`
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(e)
    })
    return map
  }, [filtered])

  const groupKeys = useMemo(() => {
    return Array.from(grouped.keys()).sort((a, b) => {
      const [aScope, aCat] = a.split('||')
      const [bScope, bCat] = b.split('||')
      if (aScope !== bScope) return Number(aScope) - Number(bScope)
      return aCat.localeCompare(bCat)
    })
  }, [grouped])

  const toggleCategory = (key: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const expandAll = () => setExpandedCategories(new Set(groupKeys))
  const collapseAll = () => setExpandedCategories(new Set())

  const handleExport = () => {
    const rows = filtered.map((e) => ({
      ID: e.id,
      Scope: e.scope,
      Category: e.category,
      Subcategory: e.subcategory ?? '',
      Description: e.description,
      Quantity: e.quantity,
      Unit: e.unit,
      'Factor ID': e.factor_id,
      'Factor Value': e.factor_value,
      'Factor Unit': e.factor_unit,
      'CO2e (kg)': e.co2e_kg,
      'CO2e (tonne)': e.co2e_kg / 1000,
      'Verification Status': e.verification_status,
      'Classification Confidence': e.classification_confidence ?? '',
      'Source File': e.source_file ?? '',
      'Source Row': e.source_row ?? '',
      Notes: e.notes ?? '',
      'Created At': e.created_at,
    }))

    const ws = XLSX.utils.json_to_sheet(rows)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Emissions')
    XLSX.writeFile(
      wb,
      `${activeClient?.name ?? 'emissions'}_${activeYear?.year ?? ''}_verification.xlsx`
    )
  }

  const totalTonnes = filtered.reduce((s, e) => s + e.co2e_kg, 0) / 1000

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Emissions Data</h1>
          {activeClient && activeYear && (
            <p className="text-sm text-gray-500 mt-1">
              {activeClient.name} · {activeYear.year} · {filtered.length} entries ·{' '}
              <span className="font-medium text-gray-700">
                {formatNumber(totalTonnes)} tCO2e
              </span>
            </p>
          )}
        </div>
        <button
          onClick={handleExport}
          disabled={filtered.length === 0}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-sm font-medium rounded-lg hover:bg-gray-50 disabled:opacity-40 transition-colors"
        >
          <Download size={15} />
          Export Workbook
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 pr-3 py-1.5 text-sm border border-gray-300 rounded-lg w-48"
          />
        </div>

        <select
          value={scopeFilter}
          onChange={(e) => setScopeFilter(e.target.value as ScopeFilter)}
          className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg"
        >
          <option value="all">All Scopes</option>
          <option value="1">Scope 1</option>
          <option value="2">Scope 2</option>
          <option value="3">Scope 3</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
          className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="flagged">Flagged</option>
          <option value="excluded">Excluded</option>
        </select>

        <div className="flex gap-1 ml-auto">
          <button
            onClick={expandAll}
            className="text-xs px-3 py-1.5 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Expand all
          </button>
          <button
            onClick={collapseAll}
            className="text-xs px-3 py-1.5 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Collapse all
          </button>
        </div>
      </div>

      {!activeClient || !activeYear ? (
        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-400">
          Select a client and reporting year.
        </div>
      ) : loading ? (
        <div className="text-center py-12 text-gray-400">Loading…</div>
      ) : grouped.size === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-400">
          No entries found. Use Data Ingestion to add emissions data.
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {/* Table header */}
          <div className="grid grid-cols-[1fr_80px_80px_80px_100px_80px] gap-3 px-4 py-2 bg-gray-50 border-b border-gray-200 text-xs font-medium text-gray-500 uppercase tracking-wide">
            <span>Description</span>
            <span className="text-right">Qty</span>
            <span className="text-right">tCO2e</span>
            <span className="text-center">Scope</span>
            <span className="text-center">Status</span>
            <span className="text-center">Conf.</span>
          </div>

          {groupKeys.map((key) => {
            const [scopeStr, category] = key.split('||')
            const scope = Number(scopeStr) as 1 | 2 | 3
            const rows = grouped.get(key)!
            const isExpanded = expandedCategories.has(key)
            const catTotal = rows.reduce((s, e) => s + e.co2e_kg, 0) / 1000
            const pendingCount = rows.filter(
              (e) => e.verification_status === 'pending'
            ).length

            return (
              <div key={key} className="border-b border-gray-100 last:border-0">
                {/* Category row */}
                <button
                  onClick={() => toggleCategory(key)}
                  className="w-full grid grid-cols-[1fr_80px_80px_80px_100px_80px] gap-3 px-4 py-3 bg-white hover:bg-gray-50 transition-colors text-left"
                >
                  <span className="flex items-center gap-2 font-medium text-gray-800 text-sm">
                    {isExpanded ? (
                      <ChevronDown size={14} className="text-gray-400 shrink-0" />
                    ) : (
                      <ChevronRight size={14} className="text-gray-400 shrink-0" />
                    )}
                    {category}
                    <span className="text-xs text-gray-400 font-normal">
                      ({rows.length})
                    </span>
                    {pendingCount > 0 && (
                      <span className="text-xs bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded">
                        {pendingCount} pending
                      </span>
                    )}
                  </span>
                  <span />
                  <span className="text-right text-sm font-semibold text-gray-900 tabular-nums">
                    {formatNumber(catTotal)}
                  </span>
                  <span className="text-center">
                    <span className={cn('text-xs px-2 py-0.5 rounded font-medium', scopeBgClass(scope))}>
                      {scope}
                    </span>
                  </span>
                  <span />
                  <span />
                </button>

                {/* Entry rows */}
                {isExpanded && (
                  <div className="border-t border-gray-100">
                    {rows.map((entry) => (
                      <button
                        key={entry.id}
                        onClick={() => setSelectedEntry(entry)}
                        className={cn(
                          'w-full grid grid-cols-[1fr_80px_80px_80px_100px_80px] gap-3 px-4 py-2.5 text-left hover:bg-blue-50 transition-colors',
                          entry.verification_status === 'excluded' && 'opacity-50'
                        )}
                      >
                        <span className="pl-6 text-sm text-gray-700 truncate">
                          {entry.description}
                        </span>
                        <span className="text-right text-xs text-gray-500 tabular-nums">
                          {formatNumber(entry.quantity, 1)} {entry.unit}
                        </span>
                        <span className="text-right text-xs text-gray-700 font-medium tabular-nums">
                          {formatNumber(entry.co2e_kg / 1000, 4)}
                        </span>
                        <span className="text-center">
                          <span className={cn('text-xs px-1.5 py-0.5 rounded font-medium', scopeBgClass(entry.scope))}>
                            {entry.scope}
                          </span>
                        </span>
                        <span className="text-center">
                          <span
                            className={cn(
                              'text-xs px-2 py-0.5 rounded font-medium',
                              verificationBadgeClass(entry.verification_status)
                            )}
                          >
                            {entry.verification_status}
                          </span>
                        </span>
                        <span className="text-center text-xs text-gray-400 tabular-nums">
                          {entry.classification_confidence !== null
                            ? `${Math.round((entry.classification_confidence ?? 0) * 100)}%`
                            : '—'}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Slide-over drawer */}
      {selectedEntry && (
        <EntryDrawer
          entry={selectedEntry}
          onClose={() => setSelectedEntry(null)}
          onStatusChange={handleStatusChange}
        />
      )}
    </div>
  )
}
