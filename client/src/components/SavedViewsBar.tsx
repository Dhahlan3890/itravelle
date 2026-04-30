import { useEffect, useState } from 'react'
import { api } from '../utils/api'
import type { SavedView } from '../lib/types'

interface Props {
  target: string  // e.g. 'api.trip'
  currentConfig: Record<string, unknown>
  onApply: (config: Record<string, unknown>) => void
}

export default function SavedViewsBar({ target, currentConfig, onApply }: Props) {
  const [views, setViews] = useState<SavedView[]>([])
  const [activeId, setActiveId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [shared, setShared] = useState(false)

  const load = () => {
    api<SavedView[]>('/api/power/saved-views/', { query: { target } })
      .then((vs) => {
        setViews(vs)
        // auto-apply default if none selected yet
        const def = vs.find((v) => v.is_default)
        if (activeId === null && def) {
          setActiveId(def.id)
          onApply(def.config || {})
        }
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed'))
  }

  useEffect(load, [target])

  const apply = (v: SavedView) => {
    setActiveId(v.id)
    onApply(v.config || {})
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    setError(null)
    try {
      await api('/api/power/saved-views/', {
        method: 'POST',
        body: {
          target,
          name: newName.trim(),
          config: currentConfig,
          shared_with_org: shared,
        },
      })
      setNewName('')
      setShared(false)
      setCreating(false)
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed')
    }
  }

  const del = async (id: number) => {
    if (!confirm('Delete this saved view?')) return
    try {
      await api(`/api/power/saved-views/${id}/`, { method: 'DELETE' })
      if (activeId === id) setActiveId(null)
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed')
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs uppercase tracking-wide text-slate-500 mr-1">Views:</span>
        {views.length === 0 && (
          <span className="text-xs text-slate-400">no saved views</span>
        )}
        {views.map((v) => (
          <div key={v.id} className="flex items-center">
            <button
              onClick={() => apply(v)}
              className={`text-xs px-2 py-1 rounded-l border ${
                activeId === v.id
                  ? 'bg-brand-600 text-white border-brand-600'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
              title={v.description || v.name}
            >
              {v.name}
              {v.is_default && <span className="ml-1 opacity-75">★</span>}
              {v.shared_with_org && <span className="ml-1 opacity-75">👥</span>}
            </button>
            <button
              onClick={() => del(v.id)}
              className="text-xs px-1.5 py-1 rounded-r border border-l-0 border-slate-300 bg-white text-slate-400 hover:text-red-600 hover:bg-red-50"
              title="Delete"
            >
              ×
            </button>
          </div>
        ))}

        {!creating ? (
          <button
            onClick={() => setCreating(true)}
            className="text-xs px-2 py-1 rounded border border-dashed border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
          >
            + Save current as view
          </button>
        ) : (
          <form onSubmit={save} className="flex items-center gap-2">
            <input
              autoFocus
              placeholder="View name…"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="rounded border border-slate-300 px-2 py-1 text-xs focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
            />
            <label className="text-xs text-slate-600 flex items-center gap-1">
              <input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} />
              Share with org
            </label>
            <button type="submit" className="text-xs rounded bg-brand-600 text-white px-2 py-1 hover:bg-brand-700">Save</button>
            <button type="button" onClick={() => { setCreating(false); setNewName('') }} className="text-xs rounded border border-slate-300 px-2 py-1">Cancel</button>
          </form>
        )}
      </div>
      {error && <div className="text-xs text-red-600">{error}</div>}
    </div>
  )
}
