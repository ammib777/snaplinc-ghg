'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { createClient as _createClient } from '@/lib/supabase/client'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const createClient = () => _createClient() as any
import { useClientContext } from '@/contexts/ClientContext'
import { Plus, Trash2, Pencil, Save } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Client, Facility, ReportingYear } from '@/lib/types'

type Tab = 'clients' | 'years' | 'facilities'

const INDUSTRIES = [
  'Apparel & Fashion',
  'Automotive',
  'Chemicals',
  'Construction',
  'Consumer Goods',
  'Energy',
  'Financial Services',
  'Food & Beverage',
  'Healthcare',
  'Hospitality',
  'Information Technology',
  'Manufacturing',
  'Mining',
  'Professional Services',
  'Real Estate',
  'Retail',
  'Transportation & Logistics',
  'Utilities',
  'Other',
]

const CURRENCIES = ['USD', 'GBP', 'EUR', 'CAD', 'AUD', 'SGD', 'JPY']

export default function SettingsPage() {
  const supabase = createClient()
  const { clients, activeClient, activeYear, refreshClients, refreshYears } =
    useClientContext()

  const [tab, setTab] = useState<Tab>('clients')
  const [facilities, setFacilities] = useState<Facility[]>([])
  const [years, setYears] = useState<ReportingYear[]>([])

  // Client form
  const [editingClient, setEditingClient] = useState<Partial<Client> | null>(null)
  const [clientSaving, setClientSaving] = useState(false)

  // Year form
  const [newYear, setNewYear] = useState({ year: new Date().getFullYear(), base_year: false })
  const [yearSaving, setYearSaving] = useState(false)

  // Facility form
  const [newFacility, setNewFacility] = useState({
    name: '',
    address: '',
    country: '',
    state_region: '',
    grid_region: '',
    facility_type: '',
  })
  const [facilitySaving, setFacilitySaving] = useState(false)

  const [session, setSession] = useState<{ user: { id: string } } | null>(null)

  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    supabase.auth.getSession().then(({ data }: any) => {
      setSession(data.session)
    })
  }, [])

  useEffect(() => {
    if (!activeClient) return
    const fetchData = async () => {
      const [facilityRes, yearRes] = await Promise.all([
        supabase.from('facilities').select('*').eq('client_id', activeClient.id).order('name'),
        supabase
          .from('reporting_years')
          .select('*')
          .eq('client_id', activeClient.id)
          .order('year', { ascending: false }),
      ])
      setFacilities((facilityRes.data ?? []) as Facility[])
      setYears((yearRes.data ?? []) as ReportingYear[])
    }
    fetchData()
  }, [activeClient?.id])

  const handleSaveClient = async () => {
    if (!editingClient?.name) return
    setClientSaving(true)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = supabase as any
    if (editingClient.id) {
      await db.from('clients').update(editingClient).eq('id', editingClient.id)
    } else {
      await db.from('clients').insert({
        ...editingClient,
        created_by: session?.user.id ?? '',
      })
    }
    await refreshClients()
    setEditingClient(null)
    setClientSaving(false)
  }

  const handleDeleteClient = async (id: string) => {
    if (!confirm('Delete this client and all associated data? This cannot be undone.')) return
    await supabase.from('clients').delete().eq('id', id)
    await refreshClients()
  }

  const handleAddYear = async () => {
    if (!activeClient || !session) return
    setYearSaving(true)
    const { data } = await supabase
      .from('reporting_years')
      .insert({ client_id: activeClient.id, ...newYear })
      .select()
    if (data) {
      setYears((prev) => [data[0] as ReportingYear, ...prev])
      await refreshYears()
    }
    setYearSaving(false)
  }

  const handleUpdateYearStatus = async (id: string, status: ReportingYear['status']) => {
    await supabase.from('reporting_years').update({ status }).eq('id', id)
    setYears((prev) => prev.map((y) => (y.id === id ? { ...y, status } : y)))
  }

  const handleDeleteYear = async (id: string) => {
    if (!confirm('Delete this reporting year and all its entries?')) return
    await supabase.from('reporting_years').delete().eq('id', id)
    setYears((prev) => prev.filter((y) => y.id !== id))
    await refreshYears()
  }

  const handleAddFacility = async () => {
    if (!activeClient || !newFacility.name) return
    setFacilitySaving(true)
    const { data } = await supabase
      .from('facilities')
      .insert({ client_id: activeClient.id, ...newFacility })
      .select()
    if (data) setFacilities((prev) => [...prev, data[0] as Facility])
    setNewFacility({ name: '', address: '', country: '', state_region: '', grid_region: '', facility_type: '' })
    setFacilitySaving(false)
  }

  const handleDeleteFacility = async (id: string) => {
    await supabase.from('facilities').delete().eq('id', id)
    setFacilities((prev) => prev.filter((f) => f.id !== id))
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900">Settings</h1>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-gray-100 rounded-lg w-fit">
        {(['clients', 'years', 'facilities'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              'px-4 py-1.5 text-sm font-medium rounded-md transition-colors capitalize',
              tab === t
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            )}
          >
            {t === 'years' ? 'Reporting Years' : t === 'facilities' ? 'Facilities' : 'Clients'}
          </button>
        ))}
      </div>

      {/* Clients tab */}
      {tab === 'clients' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-700">
              {clients.length} clients
            </h2>
            <button
              onClick={() => setEditingClient({ name: '', currency: 'USD' })}
              className="flex items-center gap-2 px-3 py-1.5 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-700 transition-colors"
            >
              <Plus size={14} />
              New Client
            </button>
          </div>

          {/* New / Edit form */}
          {editingClient !== null && (
            <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
              <h3 className="font-medium text-gray-800">
                {editingClient.id ? 'Edit Client' : 'New Client'}
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    Client Name *
                  </label>
                  <input
                    type="text"
                    value={editingClient.name ?? ''}
                    onChange={(e) =>
                      setEditingClient((p) => ({ ...p, name: e.target.value }))
                    }
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                    placeholder="ACME Corp"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    Industry
                  </label>
                  <select
                    value={editingClient.industry ?? ''}
                    onChange={(e) =>
                      setEditingClient((p) => ({ ...p, industry: e.target.value }))
                    }
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                  >
                    <option value="">— select —</option>
                    {INDUSTRIES.map((i) => (
                      <option key={i} value={i}>{i}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    Country
                  </label>
                  <input
                    type="text"
                    value={editingClient.country ?? ''}
                    onChange={(e) =>
                      setEditingClient((p) => ({ ...p, country: e.target.value }))
                    }
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                    placeholder="US"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    Currency
                  </label>
                  <select
                    value={editingClient.currency ?? 'USD'}
                    onChange={(e) =>
                      setEditingClient((p) => ({ ...p, currency: e.target.value }))
                    }
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleSaveClient}
                  disabled={clientSaving || !editingClient.name}
                  className="flex items-center gap-2 px-4 py-2 bg-gray-900 text-white text-sm font-medium rounded-lg hover:bg-gray-700 disabled:opacity-50 transition-colors"
                >
                  <Save size={14} />
                  {clientSaving ? 'Saving…' : 'Save'}
                </button>
                <button
                  onClick={() => setEditingClient(null)}
                  className="px-4 py-2 text-sm text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Client list */}
          <div className="space-y-2">
            {clients.map((c) => (
              <div
                key={c.id}
                className={cn(
                  'bg-white rounded-lg border p-4 flex items-center gap-4',
                  activeClient?.id === c.id
                    ? 'border-emerald-300 bg-emerald-50'
                    : 'border-gray-200'
                )}
              >
                <div className="flex-1">
                  <div className="font-medium text-gray-900">{c.name}</div>
                  <div className="text-xs text-gray-400">
                    {c.industry ?? '—'}
                    {c.country && ` · ${c.country}`}
                    {` · ${c.currency}`}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setEditingClient(c)}
                    className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-700"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => handleDeleteClient(c.id)}
                    className="p-1.5 rounded hover:bg-red-50 text-gray-300 hover:text-red-500"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Reporting Years tab */}
      {tab === 'years' && (
        <div className="space-y-4">
          {!activeClient ? (
            <p className="text-sm text-gray-500">Select a client first.</p>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-700">
                  {activeClient.name} · Reporting Years
                </h2>
              </div>

              {/* Add year */}
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h3 className="font-medium text-gray-800 mb-4">Add Reporting Year</h3>
                <div className="flex items-end gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">
                      Year
                    </label>
                    <input
                      type="number"
                      value={newYear.year}
                      onChange={(e) =>
                        setNewYear((p) => ({ ...p, year: parseInt(e.target.value) }))
                      }
                      className="w-24 border border-gray-300 rounded-lg px-3 py-2 text-sm"
                      min={1990}
                      max={2100}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="base_year"
                      checked={newYear.base_year}
                      onChange={(e) =>
                        setNewYear((p) => ({ ...p, base_year: e.target.checked }))
                      }
                    />
                    <label htmlFor="base_year" className="text-sm text-gray-600">
                      Base Year
                    </label>
                  </div>
                  <button
                    onClick={handleAddYear}
                    disabled={yearSaving}
                    className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                  >
                    <Plus size={14} />
                    {yearSaving ? 'Adding…' : 'Add Year'}
                  </button>
                </div>
              </div>

              {/* Year list */}
              <div className="space-y-2">
                {years.map((y) => (
                  <div
                    key={y.id}
                    className={cn(
                      'bg-white rounded-lg border p-4 flex items-center gap-4',
                      activeYear?.id === y.id
                        ? 'border-blue-300 bg-blue-50'
                        : 'border-gray-200'
                    )}
                  >
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">
                        {y.year}
                        {y.base_year && (
                          <span className="ml-2 text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                            Base Year
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-gray-400">
                        {y.created_at.slice(0, 10)}
                      </div>
                    </div>
                    <select
                      value={y.status}
                      onChange={(e) =>
                        handleUpdateYearStatus(y.id, e.target.value as ReportingYear['status'])
                      }
                      className="text-xs border border-gray-300 rounded-md px-2 py-1"
                    >
                      <option value="draft">Draft</option>
                      <option value="in_review">In Review</option>
                      <option value="verified">Verified</option>
                      <option value="published">Published</option>
                    </select>
                    <button
                      onClick={() => handleDeleteYear(y.id)}
                      className="p-1.5 rounded hover:bg-red-50 text-gray-300 hover:text-red-500"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Facilities tab */}
      {tab === 'facilities' && (
        <div className="space-y-4">
          {!activeClient ? (
            <p className="text-sm text-gray-500">Select a client first.</p>
          ) : (
            <>
              <h2 className="text-sm font-semibold text-gray-700">
                {activeClient.name} · Facilities
              </h2>

              {/* Add facility */}
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h3 className="font-medium text-gray-800 mb-4">Add Facility</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-gray-500 mb-1">
                      Facility Name *
                    </label>
                    <input
                      type="text"
                      value={newFacility.name}
                      onChange={(e) =>
                        setNewFacility((p) => ({ ...p, name: e.target.value }))
                      }
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                      placeholder="HQ Office"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">
                      Country
                    </label>
                    <input
                      type="text"
                      value={newFacility.country}
                      onChange={(e) =>
                        setNewFacility((p) => ({ ...p, country: e.target.value }))
                      }
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                      placeholder="US"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">
                      State / Region
                    </label>
                    <input
                      type="text"
                      value={newFacility.state_region}
                      onChange={(e) =>
                        setNewFacility((p) => ({ ...p, state_region: e.target.value }))
                      }
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                      placeholder="California"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">
                      Grid Region (eGRID)
                    </label>
                    <input
                      type="text"
                      value={newFacility.grid_region}
                      onChange={(e) =>
                        setNewFacility((p) => ({ ...p, grid_region: e.target.value }))
                      }
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                      placeholder="WECC"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">
                      Facility Type
                    </label>
                    <input
                      type="text"
                      value={newFacility.facility_type}
                      onChange={(e) =>
                        setNewFacility((p) => ({ ...p, facility_type: e.target.value }))
                      }
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                      placeholder="Office / Warehouse / Factory"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-gray-500 mb-1">
                      Address
                    </label>
                    <input
                      type="text"
                      value={newFacility.address}
                      onChange={(e) =>
                        setNewFacility((p) => ({ ...p, address: e.target.value }))
                      }
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <button
                  onClick={handleAddFacility}
                  disabled={facilitySaving || !newFacility.name}
                  className="mt-4 flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                >
                  <Plus size={14} />
                  {facilitySaving ? 'Adding…' : 'Add Facility'}
                </button>
              </div>

              {/* Facility list */}
              <div className="space-y-2">
                {facilities.map((f) => (
                  <div
                    key={f.id}
                    className="bg-white rounded-lg border border-gray-200 p-4 flex items-center gap-4"
                  >
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">{f.name}</div>
                      <div className="text-xs text-gray-400">
                        {[f.facility_type, f.country, f.state_region, f.grid_region]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                      {f.address && (
                        <div className="text-xs text-gray-400">{f.address}</div>
                      )}
                    </div>
                    <button
                      onClick={() => handleDeleteFacility(f.id)}
                      className="p-1.5 rounded hover:bg-red-50 text-gray-300 hover:text-red-500"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                {facilities.length === 0 && (
                  <p className="text-sm text-gray-400">No facilities added yet.</p>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
