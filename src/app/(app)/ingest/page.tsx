'use client'

export const dynamic = 'force-dynamic'

import { useState, useRef, useCallback } from 'react'
import Papa from 'papaparse'
import * as XLSX from 'xlsx'
import {
  FileSpreadsheet,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  Brain,
  Save,
} from 'lucide-react'
import { useClientContext } from '@/contexts/ClientContext'
import { getAllFactors } from '@/lib/emission-factors'
import { cn, formatNumber, scopeBgClass } from '@/lib/utils'
import type { EmissionFactor } from '@/lib/types'

interface ClassifiedRow {
  row_index: number
  original: Record<string, string | number>
  description: string
  suggested_factor_id: string
  suggested_factor_name: string
  scope: 1 | 2 | 3
  category: string
  subcategory: string
  quantity: number
  unit: string
  confidence: number
  reasoning: string
  needs_review: boolean
  // user-editable
  factor_id: string
  final_quantity: number
  final_unit: string
  selected: boolean
  saved: boolean
  error?: string
}

const EMPTY_MANUAL: Omit<ClassifiedRow, 'row_index' | 'original' | 'saved' | 'error'> = {
  description: '',
  suggested_factor_id: '',
  suggested_factor_name: '',
  scope: 1,
  category: '',
  subcategory: '',
  quantity: 0,
  unit: '',
  confidence: 1,
  reasoning: 'Manual entry',
  needs_review: false,
  factor_id: '',
  final_quantity: 0,
  final_unit: '',
  selected: true,
}

