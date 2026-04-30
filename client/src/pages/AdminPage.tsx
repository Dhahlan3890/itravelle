import { useEffect, useMemo, useState } from 'react'
import { api } from '../utils/api'
import type { Organization, User } from '../lib/types'

type Tab = 'orgs' | 'users' | 'fx'

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>('orgs')

  const config = {
    orgs:  { title: 'Organizations', sub: 'Manage every organization on the platform.', cta: '+ New organization' },
    users: { title: 'Pending users',  sub: 'Review and approve user access requests.',    cta: '+ Invite user'     },
    fx:    { title: 'FX rates',       sub: 'Refresh live currency conversion rates.',     cta: '+ Refresh now'      },
  }[tab]

  return (
    <div className="min-h-full bg-[#f8f7f4]">
      {/* Page header */}
      <div className="px-8 pt-8 pb-4 flex items-start justify-between">
        <div>
          <h1 className="text-[28px] font-semibold text-stone-900 leading-tight">{config.title}</h1>
          <p className="text-sm text-stone-500 mt-1">{config.sub}</p>
        </div>
        <button className="rounded-md bg-gradient-to-b from-brand-500 to-brand-600 hover:from-brand-400 hover:to-brand-600 text-white text-sm font-medium px-4 py-2 shadow-sm">
          {config.cta}
        </button>
      </div>

      {/* Tabs */}
      <div className="px-8 border-b border-stone-200">
        <div className="flex gap-1">
          <TabBtn active={tab === 'orgs'}  onClick={() => setTab('orgs')}>Organizations</TabBtn>
          <TabBtn active={tab === 'users'} onClick={() => setTab('users')}>Pending users</TabBtn>
          <TabBtn active={tab === 'fx'}    onClick={() => setTab('fx')}>FX refresh</TabBtn>
        </div>
      </div>

      {/* Content */}
      <div className="p-8">
        {tab === 'orgs' && <OrgsSection />}
        {tab === 'users' && <PendingUsersSection />}
        {tab === 'fx' && <FxRefreshSection />}
      </div>
    </div>
  )
}

function TabBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-2.5 text-[13px] border-b-2 -mb-px transition ${
        active ? 'border-stone-900 text-stone-900 font-medium' : 'border-transparent text-stone-500 hover:text-stone-800'
      }`}
    >
      {children}
    </button>
  )
}

/* ================== TOOLBAR ================== */
function Toolbar({
  query, setQuery, count, rightSlot,
}: {
  query: string
  setQuery: (s: string) => void
  count: number
  rightSlot?: React.ReactNode
}) {
  return (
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
      <div className="flex items-center gap-3">
        {rightSlot}
        <span className="text-[12px] text-stone-500">{count} result{count === 1 ? '' : 's'}</span>
      </div>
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

/* ================== TABLE PRIMITIVES ================== */
function TableShell({
  headers, children, empty, colSpan,
}: {
  headers: string[]
  children: React.ReactNode
  empty: boolean
  colSpan: number
}) {
  return (
    <div className="bg-white rounded-lg border border-stone-200 overflow-hidden shadow-sm">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-stone-50/70 border-b border-stone-200">
            {headers.map((h, i) => (
              <th key={i} className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-[0.1em] text-stone-500">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {empty ? (
            <tr><td colSpan={colSpan} className="px-4 py-10 text-center text-stone-400 text-sm">No records.</td></tr>
          ) : children}
        </tbody>
      </table>
    </div>
  )
}

function Pagination({
  page, perPage, setPerPage, total, setPage,
}: {
  page: number
  perPage: number
  setPerPage: (n: number) => void
  total: number
  setPage: (n: number) => void
}) {
  const start = total === 0 ? 0 : (page - 1) * perPage + 1
  const end = Math.min(page * perPage, total)
  const pages = Math.max(1, Math.ceil(total / perPage))
  return (
    <div className="flex items-center justify-between mt-3 px-1 text-[12px] text-stone-500">
      <div className="flex items-center gap-2">
        <span>Rows per page:</span>
        {[20, 50, 100].map((n) => (
          <button
            key={n}
            onClick={() => setPerPage(n)}
            className={`px-2 py-0.5 rounded ${perPage === n ? 'bg-stone-900 text-white font-medium' : 'text-stone-600 hover:bg-stone-100'}`}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <span>{start}–{end} of {total}</span>
        <div className="flex items-center gap-1">
          <PagerBtn disabled={page <= 1} onClick={() => setPage(1)}>«</PagerBtn>
          <PagerBtn disabled={page <= 1} onClick={() => setPage(page - 1)}>‹</PagerBtn>
          <PagerBtn disabled={page >= pages} onClick={() => setPage(page + 1)}>›</PagerBtn>
          <PagerBtn disabled={page >= pages} onClick={() => setPage(pages)}>»</PagerBtn>
        </div>
      </div>
    </div>
  )
}

function PagerBtn({ children, disabled, onClick }: { children: React.ReactNode; disabled?: boolean; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="w-6 h-6 grid place-items-center rounded text-stone-500 hover:bg-stone-100 disabled:opacity-30 disabled:hover:bg-transparent"
    >
      {children}
    </button>
  )
}

function StatusDot({ active }: { active: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className={`w-2 h-2 rounded-full ${active ? 'bg-emerald-500' : 'bg-stone-400'}`} />
      <span className={active ? 'text-emerald-700' : 'text-stone-500'}>{active ? 'Active' : 'Inactive'}</span>
    </span>
  )
}

/* ================== ORGS ================== */
function OrgsSection() {
  const [orgs, setOrgs] = useState<Organization[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(20)

  const load = () => {
    api<Organization[]>('/api/ops/orgs/').then(setOrgs).catch((e) => setError(e instanceof Error ? e.message : 'Failed'))
  }
  useEffect(load, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return orgs
    return orgs.filter((o) => `${o.name} ${o.slug} ${o.org_type}`.toLowerCase().includes(q))
  }, [orgs, query])

  const paged = filtered.slice((page - 1) * perPage, page * perPage)

  const toggle = async (org: Organization) => {
    setBusy(org.id)
    try {
      const path = org.is_active ? `/api/ops/orgs/${org.id}/deactivate/` : `/api/ops/orgs/${org.id}/activate/`
      await api(path, { method: 'POST' })
      load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div>
      {error && <ErrorBox msg={error} />}
      <Toolbar query={query} setQuery={setQuery} count={filtered.length} />
      <TableShell
        headers={['NAME', 'SLUG', 'TYPE', 'USERS', 'STATUS', 'ACTIONS']}
        colSpan={6}
        empty={paged.length === 0}
      >
        {paged.map((o) => (
          <tr key={o.id} className="border-t border-stone-100 hover:bg-stone-50/50 transition">
            <td className="px-4 py-3 font-medium text-stone-900">{o.name}</td>
            <td className="px-4 py-3 text-stone-500 font-mono text-xs">{o.slug}</td>
            <td className="px-4 py-3 text-stone-600 capitalize">{o.org_type}</td>
            <td className="px-4 py-3 text-stone-600">{o.user_count ?? '-'}</td>
            <td className="px-4 py-3 text-[13px]"><StatusDot active={o.is_active} /></td>
            <td className="px-4 py-3">
              <button
                onClick={() => toggle(o)}
                disabled={busy === o.id}
                className="text-[12px] rounded-md border border-stone-300 px-3 py-1 text-stone-700 hover:bg-stone-50 disabled:opacity-50"
              >
                {busy === o.id ? '…' : o.is_active ? 'Deactivate' : 'Activate'}
              </button>
            </td>
          </tr>
        ))}
      </TableShell>
      <Pagination page={page} perPage={perPage} setPerPage={(n) => { setPerPage(n); setPage(1) }} total={filtered.length} setPage={setPage} />
    </div>
  )
}

/* ================== PENDING USERS ================== */
function PendingUsersSection() {
  const [users, setUsers] = useState<User[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(20)

  const load = () => {
    api<User[]>('/api/ops/users/pending/').then(setUsers).catch((e) => setError(e instanceof Error ? e.message : 'Failed'))
  }
  useEffect(load, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return users
    return users.filter((u) => `${u.username} ${u.email} ${u.first_name} ${u.last_name}`.toLowerCase().includes(q))
  }, [users, query])

  const paged = filtered.slice((page - 1) * perPage, page * perPage)

  const approve = async (id: number) => {
    setBusy(id)
    try { await api(`/api/ops/users/${id}/approve/`, { method: 'POST' }); load() }
    catch (e) { setError(e instanceof Error ? e.message : 'Approve failed') }
    finally { setBusy(null) }
  }

  const suspend = async (id: number) => {
    setBusy(id)
    try { await api(`/api/ops/users/${id}/suspend/`, { method: 'POST' }); load() }
    catch (e) { setError(e instanceof Error ? e.message : 'Suspend failed') }
    finally { setBusy(null) }
  }

  return (
    <div>
      {error && <ErrorBox msg={error} />}
      <Toolbar query={query} setQuery={setQuery} count={filtered.length} />
      <TableShell
        headers={['USERNAME', 'EMAIL', 'NAME', 'ROLE', 'ORG', 'ACTIONS']}
        colSpan={6}
        empty={paged.length === 0}
      >
        {paged.map((u) => (
          <tr key={u.id} className="border-t border-stone-100 hover:bg-stone-50/50 transition">
            <td className="px-4 py-3 font-medium text-stone-900">{u.username}</td>
            <td className="px-4 py-3 text-stone-600">{u.email}</td>
            <td className="px-4 py-3 text-stone-600">{[u.first_name, u.last_name].filter(Boolean).join(' ') || '-'}</td>
            <td className="px-4 py-3 text-stone-600 capitalize">{u.role}</td>
            <td className="px-4 py-3 text-stone-600">{u.organization ?? '-'}</td>
            <td className="px-4 py-3 space-x-2">
              <button onClick={() => approve(u.id)} disabled={busy === u.id} className="text-[12px] rounded-md bg-brand-600 text-white px-3 py-1 hover:bg-brand-700 disabled:opacity-50">
                {busy === u.id ? '…' : 'Approve'}
              </button>
              <button onClick={() => suspend(u.id)} disabled={busy === u.id} className="text-[12px] rounded-md border border-red-200 text-red-600 px-3 py-1 hover:bg-red-50 disabled:opacity-50">
                Suspend
              </button>
            </td>
          </tr>
        ))}
      </TableShell>
      <Pagination page={page} perPage={perPage} setPerPage={(n) => { setPerPage(n); setPage(1) }} total={filtered.length} setPage={setPage} />
    </div>
  )
}

/* ================== FX REFRESH ================== */
function FxRefreshSection() {
  const [base, setBase] = useState('USD')
  const [targets, setTargets] = useState('LKR,EUR,GBP,AUD,INR')
  const [result, setResult] = useState<unknown>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const run = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null); setResult(null); setBusy(true)
    try {
      const data = await api('/api/ops/fx/refresh/', {
        method: 'POST',
        body: {
          base: base.toUpperCase(),
          targets: targets.split(',').map((t) => t.trim().toUpperCase()).filter(Boolean),
        },
      })
      setResult(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Refresh failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={run} className="bg-white rounded-lg border border-stone-200 p-6 shadow-sm max-w-2xl space-y-5">
      <div className="grid grid-cols-4 gap-4">
        <div>
          <label className="text-[10px] uppercase tracking-[0.1em] text-stone-500 font-semibold">Base</label>
          <input
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500/40 outline-none"
            value={base}
            onChange={(e) => setBase(e.target.value)}
            required
          />
        </div>
        <div className="col-span-3">
          <label className="text-[10px] uppercase tracking-[0.1em] text-stone-500 font-semibold">Targets (comma-separated)</label>
          <input
            className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500/40 outline-none"
            value={targets}
            onChange={(e) => setTargets(e.target.value)}
            required
          />
        </div>
      </div>
      <button
        type="submit"
        disabled={busy}
        className="rounded-md bg-gradient-to-b from-brand-500 to-brand-600 text-white text-sm font-medium px-4 py-2 hover:from-brand-400 disabled:opacity-50"
      >
        {busy ? 'Refreshing…' : 'Refresh FX rates'}
      </button>
      {error && <ErrorBox msg={error} />}
      {result !== null && (
        <pre className="rounded-md bg-stone-900 text-slate-100 p-3 text-xs overflow-auto max-h-96">{JSON.stringify(result, null, 2)}</pre>
      )}
    </form>
  )
}

function ErrorBox({ msg }: { msg: string }) {
  return <div className="rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm mb-3">{msg}</div>
}
