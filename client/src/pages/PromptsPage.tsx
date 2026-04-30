import { useEffect, useState } from 'react'
import PageHeader from '../components/PageHeader'
import { api } from '../utils/api'
import type { Prompt, PromptVersion } from '../lib/types'

const inputCls = 'rounded border border-slate-300 px-2 py-1.5 text-sm w-full focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none'

export default function PromptsPage() {
  const [prompts, setPrompts] = useState<Prompt[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const [versions, setVersions] = useState<PromptVersion[]>([])
  const [error, setError] = useState<string | null>(null)

  const loadPrompts = () => {
    api<Prompt[]>('/api/core/prompts/').then(setPrompts).catch((e) => setError(e instanceof Error ? e.message : 'Failed'))
  }
  useEffect(loadPrompts, [])

  const loadVersions = (id: number) => {
    api<PromptVersion[]>(`/api/core/prompts/${id}/versions/`).then(setVersions).catch(() => setVersions([]))
  }

  useEffect(() => {
    if (selected !== null) loadVersions(selected)
  }, [selected])

  const activate = async (promptId: number, versionId: number) => {
    try {
      await api(`/api/core/prompts/${promptId}/versions/${versionId}/activate/`, { method: 'POST' })
      loadVersions(promptId)
      loadPrompts()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Activate failed')
    }
  }

  const currentPrompt = prompts.find((p) => p.id === selected) || null

  return (
    <div>
      <PageHeader title="Prompts" subtitle={`${prompts.length} prompt${prompts.length === 1 ? '' : 's'}`} />

      <div className="p-6 grid grid-cols-3 gap-6">
        {/* Prompts list */}
        <div className="col-span-1 space-y-2">
          {error && (
            <div className="rounded bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-xs">{error}</div>
          )}
          <NewPromptForm onCreated={loadPrompts} />
          <div className="bg-white rounded border border-slate-200 overflow-hidden">
            {prompts.length === 0 && (
              <div className="px-3 py-6 text-center text-sm text-slate-400">No prompts yet.</div>
            )}
            {prompts.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelected(p.id)}
                className={`w-full text-left px-3 py-2 border-b border-slate-100 hover:bg-slate-50 ${selected === p.id ? 'bg-brand-50' : ''}`}
              >
                <div className="text-sm font-medium text-stone-800">{p.name}</div>
                <div className="text-xs text-slate-500 font-mono">{p.key}</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {p.provider} · {p.model}
                  {p.live_version_id ? <span className="ml-2 text-green-700">· live v{versions.find((v) => v.id === p.live_version_id)?.version ?? ''}</span> : <span className="ml-2 text-amber-700">· no live</span>}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Prompt detail */}
        <div className="col-span-2 space-y-4">
          {!currentPrompt && (
            <div className="rounded border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500 text-sm">
              Select a prompt to view versions.
            </div>
          )}
          {currentPrompt && (
            <>
              <div className="rounded border border-slate-200 bg-white p-4">
                <div className="text-sm font-semibold text-stone-900">{currentPrompt.name}</div>
                <div className="text-xs text-slate-500 mt-1">{currentPrompt.description || 'No description.'}</div>
              </div>

              <NewVersionForm promptId={currentPrompt.id} onCreated={() => loadVersions(currentPrompt.id)} />

              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-700">Versions ({versions.length})</h3>
                {versions.length === 0 && (
                  <div className="text-sm text-slate-400">No versions yet.</div>
                )}
                {versions.map((v) => (
                  <div key={v.id} className="rounded border border-slate-200 bg-white p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-medium text-stone-800">v{v.version}</span>
                        {v.is_live && <span className="ml-2 text-xs rounded bg-green-100 text-green-700 px-2 py-0.5">LIVE</span>}
                        {v.notes && <span className="ml-2 text-xs text-slate-500">{v.notes}</span>}
                      </div>
                      <div className="flex gap-2">
                        {!v.is_live && (
                          <button onClick={() => activate(currentPrompt.id, v.id)} className="text-xs rounded border border-slate-300 px-2 py-1 hover:bg-slate-50">
                            Activate
                          </button>
                        )}
                        <TestRunBtn promptId={currentPrompt.id} />
                      </div>
                    </div>
                    <pre className="text-xs bg-slate-50 border border-slate-200 rounded p-2 overflow-auto max-h-40 whitespace-pre-wrap">{v.body}</pre>
                    {v.variables.length > 0 && (
                      <div className="text-xs text-slate-500">Vars: {v.variables.join(', ')}</div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function NewPromptForm({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ key: '', name: '', description: '', provider: 'gemini', model: 'gemini-1.5-flash' })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setErr(null)
    try {
      await api('/api/core/prompts/', { method: 'POST', body: f })
      setF({ key: '', name: '', description: '', provider: 'gemini', model: 'gemini-1.5-flash' })
      setOpen(false)
      onCreated()
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Create failed')
    } finally {
      setBusy(false)
    }
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="w-full rounded border border-dashed border-slate-300 bg-white px-3 py-2 text-sm text-slate-600 hover:bg-slate-50">
        + New prompt
      </button>
    )
  }

  return (
    <form onSubmit={submit} className="rounded border border-slate-200 bg-white p-3 space-y-2">
      <input className={inputCls} placeholder="key (e.g. manual_quote_parser)" value={f.key} onChange={(e) => setF({ ...f, key: e.target.value })} required />
      <input className={inputCls} placeholder="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required />
      <input className={inputCls} placeholder="description" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      <div className="grid grid-cols-2 gap-2">
        <input className={inputCls} placeholder="provider" value={f.provider} onChange={(e) => setF({ ...f, provider: e.target.value })} />
        <input className={inputCls} placeholder="model" value={f.model} onChange={(e) => setF({ ...f, model: e.target.value })} />
      </div>
      {err && <div className="text-xs text-red-600">{err}</div>}
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className="flex-1 rounded bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50">{busy ? 'Creating…' : 'Create'}</button>
        <button type="button" onClick={() => setOpen(false)} className="rounded border border-slate-300 px-3 py-1.5 text-sm">Cancel</button>
      </div>
    </form>
  )
}

function NewVersionForm({ promptId, onCreated }: { promptId: number; onCreated: () => void }) {
  const [body, setBody] = useState('')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setErr(null)
    try {
      await api(`/api/core/prompts/${promptId}/versions/`, { method: 'POST', body: { body, notes, variables: [] } })
      setBody('')
      setNotes('')
      onCreated()
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Create failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="rounded border border-slate-200 bg-white p-3 space-y-2">
      <div className="text-xs uppercase tracking-wide text-slate-500">New version</div>
      <textarea className={inputCls} rows={5} placeholder="Prompt body (Jinja-style vars like {{ raw_text }})" value={body} onChange={(e) => setBody(e.target.value)} required />
      <input className={inputCls} placeholder="notes (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
      {err && <div className="text-xs text-red-600">{err}</div>}
      <button type="submit" disabled={busy} className="rounded bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50">
        {busy ? 'Creating…' : 'Create version'}
      </button>
    </form>
  )
}

function TestRunBtn({ promptId }: { promptId: number }) {
  const [open, setOpen] = useState(false)
  const [vars, setVars] = useState('{}')
  const [result, setResult] = useState<unknown>(null)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const run = async () => {
    setBusy(true)
    setErr(null)
    setResult(null)
    let parsed: unknown
    try {
      parsed = JSON.parse(vars)
    } catch {
      setErr('Variables must be valid JSON.')
      setBusy(false)
      return
    }
    try {
      const data = await api(`/api/ops/prompts/${promptId}/test/`, { method: 'POST', body: { variables: parsed } })
      setResult(data)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Test failed')
    } finally {
      setBusy(false)
    }
  }

  if (!open) {
    return <button onClick={() => setOpen(true)} className="text-xs rounded border border-slate-300 px-2 py-1 hover:bg-slate-50">Test</button>
  }

  return (
    <div className="w-full space-y-2">
      <textarea value={vars} onChange={(e) => setVars(e.target.value)} rows={3} className={inputCls + ' font-mono text-xs'} placeholder='{"raw_text": "..."}' />
      {err && <div className="text-xs text-red-600">{err}</div>}
      {result !== null && (
        <pre className="text-xs bg-stone-900 text-slate-100 rounded p-2 overflow-auto max-h-60">{JSON.stringify(result, null, 2)}</pre>
      )}
      <div className="flex gap-2">
        <button onClick={run} disabled={busy} className="rounded bg-brand-600 px-3 py-1 text-xs font-medium text-white disabled:opacity-50">{busy ? 'Running…' : 'Run'}</button>
        <button onClick={() => setOpen(false)} className="rounded border border-slate-300 px-3 py-1 text-xs">Close</button>
      </div>
    </div>
  )
}