export default function IngestPage() {
  const { activeClient, activeYear } = useClientContext()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const factors = getAllFactors().filter((f) => f.scope !== null)

  const [mode, setMode] = useState<'upload' | 'manual'>('upload')
  const [dragging, setDragging] = useState(false)
  const [rawRows, setRawRows] = useState<Record<string, string | number>[]>([])
  const [classifying, setClassifying] = useState(false)
  const [classified, setClassified] = useState<ClassifiedRow[]>([])
  const [saving, setSaving] = useState(false)
  const [saveResult, setSaveResult] = useState<{ saved: number; errors: number } | null>(null)
  const [expandedRow, setExpandedRow] = useState<number | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)

  const parseFile = async (file: File) => {
    setFileName(file.name)
    setSaveResult(null)
    setClassified([])
    const ext = file.name.split('.').pop()?.toLowerCase()

    if (ext === 'csv') {
      Papa.parse<Record<string, string>>(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          setRawRows(results.data as Record<string, string | number>[])
        },
      })
    } else if (ext === 'xlsx' || ext === 'xls') {
      const buffer = await file.arrayBuffer()
      const wb = XLSX.read(buffer)
      const ws = wb.Sheets[wb.SheetNames[0]]
      const data = XLSX.utils.sheet_to_json<Record<string, string | number>>(ws)
      setRawRows(data)
    }
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) parseFile(file)
  }, [])

  const handleClassify = async () => {
    if (!rawRows.length) return
    setClassifying(true)
    try {
      const res = await fetch('/api/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows: rawRows }),
      })
      const data = await res.json()
      if (data.classifications) {
        const rows: ClassifiedRow[] = data.classifications.map(
          (c: Omit<ClassifiedRow, 'original' | 'factor_id' | 'final_quantity' | 'final_unit' | 'selected' | 'saved'>, i: number) => ({
            ...c,
            original: rawRows[c.row_index] ?? rawRows[i],
            factor_id: c.suggested_factor_id,
            final_quantity: c.quantity,
            final_unit: c.unit,
            selected: true,
            saved: false,
          })
        )
        setClassified(rows)
      }
    } catch (err) {
      console.error('Classify error:', err)
    } finally {
      setClassifying(false)
    }
  }

  const updateRow = (i: number, patch: Partial<ClassifiedRow>) => {
    setClassified((prev) =>
      prev.map((r, idx) => {
        if (idx !== i) return r
        const updated = { ...r, ...patch }
        if (patch.factor_id) {
          const f = factors.find((x) => x.id === patch.factor_id)
          if (f) {
            updated.suggested_factor_name = f.name
            updated.scope = (f.scope ?? r.scope) as 1 | 2 | 3
            updated.category = f.category
            updated.subcategory = f.subcategory ?? r.subcategory
          }
        }
        return updated
      })
    )
  }

  const handleSave = async () => {
    if (!activeClient || !activeYear) return
    setSaving(true)
    const toSave = classified.filter((r) => r.selected && !r.saved)
    let savedCount = 0
    let errorCount = 0

    const entries = toSave.map((r) => ({
      client_id: activeClient.id,
      reporting_year_id: activeYear.id,
      scope: r.scope,
      category: r.category,
      subcategory: r.subcategory,
      description: r.description,
      quantity: r.final_quantity,
      unit: r.final_unit,
      factor_id: r.factor_id,
      source_file: fileName ?? undefined,
      source_row: r.row_index,
      classification_confidence: r.confidence,
      metadata: r.original,
    }))

    try {
      const res = await fetch('/api/entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entries }),
      })
      const data = await res.json()
      if (res.ok) {
        savedCount = data.count
        setClassified((prev) =>
          prev.map((r) => (r.selected ? { ...r, saved: true } : r))
        )
      } else {
        errorCount = toSave.length
      }
    } catch {
      errorCount = toSave.length
    }

    setSaveResult({ saved: savedCount, errors: errorCount })
    setSaving(false)
  }

  const addManualRow = () => {
    setClassified((prev) => [
      ...prev,
      {
        ...EMPTY_MANUAL,
        row_index: prev.length,
        original: {},
        saved: false,
      },
    ])
  }

  const selectedCount = classified.filter((r) => r.selected && !r.saved).length
  const noContext = !activeClient || !activeYear

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Data Ingestion</h1>
        <p className="text-sm text-gray-500 mt-1">
          Upload activity data for AI classification, then review and save entries.
        </p>
      </div>

      {noContext && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm text-yellow-800">
          Select a client and reporting year from the header before ingesting data.
        </div>
      )}

      {/* Mode tabs */}
      <div className="flex gap-1 p-1 bg-gray-100 rounded-lg w-fit">
        {(['upload', 'manual'] as const).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={cn(
              'px-4 py-1.5 text-sm font-medium rounded-md transition-colors capitalize',
              mode === m
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            )}
          >
            {m === 'upload' ? 'CSV / Excel Upload' : 'Manual Entry'}
          </button>
        ))}
      </div>

      {mode === 'upload' && (
        <div className="space-y-4">
          {/* Drop zone */}
          <div
            className={cn(
              'border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors',
              dragging
                ? 'border-emerald-400 bg-emerald-50'
                : 'border-gray-300 hover:border-gray-400 bg-white'
            )}
            onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) parseFile(file)
              }}
            />
            <FileSpreadsheet className="mx-auto mb-3 text-gray-400" size={40} />
            <p className="text-gray-600 font-medium">
              {fileName ?? 'Drop CSV or Excel file here'}
            </p>
            <p className="text-sm text-gray-400 mt-1">or click to browse</p>
            {rawRows.length > 0 && (
              <p className="text-sm text-emerald-600 mt-2 font-medium">
                {rawRows.length} rows loaded
              </p>
            )}
          </div>

          {rawRows.length > 0 && classified.length === 0 && (
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-2">
                Preview ({rawRows.length} rows)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr>
                      {Object.keys(rawRows[0]).map((k) => (
                        <th
                          key={k}
                          className="text-left py-1 px-2 font-medium text-gray-500 border-b"
                        >
                          {k}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rawRows.slice(0, 5).map((row, i) => (
                      <tr key={i} className="border-b border-gray-100">
                        {Object.values(row).map((v, j) => (
                          <td key={j} className="py-1 px-2 text-gray-600">
                            {String(v)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {rawRows.length > 5 && (
                  <p className="text-xs text-gray-400 mt-2 px-2">
                    … and {rawRows.length - 5} more rows
                  </p>
                )}
              </div>

              <button
                onClick={handleClassify}
                disabled={classifying || noContext}
                className="mt-4 flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-colors"
              >
                {classifying ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Brain size={15} />
                )}
                {classifying ? 'Classifying with Claude…' : 'Classify with AI'}
              </button>
            </div>
          )}
        </div>
      )}

      {mode === 'manual' && (
        <button
          onClick={addManualRow}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-700 transition-colors"
        >
          <Plus size={15} />
          Add Row
        </button>
      )}

      {/* Classified rows */}
      {classified.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-700">
              {classified.length} classified rows
            </h2>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={classified.every((r) => r.selected)}
                  onChange={(e) =>
                    setClassified((prev) =>
                      prev.map((r) => ({ ...r, selected: e.target.checked }))
                    )
                  }
                />
                Select all
              </label>
              <button
                onClick={handleSave}
                disabled={saving || selectedCount === 0 || noContext}
                className="flex items-center gap-2 px-4 py-2 bg-gray-900 text-white text-sm font-medium rounded-lg hover:bg-gray-700 disabled:opacity-50 transition-colors"
              >
                {saving ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Save size={15} />
                )}
                Save {selectedCount} selected
              </button>
            </div>
          </div>

          {saveResult && (
            <div
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium',
                saveResult.errors === 0
                  ? 'bg-green-50 text-green-700 border border-green-200'
                  : 'bg-yellow-50 text-yellow-800 border border-yellow-200'
              )}
            >
              {saveResult.errors === 0 ? (
                <CheckCircle2 size={16} />
              ) : (
                <AlertTriangle size={16} />
              )}
              Saved {saveResult.saved} entries
              {saveResult.errors > 0 && `, ${saveResult.errors} errors`}
            </div>
          )}

          <div className="space-y-2">
            {classified.map((row, i) => (
              <ClassifiedRowCard
                key={i}
                row={row}
                index={i}
                factors={factors}
                expanded={expandedRow === i}
                onToggle={() => setExpandedRow(expandedRow === i ? null : i)}
                onChange={(patch) => updateRow(i, patch)}
                onRemove={() =>
                  setClassified((prev) => prev.filter((_, idx) => idx !== i))
                }
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function ClassifiedRowCard({
  row,
  index: _i, // eslint-disable-line @typescript-eslint/no-unused-vars
  factors,
  expanded,
  onToggle,
  onChange,
  onRemove,
}: {
  row: ClassifiedRow
  index: number // used as _index for future expansion
  factors: EmissionFactor[]
  expanded: boolean
  onToggle: () => void
  onChange: (patch: Partial<ClassifiedRow>) => void
  onRemove: () => void
}) {
  const selectedFactor = factors.find((f) => f.id === row.factor_id)
  const co2e = selectedFactor
    ? (row.final_quantity * selectedFactor.value) / 1000
    : null

  return (
    <div
      className={cn(
        'bg-white rounded-lg border transition-colors',
        row.saved
          ? 'border-green-200 bg-green-50'
          : row.needs_review
          ? 'border-yellow-200'
          : 'border-gray-200'
      )}
    >
      <div className="flex items-center gap-3 px-4 py-3">
        {!row.saved && (
          <input
            type="checkbox"
            checked={row.selected}
            onChange={(e) => onChange({ selected: e.target.checked })}
            className="shrink-0"
          />
        )}

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={cn('text-xs px-2 py-0.5 rounded font-medium', scopeBgClass(row.scope))}>
              S{row.scope}
            </span>
            <span className="text-sm font-medium text-gray-900 truncate">
              {row.description || '(no description)'}
            </span>
            {row.needs_review && (
              <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded flex items-center gap-1">
                <AlertTriangle size={11} /> Review
              </span>
            )}
            {row.saved && (
              <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded flex items-center gap-1">
                <CheckCircle2 size={11} /> Saved
              </span>
            )}
          </div>
          <div className="text-xs text-gray-400 mt-0.5">
            {row.category} · {row.final_quantity} {row.final_unit}
            {co2e !== null && (
              <span className="ml-2 text-gray-600 font-medium">
                = {formatNumber(co2e)} tCO2e
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-gray-400">
            {Math.round(row.confidence * 100)}%
          </span>
          <button
            onClick={onToggle}
            className="p-1 rounded hover:bg-gray-100 text-gray-400"
          >
            {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
          {!row.saved && (
            <button
              onClick={onRemove}
              className="p-1 rounded hover:bg-red-50 text-gray-300 hover:text-red-400"
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      </div>

      {expanded && !row.saved && (
        <div className="border-t border-gray-100 px-4 py-4 space-y-4 bg-gray-50 rounded-b-lg">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Description
              </label>
              <input
                type="text"
                value={row.description}
                onChange={(e) => onChange({ description: e.target.value })}
                className="w-full border border-gray-300 rounded-md px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Emission Factor
              </label>
              <select
                value={row.factor_id}
                onChange={(e) => onChange({ factor_id: e.target.value })}
                className="w-full border border-gray-300 rounded-md px-3 py-1.5 text-sm"
              >
                <option value="">— select factor —</option>
                {factors.map((f) => (
                  <option key={f.id} value={f.id}>
                    [{f.source}] {f.name} ({f.unit})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Quantity
              </label>
              <input
                type="number"
                value={row.final_quantity}
                onChange={(e) =>
                  onChange({ final_quantity: parseFloat(e.target.value) || 0 })
                }
                className="w-full border border-gray-300 rounded-md px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Unit
              </label>
              <input
                type="text"
                value={row.final_unit}
                onChange={(e) => onChange({ final_unit: e.target.value })}
                className="w-full border border-gray-300 rounded-md px-3 py-1.5 text-sm"
              />
            </div>
          </div>

          {row.reasoning && (
            <div className="text-xs text-gray-500 bg-blue-50 border border-blue-100 rounded p-3">
              <span className="font-medium text-blue-700">AI reasoning:</span>{' '}
              {row.reasoning}
            </div>
          )}

          {selectedFactor && (
            <div className="text-xs text-gray-500 bg-white border border-gray-200 rounded p-3 space-y-1">
              <div>
                <span className="font-medium">Factor:</span> {selectedFactor.id}
              </div>
              <div>
                <span className="font-medium">Value:</span> {selectedFactor.value}{' '}
                {selectedFactor.unit}
              </div>
              <div>
                <span className="font-medium">Source:</span> {selectedFactor.source} ·{' '}
                {selectedFactor.gwp_basis}
              </div>
              <div>
                <span className="font-medium">CO2e:</span>{' '}
                {row.final_quantity} × {selectedFactor.value} ={' '}
                <span className="font-semibold text-gray-700">
                  {formatNumber(row.final_quantity * selectedFactor.value)} kgCO2e
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
