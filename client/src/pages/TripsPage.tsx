import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import SavedViewsBar from '../components/SavedViewsBar'
import { api } from '../utils/api'
import type { Trip } from '../lib/types'

export default function TripsPage() {
  const navigate = useNavigate()
  const [trips, setTrips] = useState<Trip[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [q, setQ] = useState('')

  useEffect(() => {
    api<Trip[]>('/api/trips/', { query: { q } })
      .then(setTrips)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed'))
  }, [q])

  return (
    <div>
      <PageHeader title="Trips" subtitle={trips ? `${trips.length} trip${trips.length === 1 ? '' : 's'}` : undefined} />

      <div className="p-6 space-y-4">
        <SavedViewsBar
          target="api.trip"
          currentConfig={{ q }}
          onApply={(cfg) => setQ(typeof cfg.q === 'string' ? cfg.q : '')}
        />
        <input
          placeholder="Search by name, reference…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="rounded border border-slate-300 px-3 py-2 text-sm w-72 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
        />

        {error && (
          <div className="rounded bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
            {error}
          </div>
        )}

        <div className="bg-white rounded border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600 text-left">
              <tr>
                <th className="px-4 py-2 font-medium">Ref</th>
                <th className="px-4 py-2 font-medium">Name</th>
                <th className="px-4 py-2 font-medium">Client</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium">Dates</th>
                <th className="px-4 py-2 font-medium">Pax</th>
                <th className="px-4 py-2 font-medium text-right">Cost</th>
                <th className="px-4 py-2 font-medium text-right">Sell</th>
                <th className="px-4 py-2 font-medium">Currency</th>
                <th className="px-4 py-2 font-medium text-right">Services</th>
              </tr>
            </thead>
            <tbody>
              {!trips && (
                <tr><td colSpan={10} className="px-4 py-8 text-center text-slate-400">Loading…</td></tr>
              )}
              {trips && trips.length === 0 && (
                <tr><td colSpan={10} className="px-4 py-8 text-center text-slate-400">No trips yet.</td></tr>
              )}
              {trips && trips.map((t) => (
                <tr
                  key={t.id}
                  onClick={() => navigate(`/trips/${t.id}`)}
                  className="border-t border-slate-100 hover:bg-slate-50 cursor-pointer"
                >
                  <td className="px-4 py-2 font-mono text-xs text-brand-600">{t.reference || `#${t.id}`}</td>
                  <td className="px-4 py-2 text-stone-900">{t.name || '-'}</td>
                  <td className="px-4 py-2 text-slate-700">{t.client_name || '-'}</td>
                  <td className="px-4 py-2">
                    <span className="inline-flex rounded px-2 py-0.5 text-xs bg-slate-100 text-slate-700">
                      {t.status}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-slate-600">
                    {t.start_date ? `${t.start_date} → ${t.end_date ?? '?'}` : '-'}
                    {t.nights ? <span className="text-slate-400"> · {t.nights}n</span> : null}
                  </td>
                  <td className="px-4 py-2 text-slate-600">{t.pax_total}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{t.total_cost ?? '-'}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{t.total_sell ?? '-'}</td>
                  <td className="px-4 py-2 text-slate-600">{t.resolved_currency_code ?? '-'}</td>
                  <td className="px-4 py-2 text-right text-slate-600">{t.service_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
