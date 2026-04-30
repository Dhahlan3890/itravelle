import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { api } from '../utils/api'
import type { Client } from '../lib/types'

type CurrencyOpt = { id: number; code: string; name: string }

type ClientDraft = {
  name: string
  client_type: string
  currency: number | null
  email: string
  phone: string
}

const EMPTY: ClientDraft = {
  name: '',
  client_type: 'other',
  currency: null,
  email: '',
  phone: '',
}

const CLIENT_TYPES: Array<{ value: string; label: string }> = [
  { value: 'corporate', label: 'Corporate' },
  { value: 'individual', label: 'Individual' },
  { value: 'government', label: 'Government' },
  { value: 'travel_agent', label: 'Travel Agent' },
  { value: 'agency', label: 'Agency' },
  { value: 'pharma', label: 'Pharma' },
  { value: 'nutrition', label: 'Nutrition' },
  { value: 'other', label: 'Other' },
]

// Per-type badge colours for the list view.
const TYPE_BADGE: Record<string, string> = {
  corporate:    'bg-blue-500 text-white',
  individual:   'bg-slate-400 text-white',
  government:   'bg-purple-500 text-white',
  travel_agent: 'bg-indigo-500 text-white',
  agency:       'bg-blue-600 text-white',
  pharma:       'bg-amber-600 text-white',
  nutrition:    'bg-emerald-600 text-white',
  other:        'bg-stone-200 text-stone-700',
}

