import { useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../../utils/api'

type AirportType = 'international' | 'domestic' | 'regional' | 'private'

interface Airport {
  id: number
  iata: string
  icao: string
  name: string
  city: string
  country: string
  country_code: string
  timezone: string
  is_active: boolean
  airport_type: '' | AirportType
  type_label: string
  airlines: string[]
  closest_main_iata: string
}

interface Country {
  id: number
  code: string
  name: string
}

interface City {
  id: number
  name: string
  country: number
}

const TYPES: Array<{ value: AirportType; label: string }> = [
  { value: 'international', label: 'International' },
  { value: 'domestic', label: 'Domestic' },
  { value: 'regional', label: 'Regional' },
  { value: 'private', label: 'Private' },
]

export default function AirportsPage() {
  const [items, setItems] = useState<Airport[]>([])
  const [countries, setCountries] = useState<Country[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [countryFilter, setCountryFilter] = useState('')
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<Airport | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const [airports, countries] = await Promise.all([
        api<Airport[]>('/api/core/airports/'),
        api<Country[]>('/api/core/countries/'),
      ])
      setItems(airports)
      setCountries(countries)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load airports')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return items.filter((a) => {
      if (countryFilter && a.country !== countryFilter && a.country_code !== countryFilter) return false
      if (!q) return true
      return (
        a.iata.toLowerCase().includes(q) ||
        a.icao.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.city.toLowerCase().includes(q)
      )
    })
  }, [items, search, countryFilter])

  const remove = async (a: Airport) => {
    if (!confirm(`Delete ${a.iata} (${a.name})?`)) return
    try {
      await api(`/api/core/airports/${a.id}/`, { method: 'DELETE' })
      setItems((prev) => prev.filter((x) => x.id !== a.id))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Delete failed')
    }
  }

  const importCsv = async (file: File) => {
    const text = await file.text()
    const lines = text.split(/\r?\n/).filter(Boolean)
    const start = /iata|icao|name/i.test(lines[0] || '') ? 1 : 0
    const rows = lines.slice(start).map((l) => l.split(',').map((s) => s.trim()))
    let ok = 0, fail = 0
    for (const r of rows) {
      const [iata, icao = '', name = '', city = '', country = '', type = '', airlines = ''] = r
      if (!iata || !name) { fail++; continue }
      try {
        await api('/api/core/airports/', {
          method: 'POST',
          body: {
            iata: iata.toUpperCase(),
            icao: icao.toUpperCase(),
            name,
            city,
            country,
            airport_type: type.toLowerCase(),
            airlines: airlines ? airlines.split('|').map((s) => s.trim()).filter(Boolean) : [],
          },
        })
        ok++
      } catch {
        fail++
      }
    }
    alert(`Imported ${ok} airports (${fail} skipped).`)
    load()
  }

  return (
    <div className="min-h-full bg-[#f6f5f2]">
      <div className="px-8 pt-8 pb-4">
        <h1 className="text-[28px] font-semibold text-stone-900 leading-tight">Airports</h1>
        <p className="text-sm text-stone-500 mt-1">Manage airport reference data.</p>
      </div>

      <div className="px-8">
        {error && (
          <div className="mb-3 rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">{error}</div>
        )}

        <div className="flex items-center gap-3 mb-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search IATA, name, city..."
            className="rounded-md bg-white border border-stone-200 px-4 py-2 text-[14px] text-stone-900 w-96 focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none"
          />
          <select
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="rounded-md bg-white border border-stone-200 px-3 py-2 text-[14px] text-stone-900 w-72 focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none"
          >
            <option value="">All Countries</option>
            {countries.map((c) => (
              <option key={c.id} value={c.name}>{c.name}</option>
            ))}
          </select>
          <div className="ml-auto flex items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) importCsv(f)
                e.target.value = ''
              }}
            />
            <button
              onClick={() => fileRef.current?.click()}
              className="rounded-md bg-white border border-stone-200 hover:bg-stone-50 text-stone-800 text-[13px] px-4 py-2"
            >
              Import CSV
            </button>
            <button
              onClick={() => setAdding(true)}
              className="rounded-md bg-amber-600 hover:bg-amber-700 text-white text-[13px] font-semibold px-4 py-2"
            >
              + Add Airport
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr>
                {['IATA', 'AIRPORT NAME', 'ICAO', 'COUNTRY', 'CITY', 'TYPE', 'AIRLINES', ''].map((h, i) => (
                  <th
                    key={i}
                    className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-stone-500 border-b border-stone-100"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="px-4 py-12 text-center text-stone-400 text-sm">Loading airports...</td></tr>
              ) : visible.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-12 text-center text-stone-500 text-[14px]">No airports yet. Add one or import a CSV.</td></tr>
              ) : (
                visible.map((a) => (
                  <tr key={a.id} className="border-t border-stone-100 hover:bg-stone-50/60">
                    <td className="px-4 py-3 text-stone-900 font-mono font-semibold">{a.iata}</td>
                    <td className="px-4 py-3 text-stone-800">{a.name}</td>
                    <td className="px-4 py-3 text-stone-700 font-mono">{a.icao || '-'}</td>
                    <td className="px-4 py-3 text-stone-700">{a.country || '-'}</td>
                    <td className="px-4 py-3 text-stone-700">{a.city || '-'}</td>
                    <td className="px-4 py-3 text-stone-700">{a.type_label || '-'}</td>
                    <td className="px-4 py-3 text-stone-700 truncate max-w-[200px]">
                      {a.airlines.length === 0 ? '—' : a.airlines.join(',')}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setEditing(a)}
                          className="rounded-md border border-stone-200 px-3 py-1 text-[12px] text-stone-800 hover:bg-stone-50"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => remove(a)}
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
        <AirportFormModal
          countries={countries}
          initial={editing}
          onClose={() => { setAdding(false); setEditing(null) }}
          onSaved={() => { setAdding(false); setEditing(null); load() }}
        />
      )}
    </div>
  )
}

