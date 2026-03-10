export type Scope = 1 | 2 | 3

export type VerificationStatus = 'pending' | 'approved' | 'flagged' | 'excluded'

export type ReportingYearStatus = 'draft' | 'in_review' | 'verified' | 'published'

export interface Client {
  id: string
  name: string
  industry: string | null
  country: string | null
  currency: string
  created_at: string
  updated_at: string
  created_by: string
}

export interface ReportingYear {
  id: string
  client_id: string
  year: number
  status: ReportingYearStatus
  base_year: boolean
  created_at: string
  updated_at: string
}

export interface Facility {
  id: string
  client_id: string
  name: string
  address: string | null
  country: string | null
  state_region: string | null
  grid_region: string | null
  facility_type: string | null
  created_at: string
}

export interface Entry {
  id: string
  client_id: string
  reporting_year_id: string
  facility_id: string | null
  scope: Scope
  category: string
  subcategory: string | null
  description: string
  quantity: number
  unit: string
  factor_id: string
  factor_value: number
  factor_unit: string
  co2e_kg: number
  source_file: string | null
  source_row: number | null
  classification_confidence: number | null
  verification_status: VerificationStatus
  verified_by: string | null
  verified_at: string | null
  notes: string | null
  created_at: string
  updated_at: string
  created_by: string
  metadata: Record<string, unknown> | null
}

export interface EmissionFactor {
  id: string
  name: string
  scope: Scope | null
  category: string
  subcategory: string | null
  value: number
  unit: string
  region: string
  source: string
  gwp_basis: string
  notes?: string
  gases?: {
    co2?: number
    ch4_co2e?: number
    n2o_co2e?: number
  }
  naics?: string
}

export interface EmissionFactorDatabase {
  version: string
  last_updated: string
  sources: Record<string, { name: string; url: string; year: number }>
  factors: EmissionFactor[]
}

export interface ScopeSummary {
  scope: Scope
  co2e_tonnes: number
  count: number
  pending: number
  approved: number
  flagged: number
}

export interface CategorySummary {
  category: string
  scope: Scope
  co2e_tonnes: number
  count: number
}

export interface CompletenessCell {
  category: string
  scope: Scope
  hasData: boolean
  count: number
  co2e_tonnes: number
  pendingCount: number
}

export interface ClassificationResult {
  description: string
  suggested_factor_id: string
  suggested_factor_name: string
  scope: Scope
  category: string
  subcategory: string
  quantity: number
  unit: string
  confidence: number
  reasoning: string
}
