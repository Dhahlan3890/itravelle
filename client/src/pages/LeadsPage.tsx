import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { api } from '../utils/api'
import type { Lead } from '../lib/types'

type LeadDraft = {
  name: string
  client: number | null
  sub_account: number | null
  contact: number | null
  country: string
  city: string
  pax: number
  start_date: string
  end_date: string
  currency: string
}

const EMPTY: LeadDraft = {
  name: '',
  client: null,
  sub_account: null,
  contact: null,
  country: '',
  city: '',
  pax: 2,
  start_date: '',
  end_date: '',
  currency: 'USD',
}

const CURRENCIES = ['USD', 'EUR', 'GBP', 'AUD', 'INR', 'LKR', 'AED', 'SGD']

type ClientOpt = { id: number; name: string }
type SubOpt = { id: number; name: string; client: number }
type ContactOpt = { id: number; first_name: string; last_name: string; email: string }

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [modalOpen, setModalOpen] = useState(false)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await api<Lead[]>('/api/leads/')
      setLeads(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load leads')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return leads
    return leads.filter((l) =>
      `${l.name} ${l.client_name} ${l.contact_name} ${l.country} ${l.city} ${l.status_label}`.toLowerCase().includes(q)
    )
  }, [leads, query])

  const handleCreate = async (draft: LeadDraft) => {
    try {
      await api<Lead>('/api/leads/', {
        method: 'POST',
        body: {
          name: draft.name,
          client: draft.client,
          sub_account: draft.sub_account,
          contact: draft.contact,
          country: draft.country,
          city: draft.city,
          pax: draft.pax,
          start_date: draft.start_date || null,
          end_date: draft.end_date || null,
          currency: draft.currency,
        },
      })
      setModalOpen(false)
      await load()
    } catch (e) {
      throw e instanceof Error ? e : new Error('Create failed')
    }
  }

  return (
    <div className="min-h-full bg-[#f6f5f2]">
      {/* Page header */}
      <div className="px-8 pt-8 pb-4 flex items-start justify-between">
        <div>
          <h1 className="text-[28px] font-semibold text-stone-900 leading-tight">Leads</h1>
          <p className="text-sm text-stone-500 mt-1">Manage your travel leads and quotations.</p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="rounded-md bg-gradient-to-b from-brand-500 to-brand-600 hover:from-brand-400 hover:to-brand-600 text-white text-sm font-medium px-4 py-2 shadow-sm"
        >
          + New Lead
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
          <div className="bg-white rounded-lg border border-stone-200 shadow-sm py-16 text-center text-stone-400 text-sm">Loading leads…</div>
        ) : filtered.length === 0 ? (
          <EmptyState onCreate={() => setModalOpen(true)} />
        ) : (
          <div className="bg-white rounded-lg border border-stone-200 shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-stone-50/70 border-b border-stone-200">
                  {['LEAD', 'CLIENT', 'DESTINATION', 'DATES', 'PAX', 'CURRENCY', 'STATUS'].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-[0.1em] text-stone-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((l) => (
                  <tr key={l.id} className="border-t border-stone-100 hover:bg-stone-50/50 transition">
                    <td className="px-4 py-3 font-medium text-stone-900">{l.name}</td>
                    <td className="px-4 py-3 text-stone-600">{l.client_name || '-'}</td>
                    <td className="px-4 py-3 text-stone-600">{[l.city, l.country].filter(Boolean).join(', ') || '-'}</td>
                    <td className="px-4 py-3 text-stone-600">{l.start_date && l.end_date ? `${l.start_date} → ${l.end_date}` : '-'}</td>
                    <td className="px-4 py-3 text-stone-600">{l.pax}</td>
                    <td className="px-4 py-3 text-stone-600">{l.currency}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-2 text-[12px] text-brand-700">
                        <span className="w-2 h-2 rounded-full bg-brand-500" /> {l.status_label || l.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && <CreateLeadModal onClose={() => setModalOpen(false)} onCreate={handleCreate} />}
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

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="bg-white rounded-lg border border-stone-200 shadow-sm py-16 px-6 grid place-items-center text-center">
      <div className="text-stone-300 text-2xl mb-3">✦</div>
      <div className="text-stone-900 font-semibold text-[15px]">No leads found</div>
      <div className="text-stone-500 text-[13px] mt-1">Create your first lead to get started.</div>
      <button
        onClick={onCreate}
        className="mt-4 rounded-md bg-gradient-to-b from-brand-500 to-brand-600 hover:from-brand-400 hover:to-brand-600 text-white text-sm font-medium px-4 py-2 shadow-sm"
      >
        + New Lead
      </button>
    </div>
  )
}

/* ================== CREATE LEAD MODAL ================== */
function CreateLeadModal({
  onClose,
  onCreate,
}: {
  onClose: () => void
  onCreate: (d: LeadDraft) => Promise<void>
}) {
  const [f, setF] = useState<LeadDraft>(EMPTY)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const [clients, setClients] = useState<ClientOpt[]>([])
  const [subs, setSubs] = useState<SubOpt[]>([])
  const [contacts, setContacts] = useState<ContactOpt[]>([])

  useEffect(() => {
    api<ClientOpt[]>('/api/crm/clients/').then(setClients).catch(() => setClients([]))
    api<ContactOpt[]>('/api/crm/requestors/').then(setContacts).catch(() => setContacts([]))
  }, [])

  // Load sub-accounts when client changes
  useEffect(() => {
    if (!f.client) { setSubs([]); return }
    api<SubOpt[]>(`/api/crm/clients/${f.client}/sub-clients/`)
      .then(setSubs)
      .catch(() => setSubs([]))
  }, [f.client])

  const update = <K extends keyof LeadDraft>(k: K, v: LeadDraft[K]) => setF((s) => ({ ...s, [k]: v }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!f.name.trim()) return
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
        className="bg-white rounded-2xl shadow-[0_30px_80px_-20px_rgba(0,0,0,0.35)] w-full max-w-3xl p-8"
      >
        <h2 className="text-[22px] font-bold text-stone-900 mb-6">Create New Lead</h2>

        <div className="space-y-5">
          {/* Lead Name */}
          <div>
            <label className={labelCls}>Lead Name <span className="text-stone-400">*</span></label>
            <input
              required
              autoFocus
              value={f.name}
              onChange={(e) => update('name', e.target.value)}
              placeholder="e.g. Mr. Amal Prabath - DXB Trip"
              className={inputCls}
            />
          </div>

          {/* Row: Client / Sub Account / Contact */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Client Account</label>
              <select
                value={f.client ?? ''}
                onChange={(e) => { const v = e.target.value ? Number(e.target.value) : null; update('client', v); update('sub_account', null) }}
                className={selectCls}
                style={selectBg}
              >
                <option value="">- Select Client</option>
                {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Sub Account</label>
              <select
                value={f.sub_account ?? ''}
                onChange={(e) => update('sub_account', e.target.value ? Number(e.target.value) : null)}
                className={selectCls}
                style={selectBg}
                disabled={!f.client}
              >
                <option value="">- Select Sub Account</option>
                {subs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Contact Person</label>
              <select
                value={f.contact ?? ''}
                onChange={(e) => update('contact', e.target.value ? Number(e.target.value) : null)}
                className={selectCls}
                style={selectBg}
              >
                <option value="">- Select Person</option>
                {contacts.map((p) => {
                  const label = `${p.first_name} ${p.last_name}`.trim() || p.email || `#${p.id}`
                  return <option key={p.id} value={p.id}>{label}</option>
                })}
              </select>
            </div>
          </div>

          {/* Row: Country / City / Pax */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Country</label>
              <input
                value={f.country}
                onChange={(e) => update('country', e.target.value)}
                placeholder="Select country..."
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>City</label>
              <input
                value={f.city}
                onChange={(e) => update('city', e.target.value)}
                placeholder="Select city..."
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>No of Pax</label>
              <input
                type="number"
                min={1}
                value={f.pax}
                onChange={(e) => update('pax', Number(e.target.value) || 1)}
                className={inputCls}
              />
            </div>
          </div>

          {/* Row: Dates */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Start Date</label>
              <input
                type="date"
                value={f.start_date}
                onChange={(e) => update('start_date', e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>End Date</label>
              <input
                type="date"
                value={f.end_date}
                onChange={(e) => update('end_date', e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          {/* Currency */}
          <div>
            <label className={labelCls}>Lead Currency</label>
            <select
              value={f.currency}
              onChange={(e) => update('currency', e.target.value)}
              className={selectCls}
              style={selectBg}
            >
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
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
            {busy ? 'Creating…' : 'Create Lead'}
          </button>
        </div>
      </form>
    </div>
  )
}
