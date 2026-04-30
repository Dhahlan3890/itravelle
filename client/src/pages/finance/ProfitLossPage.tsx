import { useEffect, useState } from 'react'
import { api } from '../../utils/api'

interface Currency {
  id: number
  code: string
  name: string
  is_active: boolean
}

interface PLPayload {
  revenue: string
  expense: string
  net_profit: string
  rows: Array<{
    account_code: string
    account_name: string
    debit: string | number
    credit: string | number
  }>
}

const TAX_ACCOUNT_PREFIX = '23' // 23xx = tax payable in the SOA convention

export default function ProfitLossPage() {
  const today = new Date().toISOString().slice(0, 10)
  const [from, setFrom] = useState(today)
  const [to, setTo] = useState(today)
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [target, setTarget] = useState('EGP')
  const [data, setData] = useState<PLPayload | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api<Currency[]>('/api/core/currencies/')
      .then((d) => setCurrencies(d.filter((c) => c.is_active)))
      .catch(() => { /* dropdown still usable with default */ })
  }, [])

  const run = async () => {
    setLoading(true)
    setError(null)
    try {
      const payload = await api<PLPayload>('/api/finance/reports/profit-loss/', {
        query: { from, to },
      })
      setData(payload)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load report')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const fmt = (n: number) => `${n.toFixed(2)} ${target}`

  const revenue = data ? Number(data.revenue) : 0
  // Backend's `expense` aggregates 5xxx + 6xxx (cost of sales + opex). We
  // surface it as cost-of-sales because the model has no separate opex split
  // yet; gross == net here. When opex breakdown is added, split this view.
  const cost = data ? Number(data.expense) : 0
  const gross = revenue - cost
  const net = data ? Number(data.net_profit) : 0
  const tax = data
    ? data.rows
        .filter((r) => r.account_code.startsWith(TAX_ACCOUNT_PREFIX))
        .reduce((s, r) => s + (Number(r.credit) - Number(r.debit)), 0)
    : 0

  return (
    <div className="min-h-full bg-[#f6f5f2]">
      <div className="px-8 pt-8 pb-4">
        <h1 className="text-[28px] font-semibold text-stone-900 leading-tight">Finance</h1>
        <p className="text-sm text-stone-500 mt-1">Profit &amp; Loss summary over a date range.</p>
      </div>

      <div className="px-8">
        {error && (
          <div className="mb-3 rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">{error}</div>
        )}

        <div className="flex flex-wrap items-end gap-4 mb-5">
          <div>
            <label className="text-[11px] uppercase tracking-wide text-stone-500">From</label>
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="mt-1 block rounded-md bg-white border border-stone-200 px-3 py-2 text-[14px] text-stone-900 focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none"
            />
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-wide text-stone-500">To</label>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="mt-1 block rounded-md bg-white border border-stone-200 px-3 py-2 text-[14px] text-stone-900 focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none"
            />
          </div>
          <button
            onClick={run}
            disabled={loading}
            className="rounded-md bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-[13px] font-semibold px-4 py-2"
          >
            {loading ? 'Running...' : 'Run'}
          </button>

          <div className="ml-auto flex items-end gap-3">
            <div>
              <label className="text-[11px] uppercase tracking-wide text-stone-500">Consolidate to</label>
              <select
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="mt-1 block w-32 rounded-md bg-white border border-stone-200 px-3 py-2 text-[14px] text-stone-900 focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none"
              >
                <optgroup label="— Multi-currency stacks —">
                  {currencies.map((c) => (
                    <option key={c.id} value={c.code}>{c.code}</option>
                  ))}
                  {currencies.length === 0 && <option value="EGP">EGP</option>}
                </optgroup>
              </select>
            </div>
            <button
              type="button"
              onClick={run}
              className="rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-[13px] font-semibold px-4 py-2"
            >
              Consolidate
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-stone-200 max-w-3xl px-6 py-5">
          <div className="text-[11px] uppercase tracking-[0.12em] text-amber-700 font-semibold mb-3">
            Consolidated · {target}
          </div>

          <Row label="Revenue" value={fmt(revenue)} />
          <Row label="Cost of sales" value={`(${fmt(cost)})`} />
          <Divider />
          <Row label="Gross profit" value={fmt(gross)} bold />
          <Divider />
          <Row label="Net profit" value={fmt(net)} bold valueClass="text-emerald-700" />
          <Row label="Tax collected" value={fmt(tax)} muted />
        </div>
      </div>
    </div>
  )
}

function Row({
  label,
  value,
  bold,
  muted,
  valueClass,
}: {
  label: string
  value: string
  bold?: boolean
  muted?: boolean
  valueClass?: string
}) {
  return (
    <div className={`flex items-center justify-between py-2 text-[14px] ${muted ? 'text-stone-500' : 'text-stone-800'}`}>
      <span className={bold ? 'font-semibold text-stone-900' : ''}>{label}</span>
      <span className={`font-mono ${bold ? 'font-semibold' : ''} ${valueClass || ''}`}>{value}</span>
    </div>
  )
}

function Divider() {
  return <div className="border-t border-stone-100 my-1" />
}
