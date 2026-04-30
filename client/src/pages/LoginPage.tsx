import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { api } from '../utils/api'
import { useAuth } from '../context/AuthContext'
import type { User } from '../lib/types'
import AuthBackdrop from '../components/AuthBackdrop'

interface LoginResponse {
  user: User
  tokens: {
    access: string
    refresh: string
  }
}

export default function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const { setTokens, setUser } = useAuth()
  const nav = useNavigate()
  const loc = useLocation() as { state?: { from?: string } }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const data = await api<LoginResponse>('/api/auth/login/', {
        method: 'POST',
        body: { username, password },
        skipAuth: true,
      })
      setTokens(data.tokens.access, data.tokens.refresh)
      setUser(data.user)
      nav(loc.state?.from || '/', { replace: true })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Login failed'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <AuthBackdrop />
      <div className="min-h-screen grid place-items-center p-6">
        <form
          onSubmit={submit}
          className="w-full max-w-sm bg-stone-950/60 backdrop-blur-xl border border-white/15 rounded-2xl shadow-[0_20px_60px_-20px_rgba(0,0,0,0.8)] p-8 space-y-5 text-white animate-[fadeUp_0.8s_ease-out_both]"
        >
          <div className="text-center">
            <div className="text-[10px] uppercase tracking-[0.4em] text-brand-300/80 mb-2">Est. 2026</div>
            <div className="text-3xl font-serif font-medium tracking-tight bg-gradient-to-r from-brand-200 via-brand-300 to-brand-500 bg-clip-text text-transparent">
              iTravelle
            </div>
            <div className="text-xs uppercase tracking-[0.35em] text-white/60 mt-1">B2B Travel Engine</div>
            <div className="mx-auto mt-4 h-px w-16 bg-gradient-to-r from-transparent via-brand-400/70 to-transparent" />
          </div>

          <div>
            <label className="text-[11px] uppercase tracking-[0.2em] font-medium text-white/70">Username</label>
            <input
              className="mt-1.5 w-full rounded-md bg-white/5 border border-white/20 px-3 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-brand-400 focus:ring-1 focus:ring-brand-400/60 outline-none transition"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoFocus
            />
          </div>

          <div>
            <label className="text-[11px] uppercase tracking-[0.2em] font-medium text-white/70">Password</label>
            <input
              type="password"
              className="mt-1.5 w-full rounded-md bg-white/5 border border-white/20 px-3 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-brand-400 focus:ring-1 focus:ring-brand-400/60 outline-none transition"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && (
            <div className="rounded-md bg-red-500/10 border border-red-400/40 text-red-200 text-sm px-3 py-2">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !username || !password}
            className="w-full rounded-md bg-gradient-to-r from-brand-500 via-brand-400 to-brand-300 hover:from-brand-400 hover:via-brand-300 hover:to-brand-200 disabled:opacity-50 text-stone-900 font-medium py-2.5 text-sm tracking-wide transition shadow-lg shadow-brand-900/30"
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>

          <div className="text-center text-xs text-white/60">
            New here?{' '}
            <Link to="/register" className="text-brand-300 hover:text-brand-200 hover:underline">Create an account</Link>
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
