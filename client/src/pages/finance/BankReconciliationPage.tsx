import { useEffect, useMemo, useState } from 'react'
import { api } from '../../utils/api'

interface BankAccount {
  id: number
  name: string
  bank_name: string
  account_number: string
  currency: number | null
  currency_code: string | null
  opening_balance: string
  is_active: boolean
}

interface BankTransaction {
  id: number
  bank_account: number
  transaction_date: string
  amount: string
  description: string
  reference: string
  reconciled_with: number | null
}

export default function BankReconciliationPage() {
  const [accounts, setAccounts] = useState<BankAccount[]>([])
  const [loadingAccounts, setLoadingAccounts] = useState(true)
  const [accountsError, setAccountsError] = useState<string | null>(null)

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [transactions, setTransactions] = useState<BankTransaction[]>([])
  const [loadingTxns, setLoadingTxns] = useState(false)
  const [txnsError, setTxnsError] = useState<string | null>(null)

  useEffect(() => {
    setLoadingAccounts(true)
    api<BankAccount[]>('/api/finance/bank-accounts/')
      .then((data) => {
        const active = data.filter((a) => a.is_active)
        setAccounts(active)
        if (active.length > 0) setSelectedId(active[0].id)
      })
      .catch((e) => setAccountsError(e instanceof Error ? e.message : 'Failed to load bank accounts'))
      .finally(() => setLoadingAccounts(false))
  }, [])

  useEffect(() => {
    if (selectedId == null) {
      setTransactions([])
      return
    }
    setLoadingTxns(true)
    setTxnsError(null)
    api<BankTransaction[]>(`/api/finance/bank-accounts/${selectedId}/transactions/`)
      .then(setTransactions)
      .catch((e) => setTxnsError(e instanceof Error ? e.message : 'Failed to load transactions'))
      .finally(() => setLoadingTxns(false))
  }, [selectedId])

  const selected = useMemo(
    () => accounts.find((a) => a.id === selectedId) ?? null,
    [accounts, selectedId],
  )

  const summary = useMemo(() => {
    const matched = transactions.filter((t) => t.reconciled_with != null).length
    const unmatched = transactions.length - matched
    return { total: transactions.length, matched, unmatched }
  }, [transactions])

  const fmtAmount = (n: string, code: string | null) => {
    const v = Number(n || 0)
    const sign = v >= 0 ? '+' : ''
    return `${sign}${v.toFixed(2)} ${code || ''}`.trim()
  }

  return (
    <div className="min-h-full bg-[#f6f5f2]">
      <div className="px-8 pt-8 pb-4">
        <h1 className="text-[28px] font-semibold text-stone-900 leading-tight">Finance</h1>
        <p className="text-sm text-stone-500 mt-1">
          Match bank statement transactions to recorded payments.
        </p>
      </div>

      <div className="px-8">
        {accountsError && (
          <div className="mb-3 rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">{accountsError}</div>
        )}

        {loadingAccounts ? (
          <div className="bg-white rounded-xl border border-stone-200 py-16 text-center text-stone-400 text-sm">Loading bank accounts...</div>
        ) : accounts.length === 0 ? (
          // EXACT empty state from the screenshot.
          <div className="bg-white rounded-xl border border-stone-200 py-16 text-center">
            <div className="text-stone-700 text-[14px]">No bank accounts yet.</div>
            <div className="text-stone-500 text-[13px] mt-1">
              Create one in Django admin (Finance {'->'} Bank accounts).
            </div>
          </div>
        ) : (
          <>
            {/* Account selector + summary */}
            <div className="flex items-center justify-between gap-4 mb-4 bg-white rounded-xl border border-stone-200 px-5 py-4">
              <div className="flex items-center gap-4">
                <div>
                  <label className="text-[11px] uppercase tracking-wide text-stone-500">Bank account</label>
                  <select
                    value={selectedId ?? ''}
                    onChange={(e) => setSelectedId(e.target.value ? Number(e.target.value) : null)}
                    className="mt-1 block rounded-md bg-stone-50 border border-stone-200 px-3 py-2 text-[14px] text-stone-900 focus:bg-white focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none"
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}{a.bank_name ? ` - ${a.bank_name}` : ''}{a.account_number ? ` (${a.account_number})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                {selected && (
                  <div className="text-[12.5px] text-stone-500 border-l border-stone-200 pl-4">
                    <div>Opening balance: <span className="text-stone-800">{Number(selected.opening_balance).toFixed(2)} {selected.currency_code || ''}</span></div>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-6 text-[12.5px]">
                <div><span className="text-stone-500">Total:</span> <span className="font-semibold text-stone-900">{summary.total}</span></div>
                <div><span className="text-stone-500">Matched:</span> <span className="font-semibold text-emerald-700">{summary.matched}</span></div>
                <div><span className="text-stone-500">Unmatched:</span> <span className="font-semibold text-amber-700">{summary.unmatched}</span></div>
              </div>
            </div>

            {txnsError && (
              <div className="mb-3 rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">{txnsError}</div>
            )}

            {loadingTxns ? (
              <div className="bg-white rounded-xl border border-stone-200 py-16 text-center text-stone-400 text-sm">Loading transactions...</div>
            ) : transactions.length === 0 ? (
              <div className="bg-white rounded-xl border border-stone-200 py-16 text-center">
                <div className="text-stone-700 text-[14px]">No bank transactions on this account.</div>
                <div className="text-stone-500 text-[13px] mt-1">Import a statement or post one via the admin to begin reconciling.</div>
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-white">
                      {['DATE', 'AMOUNT', 'DESCRIPTION', 'REFERENCE', 'STATUS'].map((h) => (
                        <th key={h} className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-stone-500">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((t) => {
                      const matched = t.reconciled_with != null
                      const amtPositive = Number(t.amount) >= 0
                      return (
                        <tr key={t.id} className="border-t border-stone-100 hover:bg-stone-50/60 transition">
                          <td className="px-4 py-3 text-stone-700">{t.transaction_date}</td>
                          <td className={`px-4 py-3 font-medium ${amtPositive ? 'text-emerald-700' : 'text-stone-900'}`}>
                            {fmtAmount(t.amount, selected?.currency_code ?? null)}
                          </td>
                          <td className="px-4 py-3 text-stone-800">{t.description || '-'}</td>
                          <td className="px-4 py-3 text-stone-500">{t.reference || '-'}</td>
                          <td className="px-4 py-3">
                            {matched ? (
                              <span className="inline-block px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold tracking-wide uppercase bg-emerald-100 text-emerald-800">
                                Matched
                              </span>
                            ) : (
                              <span className="inline-block px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold tracking-wide uppercase bg-amber-100 text-amber-800">
                                Unmatched
                              </span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
