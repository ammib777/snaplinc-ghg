'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'
import { createClient as _createClient } from '@/lib/supabase/client'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const createClient = () => _createClient() as any
import { useClientContext } from '@/contexts/ClientContext'
import { formatNumber, scopeColor } from '@/lib/utils'
import type { Entry, ScopeSummary, CategorySummary, CompletenessCell } from '@/lib/types'

const ALL_CATEGORIES = [
  { label: 'Stationary Combustion', scope: 1 },
  { label: 'Mobile Combustion', scope: 1 },
  { label: 'Process Emissions', scope: 1 },
  { label: 'Fugitive Emissions', scope: 1 },
  { label: 'Purchased Electricity', scope: 2 },
  { label: 'Purchased Heat/Steam', scope: 2 },
  { label: 'Purchased Goods & Services', scope: 3 },
  { label: 'Capital Goods', scope: 3 },
  { label: 'Fuel & Energy (upstream)', scope: 3 },
  { label: 'Upstream / Downstream Transportation', scope: 3 },
  { label: 'Waste', scope: 3 },
  { label: 'Business Travel', scope: 3 },
  { label: 'Employee Commuting', scope: 3 },
  { label: 'Upstream Leased Assets', scope: 3 },
  { label: 'Downstream Leased Assets', scope: 3 },
  { label: 'Use of Sold Products', scope: 3 },
  { label: 'End-of-life Treatment', scope: 3 },
] as const

