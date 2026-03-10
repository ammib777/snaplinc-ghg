import { createServerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getFactorById } from '@/lib/emission-factors'

export async function POST(request: NextRequest) {
  try {
    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { cookies: { getAll: () => cookies().getAll() } })
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { entries } = body

    if (!Array.isArray(entries) || entries.length === 0) {
      return NextResponse.json({ error: 'No entries provided' }, { status: 400 })
    }

    const toInsert = entries.map((e: {
      client_id: string
      reporting_year_id: string
      facility_id?: string
      scope: 1 | 2 | 3
      category: string
      subcategory?: string
      description: string
      quantity: number
      unit: string
      factor_id: string
      source_file?: string
      source_row?: number
      classification_confidence?: number
      notes?: string
      metadata?: Record<string, unknown>
    }) => {
      const factor = getFactorById(e.factor_id)
      if (!factor) {
        throw new Error(`Unknown factor ID: ${e.factor_id}`)
      }
      const co2e_kg = e.quantity * factor.value
      return {
        client_id: e.client_id,
        reporting_year_id: e.reporting_year_id,
        facility_id: e.facility_id ?? null,
        scope: e.scope,
        category: e.category,
        subcategory: e.subcategory ?? null,
        description: e.description,
        quantity: e.quantity,
        unit: e.unit,
        factor_id: e.factor_id,
        factor_value: factor.value,
        factor_unit: factor.unit,
        co2e_kg,
        source_file: e.source_file ?? null,
        source_row: e.source_row ?? null,
        classification_confidence: e.classification_confidence ?? null,
        verification_status: 'pending' as const,
        notes: e.notes ?? null,
        created_by: session.user.id,
        metadata: e.metadata ?? null,
      }
    })

    const { data, error } = await supabase
      .from('entries')
      .insert(toInsert)
      .select()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ entries: data, count: data?.length ?? 0 })
  } catch (err) {
    return NextResponse.json(
      { error: 'Failed to save entries', details: String(err) },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { cookies: { getAll: () => cookies().getAll() } })
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const client_id = searchParams.get('client_id')
    const reporting_year_id = searchParams.get('reporting_year_id')

    let query = supabase.from('entries').select('*').order('created_at', { ascending: false })
    if (client_id) query = query.eq('client_id', client_id)
    if (reporting_year_id) query = query.eq('reporting_year_id', reporting_year_id)

    const { data, error } = await query
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({ entries: data })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
