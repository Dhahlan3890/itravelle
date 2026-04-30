// Shared TypeScript types for the iTravelle client.
// These mirror the Django REST API shapes - keep in sync manually for now.

export interface User {
  id: number
  username: string
  email: string
  first_name: string
  last_name: string
  role: string
  organization: number | null
  job_title: string
  is_approved: boolean
  effective_role?: string
}

export interface Organization {
  id: number
  name: string
  slug: string
  org_type: 'platform' | 'agency' | 'supplier' | 'client'
  is_active: boolean
  features: Record<string, unknown>
  user_count?: number
  created_at: string
}

export interface Trip {
  id: number
  reference: string
  name: string
  status: string
  client: number | null
  client_name?: string
  sub_client: number | null
  sub_client_name?: string
  requestor: number | null
  requestor_name?: string
  owner: number | null
  owner_username?: string
  start_date: string | null
  end_date: string | null
  nights: number
  pax_adults: number
  pax_children: number
  pax_infants: number
  pax_total: number
  destinations: unknown[]
  currency: number | null
  currency_code: string | null
  resolved_currency_code: string | null
  total_cost: string | null
  total_sell: string | null
  markup_percent: string | null
  tags: string[]
  service_count: number
  created_at: string
  updated_at: string
}

export interface Service {
  id: number
  trip: number
  service_type: string
  layer: string
  title: string
  supplier_name: string
  description: string
  start_date: string | null
  end_date: string | null
  pax_adults: number
  pax_children: number
  pax_infants: number
  currency: number | null
  currency_code: string | null
  resolved_currency_code: string | null
  cost_unit: string
  cost_quantity: string
  cost_total: string
  markup_percent: string
  sell_total: string
  status: string
  position: number
  details?: Record<string, unknown>
  legs?: unknown[]
  source?: string
  ai_generated?: boolean
}

export interface TripDetail extends Trip {
  description: string
  metadata: Record<string, unknown>
  services: Service[]
}

// Prompt management
export interface Prompt {
  id: number
  key: string
  name: string
  description: string
  provider: string
  model: string
  is_active: boolean
  created_at: string
  updated_at: string
  live_version_id?: number | null
}

export interface PromptVersion {
  id: number
  prompt: number
  version: number
  body: string
  variables: string[]
  notes: string
  is_live: boolean
  created_at: string
}

// Power (custom fields, attachments, saved views)
export interface CustomFieldDefinition {
  id: number
  organization: number
  target: string
  target_model: string
  key: string
  label: string
  field_type:
    | 'text' | 'textarea' | 'number' | 'decimal' | 'boolean'
    | 'date' | 'datetime' | 'select' | 'multi_select' | 'url' | 'email' | 'json'
  help_text: string
  options: Array<{ value: string; label: string }>
  is_required: boolean
  is_active: boolean
  position: number
  default_value: unknown
}

export interface CustomFieldValue {
  id: number
  definition: number
  definition_key: string
  definition_label: string
  field_type: CustomFieldDefinition['field_type']
  target: string
  object_id: number
  value: unknown
}

export interface Attachment {
  id: number
  organization: number
  uploaded_by: number | null
  uploaded_by_username?: string
  target: string
  object_id: number
  file: string
  file_url: string | null
  filename: string
  mime_type: string
  size_bytes: number
  title: string
  description: string
  tags: string[]
  created_at: string
}

export interface SavedView {
  id: number
  organization: number
  owner: number | null
  owner_username?: string
  target: string
  name: string
  slug: string
  description: string
  config: Record<string, unknown>
  is_default: boolean
  shared_with_org: boolean
}

export interface Client {
  id: number
  organization: number
  name: string
  code: string
  client_type: string
  status: string
  currency: number | null
  currency_code: string | null
  default_markup_percent: string | null
  email: string
  phone: string
  country: string
  sub_client_count: number
  requestor_count: number
  trip_count: number
}

export interface Lead {
  id: number
  organization: number
  owner: number | null
  name: string
  status: 'new' | 'in_progress' | 'quoted' | 'won' | 'lost'
  status_label: string
  client: number | null
  client_name: string
  sub_account: number | null
  sub_account_name: string
  contact: number | null
  contact_name: string
  country: string
  city: string
  pax: number
  start_date: string | null
  end_date: string | null
  currency: string
  estimated_value: string | null
  notes: string
  created_at: string
  updated_at: string
}

export interface DashboardSnapshot {
  generated_at: string
  organizations: { total: number; active: number; by_type: Record<string, number> }
  users: { total: number; active: number; pending_approval: number }
  clients: { total: number }
  trips: {
    total: number
    created_last_30d: number
    created_last_7d: number
    total_cost: string
    total_sell: string
  }
  services: { total: number; ai_generated: number }
  manual_quotes: { total: number; by_status: Record<string, number> }
  prompts: { total: number; active: number; with_live_version: number }
  fx: {
    currencies: number
    rates_total: number
    latest_effective_date: string | null
    stale_rates_over_7d: number
  }
  integrations: { gemini_configured: boolean; fx_configured: boolean }
  pending_invitations: number
}
