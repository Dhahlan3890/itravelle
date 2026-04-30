import { useEffect, useRef, useState } from 'react'
import { api } from '../utils/api'
import type { Attachment } from '../lib/types'

interface Props {
  target: string      // e.g. 'api.trip'
  objectId: number
}

export default function AttachmentsPanel({ target, objectId }: Props) {
  const [items, setItems] = useState<Attachment[]>([])
  const [error, setError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const load = () => {
    setError(null)
    api<Attachment[]>('/api/power/attachments/', { query: { target, object_id: objectId } })
      .then(setItems)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed'))
  }

  useEffect(load, [target, objectId])

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    const fd = new FormData()
    fd.append('file', f)
    fd.append('target', target)
    fd.append('object_id', String(objectId))
    fd.append('title', f.name)
    setUploading(true)
    setError(null)
    try {
      await api('/api/power/attachments/', { method: 'POST', body: fd, isForm: true })
      if (fileRef.current) fileRef.current.value = ''
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const human = (n: number) => {
    if (n < 1024) return `${n} B`
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
    return `${(n / 1024 / 1024).toFixed(1)} MB`
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <input
          ref={fileRef}
          type="file"
          onChange={onFile}
          disabled={uploading}
          className="text-sm file:mr-3 file:rounded file:border file:border-slate-300 file:bg-slate-50 file:px-3 file:py-1 file:text-sm file:text-slate-700 hover:file:bg-slate-100"
        />
        {uploading && <span className="text-xs text-slate-500">Uploading…</span>}
      </div>

      {error && (
        <div className="rounded bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-xs">
          {error}
        </div>
      )}

      {items.length === 0 && !error && (
        <div className="text-sm text-slate-500">No attachments yet.</div>
      )}

      {items.length > 0 && (
        <div className="divide-y divide-slate-100 border border-slate-200 rounded bg-white">
          {items.map((a) => (
            <div key={a.id} className="flex items-center justify-between px-3 py-2 text-sm">
              <div className="min-w-0 flex-1">
                <div className="font-medium text-stone-800 truncate">{a.title || a.filename}</div>
                <div className="text-xs text-slate-500">
                  {a.filename} · {human(a.size_bytes)} · {a.mime_type || '-'}
                  {a.uploaded_by_username ? ` · by ${a.uploaded_by_username}` : ''}
                </div>
              </div>
              {a.file_url && (
                <a
                  href={a.file_url}
                  target="_blank"
                  rel="noreferrer"
                  className="ml-3 text-xs text-brand-600 hover:underline"
                >
                  Download
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
