import { useEffect, useState } from 'react'
import PageHeader from '../components/PageHeader'
import { api } from '../utils/api'

type Tab = 'flights' | 'hotels' | 'manual'

interface AIStatus {
  gemini: boolean
  serpapi: boolean
  frankfurter: boolean
}

export default function AIToolsPage() {
  const [tab, setTab] = useState<Tab>('flights')
  const [status, setStatus] = useState<AIStatus | null>(null)

  useEffect(() => {
    api<AIStatus>('/api/ai/status/').then(setStatus).catch(() => setStatus(null))
  }, [])

  return (
    <div>
      <PageHeader
        title="AI Tools"
        subtitle={
          status
            ? `SerpApi: ${status.serpapi ? 'ok' : 'off'} · Gemini: ${status.gemini ? 'ok' : 'off'} · Frankfurter: ${status.frankfurter ? 'ok' : 'off'}`
            : undefined
        }
      />
      <div className="p-6 space-y-4">
        <div className="flex gap-2 border-b border-slate-200">
          <TabBtn active={tab === 'flights'} onClick={() => setTab('flights')}>Flights</TabBtn>
          <TabBtn active={tab === 'hotels'} onClick={() => setTab('hotels')}>Hotels</TabBtn>
          <TabBtn active={tab === 'manual'} onClick={() => setTab('manual')}>Manual Quote</TabBtn>
        </div>

        {tab === 'flights' && <FlightsForm />}
        {tab === 'hotels' && <HotelsForm />}
        {tab === 'manual' && <ManualQuoteForm />}
      </div>
    </div>
  )
}

function TabBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 text-sm border-b-2 -mb-px ${
        active ? 'border-brand-600 text-brand-700 font-medium' : 'border-transparent text-slate-600 hover:text-stone-900'
      }`}
    >
      {children}
    </button>
  )
}

const inputCls = 'rounded border border-slate-300 px-2 py-1.5 text-sm w-full focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none'

function Label({ children }: { children: React.ReactNode }) {
  return <label className="text-xs uppercase tracking-wide text-slate-500">{children}</label>
}

// ---------------- Flights ----------------

function FlightsForm() {
  const [f, setF] = useState({
    origin: '', destination: '', departure_date: '', return_date: '',
    adults: 1, children: 0, cabin: 'economy', currency: 'USD',
  })
  const [result, setResult] = useState<unknown>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setResult(null)
    setLoading(true)
    try {
      const data = await api('/api/ai/search-flights/', { method: 'POST', body: f })
      setResult(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div><Label>Origin (IATA)</Label><input className={inputCls} value={f.origin} onChange={(e) => setF({ ...f, origin: e.target.value.toUpperCase() })} required /></div>
        <div><Label>Destination (IATA)</Label><input className={inputCls} value={f.destination} onChange={(e) => setF({ ...f, destination: e.target.value.toUpperCase() })} required /></div>
        <div><Label>Depart</Label><input type="date" className={inputCls} value={f.departure_date} onChange={(e) => setF({ ...f, departure_date: e.target.value })} required /></div>
        <div><Label>Return</Label><input type="date" className={inputCls} value={f.return_date} onChange={(e) => setF({ ...f, return_date: e.target.value })} /></div>
        <div><Label>Adults</Label><input type="number" min={1} className={inputCls} value={f.adults} onChange={(e) => setF({ ...f, adults: Number(e.target.value) })} /></div>
        <div><Label>Children</Label><input type="number" min={0} className={inputCls} value={f.children} onChange={(e) => setF({ ...f, children: Number(e.target.value) })} /></div>
        <div><Label>Cabin</Label>
          <select className={inputCls} value={f.cabin} onChange={(e) => setF({ ...f, cabin: e.target.value })}>
            <option value="economy">Economy</option>
            <option value="premium_economy">Premium Economy</option>
            <option value="business">Business</option>
            <option value="first">First</option>
          </select>
        </div>
        <div><Label>Currency</Label><input className={inputCls} value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value.toUpperCase() })} /></div>
      </div>
      <button type="submit" disabled={loading} className="rounded bg-brand-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50">
        {loading ? 'Searching…' : 'Search flights'}
      </button>
      {error && <ErrorBox msg={error} />}
      {result && <ResultBox data={result} />}
    </form>
  )
}

// ---------------- Hotels ----------------

function HotelsForm() {
  const [f, setF] = useState({
    query: '', check_in: '', check_out: '',
    adults: 2, children: 0, currency: 'USD',
  })
  const [result, setResult] = useState<unknown>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setResult(null)
    setLoading(true)
    try {
      const data = await api('/api/ai/search-hotels/', { method: 'POST', body: f })
      setResult(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="md:col-span-2"><Label>Query (city / hotel)</Label><input className={inputCls} value={f.query} onChange={(e) => setF({ ...f, query: e.target.value })} required /></div>
        <div><Label>Check-in</Label><input type="date" className={inputCls} value={f.check_in} onChange={(e) => setF({ ...f, check_in: e.target.value })} required /></div>
        <div><Label>Check-out</Label><input type="date" className={inputCls} value={f.check_out} onChange={(e) => setF({ ...f, check_out: e.target.value })} required /></div>
        <div><Label>Adults</Label><input type="number" min={1} className={inputCls} value={f.adults} onChange={(e) => setF({ ...f, adults: Number(e.target.value) })} /></div>
        <div><Label>Children</Label><input type="number" min={0} className={inputCls} value={f.children} onChange={(e) => setF({ ...f, children: Number(e.target.value) })} /></div>
        <div><Label>Currency</Label><input className={inputCls} value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value.toUpperCase() })} /></div>
      </div>
      <button type="submit" disabled={loading} className="rounded bg-brand-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50">
        {loading ? 'Searching…' : 'Search hotels'}
      </button>
      {error && <ErrorBox msg={error} />}
      {result && <ResultBox data={result} />}
    </form>
  )
}

// ---------------- Manual Quote ----------------

interface ManualQuote {
  id: number
  trip: number | null
  raw_input: string
  parsed_json: Record<string, unknown> | null
  status: string
  prompt_key: string
  prompt_version: number | null
  parse_error: string
  imported_service_ids: number[]
}

function ManualQuoteForm() {
  const [tripId, setTripId] = useState<string>('')
  const [raw, setRaw] = useState('')
  const [list, setList] = useState<ManualQuote[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  const load = () => {
    api<ManualQuote[]>('/api/manual-quotes/').then(setList).catch((e) => setError(e instanceof Error ? e.message : 'Failed'))
  }
  useEffect(load, [])

  const create = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy('create')
    try {
      await api('/api/manual-quotes/', {
        method: 'POST',
        body: { trip: tripId ? Number(tripId) : null, raw_input: raw },
      })
      setRaw('')
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Create failed')
    } finally {
      setBusy(null)
    }
  }

  const parse = async (id: number) => {
    setBusy(`parse-${id}`)
    setError(null)
    try {
      await api(`/api/manual-quotes/${id}/parse/`, { method: 'POST' })
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Parse failed')
    } finally {
      setBusy(null)
    }
  }

  const importToTrip = async (id: number) => {
    setBusy(`import-${id}`)
    setError(null)
    try {
      await api(`/api/manual-quotes/${id}/import/`, { method: 'POST' })
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed')
    } finally {
      setBusy(null)
    }
  }

  const del = async (id: number) => {
    if (!confirm('Delete this manual quote?')) return
    setBusy(`del-${id}`)
    try {
      await api(`/api/manual-quotes/${id}/`, { method: 'DELETE' })
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="space-y-5">
      <form onSubmit={create} className="rounded border border-slate-200 bg-white p-4 space-y-3">
        <div className="grid grid-cols-4 gap-3">
          <div>
            <Label>Trip ID (optional)</Label>
            <input className={inputCls} value={tripId} onChange={(e) => setTripId(e.target.value)} placeholder="e.g. 1" />
          </div>
          <div className="col-span-3">
            <Label>Raw quote text</Label>
            <textarea className={inputCls} rows={5} value={raw} onChange={(e) => setRaw(e.target.value)} required placeholder="Paste supplier email / quote here…" />
          </div>
        </div>
        <button type="submit" disabled={busy === 'create'} className="rounded bg-brand-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50">
          {busy === 'create' ? 'Creating…' : 'Create quote'}
        </button>
      </form>

      {error && <ErrorBox msg={error} />}

      <div className="bg-white rounded border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600 text-left">
            <tr>
              <th className="px-3 py-2 font-medium">ID</th>
              <th className="px-3 py-2 font-medium">Trip</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium">Prompt</th>
              <th className="px-3 py-2 font-medium">Imported</th>
              <th className="px-3 py-2 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 && (
              <tr><td colSpan={6} className="px-3 py-8 text-center text-slate-400">No manual quotes yet.</td></tr>
            )}
            {list.map((m) => (
              <tr key={m.id} className="border-t border-slate-100 align-top">
                <td className="px-3 py-2 font-mono text-xs">{m.id}</td>
                <td className="px-3 py-2">{m.trip ?? '-'}</td>
                <td className="px-3 py-2">
                  <span className="inline-flex rounded bg-slate-100 text-slate-700 px-2 py-0.5 text-xs">{m.status}</span>
                  {m.parse_error && <div className="text-xs text-red-600 mt-1">{m.parse_error}</div>}
                </td>
                <td className="px-3 py-2 text-slate-600 text-xs">{m.prompt_key || '-'}{m.prompt_version ? ` v${m.prompt_version}` : ''}</td>
                <td className="px-3 py-2 text-slate-600 text-xs">{m.imported_service_ids.length}</td>
                <td className="px-3 py-2 space-x-2">
                  <button onClick={() => parse(m.id)} disabled={busy === `parse-${m.id}`} className="text-xs rounded border border-slate-300 px-2 py-1 hover:bg-slate-50 disabled:opacity-50">
                    {busy === `parse-${m.id}` ? 'Parsing…' : 'Parse'}
                  </button>
                  {m.trip && (
                    <button onClick={() => importToTrip(m.id)} disabled={busy === `import-${m.id}` || m.status !== 'parsed'} className="text-xs rounded border border-slate-300 px-2 py-1 hover:bg-slate-50 disabled:opacity-50">
                      {busy === `import-${m.id}` ? 'Importing…' : 'Import'}
                    </button>
                  )}
                  <button onClick={() => del(m.id)} disabled={busy === `del-${m.id}`} className="text-xs rounded border border-red-200 text-red-600 px-2 py-1 hover:bg-red-50 disabled:opacity-50">
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function ErrorBox({ msg }: { msg: string }) {
  return (
    <div className="rounded bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">{msg}</div>
  )
}

function ResultBox({ data }: { data: unknown }) {
  return (
    <pre className="rounded bg-stone-900 text-slate-100 p-3 text-xs overflow-auto max-h-96">
      {JSON.stringify(data, null, 2)}
    </pre>
  )
}
