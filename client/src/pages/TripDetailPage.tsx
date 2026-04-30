import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import CustomFieldsPanel from '../components/CustomFieldsPanel'
import AttachmentsPanel from '../components/AttachmentsPanel'
import { api } from '../utils/api'
import type { TripDetail } from '../lib/types'

export default function TripDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const tripId = Number(id)

  const [trip, setTrip] = useState<TripDetail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  const load = () => {
    setError(null)
    api<TripDetail>(`/api/trips/${tripId}/`)
      .then(setTrip)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed'))
  }

  useEffect(() => {
    if (!Number.isFinite(tripId)) return
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripId])

  const recalc = async () => {
    setBusy('recalc')
    try {
      await api(`/api/trips/${tripId}/recalc/`, { method: 'POST' })
      load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Recalc failed')
    } finally {
      setBusy(null)
    }
  }

  const duplicate = async () => {
    setBusy('duplicate')
    try {
      const copy = await api<TripDetail>(`/api/trips/${tripId}/duplicate/`, { method: 'POST' })
      navigate(`/trips/${copy.id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Duplicate failed')
    } finally {
      setBusy(null)
    }
  }

  if (!Number.isFinite(tripId)) {
    return <div className="p-6 text-sm text-red-600">Invalid trip id.</div>
  }

  return (
    <div>
      <PageHeader
        title={trip ? trip.name || trip.reference || `Trip #${trip.id}` : 'Trip'}
        subtitle={trip ? `${trip.reference} · ${trip.status}` : undefined}
        actions={
          <>
            <Link to="/trips" className="rounded border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50">
              ← Trips
            </Link>
            <button
              onClick={recalc}
              disabled={busy !== null || !trip}
              className="rounded border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              {busy === 'recalc' ? 'Recalculating…' : 'Recalc totals'}
            </button>
            <button
              onClick={duplicate}
              disabled={busy !== null || !trip}
              className="rounded bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {busy === 'duplicate' ? 'Duplicating…' : 'Duplicate'}
            </button>
          </>
        }
      />

      <div className="p-6 space-y-6">
        {error && (
          <div className="rounded bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
            {error}
          </div>
        )}

        {!trip && !error && (
          <div className="text-slate-400 text-sm">Loading…</div>
        )}

        {trip && (
          <>
            {/* Overview grid */}
            <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Field label="Client" value={trip.client_name || '-'} />
              <Field label="Sub-client" value={trip.sub_client_name || '-'} />
              <Field label="Requestor" value={trip.requestor_name || '-'} />
              <Field label="Owner" value={trip.owner_username || '-'} />
              <Field
                label="Dates"
                value={trip.start_date ? `${trip.start_date} → ${trip.end_date ?? '?'}` : '-'}
              />
              <Field label="Nights" value={String(trip.nights)} />
              <Field label="Pax" value={`${trip.pax_total} (${trip.pax_adults}A / ${trip.pax_children}C / ${trip.pax_infants}I)`} />
              <Field label="Currency" value={trip.resolved_currency_code || '-'} />
              <Field label="Total cost" value={trip.total_cost ?? '-'} mono />
              <Field label="Total sell" value={trip.total_sell ?? '-'} mono />
              <Field label="Markup %" value={trip.markup_percent ?? '-'} mono />
              <Field label="Services" value={String(trip.service_count)} />
            </section>

            {trip.description && (
              <section>
                <h2 className="text-sm font-semibold text-slate-700 mb-2">Description</h2>
                <div className="rounded border border-slate-200 bg-white p-3 text-sm text-slate-700 whitespace-pre-wrap">
                  {trip.description}
                </div>
              </section>
            )}

            {/* Services */}
            <section>
              <h2 className="text-sm font-semibold text-slate-700 mb-2">Services ({trip.services.length})</h2>
              <div className="bg-white rounded border border-slate-200 overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-slate-600 text-left">
                    <tr>
                      <th className="px-3 py-2 font-medium">#</th>
                      <th className="px-3 py-2 font-medium">Type</th>
                      <th className="px-3 py-2 font-medium">Layer</th>
                      <th className="px-3 py-2 font-medium">Title</th>
                      <th className="px-3 py-2 font-medium">Supplier</th>
                      <th className="px-3 py-2 font-medium">Dates</th>
                      <th className="px-3 py-2 font-medium text-right">Cost</th>
                      <th className="px-3 py-2 font-medium text-right">Sell</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trip.services.length === 0 && (
                      <tr><td colSpan={9} className="px-3 py-8 text-center text-slate-400">No services on this trip.</td></tr>
                    )}
                    {trip.services.map((s) => (
                      <tr key={s.id} className="border-t border-slate-100">
                        <td className="px-3 py-2 text-slate-500">{s.position}</td>
                        <td className="px-3 py-2">
                          <span className="inline-flex rounded bg-slate-100 text-slate-700 px-2 py-0.5 text-xs">{s.service_type}</span>
                        </td>
                        <td className="px-3 py-2 text-slate-600">{s.layer}</td>
                        <td className="px-3 py-2 text-stone-900">
                          {s.title}
                          {s.ai_generated && <span className="ml-2 text-xs text-brand-600">· AI</span>}
                        </td>
                        <td className="px-3 py-2 text-slate-600">{s.supplier_name || '-'}</td>
                        <td className="px-3 py-2 text-slate-600">
                          {s.start_date ? `${s.start_date}${s.end_date ? ` → ${s.end_date}` : ''}` : '-'}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">{s.cost_total}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{s.sell_total}</td>
                        <td className="px-3 py-2">
                          <span className="inline-flex rounded bg-slate-100 text-slate-700 px-2 py-0.5 text-xs">{s.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Custom fields + attachments */}
            <section className="grid md:grid-cols-2 gap-6">
              <div>
                <h2 className="text-sm font-semibold text-slate-700 mb-2">Custom fields</h2>
                <div className="rounded border border-slate-200 bg-white p-4">
                  <CustomFieldsPanel target="api.trip" objectId={tripId} />
                </div>
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-700 mb-2">Attachments</h2>
                <div className="rounded border border-slate-200 bg-white p-4">
                  <AttachmentsPanel target="api.trip" objectId={tripId} />
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  )
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="rounded border border-slate-200 bg-white px-3 py-2">
      <div className="text-xs uppercase tracking-wide text-slate-400">{label}</div>
      <div className={`text-sm text-stone-800 mt-0.5 ${mono ? 'tabular-nums' : ''}`}>{value}</div>
    </div>
  )
}