export default function DashboardPage() {
  const supabase = createClient()
  const { activeClient, activeYear } = useClientContext()
  const [entries, setEntries] = useState<Entry[]>([])
  const [, setLoading] = useState(false)

  useEffect(() => {
    if (!activeClient || !activeYear) {
      setEntries([])
      return
    }
    const fetchEntries = async () => {
      setLoading(true)
      const { data } = await supabase
        .from('entries')
        .select('*')
        .eq('client_id', activeClient.id)
        .eq('reporting_year_id', activeYear.id)
        .neq('verification_status', 'excluded')
      setEntries((data ?? []) as Entry[])
      setLoading(false)
    }
    fetchEntries()
  }, [activeClient?.id, activeYear?.id])

  const scopeSummaries: ScopeSummary[] = ([1, 2, 3] as const).map((scope) => {
    const scopeEntries = entries.filter((e) => e.scope === scope)
    return {
      scope,
      co2e_tonnes: scopeEntries.reduce((s, e) => s + e.co2e_kg, 0) / 1000,
      count: scopeEntries.length,
      pending: scopeEntries.filter((e) => e.verification_status === 'pending').length,
      approved: scopeEntries.filter((e) => e.verification_status === 'approved').length,
      flagged: scopeEntries.filter((e) => e.verification_status === 'flagged').length,
    }
  })

  const total = scopeSummaries.reduce((s, x) => s + x.co2e_tonnes, 0)

  const categorySummaries: CategorySummary[] = ALL_CATEGORIES.map(({ label, scope }) => {
    const catEntries = entries.filter(
      (e) => e.scope === scope && e.category === label
    )
    return {
      category: label,
      scope: scope as 1 | 2 | 3,
      co2e_tonnes: catEntries.reduce((s, e) => s + e.co2e_kg, 0) / 1000,
      count: catEntries.length,
    }
  }).filter((c) => c.co2e_tonnes > 0)

  const completeness: CompletenessCell[] = ALL_CATEGORIES.map(({ label, scope }) => {
    const catEntries = entries.filter(
      (e) => e.scope === scope && e.category === label
    )
    return {
      category: label,
      scope: scope as 1 | 2 | 3,
      hasData: catEntries.length > 0,
      count: catEntries.length,
      co2e_tonnes: catEntries.reduce((s, e) => s + e.co2e_kg, 0) / 1000,
      pendingCount: catEntries.filter((e) => e.verification_status === 'pending').length,
    }
  })

  const barData = categorySummaries
    .sort((a, b) => b.co2e_tonnes - a.co2e_tonnes)
    .slice(0, 12)
    .map((c) => ({
      name: c.category.length > 24 ? c.category.slice(0, 24) + '…' : c.category,
      tCO2e: Number(c.co2e_tonnes.toFixed(2)),
      fill: scopeColor(c.scope),
    }))

  const pieData = scopeSummaries
    .filter((s) => s.co2e_tonnes > 0)
    .map((s) => ({
      name: `Scope ${s.scope}`,
      value: Number(s.co2e_tonnes.toFixed(2)),
      fill: scopeColor(s.scope),
    }))

  const noData = !activeClient || !activeYear

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        {activeClient && activeYear && (
          <p className="text-sm text-gray-500 mt-1">
            {activeClient.name} · {activeYear.year} Inventory
          </p>
        )}
      </div>

      {noData && (
        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-400">
          Select a client and reporting year to view the dashboard.
        </div>
      )}

      {!noData && (
        <>
          {/* Scope summary cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <ScopeCard
              label="Total Emissions"
              value={total}
              sub={`${entries.length} line items`}
              accent="bg-gray-900"
            />
            {scopeSummaries.map((s) => (
              <ScopeCard
                key={s.scope}
                label={`Scope ${s.scope}`}
                value={s.co2e_tonnes}
                sub={`${s.count} entries · ${s.pending} pending`}
                accent={
                  s.scope === 1
                    ? 'bg-red-500'
                    : s.scope === 2
                    ? 'bg-orange-500'
                    : 'bg-blue-500'
                }
                pct={total > 0 ? (s.co2e_tonnes / total) * 100 : 0}
                flagged={s.flagged}
              />
            ))}
          </div>

          {/* Charts row */}
          {entries.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-5">
                <h2 className="text-sm font-semibold text-gray-700 mb-4">
                  Emissions by Category (tCO2e)
                </h2>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={barData} layout="vertical" margin={{ left: 8, right: 24 }}>
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={170}
                      tick={{ fontSize: 11 }}
                    />
                    <Tooltip
                      formatter={(v) => [`${formatNumber(Number(v ?? 0))} tCO2e`, '']}
                    />
                    <Bar dataKey="tCO2e" radius={[0, 4, 4, 0]}>
                      {barData.map((entry, i) => (
                        <Cell key={i} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h2 className="text-sm font-semibold text-gray-700 mb-4">
                  Scope Split
                </h2>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {pieData.map((entry, i) => (
                        <Cell key={i} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Legend
                      formatter={(value) => (
                        <span className="text-xs text-gray-700">{value}</span>
                      )}
                    />
                    <Tooltip
                      formatter={(v) => [`${formatNumber(Number(v ?? 0))} tCO2e`, '']}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="text-center mt-1">
                  <div className="text-2xl font-bold text-gray-900">
                    {formatNumber(total)}
                  </div>
                  <div className="text-xs text-gray-400">tCO2e total</div>
                </div>
              </div>
            </div>
          )}

          {/* Completeness matrix */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">
              GHG Protocol Completeness Matrix
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-2 pr-4 font-medium text-gray-500 w-64">
                      Category
                    </th>
                    <th className="text-center py-2 px-3 font-medium text-gray-500 w-16">
                      Scope
                    </th>
                    <th className="text-center py-2 px-3 font-medium text-gray-500 w-16">
                      Data?
                    </th>
                    <th className="text-right py-2 px-3 font-medium text-gray-500">
                      tCO2e
                    </th>
                    <th className="text-center py-2 px-3 font-medium text-gray-500">
                      Lines
                    </th>
                    <th className="text-center py-2 px-3 font-medium text-gray-500">
                      Pending
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {completeness.map((cell, i) => (
                    <tr
                      key={i}
                      className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                    >
                      <td className="py-2 pr-4 text-gray-700 font-medium">
                        {cell.category}
                      </td>
                      <td className="text-center py-2 px-3">
                        <span
                          className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium"
                          style={{
                            backgroundColor: `${scopeColor(cell.scope)}20`,
                            color: scopeColor(cell.scope),
                          }}
                        >
                          {cell.scope}
                        </span>
                      </td>
                      <td className="text-center py-2 px-3">
                        {cell.hasData ? (
                          <span className="text-emerald-500 text-base">✓</span>
                        ) : (
                          <span className="text-gray-300 text-base">—</span>
                        )}
                      </td>
                      <td className="text-right py-2 px-3 text-gray-700 tabular-nums">
                        {cell.co2e_tonnes > 0
                          ? formatNumber(cell.co2e_tonnes)
                          : '—'}
                      </td>
                      <td className="text-center py-2 px-3 text-gray-500">
                        {cell.count > 0 ? cell.count : '—'}
                      </td>
                      <td className="text-center py-2 px-3">
                        {cell.pendingCount > 0 ? (
                          <span className="text-yellow-600 font-medium text-xs">
                            {cell.pendingCount}
                          </span>
                        ) : cell.hasData ? (
                          <span className="text-emerald-500 text-xs">✓</span>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function ScopeCard({
  label,
  value,
  sub,
  accent,
  pct,
  flagged,
}: {
  label: string
  value: number
  sub: string
  accent: string
  pct?: number
  flagged?: number
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          {label}
        </span>
        {pct !== undefined && (
          <span className="text-xs text-gray-400">{pct.toFixed(1)}%</span>
        )}
      </div>
      <div className="flex items-end gap-2">
        <span className="text-2xl font-bold text-gray-900">
          {formatNumber(value)}
        </span>
        <span className="text-sm text-gray-400 mb-0.5">tCO2e</span>
      </div>
      <div className={`h-1 rounded-full ${accent} opacity-70`} />
      <span className="text-xs text-gray-400">{sub}</span>
      {flagged !== undefined && flagged > 0 && (
        <span className="text-xs text-red-500 font-medium">
          ⚠ {flagged} flagged
        </span>
      )}
    </div>
  )
}