const PAGE_SIZES = [20, 50, 100] as const

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [pageSize, setPageSize] = useState<number>(20)
  const [page, setPage] = useState(1)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await api<Client[]>('/api/crm/clients/')
      setClients(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load clients')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return clients
    return clients.filter((c) =>
      `${c.name} ${c.code} ${c.email} ${c.client_type}`.toLowerCase().includes(q)
    )
  }, [clients, query])

  // Reset to page 1 whenever the filtered result set or page size changes.
  useEffect(() => { setPage(1) }, [query, pageSize, clients.length])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const clamped = Math.min(page, totalPages)
  const start = (clamped - 1) * pageSize
  const pageRows = filtered.slice(start, start + pageSize)
  const rangeLo = filtered.length === 0 ? 0 : start + 1
  const rangeHi = Math.min(start + pageSize, filtered.length)

  const fmtClientId = (c: Client) =>
    (c.code && c.code.trim()) || `CLT-${String(c.id).padStart(3, '0')}`
  const typeLabel = (v: string) =>
    (CLIENT_TYPES.find((t) => t.value === v)?.label || v).toUpperCase()
  const typeBadgeCls = (v: string) =>
    TYPE_BADGE[v] || 'bg-stone-200 text-stone-700'

  const handleCreate = async (draft: ClientDraft) => {
    await api<Client>('/api/crm/clients/', {
      method: 'POST',
      body: {
        name: draft.name,
        client_type: draft.client_type,
        currency: draft.currency,
        email: draft.email,
        phone: draft.phone,
      },
    })
    setModalOpen(false)
    await load()
  }

  return (
    <div className="min-h-full bg-[#f6f5f2]">
      {/* Page header */}
      <div className="px-8 pt-8 pb-4 flex items-start justify-between">
        <div>
          <h1 className="text-[28px] font-semibold text-stone-900 leading-tight">Clients</h1>
          <p className="text-sm text-stone-500 mt-1">Manage your client accounts.</p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="rounded-md bg-gradient-to-b from-brand-500 to-brand-600 hover:from-brand-400 hover:to-brand-600 text-white text-sm font-medium px-4 py-2 shadow-sm"
        >
          + New Client
        </button>
      </div>

      {/* Toolbar */}
      <div className="px-8">
        {error && (
          <div className="mb-3 rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">{error}</div>
        )}
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 flex-1">
            <div className="relative flex-1 max-w-md">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 text-sm">⌕</span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search..."
                className="w-full rounded-md bg-white border border-stone-200 pl-8 pr-3 py-2 text-[13px] text-stone-800 placeholder:text-stone-400 focus:border-brand-400 focus:ring-1 focus:ring-brand-400/40 outline-none"
              />
            </div>
            <ToolbarBtn>⧩ Filter</ToolbarBtn>
            <ToolbarBtn>↕ Sort</ToolbarBtn>
            <ToolbarBtn>▦ Group</ToolbarBtn>
          </div>
          <span className="text-[12px] text-stone-500">
            {loading ? 'Loading…' : `${filtered.length} result${filtered.length === 1 ? '' : 's'}`}
          </span>
        </div>

        {/* Content card */}
        {loading ? (
          <div className="bg-white rounded-lg border border-stone-200 shadow-sm py-16 text-center text-stone-400 text-sm">Loading clients…</div>
        ) : filtered.length === 0 ? (
          <EmptyState onCreate={() => setModalOpen(true)} />
        ) : (
          <div className="bg-white rounded-lg border border-stone-200 shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-white">
                  {['CLIENT ID', 'CLIENT NAME', 'TYPE', 'SUB CLIENTS', 'REQUESTORS'].map((h, i) => (
                    <th
                      key={h}
                      className={`px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-stone-500 ${
                        i > 0 ? 'border-l border-stone-200' : ''
                      }`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageRows.map((c) => (
                  <tr key={c.id} className="border-t border-stone-100 hover:bg-stone-50/50 transition">
                    <td className="px-4 py-4 font-mono text-[12.5px] text-stone-900">{fmtClientId(c)}</td>
                    <td className="px-4 py-4 font-medium text-stone-900">{c.name}</td>
                    <td className="px-4 py-4">
                      <span className={`inline-block px-2.5 py-1 rounded-full text-[10.5px] font-semibold tracking-wide ${typeBadgeCls(c.client_type)}`}>
                        {typeLabel(c.client_type)}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-stone-700">{c.sub_client_count ?? 0}</td>
                    <td className="px-4 py-4 text-stone-700">{c.requestor_count ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination
              pageSize={pageSize}
              onPageSizeChange={setPageSize}
              page={clamped}
              totalPages={totalPages}
              rangeLo={rangeLo}
              rangeHi={rangeHi}
              total={filtered.length}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>

      {modalOpen && <CreateClientModal onClose={() => setModalOpen(false)} onCreate={handleCreate} />}
    </div>
  )
}

function ToolbarBtn({ children }: { children: React.ReactNode }) {
  return (
    <button className="rounded-md bg-white border border-stone-200 text-[12.5px] text-stone-700 px-3 py-2 hover:bg-stone-50 transition">
      {children}
    </button>
  )
}

function Pagination({
  pageSize,
  onPageSizeChange,
  page,
  totalPages,
  rangeLo,
  rangeHi,
  total,
  onPageChange,
}: {
  pageSize: number
  onPageSizeChange: (n: number) => void
  page: number
  totalPages: number
  rangeLo: number
  rangeHi: number
  total: number
  onPageChange: (n: number) => void
}) {
  const atFirst = page <= 1
  const atLast = page >= totalPages
  const navBtn = (disabled: boolean) =>
    `px-1.5 text-stone-500 transition ${
      disabled ? 'opacity-30 cursor-not-allowed' : 'hover:text-stone-900'
    }`
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3 border-t border-stone-200 bg-white">
      <div className="flex items-center gap-2 text-[12.5px] text-stone-600">
        <span>Rows per page:</span>
        {PAGE_SIZES.map((n) => (
          <button
            key={n}
            onClick={() => onPageSizeChange(n)}
            className={`px-2 py-0.5 rounded text-[12.5px] font-medium transition ${
              n === pageSize ? 'bg-stone-900 text-white' : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-3 text-[12.5px] text-stone-600">
        <span>
          {rangeLo}-{rangeHi} of {total}
        </span>
        <div className="flex items-center gap-1 text-stone-500">
          <button onClick={() => onPageChange(1)} disabled={atFirst} className={navBtn(atFirst)}>«</button>
          <button onClick={() => onPageChange(page - 1)} disabled={atFirst} className={navBtn(atFirst)}>‹</button>
          <button onClick={() => onPageChange(page + 1)} disabled={atLast} className={navBtn(atLast)}>›</button>
          <button onClick={() => onPageChange(totalPages)} disabled={atLast} className={navBtn(atLast)}>»</button>
        </div>
      </div>
    </div>
  )
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="bg-white rounded-lg border border-stone-200 shadow-sm py-16 px-6 grid place-items-center text-center">
      <div className="text-stone-300 mb-3">
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="4" y="3" width="16" height="18" rx="2" />
        </svg>
      </div>
      <div className="text-stone-900 font-semibold text-[15px]">No clients found</div>
      <div className="text-stone-500 text-[13px] mt-1">Get started by adding your first entry.</div>
      <button
        onClick={onCreate}
        className="mt-4 rounded-md bg-gradient-to-b from-brand-500 to-brand-600 hover:from-brand-400 hover:to-brand-600 text-white text-sm font-medium px-4 py-2 shadow-sm"
      >
        + New Client
      </button>
    </div>
  )
}

/* ================== CREATE CLIENT MODAL ================== */
function CreateClientModal({
  onClose,
  onCreate,
}: {
  onClose: () => void
  onCreate: (d: ClientDraft) => Promise<void>
}) {
  const [f, setF] = useState<ClientDraft>(EMPTY)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [currencies, setCurrencies] = useState<CurrencyOpt[]>([])

  useEffect(() => {
    api<CurrencyOpt[]>('/api/core/currencies/')
      .then((list) => {
        setCurrencies(list)
        // Default to AED if available, else first active currency
        const aed = list.find((c) => c.code === 'AED')
        setF((s) => ({ ...s, currency: aed?.id ?? list[0]?.id ?? null }))
      })
      .catch(() => setCurrencies([]))
  }, [])

  const update = <K extends keyof ClientDraft>(k: K, v: ClientDraft[K]) => setF((s) => ({ ...s, [k]: v }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!f.name.trim()) return
    if (!f.email.trim()) return
    setBusy(true)
    setErr(null)
    try {
      await onCreate(f)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Create failed')
    } finally {
      setBusy(false)
    }
  }

  const labelCls = 'text-[13px] font-medium text-stone-700'
  const inputCls = 'mt-1.5 w-full rounded-lg bg-stone-50 border border-stone-200 px-3.5 py-2.5 text-[14px] text-stone-900 placeholder:text-stone-400 focus:bg-white focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 outline-none transition'
  const selectCls = inputCls + ' appearance-none bg-[length:12px] bg-[position:right_14px_center] bg-no-repeat pr-9'
  const selectBg = { backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'><path fill='%2378716c' d='M6 9L1.5 4h9z'/></svg>\")" }

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm grid place-items-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-[0_30px_80px_-20px_rgba(0,0,0,0.35)] w-full max-w-xl p-8"
      >
        <h2 className="text-[22px] font-bold text-stone-900 mb-6">New Client</h2>

        <div className="space-y-5">
          {/* Client Name */}
          <div>
            <label className={labelCls}>Client Name</label>
            <input
              required
              autoFocus
              value={f.name}
              onChange={(e) => update('name', e.target.value)}
              className={inputCls}
            />
          </div>

          {/* Client Type / Default Currency */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Client Type</label>
              <select
                value={f.client_type}
                onChange={(e) => update('client_type', e.target.value)}
                className={selectCls}
                style={selectBg}
              >
                {CLIENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Default Currency <span className="text-stone-400">*</span></label>
              <select
                required
                value={f.currency ?? ''}
                onChange={(e) => update('currency', e.target.value ? Number(e.target.value) : null)}
                className={selectCls}
                style={selectBg}
              >
                <option value="">- Select</option>
                {currencies.map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}
              </select>
            </div>
          </div>

          {/* Custom Fields divider */}
          <div className="pt-3 border-t border-stone-200">
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-500 mb-3">Custom Fields</div>

            <div className="space-y-4">
              <div>
                <label className={labelCls}>Email <span className="text-stone-400">*</span></label>
                <input
                  required
                  type="email"
                  value={f.email}
                  onChange={(e) => update('email', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Phone No</label>
                <input
                  value={f.phone}
                  onChange={(e) => update('phone', e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          {err && (
            <div className="rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm">{err}</div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-7 pt-5 border-t border-stone-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="text-[14px] text-stone-600 hover:text-stone-900 px-3 py-2 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-gradient-to-b from-brand-500 to-brand-600 hover:from-brand-400 hover:to-brand-600 text-white text-[14px] font-medium px-5 py-2.5 shadow-sm disabled:opacity-50"
          >
            {busy ? 'Creating…' : 'Create'}
          </button>
        </div>
      </form>
    </div>
  )
}
