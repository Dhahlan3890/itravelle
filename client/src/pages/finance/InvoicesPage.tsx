import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { api } from '../../utils/api'
import type { Client } from '../../lib/types'

type CurrencyOpt = { id: number; code: string; name: string }

type InvoiceType = 'proforma' | 'tax' | 'credit'
type InvoiceStatus = 'draft' | 'sent' | 'partial' | 'paid' | 'void'

interface Invoice {
  id: number
  number: string
  invoice_type: InvoiceType
  type_label: string
  status: InvoiceStatus
  status_label: string
  issue_date: string
  due_date: string | null
  client: number | null
  client_name: string
  currency: number | null
  currency_code: string | null
  subtotal: string
  tax_total: string
  total: string
  amount_paid: string
  balance_due: string
  notes: string
}

const TYPES: Array<{ value: InvoiceType; label: string }> = [
  { value: 'proforma', label: 'Proforma' },
  { value: 'tax',      label: 'Tax Invoice' },
  { value: 'credit',   label: 'Credit Note' },
]

const STATUSES: Array<{ value: InvoiceStatus; label: string }> = [
  { value: 'draft',   label: 'Draft' },
  { value: 'sent',    label: 'Sent' },
  { value: 'partial', label: 'Partially Paid' },
  { value: 'paid',    label: 'Paid' },
  { value: 'void',    label: 'Void' },
]

const STATUS_BADGE: Record<InvoiceStatus, string> = {
  draft:   'bg-stone-200 text-stone-700',
  sent:    'bg-blue-100 text-blue-800',
  partial: 'bg-amber-100 text-amber-800',
  paid:    'bg-emerald-100 text-emerald-800',
  void:    'bg-stone-200 text-stone-500',
}

type Draft = {
  invoice_type: InvoiceType
  bill_to: string
  currency_id: number | null
}

const EMPTY_DRAFT: Draft = { invoice_type: 'proforma', bill_to: '', currency_id: null }

