'use client'

import { useState, Fragment } from 'react'
import { X, CheckCircle2, Flag, EyeOff, ExternalLink } from 'lucide-react'
import { cn, formatNumber, scopeBgClass, verificationBadgeClass } from '@/lib/utils'
import { getFactorById, getSourceInfo } from '@/lib/emission-factors'
import type { Entry } from '@/lib/types'

interface Props {
  entry: Entry | null
  onClose: () => void
  onStatusChange: (id: string, status: Entry['verification_status'], notes?: string) => void
}

export default function EntryDrawer({ entry, onClose, onStatusChange }: Props) {
  const [notes, setNotes] = useState('')

  if (!entry) return null

  const factor = getFactorById(entry.factor_id)
  const source = factor ? getSourceInfo(factor.source) : null

  const handleStatus = (status: Entry['verification_status']) => {
    onStatusChange(entry.id, status, notes || undefined)
    setNotes('')
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/30 z-40"
        onClick={onClose}
      />

      {/* Drawer */}
      <aside className="fixed inset-y-0 right-0 w-full max-w-lg bg-white shadow-2xl z-50 flex flex-col overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 sticky top-0 bg-white z-10">
          <h2 className="text-base font-semibold text-gray-900">Entry Details</h2>
          <button
            onClick={onClose}
            className="p-1 rounded-md hover:bg-gray-100 text-gray-400"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 px-6 py-5 space-y-6">
          {/* Status badge */}
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'px-3 py-1 rounded-full text-xs font-semibold',
                verificationBadgeClass(entry.verification_status)
              )}
            >
              {entry.verification_status}
            </span>
            <span className={cn('px-2 py-0.5 rounded text-xs font-medium', scopeBgClass(entry.scope))}>
              Scope {entry.scope}
            </span>
          </div>

          {/* Description */}
          <div>
            <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-1">
              Activity Description
            </p>
            <p className="text-gray-900 font-medium">{entry.description}</p>
            <p className="text-sm text-gray-400 mt-0.5">
              {entry.category}
              {entry.subcategory && ` · ${entry.subcategory}`}
            </p>
          </div>

          {/* Calculation logic */}
          <div className="bg-gray-50 rounded-lg border border-gray-200 p-4 space-y-3">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Calculation Logic
            </h3>

            <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <div>
                <span className="text-gray-400 text-xs">Quantity</span>
                <p className="font-medium text-gray-800 tabular-nums">
                  {formatNumber(entry.quantity, 4)} {entry.unit}
                </p>
              </div>
              <div>
                <span className="text-gray-400 text-xs">Factor</span>
                <p className="font-medium text-gray-800 tabular-nums">
                  {formatNumber(entry.factor_value, 6)} {entry.factor_unit}
                </p>
              </div>
            </div>

            <div className="border-t border-gray-200 pt-3">
              <p className="text-xs text-gray-400 mb-1">Formula</p>
              <code className="text-xs bg-white border border-gray-200 rounded px-2 py-1 block text-gray-700">
                {formatNumber(entry.quantity, 4)} {entry.unit} × {formatNumber(entry.factor_value, 6)}{' '}
                {entry.factor_unit} = <strong>{formatNumber(entry.co2e_kg, 3)} kgCO2e</strong>{' '}
                ({formatNumber(entry.co2e_kg / 1000, 4)} tCO2e)
              </code>
            </div>
          </div>

          {/* Factor source */}
          {factor && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                Emission Factor Source
              </h3>
              <div className="text-sm space-y-1">
                <div>
                  <span className="text-gray-400">ID: </span>
                  <code className="text-xs bg-gray-100 px-1.5 py-0.5 rounded">
                    {factor.id}
                  </code>
                </div>
                <div>
                  <span className="text-gray-400">Name: </span>
                  <span className="text-gray-800">{factor.name}</span>
                </div>
                <div>
                  <span className="text-gray-400">Value: </span>
                  <span className="text-gray-800 font-medium tabular-nums">
                    {factor.value} {factor.unit}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400">GWP basis: </span>
                  <span className="text-gray-800">{factor.gwp_basis}</span>
                </div>
                <div>
                  <span className="text-gray-400">Region: </span>
                  <span className="text-gray-800">{factor.region}</span>
                </div>
                {source && (
                  <div className="mt-1 p-3 bg-blue-50 border border-blue-100 rounded text-xs text-blue-800">
                    <span className="font-medium">Source: </span>
                    {source.name} ({source.year})
                    {source.url && (
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-1 inline-flex items-center gap-1 underline"
                      >
                        <ExternalLink size={10} />
                        reference
                      </a>
                    )}
                  </div>
                )}
                {factor.notes && (
                  <p className="text-xs text-gray-400 italic">{factor.notes}</p>
                )}
              </div>
            </div>
          )}

          {/* AI classification info */}
          {entry.classification_confidence !== null && (
            <div className="space-y-1">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                AI Classification
              </h3>
              <div className="flex items-center gap-2 text-sm">
                <div className="flex-1 bg-gray-200 rounded-full h-1.5">
                  <div
                    className={cn(
                      'h-1.5 rounded-full',
                      (entry.classification_confidence ?? 0) >= 0.8
                        ? 'bg-green-500'
                        : (entry.classification_confidence ?? 0) >= 0.5
                        ? 'bg-yellow-500'
                        : 'bg-red-500'
                    )}
                    style={{ width: `${(entry.classification_confidence ?? 0) * 100}%` }}
                  />
                </div>
                <span className="text-gray-600 tabular-nums">
                  {Math.round((entry.classification_confidence ?? 0) * 100)}% confidence
                </span>
              </div>
              {entry.source_file && (
                <p className="text-xs text-gray-400">
                  From: {entry.source_file}
                  {entry.source_row !== null && ` (row ${entry.source_row})`}
                </p>
              )}
            </div>
          )}

          {/* Notes */}
          {entry.notes && (
            <div>
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                Notes
              </h3>
              <p className="text-sm text-gray-700">{entry.notes}</p>
            </div>
          )}

          {/* Verification controls */}
          {entry.verification_status !== 'approved' && (
            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                Verification Controls
              </h3>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional notes for audit trail…"
                rows={2}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => handleStatus('approved')}
                  className="flex items-center gap-2 px-3 py-1.5 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors"
                >
                  <CheckCircle2 size={14} />
                  Approve
                </button>
                <button
                  onClick={() => handleStatus('flagged')}
                  className="flex items-center gap-2 px-3 py-1.5 bg-yellow-500 text-white text-sm font-medium rounded-lg hover:bg-yellow-600 transition-colors"
                >
                  <Flag size={14} />
                  Flag
                </button>
                <button
                  onClick={() => handleStatus('excluded')}
                  className="flex items-center gap-2 px-3 py-1.5 bg-gray-500 text-white text-sm font-medium rounded-lg hover:bg-gray-600 transition-colors"
                >
                  <EyeOff size={14} />
                  Exclude
                </button>
              </div>
            </div>
          )}
          {entry.verification_status === 'approved' && (
            <div className="flex items-center gap-2 text-sm text-green-700">
              <CheckCircle2 size={15} />
              Approved
              {entry.verified_at && (
                <span className="text-gray-400">
                  · {new Date(entry.verified_at).toLocaleDateString()}
                </span>
              )}
              <button
                onClick={() => handleStatus('pending')}
                className="ml-auto text-xs text-gray-400 hover:text-gray-700 underline"
              >
                revert to pending
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  )
}
