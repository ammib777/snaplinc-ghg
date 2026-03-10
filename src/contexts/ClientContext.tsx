'use client'

import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from 'react'
import { createClient as _createClient } from '@/lib/supabase/client'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const createClient = () => _createClient() as any
import type { Client, ReportingYear } from '@/lib/types'

interface ClientContextValue {
  clients: Client[]
  activeClient: Client | null
  activeYear: ReportingYear | null
  reportingYears: ReportingYear[]
  setActiveClient: (client: Client | null) => void
  setActiveYear: (year: ReportingYear | null) => void
  refreshClients: () => Promise<void>
  refreshYears: () => Promise<void>
  loading: boolean
}

const ClientContext = createContext<ClientContextValue | null>(null)

export function ClientProvider({ children }: { children: ReactNode }) {
  const supabase = createClient()
  const [clients, setClients] = useState<Client[]>([])
  const [activeClient, setActiveClient] = useState<Client | null>(null)
  const [activeYear, setActiveYear] = useState<ReportingYear | null>(null)
  const [reportingYears, setReportingYears] = useState<ReportingYear[]>([])
  const [loading, setLoading] = useState(true)

  const refreshClients = async () => {
    const { data } = await supabase
      .from('clients')
      .select('*')
      .order('name')
    if (data) {
      setClients(data as Client[])
      if (!activeClient && data.length > 0) {
        setActiveClient(data[0] as Client)
      }
    }
  }

  const refreshYears = async () => {
    if (!activeClient) {
      setReportingYears([])
      return
    }
    const { data } = await supabase
      .from('reporting_years')
      .select('*')
      .eq('client_id', activeClient.id)
      .order('year', { ascending: false })
    if (data) {
      setReportingYears(data as ReportingYear[])
      if (!activeYear && data.length > 0) {
        setActiveYear(data[0] as ReportingYear)
      }
    }
  }

  useEffect(() => {
    const init = async () => {
      setLoading(true)
      await refreshClients()
      setLoading(false)
    }
    init()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (activeClient) {
      setActiveYear(null)
      refreshYears()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeClient?.id])

  return (
    <ClientContext.Provider
      value={{
        clients,
        activeClient,
        activeYear,
        reportingYears,
        setActiveClient,
        setActiveYear,
        refreshClients,
        refreshYears,
        loading,
      }}
    >
      {children}
    </ClientContext.Provider>
  )
}

export function useClientContext() {
  const ctx = useContext(ClientContext)
  if (!ctx) throw new Error('useClientContext must be used within ClientProvider')
  return ctx
}
