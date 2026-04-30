import { useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../../utils/api'

interface Country {
  id: number
  code: string
  name: string
  region: string
  currency_code: string
  city_count: number
  airport_count: number
}

interface City {
  id: number
  country: number
  country_name: string
  country_code: string
  name: string
  primary_airport_iata: string
  airport_count: number
}

export default function CountriesCitiesPage() {
  const [tab, setTab] = useState<'countries' | 'cities'>('countries')

  return (
    <div className="min-h-full bg-[#f6f5f2]">
      <div className="px-8 pt-8 pb-4">
        <h1 className="text-[28px] font-semibold text-stone-900 leading-tight">Countries & Cities</h1>
        <p className="text-sm text-stone-500 mt-1">Manage location reference data.</p>
      </div>

      <div className="px-8">
        <div className="inline-flex items-center bg-white border border-stone-200 rounded-md p-1 mb-5">
          <button
            onClick={() => setTab('countries')}
            className={`px-4 py-2 text-[13px] rounded ${
              tab === 'countries' ? 'border border-blue-300 text-stone-900' : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            Countries
          </button>
          <button
            onClick={() => setTab('cities')}
            className={`px-4 py-2 text-[13px] rounded ${
              tab === 'cities' ? 'bg-stone-100 text-stone-900' : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            Cities
          </button>
        </div>

        {tab === 'countries' ? <CountriesTab /> : <CitiesTab />}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Countries
// ---------------------------------------------------------------------------

const EMPTY_COUNTRY: Omit<Country, 'id' | 'city_count' | 'airport_count'> = {
  code: '', name: '', region: '', currency_code: '',
}

function CountriesTab() {
  const [items, setItems] = useState<Country[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<Country | null>(null)
  const [adding, setAdding] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const load = async () => {
    setLoading(true)
    try {
      const data = await api<Country[]>('/api/core/countries/')
      setItems(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load countries')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return items
    return items.filter((c) =>
      c.name.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q) ||
      c.region.toLowerCase().includes(q),
    )
  }, [items, search])

  const remove = async (c: Country) => {
    if (!confirm(`Delete ${c.name}?`)) return
    try {
      await api(`/api/core/countries/${c.id}/`, { method: 'DELETE' })
      setItems((prev) => prev.filter((x) => x.id !== c.id))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Delete failed')
    }
  }

  const importCsv = async (file: File) => {
    const text = await file.text()
    const lines = text.split(/\r?\n/).filter(Boolean)
    // Skip header if first row contains "code" or "name"
    const start = /code|name/i.test(lines[0] || '') ? 1 : 0
    const rows = lines.slice(start).map((l) => l.split(',').map((s) => s.trim()))
    let ok = 0, fail = 0
    for (const r of rows) {
      const [code, name, region = '', currency_code = ''] = r
      if (!code || !name) { fail++; continue }
      try {
        await api('/api/core/countries/', {
          method: 'POST',
          body: { code: code.toUpperCase(), name, region, currency_code: currency_code.toUpperCase() },
        })
        ok++
      } catch {
        fail++
      }
    }
    alert(`Imported ${ok} countries (${fail} skipped).`)
    load()
  }

  return (
    <>
      {error && (
        <div className="mb-3 rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">{error}</div>
      )}

      <div className="flex items-center gap-3 mb-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search countries..."
          className="rounded-md bg-white border border-stone-200 px-4 py-2 text-[14px] text-stone-900 w-96 focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none"
        />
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
            + Add Country
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr>
              {['COUNTRY', 'REGION', 'CURRENCY', 'CITIES', 'AIRPORTS', ''].map((h, i) => (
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
              <tr><td colSpan={6} className="px-4 py-12 text-center text-stone-400 text-sm">Loading countries...</td></tr>
            ) : visible.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-12 text-center text-stone-500 text-[14px]">No countries match this search.</td></tr>
            ) : (
              visible.map((c) => (
                <tr key={c.id} className="border-t border-stone-100 hover:bg-stone-50/60">
                  <td className="px-4 py-3 text-stone-900 font-medium">{c.name}</td>
                  <td className="px-4 py-3 text-stone-700">{c.region || '-'}</td>
                  <td className="px-4 py-3 text-stone-700 font-semibold">{c.currency_code || '-'}</td>
                  <td className="px-4 py-3 text-stone-700">{c.city_count}</td>
                  <td className="px-4 py-3 text-stone-700">{c.airport_count}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setEditing(c)}
                        className="rounded-md border border-stone-200 px-3 py-1 text-[12px] text-stone-800 hover:bg-stone-50"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => remove(c)}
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

      {(adding || editing) && (
        <CountryFormModal
          initial={editing || EMPTY_COUNTRY}
          onClose={() => { setAdding(false); setEditing(null) }}
          onSaved={() => { setAdding(false); setEditing(null); load() }}
        />
      )}
    </>
  )
}

function CountryFormModal({
  initial,
  onClose,
  onSaved,
}: {
  initial: Country | Omit<Country, 'id' | 'city_count' | 'airport_count'>
  onClose: () => void
  onSaved: () => void
}) {
  const editing = 'id' in initial
  const [code, setCode] = useState(initial.code)
  const [name, setName] = useState(initial.name)
  const [region, setRegion] = useState(initial.region)
  const [currency, setCurrency] = useState(initial.currency_code)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setErr(null)
    try {
      const body = {
        code: code.toUpperCase().trim(),
        name: name.trim(),
        region: region.trim(),
        currency_code: currency.toUpperCase().trim(),
      }
      if (editing) {
        await api(`/api/core/countries/${(initial as Country).id}/`, { method: 'PUT', body })
      } else {
        await api('/api/core/countries/', { method: 'POST', body })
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
      <form onSubmit={save} className="bg-white rounded-xl shadow-xl w-[440px] p-6">
        <div className="text-[18px] font-semibold mb-4">{editing ? 'Edit Country' : 'Add Country'}</div>
        {err && <div className="mb-3 rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">{err}</div>}
        <Field label="ISO Code (2 letters)">
          <input value={code} onChange={(e) => setCode(e.target.value)} required maxLength={2} className={INPUT} />
        </Field>
        <Field label="Name">
          <input value={name} onChange={(e) => setName(e.target.value)} required className={INPUT} />
        </Field>
        <Field label="Region">
          <input value={region} onChange={(e) => setRegion(e.target.value)} className={INPUT} />
        </Field>
        <Field label="Currency code (ISO 4217)">
          <input value={currency} onChange={(e) => setCurrency(e.target.value)} maxLength={3} className={INPUT} />
        </Field>
        <div className="flex justify-end gap-2 mt-5">
          <button type="button" onClick={onClose} className="px-4 py-2 text-[13px] text-stone-600 hover:text-stone-900">Cancel</button>
          <button disabled={busy} type="submit" className="px-4 py-2 rounded-md bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-[13px] font-semibold">
            {busy ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Cities
// ---------------------------------------------------------------------------

function CitiesTab() {
  const [items, setItems] = useState<City[]>([])
  const [countries, setCountries] = useState<Country[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [countryFilter, setCountryFilter] = useState('')
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<City | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const load = async () => {
    setLoading(true)
    try {
      const [cities, countries] = await Promise.all([
        api<City[]>('/api/core/cities/'),
        api<Country[]>('/api/core/countries/'),
      ])
      setItems(cities)
      setCountries(countries)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load cities')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return items.filter((c) => {
      if (countryFilter && String(c.country) !== countryFilter) return false
      if (q && !c.name.toLowerCase().includes(q) && !c.country_name.toLowerCase().includes(q)) return false
      return true
    })
  }, [items, search, countryFilter])

  const remove = async (c: City) => {
    if (!confirm(`Delete ${c.name}?`)) return
    try {
      await api(`/api/core/cities/${c.id}/`, { method: 'DELETE' })
      setItems((prev) => prev.filter((x) => x.id !== c.id))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Delete failed')
    }
  }

  const importCsv = async (file: File) => {
    const text = await file.text()
    const lines = text.split(/\r?\n/).filter(Boolean)
    const start = /city|name|country/i.test(lines[0] || '') ? 1 : 0
    const rows = lines.slice(start).map((l) => l.split(',').map((s) => s.trim()))
    const byCode = new Map(countries.map((c) => [c.code.toUpperCase(), c]))
    let ok = 0, fail = 0
    for (const r of rows) {
      const [name, countryCode, iata = ''] = r
      const country = byCode.get((countryCode || '').toUpperCase())
      if (!name || !country) { fail++; continue }
      try {
        await api('/api/core/cities/', {
          method: 'POST',
          body: { name, country: country.id, primary_airport_iata: iata.toUpperCase() },
        })
        ok++
      } catch {
        fail++
      }
    }
    alert(`Imported ${ok} cities (${fail} skipped).`)
    load()
  }

  return (
    <>
      {error && (
        <div className="mb-3 rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">{error}</div>
      )}

      <div className="flex items-center gap-3 mb-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search cities..."
          className="rounded-md bg-white border border-stone-200 px-4 py-2 text-[14px] text-stone-900 w-72 focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none"
        />
        <select
          value={countryFilter}
          onChange={(e) => setCountryFilter(e.target.value)}
          className="rounded-md bg-white border border-stone-200 px-3 py-2 text-[14px] text-stone-900 w-72 focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none"
        >
          <option value="">All Countries</option>
          {countries.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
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
            + Add City
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr>
              {['CITY', 'COUNTRY', 'AIRPORT IATA', 'AIRPORTS', ''].map((h, i) => (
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
              <tr><td colSpan={5} className="px-4 py-12 text-center text-stone-400 text-sm">Loading cities...</td></tr>
            ) : visible.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-12 text-center text-stone-500 text-[14px]">No cities yet. Add one to get started.</td></tr>
            ) : (
              visible.map((c) => (
                <tr key={c.id} className="border-t border-stone-100 hover:bg-stone-50/60">
                  <td className="px-4 py-3 text-stone-900 font-medium">{c.name}</td>
                  <td className="px-4 py-3 text-stone-700">{c.country_name}</td>
                  <td className="px-4 py-3 text-stone-700 font-mono">{c.primary_airport_iata || '-'}</td>
                  <td className="px-4 py-3 text-stone-700">{c.airport_count}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setEditing(c)}
                        className="rounded-md border border-stone-200 px-3 py-1 text-[12px] text-stone-800 hover:bg-stone-50"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => remove(c)}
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

      {(adding || editing) && (
        <CityFormModal
          countries={countries}
          initial={editing}
          onClose={() => { setAdding(false); setEditing(null) }}
          onSaved={() => { setAdding(false); setEditing(null); load() }}
        />
      )}
    </>
  )
}

function CityFormModal({
  countries,
  initial,
  onClose,
  onSaved,
}: {
  countries: Country[]
  initial: City | null
  onClose: () => void
  onSaved: () => void
}) {
  const editing = !!initial
  const [name, setName] = useState(initial?.name || '')
  const [country, setCountry] = useState<number | ''>(initial?.country || '')
  const [iata, setIata] = useState(initial?.primary_airport_iata || '')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (country === '') return
    setBusy(true); setErr(null)
    try {
      const body = {
        name: name.trim(),
        country,
        primary_airport_iata: iata.toUpperCase().trim(),
      }
      if (editing) {
        await api(`/api/core/cities/${initial.id}/`, { method: 'PUT', body })
      } else {
        await api('/api/core/cities/', { method: 'POST', body })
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
      <form onSubmit={save} className="bg-white rounded-xl shadow-xl w-[440px] p-6">
        <div className="text-[18px] font-semibold mb-4">{editing ? 'Edit City' : 'Add City'}</div>
        {err && <div className="mb-3 rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">{err}</div>}
        <Field label="City name">
          <input value={name} onChange={(e) => setName(e.target.value)} required className={INPUT} />
        </Field>
        <Field label="Country">
          <select value={country} onChange={(e) => setCountry(Number(e.target.value))} required className={INPUT}>
            <option value="">Select a country...</option>
            {countries.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Primary airport IATA (optional)">
          <input value={iata} onChange={(e) => setIata(e.target.value)} maxLength={3} className={INPUT} />
        </Field>
        <div className="flex justify-end gap-2 mt-5">
          <button type="button" onClick={onClose} className="px-4 py-2 text-[13px] text-stone-600 hover:text-stone-900">Cancel</button>
          <button disabled={busy} type="submit" className="px-4 py-2 rounded-md bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-[13px] font-semibold">
            {busy ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Shared
// ---------------------------------------------------------------------------

const INPUT =
  'mt-1 block w-full rounded-md bg-white border border-stone-200 px-3 py-2 text-[14px] text-stone-900 focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block mb-3 text-[12px] uppercase tracking-wide text-stone-500">
      {label}
      {children}
    </label>
  )
}
