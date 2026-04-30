import { useEffect, useState } from 'react'
import { api } from '../../utils/api'

interface LedgerEntry {
  id: number
  batch_id: string
  entry_date: string
  account_code: string
  account_name: string
  debit: string
  credit: string
  currency: number
  reference_type: string
  reference_id: number | null
  reversed: boolean
  notes: string
}

export default function LedgerPage() {
  const [account, setAccount] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [entries, setEntries] = useState<LedgerEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasQueried, setHasQueried] = useState(false)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const query: Record<string, string> = {}
      if (account.trim()) query.account_code = account.trim()
      const data = await api<LedgerEntry[]>('/api/finance/ledger/', { query })
      // Date filtering is client-side (backend ledger_list does not yet
      // support date params; entries are capped at 500).
      const filtered = data.filter((e) => {
        if (from && e.entry_date < from) return false
        if (to && e.entry_date > to) return false
        return true
      })
      setEntries(filtered)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load ledger')
    } finally {
      setLoading(false)
      setHasQueried(true)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="min-h-full bg-[#f6f5f2]">
      <div className="px-8 pt-8 pb-4">
        <h1 className="text-[28px] font-semibold text-stone-900 leading-tight">Finance</h1>
        <p className="text-sm text-stone-500 mt-1">Raw journal entries — every financial event posts here.</p>
      </div>

      <div className="px-8">
        {error && (
          <div className="mb-3 rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">{error}</div>
        )}

        <div className="flex flex-wrap items-end gap-4 mb-4">
          <div>
            <label className="text-[11px] uppercase tracking-wide text-stone-500">Account</label>
            <input
              value={account}
              onChange={(e) => setAccount(e.target.value)}
              placeholder="e.g. AR-Clients"
              className="mt-1 block w-56 rounded-md bg-white border border-stone-200 px-3 py-2 text-[14px] text-stone-900 focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none"
            />
          </div>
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
            onClick={load}
            disabled={loading}
            className="rounded-md bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-[13px] font-semibold px-4 py-2"
          >
            {loading ? 'Loading...' : 'Apply'}
          </button>
        </div>

        {!loading && entries.length === 0 ? (
          <div className="bg-white rounded-xl border border-stone-200 py-16 text-center">
            <div className="text-stone-500 text-[14px]">
              {hasQueried ? 'No ledger entries match these filters.' : 'Apply a filter to view ledger entries.'}
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  {['DATE', 'ACCOUNT', 'DEBIT', 'CREDIT', 'BATCH', 'NOTES'].map((h) => (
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
                {entries.map((e) => (
                  <tr key={e.id} className={`border-t border-stone-100 hover:bg-stone-50/60 ${e.reversed ? 'opacity-50 line-through' : ''}`}>
                    <td className="px-4 py-3 text-stone-700">{e.entry_date}</td>
                    <td className="px-4 py-3 text-stone-800">
                      <div className="font-medium">{e.account_code}</div>
                      <div className="text-[11.5px] text-stone-400">{e.account_name}</div>
                    </td>
                    <td className="px-4 py-3 text-stone-900">{Number(e.debit) ? Number(e.debit).toFixed(2) : '-'}</td>
                    <td className="px-4 py-3 text-emerald-700">{Number(e.credit) ? Number(e.credit).toFixed(2) : '-'}</td>
                    <td className="px-4 py-3 text-stone-500 text-[12px] font-mono">{e.batch_id}</td>
                    <td className="px-4 py-3 text-stone-500 text-[12px]">{e.notes || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
