import { useEffect, useState } from 'react'
import { api } from '../../utils/api'

interface BankAccount {
  id: number
  name: string
  bank_name: string
  currency_code: string | null
  opening_balance: string
  is_active: boolean
}

interface BalancePayload {
  balance: string
}

export default function RunningBalancesPage() {
  const [orgBalance, setOrgBalance] = useState<string | null>(null)
  const [accounts, setAccounts] = useState<BankAccount[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([
      api<BalancePayload>('/api/finance/reports/running-balance/'),
      api<BankAccount[]>('/api/finance/bank-accounts/'),
    ])
      .then(([rb, accts]) => {
        setOrgBalance(rb.balance)
        setAccounts(accts.filter((a) => a.is_active))
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load balances'))
      .finally(() => setLoading(false))
  }, [])

  const orgBalanceNum = orgBalance != null ? Number(orgBalance) : 0

  return (
    <div className="min-h-full bg-[#f6f5f2]">
      <div className="px-8 pt-8 pb-4">
        <h1 className="text-[28px] font-semibold text-stone-900 leading-tight">Finance</h1>
        <p className="text-sm text-stone-500 mt-1">Live receivables per client + cash position per bank account.</p>
      </div>

      <div className="px-8">
        {error && (
          <div className="mb-3 rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">{error}</div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Client receivables */}
          <div className="bg-white rounded-xl border border-stone-200 px-6 py-5">
            <div className="text-stone-900 font-semibold text-[15px] mb-3">Client receivables</div>
            {loading ? (
              <div className="text-stone-400 text-sm">Loading...</div>
            ) : orgBalanceNum === 0 ? (
              <div className="text-stone-500 text-[14px]">No outstanding balances.</div>
            ) : (
              <div className="text-[15px]">
                <span className="text-stone-500">Total outstanding: </span>
                <span className={`font-semibold ${orgBalanceNum > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                  {orgBalanceNum.toFixed(2)}
                </span>
                <div className="text-[12px] text-stone-400 mt-1">
                  Open the statement page for a per-client breakdown.
                </div>
              </div>
            )}
          </div>

          {/* Cash position */}
          <div className="bg-white rounded-xl border border-stone-200 px-6 py-5">
            <div className="text-stone-900 font-semibold text-[15px] mb-3">Cash position</div>
            {loading ? (
              <div className="text-stone-400 text-sm">Loading...</div>
            ) : accounts.length === 0 ? (
              <div className="text-stone-500 text-[14px]">No cash entries posted.</div>
            ) : (
              <table className="w-full text-sm">
                <tbody>
                  {accounts.map((a) => (
                    <tr key={a.id} className="border-b last:border-0 border-stone-100">
                      <td className="py-2 text-stone-800">
                        {a.name}
                        {a.bank_name ? <span className="text-stone-400"> — {a.bank_name}</span> : null}
                      </td>
                      <td className="py-2 text-right font-semibold text-stone-900">
                        {Number(a.opening_balance).toFixed(2)} {a.currency_code || ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
