'use client'

export const dynamic = 'force-dynamic'

import { useState, useMemo } from 'react'
import { Search, ExternalLink } from 'lucide-react'
import { getAllFactors, factorDatabase } from '@/lib/emission-factors'
import { cn, scopeBgClass } from '@/lib/utils'
import type { EmissionFactor } from '@/lib/types'

const SCOPE_OPTIONS = ['All', '1', '2', '3'] as const
const SOURCE_OPTIONS = ['All', ...Object.keys(factorDatabase.sources)] as const

export default function FactorsPage() {
  const factors = getAllFactors()
  const categories = useMemo(
    () => ['All', ...new Set(factors.map((f) => f.category))].sort(),
    [factors]
  )

  const [search, setSearch] = useState('')
  const [scopeFilter, setScopeFilter] = useState<typeof SCOPE_OPTIONS[number]>('All')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [sourceFilter, setSourceFilter] = useState<typeof SOURCE_OPTIONS[number]>('All')
  const [selectedFactor, setSelectedFactor] = useState<EmissionFactor | null>(null)

  const filtered = useMemo(() => {
    return factors.filter((f) => {
      if (scopeFilter !== 'All' && String(f.scope) !== scopeFilter) return false
      if (categoryFilter !== 'All' && f.category !== categoryFilter) return false
      if (sourceFilter !== 'All' && f.source !== sourceFilter) return false
      if (search) {
        const q = search.toLowerCase()
        if (
          !f.id.toLowerCase().includes(q) &&
          !f.name.toLowerCase().includes(q) &&
          !f.category.toLowerCase().includes(q) &&
          !(f.region ?? '').toLowerCase().includes(q)
        )
          return false
      }
      return true
    })
  }, [factors, scopeFilter, categoryFilter, sourceFilter, search])

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Factor Library</h1>
        <p className="text-sm text-gray-500 mt-1">
          Curated emission factors from DEFRA 2024, EPA 2024, eGRID 2023, USEEIO v2.0, ICE v3.0, Higg MSI, IPCC AR6.
        </p>
      </div>

      {/* Source reference cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {Object.entries(factorDatabase.sources).map(([key, src]) => (
          <div key={key} className="bg-white border border-gray-200 rounded-lg p-3">
            <div className="text-xs font-bold text-gray-700">{key}</div>
            <div className="text-xs text-gray-400 mt-0.5 line-clamp-2">{src.name}</div>
            <div className="text-xs text-gray-400">{src.year}</div>
            <a
              href={src.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-blue-500 hover:underline inline-flex items-center gap-1 mt-1"
            >
              <ExternalLink size={10} />
              Source
            </a>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search factors…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 pr-3 py-1.5 text-sm border border-gray-300 rounded-lg w-52"
          />
        </div>

        <select
          value={scopeFilter}
          onChange={(e) => setScopeFilter(e.target.value as typeof SCOPE_OPTIONS[number])}
          className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg"
        >
          {SCOPE_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s === 'All' ? 'All Scopes' : `Scope ${s}`}
            </option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg"
        >
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value as typeof SOURCE_OPTIONS[number])}
          className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg"
        >
          {SOURCE_OPTIONS.map((s) => (
            <option key={s} value={s}>{s === 'All' ? 'All Sources' : s}</option>
          ))}
        </select>

        <span className="text-sm text-gray-400 ml-auto">
          {filtered.length} factors
        </span>
      </div>

      {/* Factors table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">
                Factor ID / Name
              </th>
              <th className="text-center px-3 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide w-16">
                Scope
              </th>
              <th className="text-left px-3 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">
                Category
              </th>
              <th className="text-right px-3 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">
                Value
              </th>
              <th className="text-left px-3 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">
                Unit
              </th>
              <th className="text-left px-3 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">
                Region
              </th>
              <th className="text-left px-3 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">
                Source
              </th>
              <th className="text-left px-3 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">
                GWP Basis
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((f) => (
              <tr
                key={f.id}
                onClick={() => setSelectedFactor(selectedFactor?.id === f.id ? null : f)}
                className="border-b border-gray-100 hover:bg-blue-50 cursor-pointer transition-colors"
              >
                <td className="px-4 py-2.5">
                  <div className="font-medium text-gray-800">{f.name}</div>
                  <code className="text-xs text-gray-400">{f.id}</code>
                </td>
                <td className="px-3 py-2.5 text-center">
                  {f.scope !== null ? (
                    <span
                      className={cn(
                        'text-xs px-2 py-0.5 rounded font-medium',
                        scopeBgClass(f.scope as 1 | 2 | 3)
                      )}
                    >
                      {f.scope}
                    </span>
                  ) : (
                    <span className="text-xs text-gray-300">—</span>
                  )}
                </td>
                <td className="px-3 py-2.5 text-gray-600 text-xs">
                  {f.category}
                  {f.subcategory && (
                    <span className="block text-gray-400">{f.subcategory}</span>
                  )}
                </td>
                <td className="px-3 py-2.5 text-right font-mono text-xs text-gray-800 tabular-nums">
                  {f.value}
                </td>
                <td className="px-3 py-2.5 text-xs text-gray-500">
                  {f.unit}
                </td>
                <td className="px-3 py-2.5 text-xs text-gray-500">{f.region}</td>
                <td className="px-3 py-2.5">
                  <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                    {f.source}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-xs text-gray-400">{f.gwp_basis}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="text-center py-10 text-gray-400">No factors match your filters.</div>
        )}
      </div>

      {/* Detail panel */}
      {selectedFactor && (
        <div className="bg-white rounded-xl border border-blue-200 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">{selectedFactor.name}</h2>
            <button
              onClick={() => setSelectedFactor(null)}
              className="text-xs text-gray-400 hover:text-gray-600"
            >
              close
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-gray-400 text-xs">Factor ID</span>
              <code className="block text-xs font-mono bg-gray-100 px-2 py-1 rounded mt-0.5">
                {selectedFactor.id}
              </code>
            </div>
            <div>
              <span className="text-gray-400 text-xs">Value</span>
              <p className="font-semibold text-gray-800 tabular-nums">
                {selectedFactor.value} {selectedFactor.unit}
              </p>
            </div>
            <div>
              <span className="text-gray-400 text-xs">GWP Basis</span>
              <p className="font-medium text-gray-800">{selectedFactor.gwp_basis}</p>
            </div>
            <div>
              <span className="text-gray-400 text-xs">Region</span>
              <p className="font-medium text-gray-800">{selectedFactor.region}</p>
            </div>
          </div>

          {selectedFactor.gases && (
            <div className="bg-gray-50 rounded-lg p-3 text-xs space-y-1">
              <p className="font-medium text-gray-600">Gas breakdown:</p>
              {selectedFactor.gases.co2 !== undefined && (
                <p>CO₂: {selectedFactor.gases.co2} kg/unit</p>
              )}
              {selectedFactor.gases.ch4_co2e !== undefined && (
                <p>CH₄ (as CO2e): {selectedFactor.gases.ch4_co2e} kg/unit</p>
              )}
              {selectedFactor.gases.n2o_co2e !== undefined && (
                <p>N₂O (as CO2e): {selectedFactor.gases.n2o_co2e} kg/unit</p>
              )}
            </div>
          )}

          {selectedFactor.notes && (
            <p className="text-xs text-gray-500 italic">{selectedFactor.notes}</p>
          )}

          {(() => {
            const src = factorDatabase.sources[selectedFactor.source]
            return src ? (
              <div className="text-xs text-gray-500">
                <span className="font-medium">Source: </span>
                {src.name} ({src.year}) ·{' '}
                <a
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-500 hover:underline inline-flex items-center gap-1"
                >
                  <ExternalLink size={10} />
                  official reference
                </a>
              </div>
            ) : null
          })()}
        </div>
      )}
    </div>
  )
}
