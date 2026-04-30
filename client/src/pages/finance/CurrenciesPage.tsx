import { useEffect, useMemo, useState } from 'react'
import { api } from '../../utils/api'

interface Currency {
  id: number
  code: string
  name: string
  symbol: string
  is_active: boolean
}

interface ExchangeRate {
  id: number
  from_currency: number
  to_currency: number
  from_code: string
  to_code: string
  rate: string
  effective_date: string
  source: string
}

// ISO 4217 first two letters → country name. Common subset; extend as needed.
const COUNTRY_BY_CCY: Record<string, string> = {
  AED: 'United Arab Emirates', ALL: 'Albania', AMD: 'Armenia', ANG: 'Curacao',
  ARS: 'Argentina', AUD: 'Australia', AWG: 'Aruba', AZN: 'Azerbaijan',
  BAM: 'Bosnia and Herzegovina', BBD: 'Barbados', BDT: 'Bangladesh',
  BGN: 'Bulgaria', BHD: 'Bahrain', BIF: 'Burundi', BMD: 'Bermuda',
  BND: 'Brunei', BOB: 'Bolivia', BRL: 'Brazil', BSD: 'Bahamas',
  BTN: 'Bhutan', BWP: 'Botswana', BYN: 'Belarus', BZD: 'Belize',
  CAD: 'Canada', CDF: 'DR Congo', CHF: 'Switzerland', CLP: 'Chile',
  CNY: 'China', COP: 'Colombia', CRC: 'Costa Rica', CUP: 'Cuba',
  CVE: 'Cape Verde', CZK: 'Czech Republic', DJF: 'Djibouti', DKK: 'Denmark',
  DOP: 'Dominican Republic', DZD: 'Algeria', EGP: 'Egypt', ETB: 'Ethiopia',
  EUR: 'European Union', FJD: 'Fiji', GBP: 'United Kingdom', GEL: 'Georgia',
  GHS: 'Ghana', GMD: 'Gambia', GNF: 'Guinea', GTQ: 'Guatemala',
  HKD: 'Hong Kong', HNL: 'Honduras', HRK: 'Croatia', HTG: 'Haiti',
  HUF: 'Hungary', IDR: 'Indonesia', ILS: 'Israel', INR: 'India',
  IQD: 'Iraq', IRR: 'Iran', ISK: 'Iceland', JMD: 'Jamaica',
  JOD: 'Jordan', JPY: 'Japan', KES: 'Kenya', KGS: 'Kyrgyzstan',
  KHR: 'Cambodia', KMF: 'Comoros', KRW: 'South Korea', KWD: 'Kuwait',
  KZT: 'Kazakhstan', LAK: 'Laos', LBP: 'Lebanon', LKR: 'Sri Lanka',
  LRD: 'Liberia', LSL: 'Lesotho', LYD: 'Libya', MAD: 'Morocco',
  MDL: 'Moldova', MGA: 'Madagascar', MKD: 'North Macedonia', MMK: 'Myanmar',
  MNT: 'Mongolia', MOP: 'Macau', MUR: 'Mauritius', MVR: 'Maldives',
  MWK: 'Malawi', MXN: 'Mexico', MYR: 'Malaysia', MZN: 'Mozambique',
  NAD: 'Namibia', NGN: 'Nigeria', NIO: 'Nicaragua', NOK: 'Norway',
  NPR: 'Nepal', NZD: 'New Zealand', OMR: 'Oman', PAB: 'Panama',
  PEN: 'Peru', PGK: 'Papua New Guinea', PHP: 'Philippines', PKR: 'Pakistan',
  PLN: 'Poland', PYG: 'Paraguay', QAR: 'Qatar', RON: 'Romania',
  RSD: 'Serbia', RUB: 'Russia', RWF: 'Rwanda', SAR: 'Saudi Arabia',
  SBD: 'Solomon Islands', SCR: 'Seychelles', SDG: 'Sudan', SEK: 'Sweden',
  SGD: 'Singapore', SLL: 'Sierra Leone', SOS: 'Somalia', SRD: 'Suriname',
  SYP: 'Syria', SZL: 'Eswatini', THB: 'Thailand', TJS: 'Tajikistan',
  TMT: 'Turkmenistan', TND: 'Tunisia', TOP: 'Tonga', TRY: 'Turkey',
  TTD: 'Trinidad and Tobago', TWD: 'Taiwan', TZS: 'Tanzania', UAH: 'Ukraine',
  UGX: 'Uganda', USD: 'United States', UYU: 'Uruguay', UZS: 'Uzbekistan',
  VES: 'Venezuela', VND: 'Vietnam', VUV: 'Vanuatu', WST: 'Samoa',
  XAF: 'Central Africa CFA', XCD: 'East Caribbean', XOF: 'West Africa CFA',
  XPF: 'CFP Franc', YER: 'Yemen', ZAR: 'South Africa', ZMW: 'Zambia',
}

