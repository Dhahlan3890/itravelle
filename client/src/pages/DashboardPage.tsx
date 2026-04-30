import { useEffect, useState } from 'react'
import PageHeader from '../components/PageHeader'
import { api } from '../utils/api'
import type { DashboardSnapshot } from '../lib/types'

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-lg bg-white border border-slate-200 p-4">
      <div className="text-xs text-slate-500 uppercase tracking-wide">{label}</div>
      <div className="text-2xl font-semibold text-stone-900 mt-1">{value}</div>
      {hint && <div className="text-xs text-slate-400 mt-0.5">{hint}</div>}
    </div>
  )
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardSnapshot | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api<DashboardSnapshot>('/api/ops/dashboard/')
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed'))
  }, [])

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle={data ? `Snapshot at ${new Date(data.generated_at).toLocaleString()}` : undefined}
      />

      <div className="p-6 space-y-6">
        {error && (
          <div className="rounded bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
            {error}
          </div>
        )}
        {!data && !error && <div className="text-slate-500">Loading…</div>}

        {data && (
          <>
            <section>
              <h2 className="text-sm font-semibold text-slate-700 mb-3">Business</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Stat label="Trips" value={data.trips.total}
                      hint={`+${data.trips.created_last_30d} in 30d · +${data.trips.created_last_7d} in 7d`} />
                <Stat label="Services" value={data.services.total}
                      hint={`${data.services.ai_generated} AI-generated`} />
                <Stat label="Clients" value={data.clients.total} />
                <Stat label="Organizations" value={data.organizations.total}
                      hint={`${data.organizations.active} active`} />
              </div>
            </section>

            <section>
              <h2 className="text-sm font-semibold text-slate-700 mb-3">Financials</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Stat label="Total cost" value={data.trips.total_cost} />
                <Stat label="Total sell" value={data.trips.total_sell} />
                <Stat label="FX rates" value={data.fx.rates_total}
                      hint={`latest ${data.fx.latest_effective_date ?? '-'}`} />
                <Stat label="Stale rates (>7d)" value={data.fx.stale_rates_over_7d} />
              </div>
            </section>

            <section>
              <h2 className="text-sm font-semibold text-slate-700 mb-3">AI / Ops</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Stat label="Prompts"
                      value={data.prompts.total}
                      hint={`${data.prompts.with_live_version} live`} />
                <Stat label="Manual quotes" value={data.manual_quotes.total}
                      hint={Object.entries(data.manual_quotes.by_status)
                        .map(([k, v]) => `${k}:${v}`).join(' · ')} />
                <Stat label="Pending users" value={data.users.pending_approval} />
                <Stat label="Integrations"
                      value={`${data.integrations.gemini_configured ? '✓' : '✗'} Gemini · ${data.integrations.fx_configured ? '✓' : '✗'} FX`} />
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  )
}