export default function InvoicesPage() {
  const [items, setItems] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [typeFilter, setTypeFilter] = useState<'all' | InvoiceType>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | InvoiceStatus>('all')
  const [formOpen, setFormOpen] = useState(false)
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT)
  const [currencies, setCurrencies] = useState<CurrencyOpt[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [busy, setBusy] = useState(false)
  const [formErr, setFormErr] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await api<Invoice[]>('/api/finance/invoices/')
      setItems(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load invoices')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  // Hydrate currencies + clients once — used by the inline form.
  useEffect(() => {
    api<CurrencyOpt[]>('/api/core/currencies/')
      .then((list) => {
        setCurrencies(list)
        const usd = list.find((c) => c.code === 'USD')
        setDraft((d) => ({ ...d, currency_id: usd?.id ?? list[0]?.id ?? null }))
      })
      .catch(() => setCurrencies([]))
    api<Client[]>('/api/crm/clients/').then(setClients).catch(() => setClients([]))
  }, [])

  const filtered = useMemo(() => {
    return items.filter((i) => {
      if (typeFilter !== 'all' && i.invoice_type !== typeFilter) return false
      if (statusFilter !== 'all' && i.status !== statusFilter) return false
      return true
    })
  }, [items, typeFilter, statusFilter])

  const openForm = () => {
    setDraft((d) => ({ ...d, invoice_type: 'proforma', bill_to: '' }))
    setFormErr(null)
    setFormOpen(true)
  }
  const closeForm = () => {
    setFormOpen(false)
    setFormErr(null)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setFormErr(null)
    try {
      // Best-effort: resolve "Bill to" text to an existing Client (case-insensitive name match).
      // If no match, invoice is created client-less (BILL TO shows "-").
      const q = draft.bill_to.trim().toLowerCase()
      const matched = q ? clients.find((c) => c.name.trim().toLowerCase() === q) : null
      await api<Invoice>('/api/finance/invoices/', {
        method: 'POST',
        body: {
          invoice_type: draft.invoice_type,
          currency: draft.currency_id,
          client: matched?.id ?? null,
        },
      })
      closeForm()
      await load()
    } catch (e) {
      setFormErr(e instanceof Error ? e.message : 'Create failed')
    } finally {
      setBusy(false)
    }
  }

  const fmtAmount = (n: string, code: string | null) =>
    `${Number(n || 0).toFixed(2)} ${code || ''}`.trim()

  return (
    <div className="min-h-full bg-[#f6f5f2]">
      {/* Page header */}
      <div className="px-8 pt-8 pb-4">
        <h1 className="text-[28px] font-semibold text-stone-900 leading-tight">Finance</h1>
        <p className="text-sm text-stone-500 mt-1">
          Proforma invoices, Tax invoices and Credit notes - issued, sent and paid.
        </p>
      </div>

      {/* Filter + action row */}
      <div className="px-8">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | InvoiceType)}
              className="rounded-md bg-white border border-stone-300 text-[13px] text-stone-800 px-3 py-2 pr-8 shadow-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none"
            >
              <option value="all">All types</option>
              {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | InvoiceStatus)}
              className="rounded-md bg-white border border-stone-300 text-[13px] text-stone-800 px-3 py-2 pr-8 shadow-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none"
            >
              <option value="all">All statuses</option>
              {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          <button
            onClick={openForm}
            className="rounded-md bg-gradient-to-b from-brand-500 to-brand-600 hover:from-brand-400 hover:to-brand-600 text-white text-sm font-medium px-4 py-2 shadow-sm"
          >
            + New invoice
          </button>
        </div>

        {error && (
          <div className="mb-3 rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">{error}</div>
        )}

        {/* Inline new-invoice form */}
        {formOpen && (
          <form
            onSubmit={submit}
            className="bg-white rounded-xl border border-stone-200 shadow-sm p-6 mb-4"
          >
            <h2 className="text-[15px] font-semibold text-stone-900 mb-4">New invoice</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="text-[12.5px] text-stone-600">Type</label>
                <select
                  value={draft.invoice_type}
                  onChange={(e) => setDraft((d) => ({ ...d, invoice_type: e.target.value as InvoiceType }))}
                  className="mt-1 w-full rounded-md bg-stone-50 border border-stone-200 px-3 py-2.5 text-[14px] text-stone-900 focus:bg-white focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none"
                >
                  {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[12.5px] text-stone-600">Bill to</label>
                <input
                  list="invoice-clients"
                  value={draft.bill_to}
                  onChange={(e) => setDraft((d) => ({ ...d, bill_to: e.target.value }))}
                  placeholder="Client name on invoice"
                  className="mt-1 w-full rounded-md bg-stone-50 border border-stone-200 px-3 py-2.5 text-[14px] text-stone-900 placeholder:text-stone-400 focus:bg-white focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none"
                />
                <datalist id="invoice-clients">
                  {clients.map((c) => <option key={c.id} value={c.name} />)}
                </datalist>
              </div>
              <div>
                <label className="text-[12.5px] text-stone-600">Currency</label>
                <select
                  value={draft.currency_id ?? ''}
                  onChange={(e) => setDraft((d) => ({ ...d, currency_id: e.target.value ? Number(e.target.value) : null }))}
                  className="mt-1 w-full rounded-md bg-stone-50 border border-stone-200 px-3 py-2.5 text-[14px] text-stone-900 focus:bg-white focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none"
                >
                  {currencies.map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}
                </select>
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
                {busy ? 'Creating...' : 'Create draft'}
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

        {/* List card */}
        {loading ? (
          <div className="bg-white rounded-xl border border-stone-200 py-16 text-center text-stone-400 text-sm">Loading invoices...</div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-xl border border-stone-200 py-16 text-center">
            <div className="text-stone-700 text-[14px]">No invoices yet.</div>
            <div className="text-stone-500 text-[13px] mt-1">Create one from a quotation or build manually.</div>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-white">
                  {['NUMBER', 'TYPE', 'BILL TO', 'ISSUE DATE', 'STATUS', 'TOTAL', 'PAID', 'BALANCE', ''].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-stone-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((inv) => {
                  const voided = inv.status === 'void'
                  const numCls = voided
                    ? 'font-mono text-[13px] text-stone-400 line-through'
                    : 'font-mono text-[13px] text-stone-900'
                  const cell = voided ? 'text-stone-400' : 'text-stone-700'
                  return (
                    <tr key={inv.id} className="border-t border-stone-100 hover:bg-stone-50/60 transition">
                      <td className={`px-4 py-3 ${numCls}`}>{inv.number || `#${inv.id}`}</td>
                      <td className={`px-4 py-3 ${cell}`}>{inv.invoice_type}</td>
                      <td className={`px-4 py-3 ${cell}`}>{inv.client_name || '-'}</td>
                      <td className={`px-4 py-3 ${cell}`}>{inv.issue_date}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold tracking-wide uppercase ${STATUS_BADGE[inv.status]} ${voided ? 'line-through' : ''}`}>
                          {inv.status}
                        </span>
                      </td>
                      <td className={`px-4 py-3 ${cell}`}>{fmtAmount(inv.total, inv.currency_code)}</td>
                      <td className={`px-4 py-3 ${cell}`}>{fmtAmount(inv.amount_paid, inv.currency_code)}</td>
                      <td className={`px-4 py-3 ${cell}`}>{fmtAmount(inv.balance_due, inv.currency_code)}</td>
                      <td className="px-4 py-3">
                        <a
                          href={`/api/finance/invoices/${inv.id}/pdf/`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[12.5px] text-stone-500 hover:text-brand-600 uppercase tracking-wide"
                        >
                          PDF
                        </a>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
