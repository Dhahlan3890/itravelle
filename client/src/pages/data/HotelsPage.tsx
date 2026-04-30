import { useEffect, useMemo, useState } from 'react'
import { api } from '../../utils/api'

interface Hotel {
  id: number
  name: string
  chain: string
  stars: number | null
  city: string
  default_currency: number | null
  default_currency_code: string | null
  phone: string
  email: string
  address: string
  notes: string
  is_active: boolean
}

interface Currency {
  id: number
  code: string
  name: string
}

export default function HotelsPage() {
  const [items, setItems] = useState<Hotel[]>([])
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<Hotel | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const [hotels, currs] = await Promise.all([
        api<Hotel[]>('/api/hotels/'),
        api<Currency[]>('/api/core/currencies/'),
      ])
      setItems(hotels)
      setCurrencies(currs)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load hotels')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return items
    return items.filter((h) =>
      h.name.toLowerCase().includes(q) ||
      h.chain.toLowerCase().includes(q) ||
      h.city.toLowerCase().includes(q),
    )
  }, [items, search])

  const remove = async (h: Hotel) => {
    if (!confirm(`Delete ${h.name}?`)) return
    try {
      await api(`/api/hotels/${h.id}/`, { method: 'DELETE' })
      setItems((prev) => prev.filter((x) => x.id !== h.id))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Delete failed')
    }
  }

  return (
    <div className="min-h-full bg-[#f6f5f2]">
      <div className="px-8 pt-8 pb-4 flex items-start justify-between">
        <div>
          <h1 className="text-[28px] font-semibold text-stone-900 leading-tight">Hotels</h1>
          <p className="text-sm text-stone-500 mt-1">Catalog of hotels picked on accommodation services. Per-organization.</p>
        </div>
        <button
          onClick={() => setAdding(true)}
          className="rounded-md bg-amber-600 hover:bg-amber-700 text-white text-[13px] font-semibold px-4 py-2"
        >
          + New hotel
        </button>
      </div>

      <div className="px-8">
        {error && (
          <div className="mb-3 rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">{error}</div>
        )}

        <div className="flex items-center gap-3 mb-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name..."
            className="rounded-full bg-white border border-stone-200 px-5 py-2 text-[14px] text-stone-900 w-[420px] focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none"
          />
          <span className="text-sm text-stone-500">{visible.length} total</span>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr>
                {['NAME', 'CHAIN', 'CITY', '★', 'CURRENCY', 'ACTIVE', ''].map((h, i) => (
                  <th
                    key={i}
                    className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-stone-500 border-b border-stone-100"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-stone-400 text-sm">Loading hotels...</td></tr>
              ) : visible.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-stone-500 text-[14px]">No hotels. Click "+ New hotel" to add one.</td></tr>
              ) : (
                visible.map((h) => (
                  <tr key={h.id} className="border-t border-stone-100 hover:bg-stone-50/60">
                    <td className="px-5 py-3 text-stone-900">{h.name}</td>
                    <td className="px-5 py-3 text-stone-700">{h.chain || '—'}</td>
                    <td className="px-5 py-3 text-stone-700">{h.city || '—'}</td>
                    <td className="px-5 py-3 text-stone-700">{h.stars ? '★'.repeat(h.stars) : '—'}</td>
                    <td className="px-5 py-3 text-stone-700">{h.default_currency_code || '—'}</td>
                    <td className="px-5 py-3 text-stone-700">{h.is_active ? 'Yes' : 'No'}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setEditing(h)}
                          className="rounded-md border border-stone-200 px-3 py-1 text-[12px] text-stone-800 hover:bg-stone-50"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => remove(h)}
                          className="rounded-md border border-red-200 px-3 py-1 text-[12px] text-red-700 hover:bg-red-50"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {(adding || editing) && (
        <HotelFormModal
          currencies={currencies}
          initial={editing}
          onClose={() => { setAdding(false); setEditing(null) }}
          onSaved={() => { setAdding(false); setEditing(null); load() }}
        />
      )}
    </div>
  )
}

function HotelFormModal({
  currencies,
  initial,
  onClose,
  onSaved,
}: {
  currencies: Currency[]
  initial: Hotel | null
  onClose: () => void
  onSaved: () => void
}) {
  const editing = !!initial
  const [name, setName] = useState(initial?.name || '')
  const [chain, setChain] = useState(initial?.chain || '')
  const [stars, setStars] = useState<string>(initial?.stars ? String(initial.stars) : '')
  const [city, setCity] = useState(initial?.city || '')
  const [currencyId, setCurrencyId] = useState<string>(initial?.default_currency ? String(initial.default_currency) : '')
  const [phone, setPhone] = useState(initial?.phone || '')
  const [email, setEmail] = useState(initial?.email || '')
  const [address, setAddress] = useState(initial?.address || '')
  const [notes, setNotes] = useState(initial?.notes || '')
  const [isActive, setIsActive] = useState(initial?.is_active ?? true)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    setBusy(true); setErr(null)
    try {
      const body = {
        name: name.trim(),
        chain: chain.trim(),
        stars: stars ? Number(stars) : null,
        city: city.trim(),
        default_currency: currencyId ? Number(currencyId) : null,
        phone: phone.trim(),
        email: email.trim(),
        address: address.trim(),
        notes: notes.trim(),
        is_active: isActive,
      }
      if (editing) {
        await api(`/api/hotels/${initial.id}/`, { method: 'PATCH', body })
      } else {
        await api('/api/hotels/', { method: 'POST', body })
      }
      onSaved()
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-stone-900/40 flex items-center justify-center z-50">
      <form onSubmit={save} className="bg-white rounded-xl shadow-xl w-[640px] p-6 max-h-[92vh] overflow-y-auto">
        <div className="text-[18px] font-semibold mb-5">{editing ? 'Edit hotel' : 'New hotel'}</div>
        {err && <div className="mb-3 rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">{err}</div>}

        <Field label="Name *">
          <input value={name} onChange={(e) => setName(e.target.value)} required className={INPUT} />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Chain">
            <input value={chain} onChange={(e) => setChain(e.target.value)} className={INPUT} />
          </Field>
          <Field label="Stars (1–5)">
            <input
              type="number" min={1} max={5}
              value={stars}
              onChange={(e) => setStars(e.target.value)}
              className={INPUT}
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="City">
            <input value={city} onChange={(e) => setCity(e.target.value)} className={INPUT} />
          </Field>
          <Field label="Default currency">
            <select value={currencyId} onChange={(e) => setCurrencyId(e.target.value)} className={INPUT}>
              <option value="">—</option>
              {currencies.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
            </select>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Phone">
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className={INPUT} />
          </Field>
          <Field label="Email">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={INPUT} />
          </Field>
        </div>

        <Field label="Address">
          <textarea value={address} onChange={(e) => setAddress(e.target.value)} rows={3} className={INPUT} />
        </Field>

        <Field label="Notes">
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className={INPUT} />
        </Field>

        <label className="flex items-center gap-2 text-[13px] text-stone-700 mt-2">
          <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
          Active
        </label>

        <div className="border-t border-stone-100 mt-5 pt-4 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-md border border-stone-200 text-[13px] text-stone-700 hover:bg-stone-50">Cancel</button>
          <button
            disabled={busy || !name.trim()}
            type="submit"
            className="px-4 py-2 rounded-md bg-amber-600 hover:bg-amber-700 disabled:bg-amber-300 disabled:cursor-not-allowed text-white text-[13px] font-semibold"
          >
            {busy ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  )
}

const INPUT =
  'mt-1 block w-full rounded-md bg-stone-50 border border-stone-200 px-3 py-2 text-[14px] text-stone-900 focus:bg-white focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block mb-3 text-[12px] uppercase tracking-wide text-stone-500">
      {label}
      {children}
    </label>
  )
}
