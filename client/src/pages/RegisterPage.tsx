import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../utils/api'
import { useAuth } from '../context/AuthContext'
import type { User } from '../lib/types'
import AuthBackdrop from '../components/AuthBackdrop'

interface RegisterResponse {
  user: User
  tokens: { access: string; refresh: string }
  message: string
}

export default function RegisterPage() {
  const navigate = useNavigate()
  const { setTokens, setUser } = useAuth()
  const [f, setF] = useState({
    org_name: '',
    org_type: 'agency' as 'agency' | 'supplier' | 'client',
    username: '',
    email: '',
    password: '',
    first_name: '',
    last_name: '',
  })
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const data = await api<RegisterResponse>('/api/auth/register/', {
        method: 'POST',
        body: f,
        skipAuth: true,
      })
      setTokens(data.tokens.access, data.tokens.refresh)
      setUser(data.user)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  const labelCls = 'text-[11px] uppercase tracking-[0.2em] font-medium text-white/70'
  const inputCls = 'mt-1.5 w-full rounded-md bg-white/5 border border-white/20 px-3 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-brand-400 focus:ring-1 focus:ring-brand-400/60 outline-none transition'

  return (
    <>
      <AuthBackdrop />
      <div className="min-h-screen grid place-items-center p-6">
        <form
          onSubmit={submit}
          className="w-full max-w-md bg-stone-950/60 backdrop-blur-xl border border-white/15 rounded-2xl shadow-[0_20px_60px_-20px_rgba(0,0,0,0.8)] p-8 space-y-5 text-white animate-[fadeUp_0.8s_ease-out_both]"
        >
          <div className="text-center">
            <div className="text-[10px] uppercase tracking-[0.4em] text-brand-300/80 mb-2">Join the engine</div>
            <div className="text-3xl font-serif font-medium tracking-tight bg-gradient-to-r from-brand-200 via-brand-300 to-brand-500 bg-clip-text text-transparent">
              Create account
            </div>
            <div className="text-xs uppercase tracking-[0.3em] text-white/60 mt-1">Register a new organization</div>
            <div className="mx-auto mt-4 h-px w-16 bg-gradient-to-r from-transparent via-brand-400/70 to-transparent" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Organization</label>
              <input className={inputCls} value={f.org_name} onChange={(e) => setF({ ...f, org_name: e.target.value })} required />
            </div>
            <div>
              <label className={labelCls}>Org type</label>
              <select className={inputCls} value={f.org_type} onChange={(e) => setF({ ...f, org_type: e.target.value as typeof f.org_type })}>
                <option className="bg-stone-900" value="agency">Agency</option>
                <option className="bg-stone-900" value="supplier">Supplier</option>
                <option className="bg-stone-900" value="client">Client</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>First name</label>
              <input className={inputCls} value={f.first_name} onChange={(e) => setF({ ...f, first_name: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Last name</label>
              <input className={inputCls} value={f.last_name} onChange={(e) => setF({ ...f, last_name: e.target.value })} />
            </div>
          </div>

          <div>
            <label className={labelCls}>Username</label>
            <input className={inputCls} value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} required />
          </div>
          <div>
            <label className={labelCls}>Email</label>
            <input type="email" className={inputCls} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required />
          </div>
          <div>
            <label className={labelCls}>Password</label>
            <input type="password" className={inputCls} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required minLength={6} />
          </div>

          {error && (
            <div className="rounded-md bg-red-500/10 border border-red-400/40 text-red-200 text-sm px-3 py-2">{error}</div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-gradient-to-r from-brand-500 via-brand-400 to-brand-300 hover:from-brand-400 hover:via-brand-300 hover:to-brand-200 disabled:opacity-50 text-stone-900 font-medium py-2.5 text-sm tracking-wide transition shadow-lg shadow-brand-900/30"
          >
            {loading ? 'Creating…' : 'Create account'}
          </button>

          <div className="text-center text-xs text-white/60">
            Already have an account?{' '}
            <Link to="/login" className="text-brand-300 hover:text-brand-200 hover:underline">Sign in</Link>
          </div>
          <div className="text-center text-[11px] text-white/40">
            <Link to="/landing" className="hover:text-white/70">← Back to landing</Link>
          </div>
        </form>
      </div>

      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </>
  )
}
