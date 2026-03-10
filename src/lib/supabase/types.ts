export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      clients: {
        Row: {
          id: string
          name: string
          industry: string | null
          country: string | null
          currency: string
          created_at: string
          updated_at: string
          created_by: string
        }
        Insert: {
          id?: string
          name: string
          industry?: string | null
          country?: string | null
          currency?: string
          created_at?: string
          updated_at?: string
          created_by: string
        }
        Update: {
          id?: string
          name?: string
          industry?: string | null
          country?: string | null
          currency?: string
          created_at?: string
          updated_at?: string
          created_by?: string
        }
      }
      reporting_years: {
        Row: {
          id: string
          client_id: string
          year: number
          status: 'draft' | 'in_review' | 'verified' | 'published'
          base_year: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          client_id: string
          year: number
          status?: 'draft' | 'in_review' | 'verified' | 'published'
          base_year?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          client_id?: string
          year?: number
          status?: 'draft' | 'in_review' | 'verified' | 'published'
          base_year?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      facilities: {
        Row: {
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
        Insert: {
          id?: string
          client_id: string
          name: string
          address?: string | null
          country?: string | null
          state_region?: string | null
          grid_region?: string | null
          facility_type?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          client_id?: string
          name?: string
          address?: string | null
          country?: string | null
          state_region?: string | null
          grid_region?: string | null
          facility_type?: string | null
          created_at?: string
        }
      }
      entries: {
        Row: {
          id: string
          client_id: string
          reporting_year_id: string
          facility_id: string | null
          scope: 1 | 2 | 3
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
          verification_status: 'pending' | 'approved' | 'flagged' | 'excluded'
          verified_by: string | null
          verified_at: string | null
          notes: string | null
          created_at: string
          updated_at: string
          created_by: string
          metadata: Json | null
        }
        Insert: {
          id?: string
          client_id: string
          reporting_year_id: string
          facility_id?: string | null
          scope: 1 | 2 | 3
          category: string
          subcategory?: string | null
          description: string
          quantity: number
          unit: string
          factor_id: string
          factor_value: number
          factor_unit: string
          co2e_kg: number
          source_file?: string | null
          source_row?: number | null
          classification_confidence?: number | null
          verification_status?: 'pending' | 'approved' | 'flagged' | 'excluded'
          verified_by?: string | null
          verified_at?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
          created_by: string
          metadata?: Json | null
        }
        Update: {
          id?: string
          client_id?: string
          reporting_year_id?: string
          facility_id?: string | null
          scope?: 1 | 2 | 3
          category?: string
          subcategory?: string | null
          description?: string
          quantity?: number
          unit?: string
          factor_id?: string
          factor_value?: number
          factor_unit?: string
          co2e_kg?: number
          source_file?: string | null
          source_row?: number | null
          classification_confidence?: number | null
          verification_status?: 'pending' | 'approved' | 'flagged' | 'excluded'
          verified_by?: string | null
          verified_at?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
          created_by?: string
          metadata?: Json | null
        }
      }
    }
  }
}
