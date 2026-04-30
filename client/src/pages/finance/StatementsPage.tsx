import { useState } from 'react'
import { api, ApiError } from '../../utils/api'

interface StatementInvoice {
  id: number
  number: string
  issue_date: string
  due_date: string | null
  total: string
  status: string
}

interface StatementPayment {
  id: number
  received_at: string
  amount: string
  method: string
  reference: string
}

interface Statement {
  invoices: StatementInvoice[]
  payments: StatementPayment[]
  balance: string
}

type Row = {
  date: string
  doc: string
  description: string
  debit: number
  credit: number
}

export default function StatementsPage() {
  const [clientId, setClientId] = useState('')
  const [statement, setStatement] = useState<Statement | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!clientId.trim()) return
    setLoading(true)
    setError(null)
    setStatement(null)
    try {
      const data = await api<Statement>(
        `/api/finance/reports/client-statement/${encodeURIComponent(clientId.trim())}/`,
      )
      setStatement(data)
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setError(`Client ${clientId} not found.`)
      } else {
        setError(err instanceof Error ? err.message : 'Failed to load statement')
      }
    } finally {
      setLoading(false)
    }
  }

  const rows: Row[] = statement
    ? [
        ...statement.invoices.map((i) => ({
          date: i.issue_date,
          doc: i.number,
          description: `Invoice (${i.status})`,
          debit: Number(i.total),
          credit: 0,
        })),
        ...statement.payments.map((p) => ({
          date: p.received_at,
          doc: p.reference || `PMT-${p.id}`,
          description: `Payment received (${p.method})`,
          debit: 0,
          credit: Number(p.amount),
        })),
      ].sort((a, b) => a.date.localeCompare(b.date))
    : []

  const totalInvoiced = statement
    ? statement.invoices.reduce((s, i) => s + Number(i.total), 0)
    : 0
  const totalPaid = statement
    ? statement.payments.reduce((s, p) => s + Number(p.amount), 0)
    : 0
  const closing = statement ? Number(statement.balance) : 0

  return (
    <div className="min-h-full bg-[#f6f5f2]">
      <div className="px-8 pt-8 pb-4">
        <h1 className="text-[28px] font-semibold text-stone-900 leading-tight">Finance</h1>
        <p className="text-sm text-stone-500 mt-1">
          Per-client and per-supplier ledger statements with running balance.
        </p>
      </div>

      <div className="px-8">
        <form onSubmit={load} className="flex items-center gap-3 mb-5">
          <input
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
            placeholder="Client ID"
            className="rounded-md bg-white border border-stone-200 px-4 py-2 text-[14px] text-stone-900 w-56 focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none"
          />
          <button
            type="submit"
            disabled={loading || !clientId.trim()}
            className="rounded-md bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-[13px] font-semibold px-4 py-2"
          >
            {loading ? 'Loading...' : 'Load statement'}
          </button>
        </form>

        {error && (
          <div className="mb-3 rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">{error}</div>
        )}

        {!statement ? (
          <div className="bg-white rounded-xl border border-stone-200 py-16 text-center">
            <div className="text-stone-500 text-[14px]">Enter a client ID and load the statement.</div>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            <div className="px-5 py-4 flex items-center gap-8 text-[13px] border-b border-stone-100">
              <div>
                <span className="text-stone-500">Total invoiced:</span>{' '}
                <span className="font-semibold text-stone-900">{totalInvoiced.toFixed(2)}</span>
              </div>
              <div>
                <span className="text-stone-500">Total paid:</span>{' '}
                <span className="font-semibold text-stone-900">{totalPaid.toFixed(2)}</span>
              </div>
              <div>
                <span className="text-stone-500">Closing balance:</span>{' '}
                <span className={`font-semibold ${closing > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                  {closing.toFixed(2)}
                </span>
              </div>
            </div>

            <table className="w-full text-sm">
              <thead>
                <tr>
                  {['DATE', 'DOC', 'DESCRIPTION', 'DEBIT', 'CREDIT', 'BALANCE'].map((h) => (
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
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-stone-400 text-sm">
                      No invoices or payments for this client yet.
                    </td>
                  </tr>
                ) : (
                  (() => {
                    let running = 0
                    return rows.map((r, i) => {
                      running += r.debit - r.credit
                      return (
                        <tr key={i} className="border-t border-stone-100 hover:bg-stone-50/60">
                          <td className="px-4 py-3 text-stone-700">{r.date}</td>
                          <td className="px-4 py-3 text-stone-800">{r.doc}</td>
                          <td className="px-4 py-3 text-stone-700">{r.description}</td>
                          <td className="px-4 py-3 text-stone-900">{r.debit ? r.debit.toFixed(2) : '-'}</td>
                          <td className="px-4 py-3 text-emerald-700">{r.credit ? r.credit.toFixed(2) : '-'}</td>
                          <td className="px-4 py-3 font-semibold text-stone-900">{running.toFixed(2)}</td>
                        </tr>
                      )
                    })
                  })()
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
