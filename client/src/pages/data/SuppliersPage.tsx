import { useEffect, useMemo, useState } from 'react'
import { api } from '../../utils/api'

const TYPES = [
  { value: 'hotel', label: 'Hotel' },
  { value: 'dmc', label: 'DMC' },
  { value: 'airline', label: 'Airline' },
  { value: 'transport', label: 'Transport' },
  { value: 'activity', label: 'Activity / Tour' },
  { value: 'restaurant', label: 'Restaurant' },
  { value: 'insurance', label: 'Insurance' },
  { value: 'visa', label: 'Visa' },
  { value: 'other', label: 'Other' },
] as const

type SupplierType = typeof TYPES[number]['value']

interface Supplier {
  id: number
  name: string
  type: SupplierType
  type_label: string
  default_currency: number | null
  default_currency_code: string | null
  credit_terms_days: number | null
  tax_id: string
  contact_name: string
  contact_phone: string
  contact_email: string
  payment_terms_note: string
  address: string
  bank_details: string
  is_active: boolean
}

interface Currency {
  id: number
  code: string
  name: string
}

export default function SuppliersPage() {
  const [items, setItems] = useState<Supplier[]>([])
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<'' | SupplierType>('')
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<Supplier | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const [suppliers, currs] = await Promise.all([
        api<Supplier[]>('/api/suppliers/'),
        api<Currency[]>('/api/core/currencies/'),
      ])
      setItems(suppliers)
      setCurrencies(currs)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load suppliers')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return items.filter((s) => {
      if (typeFilter && s.type !== typeFilter) return false
      if (!q) return true
      return (
        s.name.toLowerCase().includes(q) ||
        s.contact_name.toLowerCase().includes(q) ||
        s.tax_id.toLowerCase().includes(q)
      )
    })
  }, [items, search, typeFilter])

  const remove = async (s: Supplier) => {
    if (!confirm(`Delete ${s.name}?`)) return
    try {
      await api(`/api/suppliers/${s.id}/`, { method: 'DELETE' })
      setItems((prev) => prev.filter((x) => x.id !== s.id))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Delete failed')
    }
  }

  return (
    <div className="min-h-full bg-[#f6f5f2]">
      <div className="px-8 pt-8 pb-4 flex items-start justify-between">
        <div>
          <h1 className="text-[28px] font-semibold text-stone-900 leading-tight">Suppliers</h1>
          <p className="text-sm text-stone-500 mt-1">Who you pay. Linked to services and supplier payments.</p>
        </div>
        <button
          onClick={() => setAdding(true)}
          className="rounded-md bg-amber-600 hover:bg-amber-700 text-white text-[13px] font-semibold px-4 py-2"
        >
          + New supplier
        </button>
      </div>

      <div className="px-8">
        {error && (
          <div className="mb-3 rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">{error}</div>
        )}

        <div className="flex items-center gap-3 mb-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name..."
            className="rounded-full bg-white border border-stone-200 px-5 py-2 text-[14px] text-stone-900 w-[420px] focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none"
          />
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as '' | SupplierType)}
            className="rounded-full bg-white border border-stone-200 px-4 py-2 text-[14px] text-stone-900 focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none"
          >
            <option value="">All types</option>
            {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
          <span className="text-sm text-stone-500">{visible.length} total</span>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr>
                {['NAME', 'TYPE', 'CONTACT', 'CURRENCY', 'CREDIT TERMS', 'ACTIVE', ''].map((h, i) => (
                  <th
                    key={i}
                    className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-stone-500 border-b border-stone-100"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-stone-400 text-sm">Loading suppliers...</td></tr>
              ) : visible.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-stone-500 text-[14px]">No suppliers. Click "+ New supplier" to add one.</td></tr>
              ) : (
                visible.map((s) => {
                  const contact = [s.contact_name, s.contact_email, s.contact_phone].filter(Boolean).join(' · ')
                  return (
                    <tr key={s.id} className="border-t border-stone-100 hover:bg-stone-50/60">
                      <td className="px-5 py-3 text-stone-900">{s.name}</td>
                      <td className="px-5 py-3 text-stone-700">{s.type_label}</td>
                      <td className="px-5 py-3 text-stone-700 truncate max-w-[260px]">{contact || '—'}</td>
                      <td className="px-5 py-3 text-stone-700">{s.default_currency_code || '—'}</td>
                      <td className="px-5 py-3 text-stone-700">{s.credit_terms_days != null ? `${s.credit_terms_days} d` : '—'}</td>
                      <td className="px-5 py-3 text-stone-700">{s.is_active ? 'Yes' : 'No'}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setEditing(s)}
                            className="rounded-md border border-stone-200 px-3 py-1 text-[12px] text-stone-800 hover:bg-stone-50"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => remove(s)}
                            className="rounded-md border border-red-200 px-3 py-1 text-[12px] text-red-700 hover:bg-red-50"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {(adding || editing) && (
        <SupplierFormModal
          currencies={currencies}
          initial={editing}
          onClose={() => { setAdding(false); setEditing(null) }}
          onSaved={() => { setAdding(false); setEditing(null); load() }}
        />
      )}
    </div>
  )
}

function SupplierFormModal({
  currencies,
  initial,
  onClose,
  onSaved,
}: {
  currencies: Currency[]
  initial: Supplier | null
  onClose: () => void
  onSaved: () => void
}) {
  const editing = !!initial
  const [name, setName] = useState(initial?.name || '')
  const [type, setType] = useState<SupplierType>(initial?.type || 'other')
  const [currencyId, setCurrencyId] = useState<string>(initial?.default_currency ? String(initial.default_currency) : '')
  const [creditTerms, setCreditTerms] = useState<string>(initial?.credit_terms_days != null ? String(initial.credit_terms_days) : '')
  const [taxId, setTaxId] = useState(initial?.tax_id || '')
  const [contactName, setContactName] = useState(initial?.contact_name || '')
  const [contactPhone, setContactPhone] = useState(initial?.contact_phone || '')
  const [contactEmail, setContactEmail] = useState(initial?.contact_email || '')
  const [paymentTermsNote, setPaymentTermsNote] = useState(initial?.payment_terms_note || '')
  const [address, setAddress] = useState(initial?.address || '')
  const [bankDetails, setBankDetails] = useState(initial?.bank_details || '')
  const [isActive, setIsActive] = useState(initial?.is_active ?? true)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    setBusy(true); setErr(null)
    try {
      const body = {
        name: name.trim(),
        type,
        default_currency: currencyId ? Number(currencyId) : null,
        credit_terms_days: creditTerms ? Number(creditTerms) : null,
        tax_id: taxId.trim(),
        contact_name: contactName.trim(),
        contact_phone: contactPhone.trim(),
        contact_email: contactEmail.trim(),
        payment_terms_note: paymentTermsNote.trim(),
        address: address.trim(),
        bank_details: bankDetails.trim(),
        is_active: isActive,
      }
      if (editing) {
        await api(`/api/suppliers/${initial.id}/`, { method: 'PATCH', body })
      } else {
        await api('/api/suppliers/', { method: 'POST', body })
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
      <form onSubmit={save} className="bg-white rounded-xl shadow-xl w-[680px] p-6 max-h-[92vh] overflow-y-auto">
        <div className="text-[18px] font-semibold mb-5">{editing ? 'Edit supplier' : 'New supplier'}</div>
        {err && <div className="mb-3 rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">{err}</div>}

        <Field label="Name *">
          <input value={name} onChange={(e) => setName(e.target.value)} required className={INPUT} />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Type">
            <select value={type} onChange={(e) => setType(e.target.value as SupplierType)} className={INPUT}>
              {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </Field>
          <Field label="Default currency">
            <select value={currencyId} onChange={(e) => setCurrencyId(e.target.value)} className={INPUT}>
              <option value="">—</option>
              {currencies.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
            </select>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Credit terms (days)">
            <input
              type="number" min={0}
              value={creditTerms}
              onChange={(e) => setCreditTerms(e.target.value)}
              placeholder="e.g. 30"
              className={INPUT}
            />
          </Field>
          <Field label="Tax ID">
            <input value={taxId} onChange={(e) => setTaxId(e.target.value)} className={INPUT} />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Contact name">
            <input value={contactName} onChange={(e) => setContactName(e.target.value)} className={INPUT} />
          </Field>
          <Field label="Contact phone">
            <input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} className={INPUT} />
          </Field>
        </div>

        <Field label="Contact email">
          <input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} className={INPUT} />
        </Field>

        <Field label="Payment terms note">
          <input
            value={paymentTermsNote}
            onChange={(e) => setPaymentTermsNote(e.target.value)}
            placeholder="e.g. 50% upfront, 50% before arrival"
            className={INPUT}
          />
        </Field>

        <Field label="Address">
          <textarea value={address} onChange={(e) => setAddress(e.target.value)} rows={3} className={INPUT} />
        </Field>

        <Field label="Bank details (for payables)">
          <textarea
            value={bankDetails}
            onChange={(e) => setBankDetails(e.target.value)}
            rows={3}
            placeholder="Beneficiary, account number, IBAN, SWIFT…"
            className={INPUT}
          />
        </Field>

        <label className="flex items-center gap-2 text-[13px] text-stone-700 mt-2">
          <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
          Active
        </label>

        <div className="border-t border-stone-100 mt-5 pt-4 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-md border border-stone-200 text-[13px] text-stone-700 hover:bg-stone-50">Cancel</button>
          <button
            disabled={busy || !name.trim()}
            type="submit"
            className="px-4 py-2 rounded-md bg-amber-600 hover:bg-amber-700 disabled:bg-amber-300 disabled:cursor-not-allowed text-white text-[13px] font-semibold"
          >
            {busy ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  )
}

const INPUT =
  'mt-1 block w-full rounded-md bg-stone-50 border border-stone-200 px-3 py-2 text-[14px] text-stone-900 focus:bg-white focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 outline-none'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block mb-3 text-[12px] uppercase tracking-wide text-stone-500">
      {label}
      {children}
    </label>
  )
}
