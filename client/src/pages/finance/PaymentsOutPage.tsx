import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { api } from '../../utils/api'

type CurrencyOpt = { id: number; code: string; name: string }

type Method = 'bank' | 'cash' | 'card' | 'cheque' | 'online' | 'other'
type Status = 'pending' | 'cleared' | 'bounced' | 'void'

interface Payment {
  id: number
  direction: 'in' | 'out'
  amount: string
  method: Method
  status: Status
  status_label: string
  reference: string
  received_at: string
  currency: number | null
  currency_code: string | null
  supplier_name: string
  notes: string
}

const METHODS: Array<{ value: Method; label: string }> = [
  { value: 'bank',   label: 'Bank transfer' },
  { value: 'cash',   label: 'Cash' },
  { value: 'card',   label: 'Card' },
  { value: 'cheque', label: 'Cheque' },
  { value: 'online', label: 'Online' },
  { value: 'other',  label: 'Other' },
]

const STATUS_BADGE: Record<Status, string> = {
  pending: 'bg-amber-100 text-amber-800',
  cleared: 'bg-emerald-100 text-emerald-800',
  bounced: 'bg-red-100 text-red-800',
  void:    'bg-stone-200 text-stone-500',
}

type Draft = {
  amount: string
  currency_id: number | null
  method: Method
  supplier_name: string
  reference: string
}

const EMPTY: Draft = { amount: '', currency_id: null, method: 'bank', supplier_name: '', reference: '' }

