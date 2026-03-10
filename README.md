# Snaplinc GHG Emissions Calculator

An enterprise GHG Protocol-compliant greenhouse gas emissions assessment tool for consulting teams.

## Architecture

**Key design principle:** AI classifies activities and assigns factor IDs. The app performs deterministic math using the curated factor database. Humans verify. The AI never generates emission factor numbers.

```
User uploads CSV/Excel → Claude API classifies rows → App looks up factor from DB →
Deterministic calculation (quantity × factor_value) → Human verification → Export
```

## Features

- **Multi-client workspace** — switch between 5–20 corporate clients with per-client reporting years
- **Dashboard** — Scope 1/2/3 summary cards, GHG Protocol completeness matrix, charts
- **Data Ingestion** — CSV/Excel upload with Claude AI classification + manual entry mode
- **Emissions Data View** — grouped by category, expandable rows, slide-over drawer with full calculation logic, factor source, and verification controls
- **Factor Library** — browser for all 80+ curated emission factors with source links
- **Settings** — client management, reporting years, facilities
- **Export** — Excel verification workbook with Summary, Detail, and Factor Reference sheets

## Emission Factor Sources

| Source | Coverage |
|--------|----------|
| DEFRA 2024 | UK fuels, electricity, transport, travel, waste, freight |
| EPA 2024 | US fuels, travel |
| EPA eGRID 2023 | US regional electricity (WECC, RFC, SERC, NPCC, TRE) |
| USEEIO v2.0 | US spend-based by NAICS sector |
| IPCC AR6 | GWP values for CH4, N2O, SF6 |
| ICE v3.0 | Materials: steel, aluminium, timber, concrete, glass, plastics |
| Higg MSI | Textiles: cotton, polyester, nylon, wool, leather |

## Setup

### 1. Clone and install

```bash
git clone <repo>
cd snaplinc-ghg
npm install
```

### 2. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Run `supabase/schema.sql` in the SQL editor
3. Enable Google OAuth in Authentication → Providers → Google
4. Add `http://localhost:3000/auth/callback` to the redirect URLs

### 3. Configure environment variables

Copy `.env.example` to `.env.local` and fill in:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
ANTHROPIC_API_KEY=sk-ant-...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Run

```bash
npm run dev
```

## Project Structure

```
src/
├── app/
│   ├── (app)/              # Authenticated app routes
│   │   ├── dashboard/      # Scope summary + charts + completeness matrix
│   │   ├── emissions/      # Grouped emissions table + verification
│   │   ├── factors/        # Factor library browser
│   │   ├── ingest/         # CSV/Excel upload + AI classification
│   │   └── settings/       # Client / year / facility management
│   ├── api/
│   │   ├── classify/       # POST: Claude API classification endpoint
│   │   ├── entries/        # GET/POST: emissions entries
│   │   └── export/         # GET: Excel verification workbook
│   ├── auth/callback/      # Supabase OAuth callback
│   └── login/              # Google OAuth login page
├── components/
│   ├── emissions/EntryDrawer.tsx   # Slide-over detail drawer
│   └── layout/             # Sidebar + Header with client switcher
├── contexts/
│   └── ClientContext.tsx   # Active client/year state
├── data/
│   └── emission-factors.json  # Curated factor database (80+ factors)
└── lib/
    ├── emission-factors.ts  # Factor lookup utilities
    ├── supabase/            # Client/server Supabase helpers + types
    ├── types.ts             # TypeScript interfaces
    └── utils.ts             # Formatting utilities
supabase/
└── schema.sql               # Database schema + RLS policies
```

## Database Schema

| Table | Description |
|-------|-------------|
| `clients` | Corporate clients |
| `reporting_years` | Reporting year per client with status (draft/in_review/verified/published) |
| `facilities` | Physical locations per client |
| `entries` | Emissions entries with full audit trail and verification state |

## Verification Workflow

Each entry has a `verification_status`: `pending` → `approved` / `flagged` / `excluded`

The slide-over drawer shows a full calculation audit trail for third-party verifiers:
- Exact factor ID, value, and unit from the curated database
- Authoritative source citation with year and URL
- Formula: `quantity × factor_value = CO2e`
- AI classification confidence score
- Notes field for audit comments
