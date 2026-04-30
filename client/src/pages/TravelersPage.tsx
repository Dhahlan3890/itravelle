import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../utils/api'

type Status = 'pending' | 'confirmed' | 'cancelled'
type Type = 'adult' | 'child' | 'infant'

interface Traveler {
  id: number
  lead: number
  lead_name: string
  first_name: string
  last_name: string
  full_name: string
  traveler_type: Type
  type_label: string
  status: Status
  status_label: string
  is_main: boolean
  email: string
  phone: string
  nationality: string
  passport_number: string
  passport_expiry: string | null
  date_of_birth: string | null
}

const STATUSES: Array<{ value: '' | Status; label: string }> = [
  { value: '', label: 'All statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'cancelled', label: 'Cancelled' },
]

const STATUS_BADGE: Record<Status, string> = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-stone-200 text-stone-500',
}

export default function TravelersPage() {
  const [items, setItems] = useState<Traveler[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'' | Status>('')
  const [mainsOnly, setMainsOnly] = useState(false)

  useEffect(() => {
    setLoading(true)
    api<Traveler[]>('/api/leads/travelers/')
      .then(setItems)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load travellers'))
      .finally(() => setLoading(false))
  }, [])

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return items.filter((t) => {
      if (statusFilter && t.status !== statusFilter) return false
      if (mainsOnly && !t.is_main) return false
      if (q) {
        const hay = `${t.first_name} ${t.last_name} ${t.email}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [items, search, statusFilter, mainsOnly])

  const fmtPassport = (t: Traveler) => {
    if (!t.passport_number) return '-'
    if (!t.passport_expiry) return t.passport_number
    return `${t.passport_number} · exp ${t.passport_expiry}`
  }

  return (
    <div className="min-h-full bg-[#f6f5f2]">
      <div className="px-8 pt-8 pb-4">
        <h1 className="text-[28px] font-semibold text-stone-900 leading-tight">Travelers</h1>
        <p className="text-sm text-stone-500 mt-1">All travellers across your leads. Open a lead to edit or add more.</p>
      </div>

      <div className="px-8">
        {error && (
          <div className="mb-3 rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">{error}</div>
        )}

        <div className="flex items-center gap-4 mb-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name..."
            className="rounded-md bg-white border border-stone-200 px-4 py-2 text-[14px] text-stone-900 w-96 focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as '' | Status)}
            className="rounded-md bg-white border border-stone-200 px-3 py-2 text-[14px] text-stone-900 focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none"
          >
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-[13.5px] text-stone-700">
            <input
              type="checkbox"
              checked={mainsOnly}
              onChange={(e) => setMainsOnly(e.target.checked)}
              className="h-4 w-4 rounded border-stone-300"
            />
            Mains only
          </label>
          <span className="ml-auto text-[12.5px] text-stone-500">{visible.length} total</span>
        </div>

        <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr>
                {['NAME', 'TYPE', 'LEAD', 'STATUS', 'CONTACT', 'PASSPORT'].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-stone-500 border-b border-stone-100"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-stone-400 text-sm">
                    Loading travellers...
                  </td>
                </tr>
              ) : visible.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-stone-500 text-[14px]">
                    No travellers found.
                  </td>
                </tr>
              ) : (
                visible.map((t) => (
                  <tr key={t.id} className="border-t border-stone-100 hover:bg-stone-50/60">
                    <td className="px-4 py-3 text-stone-900">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{t.full_name || '-'}</span>
                        {t.is_main && (
                          <span className="inline-block px-1.5 py-0.5 rounded text-[9.5px] font-semibold uppercase tracking-wide bg-brand-100 text-brand-700">
                            Main
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-stone-700 capitalize">{t.type_label}</td>
                    <td className="px-4 py-3">
                      <Link
                        to={`/leads`}
                        className="text-stone-700 hover:text-brand-600 underline-offset-2 hover:underline"
                      >
                        {t.lead_name || `Lead #${t.lead}`}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold tracking-wide uppercase ${STATUS_BADGE[t.status]}`}>
                        {t.status_label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-stone-700">
                      <div>{t.email || '-'}</div>
                      {t.phone && <div className="text-[11.5px] text-stone-400">{t.phone}</div>}
                    </td>
                    <td className="px-4 py-3 text-stone-700 text-[12.5px]">{fmtPassport(t)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