function AirportFormModal({
  countries,
  initial,
  onClose,
  onSaved,
}: {
  countries: Country[]
  initial: Airport | null
  onClose: () => void
  onSaved: () => void
}) {
  const editing = !!initial
  const [iata, setIata] = useState(initial?.iata || '')
  const [icao, setIcao] = useState(initial?.icao || '')
  const [name, setName] = useState(initial?.name || '')
  const [country, setCountry] = useState(initial?.country || '')
  const [city, setCity] = useState(initial?.city || '')
  const [airportType, setAirportType] = useState<'' | AirportType>(initial?.airport_type || '')
  const [closestMain, setClosestMain] = useState(initial?.closest_main_iata || '')
  const [airlines, setAirlines] = useState<string>((initial?.airlines || []).join(','))
  const [cities, setCities] = useState<City[]>([])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  // Load cities when country changes
  useEffect(() => {
    const c = countries.find((x) => x.name === country)
    if (!c) { setCities([]); return }
    api<City[]>('/api/core/cities/', { query: { country: c.id } })
      .then(setCities)
      .catch(() => setCities([]))
  }, [country, countries])

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setErr(null)
    try {
      const c = countries.find((x) => x.name === country)
      const body = {
        iata: iata.toUpperCase().trim(),
        icao: icao.toUpperCase().trim(),
        name: name.trim(),
        country: country.trim(),
        country_code: c?.code || '',
        city: city.trim(),
        airport_type: airportType || '',
        closest_main_iata: closestMain.toUpperCase().trim(),
        airlines: airlines.split(',').map((s) => s.trim()).filter(Boolean),
      }
      if (editing) {
        await api(`/api/core/airports/${initial.id}/`, { method: 'PUT', body })
      } else {
        await api('/api/core/airports/', { method: 'POST', body })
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
      <form onSubmit={save} className="bg-white rounded-xl shadow-xl w-[640px] p-6">
        <div className="text-[18px] font-semibold mb-5">{editing ? 'Edit Airport' : 'Add Airport'}</div>
        {err && <div className="mb-3 rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">{err}</div>}

        <div className="grid grid-cols-2 gap-4">
          <Field label="IATA Code">
            <input value={iata} onChange={(e) => setIata(e.target.value)} required maxLength={3} className={INPUT} />
          </Field>
          <Field label="ICAO Code">
            <input value={icao} onChange={(e) => setIcao(e.target.value)} maxLength={4} className={INPUT} />
          </Field>
        </div>

        <Field label="Airport Name">
          <input value={name} onChange={(e) => setName(e.target.value)} required className={INPUT} />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Country">
            <select value={country} onChange={(e) => { setCountry(e.target.value); setCity('') }} className={INPUT}>
              <option value="">— Select —</option>
              {countries.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="City">
            {cities.length > 0 ? (
              <select value={city} onChange={(e) => setCity(e.target.value)} className={INPUT}>
                <option value="">— Select —</option>
                {cities.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
              </select>
            ) : (
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={country ? 'No cities seeded — type one' : '— Select country first —'}
                disabled={!country}
                className={INPUT}
              />
            )}
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Airport Type">
            <select value={airportType} onChange={(e) => setAirportType(e.target.value as '' | AirportType)} className={INPUT}>
              <option value="">— Select —</option>
              {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </Field>
          <Field label="Closest Main Airport">
            <input value={closestMain} onChange={(e) => setClosestMain(e.target.value)} maxLength={3} placeholder="e.g. DXB" className={INPUT} />
          </Field>
        </div>

        <Field label="Operating Airlines">
          <input
            value={airlines}
            onChange={(e) => setAirlines(e.target.value)}
            placeholder="Emirates,Flydubai,IndiGo"
            className={INPUT}
          />
        </Field>

        <div className="border-t border-stone-100 mt-4 pt-4 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-[13px] text-stone-600 hover:text-stone-900">Cancel</button>
          <button disabled={busy} type="submit" className="px-4 py-2 rounded-md bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-[13px] font-semibold">
            {busy ? 'Saving...' : editing ? 'Save' : 'Create'}
          </button>
        </div>
      </form>
    </div>
  )
}

const INPUT =
  'mt-1 block w-full rounded-md bg-stone-50 border border-stone-200 px-3 py-2 text-[14px] text-stone-900 focus:bg-white focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none disabled:bg-stone-100 disabled:text-stone-400'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block mb-3 text-[12px] uppercase tracking-wide text-stone-500">
      {label}
      {children}
    </label>
  )
}
