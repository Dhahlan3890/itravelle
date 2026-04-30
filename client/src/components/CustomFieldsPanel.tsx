import { useEffect, useMemo, useState } from 'react'
import { api } from '../utils/api'
import type { CustomFieldDefinition, CustomFieldValue } from '../lib/types'

interface Props {
  target: string      // e.g. 'api.trip'
  objectId: number
}

export default function CustomFieldsPanel({ target, objectId }: Props) {
  const [defs, setDefs] = useState<CustomFieldDefinition[]>([])
  const [values, setValues] = useState<CustomFieldValue[]>([])
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState<string | null>(null)

  const load = () => {
    setError(null)
    Promise.all([
      api<CustomFieldDefinition[]>('/api/power/fields/', { query: { target, active: 1 } }),
      api<CustomFieldValue[]>(`/api/power/values/${target}/${objectId}/`),
    ])
      .then(([d, v]) => {
        setDefs(d)
        setValues(v)
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed'))
  }

  useEffect(load, [target, objectId])

  const byKey = useMemo(() => {
    const m: Record<string, CustomFieldValue> = {}
    values.forEach((v) => { m[v.definition_key] = v })
    return m
  }, [values])

  const save = async (defn: CustomFieldDefinition, raw: unknown) => {
    setSaving(defn.key)
    try {
      await api(`/api/power/values/${target}/${objectId}/`, {
        method: 'POST',
        body: { definition_key: defn.key, value: raw },
      })
      load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setSaving(null)
    }
  }

  if (defs.length === 0 && !error) {
    return (
      <div className="text-sm text-slate-500">
        No custom fields defined for this entity.
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {error && (
        <div className="rounded bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-xs">
          {error}
        </div>
      )}
      {defs.map((d) => {
        const current = byKey[d.key]
        const cur = current?.value
        return (
          <div key={d.id} className="grid grid-cols-3 gap-3 items-start">
            <div>
              <div className="text-sm font-medium text-slate-700">{d.label}</div>
              <div className="text-xs text-slate-400">{d.field_type}{d.is_required ? ' · required' : ''}</div>
              {d.help_text && <div className="text-xs text-slate-400 mt-0.5">{d.help_text}</div>}
            </div>
            <div className="col-span-2">
              <FieldInput
                defn={d}
                value={cur}
                disabled={saving === d.key}
                onSubmit={(v) => save(d, v)}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}

function FieldInput({
  defn,
  value,
  disabled,
  onSubmit,
}: {
  defn: CustomFieldDefinition
  value: unknown
  disabled?: boolean
  onSubmit: (v: unknown) => void
}) {
  const [local, setLocal] = useState<string>(() => {
    if (value === null || value === undefined) return ''
    if (typeof value === 'object') return JSON.stringify(value)
    return String(value)
  })

  useEffect(() => {
    if (value === null || value === undefined) setLocal('')
    else if (typeof value === 'object') setLocal(JSON.stringify(value))
    else setLocal(String(value))
  }, [value])

  const submit = () => {
    let out: unknown = local
    if (defn.field_type === 'number' || defn.field_type === 'decimal') {
      out = local === '' ? null : Number(local)
    } else if (defn.field_type === 'boolean') {
      out = local === 'true' || local === '1'
    } else if (defn.field_type === 'json' || defn.field_type === 'multi_select') {
      try {
        out = local === '' ? null : JSON.parse(local)
      } catch {
        out = local
      }
    } else if (defn.field_type === 'select') {
      out = local === '' ? null : local
    }
    onSubmit(out)
  }

  const common = 'rounded border border-slate-300 px-2 py-1 text-sm w-full focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none'

  if (defn.field_type === 'boolean') {
    return (
      <select value={local} onChange={(e) => setLocal(e.target.value)} onBlur={submit} disabled={disabled} className={common}>
        <option value="">-</option>
        <option value="true">true</option>
        <option value="false">false</option>
      </select>
    )
  }
  if (defn.field_type === 'select') {
    return (
      <select value={local} onChange={(e) => setLocal(e.target.value)} onBlur={submit} disabled={disabled} className={common}>
        <option value="">-</option>
        {defn.options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    )
  }
  if (defn.field_type === 'textarea' || defn.field_type === 'json') {
    return (
      <textarea
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        onBlur={submit}
        disabled={disabled}
        rows={3}
        className={common}
      />
    )
  }
  const inputType =
    defn.field_type === 'number' || defn.field_type === 'decimal' ? 'number'
      : defn.field_type === 'date' ? 'date'
      : defn.field_type === 'datetime' ? 'datetime-local'
      : defn.field_type === 'email' ? 'email'
      : defn.field_type === 'url' ? 'url'
      : 'text'
  return (
    <input
      type={inputType}
      value={local}
      onChange={(e) => setLocal(e.target.value)}
      onBlur={submit}
      disabled={disabled}
      className={common}
    />
  )
}