export default function PaymentsOutPage() {
  const [items, setItems] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const [currencies, setCurrencies] = useState<CurrencyOpt[]>([])
  const [busy, setBusy] = useState(false)
  const [formErr, setFormErr] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await api<Payment[]>('/api/finance/payments/', { query: { direction: 'out' } })
      setItems(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load payments')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  useEffect(() => {
    api<CurrencyOpt[]>('/api/core/currencies/')
      .then((list) => {
        setCurrencies(list)
        const usd = list.find((c) => c.code === 'USD')
        setDraft((d) => ({ ...d, currency_id: usd?.id ?? list[0]?.id ?? null }))
      })
      .catch(() => setCurrencies([]))
  }, [])

  const openForm = () => {
    setDraft((d) => ({ ...EMPTY, currency_id: d.currency_id }))
    setFormErr(null)
    setFormOpen(true)
  }
  const closeForm = () => {
    setFormOpen(false)
    setFormErr(null)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const amt = Number(draft.amount)
    if (!Number.isFinite(amt) || amt <= 0) {
      setFormErr('Enter a positive amount.')
      return
    }
    setBusy(true)
    setFormErr(null)
    try {
      await api<Payment>('/api/finance/payments/', {
        method: 'POST',
        body: {
          direction: 'out',
          amount: amt.toFixed(2),
          currency: draft.currency_id,
          method: draft.method,
          supplier_name: draft.supplier_name,
          reference: draft.reference,
        },
      })
      closeForm()
      await load()
    } catch (e) {
      setFormErr(e instanceof Error ? e.message : 'Record failed')
    } finally {
      setBusy(false)
    }
  }

  const fmtAmount = (n: string, code: string | null) =>
    `${Number(n || 0).toFixed(2)} ${code || ''}`.trim()

  const totalPaid = useMemo(
    () => items.reduce((sum, p) => sum + Number(p.amount || 0), 0),
    [items],
  )

  const inputCls = 'mt-1 w-full rounded-md bg-stone-50 border border-stone-200 px-3 py-2.5 text-[14px] text-stone-900 placeholder:text-stone-400 focus:bg-white focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none'

  return (
    <div className="min-h-full bg-[#f6f5f2]">
      <div className="px-8 pt-8 pb-4">
        <h1 className="text-[28px] font-semibold text-stone-900 leading-tight">Finance</h1>
        <p className="text-sm text-stone-500 mt-1">
          Payments to suppliers (Accounts Payable). Record outgoing cash.
        </p>
      </div>

      <div className="px-8">
        <div className="flex items-center justify-end mb-4">
          <button
            onClick={openForm}
            className="rounded-md bg-gradient-to-b from-brand-500 to-brand-600 hover:from-brand-400 hover:to-brand-600 text-white text-sm font-medium px-4 py-2 shadow-sm"
          >
            + Record payment
          </button>
        </div>

        {error && (
          <div className="mb-3 rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">{error}</div>
        )}

        {formOpen && (
          <form onSubmit={submit} className="bg-white rounded-xl border border-stone-200 shadow-sm p-6 mb-4">
            <h2 className="text-[15px] font-semibold text-stone-900 mb-4">Payment to supplier</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="text-[12.5px] text-stone-600">Amount</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={draft.amount}
                  onChange={(e) => setDraft((d) => ({ ...d, amount: e.target.value }))}
                  className={inputCls}
                  autoFocus
                />
              </div>
              <div>
                <label className="text-[12.5px] text-stone-600">Currency</label>
                <select
                  value={draft.currency_id ?? ''}
                  onChange={(e) => setDraft((d) => ({ ...d, currency_id: e.target.value ? Number(e.target.value) : null }))}
                  className={inputCls}
                >
                  {currencies.map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[12.5px] text-stone-600">Method</label>
                <select
                  value={draft.method}
                  onChange={(e) => setDraft((d) => ({ ...d, method: e.target.value as Method }))}
                  className={inputCls}
                >
                  {METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="text-[12.5px] text-stone-600">Supplier</label>
                <input
                  value={draft.supplier_name}
                  onChange={(e) => setDraft((d) => ({ ...d, supplier_name: e.target.value }))}
                  placeholder="Supplier name on the payment"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="text-[12.5px] text-stone-600">Reference</label>
                <input
                  value={draft.reference}
                  onChange={(e) => setDraft((d) => ({ ...d, reference: e.target.value }))}
                  placeholder="Bank txn ref / cheque no"
                  className={inputCls}
                />
              </div>
            </div>
            {formErr && (
              <div className="mb-3 rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-[13px]">{formErr}</div>
            )}
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={busy}
                className="rounded-md bg-gradient-to-b from-brand-500 to-brand-600 hover:from-brand-400 hover:to-brand-600 text-white text-sm font-medium px-4 py-2 shadow-sm disabled:opacity-50"
              >
                {busy ? 'Recording...' : 'Record'}
              </button>
              <button
                type="button"
                onClick={closeForm}
                disabled={busy}
                className="rounded-md bg-white border border-stone-200 text-sm text-stone-700 px-4 py-2 hover:bg-stone-50 disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="bg-white rounded-xl border border-stone-200 py-16 text-center text-stone-400 text-sm">Loading payments...</div>
        ) : items.length === 0 ? (
          <div className="bg-white rounded-xl border border-stone-200 py-16 text-center">
            <div className="text-stone-700 text-[14px]">No payments recorded.</div>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-white">
                  {['PAID', 'SUPPLIER', 'AMOUNT', 'METHOD', 'REFERENCE', 'STATUS'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-stone-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((p) => (
                  <tr key={p.id} className="border-t border-stone-100 hover:bg-stone-50/60 transition">
                    <td className="px-4 py-3 text-stone-700">{p.received_at}</td>
                    <td className="px-4 py-3 text-stone-900">{p.supplier_name || '-'}</td>
                    <td className="px-4 py-3 font-medium text-stone-900">{fmtAmount(p.amount, p.currency_code)}</td>
                    <td className="px-4 py-3 text-stone-700 capitalize">{p.method.replace('_', ' ')}</td>
                    <td className="px-4 py-3 text-stone-500">{p.reference || '-'}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold tracking-wide uppercase ${STATUS_BADGE[p.status]}`}>
                        {p.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-stone-50/60 border-t border-stone-200">
                <tr>
                  <td className="px-4 py-3 text-[12.5px] text-stone-500 uppercase tracking-wide">Total paid</td>
                  <td className="px-4 py-3 font-semibold text-stone-900" colSpan={5}>
                    {totalPaid.toFixed(2)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
