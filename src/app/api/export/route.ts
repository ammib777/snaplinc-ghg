import { createServerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import * as XLSX from 'xlsx'
import { getFactorById, getSourceInfo } from '@/lib/emission-factors'
import type { Entry } from '@/lib/types'

export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { cookies: { getAll: () => cookies().getAll() } })
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const client_id = searchParams.get('client_id')
    const reporting_year_id = searchParams.get('reporting_year_id')

    if (!client_id || !reporting_year_id) {
      return NextResponse.json({ error: 'client_id and reporting_year_id required' }, { status: 400 })
    }

    const [entriesRes, clientRes, yearRes] = await Promise.all([
      supabase
        .from('entries')
        .select('*')
        .eq('client_id', client_id)
        .eq('reporting_year_id', reporting_year_id)
        .order('scope')
        .order('category'),
      supabase.from('clients').select('*').eq('id', client_id).single(),
      supabase
        .from('reporting_years')
        .select('*')
        .eq('id', reporting_year_id)
        .single(),
    ])

    const entries = (entriesRes.data ?? []) as Entry[]
    const client = clientRes.data
    const year = yearRes.data

    const wb = XLSX.utils.book_new()

    // Summary sheet
    const scope1 = entries.filter((e) => e.scope === 1 && e.verification_status !== 'excluded')
    const scope2 = entries.filter((e) => e.scope === 2 && e.verification_status !== 'excluded')
    const scope3 = entries.filter((e) => e.scope === 3 && e.verification_status !== 'excluded')
    const total = (arr: Entry[]) => arr.reduce((s, e) => s + e.co2e_kg, 0) / 1000

    const summaryData = [
      ['Snaplinc GHG Inventory Verification Workbook'],
      ['Generated', new Date().toISOString()],
      ['Client', client?.name ?? client_id],
      ['Reporting Year', year?.year ?? reporting_year_id],
      ['Status', year?.status ?? ''],
      [],
      ['Scope', 'tCO2e', 'Entries', 'Approved', 'Pending', 'Flagged', 'Excluded'],
      [
        'Scope 1',
        total(scope1),
        scope1.length,
        scope1.filter((e) => e.verification_status === 'approved').length,
        scope1.filter((e) => e.verification_status === 'pending').length,
        scope1.filter((e) => e.verification_status === 'flagged').length,
        entries.filter((e) => e.scope === 1 && e.verification_status === 'excluded').length,
      ],
      [
        'Scope 2',
        total(scope2),
        scope2.length,
        scope2.filter((e) => e.verification_status === 'approved').length,
        scope2.filter((e) => e.verification_status === 'pending').length,
        scope2.filter((e) => e.verification_status === 'flagged').length,
        entries.filter((e) => e.scope === 2 && e.verification_status === 'excluded').length,
      ],
      [
        'Scope 3',
        total(scope3),
        scope3.length,
        scope3.filter((e) => e.verification_status === 'approved').length,
        scope3.filter((e) => e.verification_status === 'pending').length,
        scope3.filter((e) => e.verification_status === 'flagged').length,
        entries.filter((e) => e.scope === 3 && e.verification_status === 'excluded').length,
      ],
      [
        'TOTAL',
        total([...scope1, ...scope2, ...scope3]),
        entries.filter((e) => e.verification_status !== 'excluded').length,
        '',
        '',
        '',
        '',
      ],
    ]
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryData)
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary')

    // Detailed entries sheet
    const detailRows = entries.map((e) => {
      const factor = getFactorById(e.factor_id)
      const src = factor ? getSourceInfo(factor.source) : null
      return {
        'Entry ID': e.id,
        Scope: e.scope,
        Category: e.category,
        Subcategory: e.subcategory ?? '',
        Description: e.description,
        Quantity: e.quantity,
        Unit: e.unit,
        'Factor ID': e.factor_id,
        'Factor Name': factor?.name ?? '',
        'Factor Value': e.factor_value,
        'Factor Unit': e.factor_unit,
        'CO2e (kg)': e.co2e_kg,
        'CO2e (tonne)': e.co2e_kg / 1000,
        'GWP Basis': factor?.gwp_basis ?? '',
        'Factor Source': src?.name ?? '',
        'Source Year': src?.year ?? '',
        Region: factor?.region ?? '',
        'Verification Status': e.verification_status,
        'Classification Confidence': e.classification_confidence ?? '',
        'Source File': e.source_file ?? '',
        'Source Row': e.source_row ?? '',
        Notes: e.notes ?? '',
        'Verified At': e.verified_at ?? '',
        'Created At': e.created_at,
      }
    })

    const wsDetail = XLSX.utils.json_to_sheet(detailRows)
    XLSX.utils.book_append_sheet(wb, wsDetail, 'Emissions Detail')

    // Factor references sheet
    const factorIds = [...new Set(entries.map((e) => e.factor_id))]
    const factorRows = factorIds.map((id) => {
      const f = getFactorById(id)
      const src = f ? getSourceInfo(f.source) : null
      return {
        'Factor ID': id,
        Name: f?.name ?? '',
        Scope: f?.scope ?? '',
        Category: f?.category ?? '',
        Value: f?.value ?? '',
        Unit: f?.unit ?? '',
        'GWP Basis': f?.gwp_basis ?? '',
        Region: f?.region ?? '',
        'Source Key': f?.source ?? '',
        'Source Name': src?.name ?? '',
        'Source Year': src?.year ?? '',
        'Source URL': src?.url ?? '',
        Notes: f?.notes ?? '',
      }
    })
    const wsFactors = XLSX.utils.json_to_sheet(factorRows)
    XLSX.utils.book_append_sheet(wb, wsFactors, 'Factor References')

    const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'buffer' })
    const filename = `${client?.name ?? 'client'}_${year?.year ?? ''}_ghg_verification.xlsx`
      .replace(/[^a-z0-9_.-]/gi, '_')

    return new NextResponse(buf, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