export default function CurrenciesPage() {
  const [tab, setTab] = useState<'currencies' | 'rates'>('currencies')

  return (
    <div className="min-h-full bg-[#f6f5f2]">
      <div className="px-8 pt-8 pb-4">
        <h1 className="text-[28px] font-semibold text-stone-900 leading-tight">Currencies & Exchange Rates</h1>
        <p className="text-sm text-stone-500 mt-1">Manage currencies and daily exchange rates.</p>
      </div>

      <div className="px-8">
        <div className="inline-flex items-center bg-white border border-stone-200 rounded-md p-1 mb-5">
          <button
            onClick={() => setTab('currencies')}
            className={`px-4 py-2 text-[13px] rounded ${
              tab === 'currencies' ? 'border border-blue-300 text-stone-900' : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            Currencies
          </button>
          <button
            onClick={() => setTab('rates')}
            className={`px-4 py-2 text-[13px] rounded ${
              tab === 'rates' ? 'bg-stone-100 text-stone-900' : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            Exchange Rates
          </button>
        </div>

        {tab === 'currencies' ? <CurrenciesTab /> : <RatesTab />}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Currencies tab
// ---------------------------------------------------------------------------

function CurrenciesTab() {
  const [items, setItems] = useState<Currency[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  useEffect(() => {
    setLoading(true)
    api<Currency[]>('/api/core/currencies/')
      .then(setItems)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load currencies'))
      .finally(() => setLoading(false))
  }, [])

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return items
    return items.filter(
      (c) => c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q),
    )
  }, [items, search])

  const activeCount = items.filter((c) => c.is_active).length

  const toggle = async (c: Currency) => {
    const next = !c.is_active
    setItems((prev) => prev.map((x) => (x.id === c.id ? { ...x, is_active: next } : x)))
    try {
      await api(`/api/core/currencies/${c.id}/`, { method: 'PUT', body: { is_active: next } })
    } catch (e) {
      setItems((prev) => prev.map((x) => (x.id === c.id ? { ...x, is_active: c.is_active } : x)))
      setError(e instanceof Error ? e.message : 'Update failed')
    }
  }

  return (
    <>
      {error && (
        <div className="mb-3 rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">{error}</div>
      )}

      <div className="flex items-center gap-4 mb-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search currencies..."
          className="rounded-md bg-white border border-stone-200 px-3 py-2 text-[14px] text-stone-900 w-72 focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none"
        />
        <span className="text-[12.5px] text-stone-500">
          {activeCount} of {items.length} active
        </span>
      </div>

      <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-white">
              {['CODE', 'NAME', 'SYMBOL', 'COUNTRY', 'ACTIVE'].map((h) => (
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
                <td colSpan={5} className="px-4 py-12 text-center text-stone-400 text-sm">
                  Loading currencies...
                </td>
              </tr>
            ) : visible.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-stone-400 text-sm">
                  No currencies match this search.
                </td>
              </tr>
            ) : (
              visible.map((c) => (
                <tr key={c.id} className="border-t border-stone-100 hover:bg-stone-50/60">
                  <td className="px-4 py-3 font-semibold text-stone-900">{c.code}</td>
                  <td className="px-4 py-3 text-stone-800">{c.name}</td>
                  <td className="px-4 py-3 text-stone-700">{c.symbol || '-'}</td>
                  <td className="px-4 py-3 text-stone-700">{COUNTRY_BY_CCY[c.code] || '-'}</td>
                  <td className="px-4 py-3">
                    <ToggleSwitch on={c.is_active} onChange={() => toggle(c)} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  )
}

function ToggleSwitch({ on, onChange }: { on: boolean; onChange: () => void }) {
  return (
    <button
      type="button"
      onClick={onChange}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
        on ? 'bg-amber-400' : 'bg-stone-300'
      }`}
      aria-pressed={on}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
          on ? 'translate-x-5' : 'translate-x-0.5'
        }`}
      />
    </button>
  )
}

// ---------------------------------------------------------------------------
// Exchange Rates tab
// ---------------------------------------------------------------------------

function RatesTab() {
  const today = new Date().toISOString().slice(0, 10)

  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [date, setDate] = useState(today)
  const [source, setSource] = useState<string>('') // currency code or '' for all
  const [selling, setSelling] = useState<string>('') // currency code, defaults to first active
  const [rates, setRates] = useState<ExchangeRate[]>([])
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  useEffect(() => {
    api<Currency[]>('/api/core/currencies/')
      .then((data) => {
        const active = data.filter((c) => c.is_active)
        setCurrencies(active)
        if (!selling && active.length > 0) setSelling(active[0].code)
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load currencies'))
    // intentional: fetch currencies once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const loadRates = async () => {
    if (!selling) return
    setLoading(true)
    setError(null)
    try {
      const query: Record<string, string> = { to: selling }
      if (source) query.from = source
      const data = await api<ExchangeRate[]>('/api/core/rates/', { query })
      // Filter client-side by effective_date == date (backend lacks date filter)
      const filtered = data.filter((r) => r.effective_date === date)
      setRates(filtered)
      setPage(1)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load rates')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (selling) loadRates()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selling])

  const reset = () => {
    setDate(today)
    setSource('')
    if (currencies[0]) setSelling(currencies[0].code)
  }

  const fetchRates = async () => {
    if (!selling) return
    setFetching(true)
    setError(null)
    try {
      // If a source is picked, fetch that single pair; otherwise fetch every active
      // currency → selling.
      const sources = source
        ? [source]
        : currencies.filter((c) => c.code !== selling).map((c) => c.code)

      const pairs = sources.map((s) => [s, selling])
      await api('/api/ops/fx/refresh/', { method: 'POST', body: { pairs } })
      await loadRates()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Fetch failed')
    } finally {
      setFetching(false)
    }
  }

  const total = rates.length
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const pageRows = rates.slice((page - 1) * pageSize, page * pageSize)

  return (
    <>
      <div className="text-[12px] text-stone-500 mb-3">
        <span className="text-amber-700 font-semibold uppercase tracking-wide">Finance</span>{' '}
        <span className="text-stone-400">›</span>{' '}
        <span className="text-stone-700 uppercase tracking-wide">Exchange Rates</span>
      </div>

      {error && (
        <div className="mb-3 rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">{error}</div>
      )}

      <div className="flex flex-wrap items-end gap-4 mb-4">
        <div>
          <label className="text-[11px] uppercase tracking-wide text-stone-500">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1 block rounded-md bg-white border border-stone-200 px-3 py-2 text-[14px] text-stone-900 focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none"
          />
        </div>
        <div>
          <label className="text-[11px] uppercase tracking-wide text-stone-500">Source Currency</label>
          <select
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="mt-1 block w-64 rounded-md bg-white border border-stone-200 px-3 py-2 text-[14px] text-stone-900 focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none"
          >
            <option value="">All Sources</option>
            {currencies.map((c) => (
              <option key={c.id} value={c.code}>
                {c.code} - {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-[11px] uppercase tracking-wide text-stone-500">Selling Currency</label>
          <select
            value={selling}
            onChange={(e) => setSelling(e.target.value)}
            className="mt-1 block w-72 rounded-md bg-white border border-stone-200 px-3 py-2 text-[14px] text-stone-900 focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none"
          >
            {currencies.map((c) => (
              <option key={c.id} value={c.code}>
                {c.code} - {c.name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={reset}
          className="text-[13px] text-stone-500 hover:text-stone-800 px-2 py-2"
        >
          Reset
        </button>
        <button
          type="button"
          onClick={fetchRates}
          disabled={fetching || !selling}
          className="rounded-md bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-[13px] font-semibold px-4 py-2"
        >
          {fetching ? 'Fetching...' : 'Fetch Rates'}
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl border border-stone-200 py-16 text-center text-stone-400 text-sm">
          Loading rates...
        </div>
      ) : total === 0 ? (
        <div className="bg-white rounded-xl border border-stone-200 py-16 text-center">
          <div className="text-stone-300 text-3xl mb-2">$</div>
          <div className="text-stone-800 font-semibold">No exchange rates found</div>
          <div className="text-stone-500 text-[13px] mt-1">
            Click <span className="font-semibold">Fetch Rates</span> to load rates from the API for{' '}
            <span className="font-semibold">{selling || '—'}</span> on {date}.
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-white">
                {['DATE', 'SOURCE CURRENCY', 'SELLING CURRENCY', 'API RATE', 'MANUAL RATE'].map((h) => (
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
              {pageRows.map((r) => {
                const isManual = (r.source || '').toLowerCase() === 'manual'
                const sourceLabel = currencies.find((c) => c.code === r.from_code)
                const sellingLabel = currencies.find((c) => c.code === r.to_code)
                return (
                  <tr key={r.id} className="border-t border-stone-100 hover:bg-stone-50/60">
                    <td className="px-4 py-3 text-stone-700">{r.effective_date}</td>
                    <td className="px-4 py-3 text-stone-800">
                      {r.from_code}{sourceLabel ? ` - ${sourceLabel.name}` : ''}
                    </td>
                    <td className="px-4 py-3 text-stone-800">
                      {r.to_code}{sellingLabel ? ` - ${sellingLabel.name}` : ''}
                    </td>
                    <td className="px-4 py-3 text-stone-900 font-medium">{isManual ? '—' : r.rate}</td>
                    <td className="px-4 py-3 text-stone-900 font-medium">{isManual ? r.rate : '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          <div className="flex items-center justify-between px-4 py-3 border-t border-stone-100 text-[12.5px] text-stone-500">
            <div className="flex items-center gap-2">
              <span>Rows per page:</span>
              {[20, 50, 100].map((n) => (
                <button
                  key={n}
                  onClick={() => { setPageSize(n); setPage(1) }}
                  className={`px-2 py-0.5 rounded ${
                    pageSize === n ? 'bg-stone-900 text-white' : 'hover:bg-stone-100'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <span>
                {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}
              </span>
              <button onClick={() => setPage(1)} disabled={page === 1} className="px-1 disabled:opacity-30">««</button>
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="px-1 disabled:opacity-30">«</button>
              <button onClick={() => setPage((p) => Math.min(pageCount, p + 1))} disabled={page === pageCount} className="px-1 disabled:opacity-30">»</button>
              <button onClick={() => setPage(pageCount)} disabled={page === pageCount} className="px-1 disabled:opacity-30">»»</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
