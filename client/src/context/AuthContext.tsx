import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { User } from '../lib/types'

interface AuthState {
  access: string | null
  refresh: string | null
  user: User | null
}

interface AuthContextValue extends AuthState {
  setTokens: (access: string, refresh: string) => void
  setUser: (user: User | null) => void
  clear: () => void
}

const STORAGE_KEY = 'itravelle-auth'

// Module-level snapshot so non-React callers (api util) can read the current
// access token without going through a hook. Updated by the provider on every
// state change and on storage events from other tabs.
let tokenSnapshot: string | null = null
let clearSnapshot: (() => void) | null = null

function readStored(): AuthState {
  if (typeof window === 'undefined') return { access: null, refresh: null, user: null }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { access: null, refresh: null, user: null }
    const parsed = JSON.parse(raw) as Partial<AuthState> | { state?: Partial<AuthState> }
    // Migrate from prior zustand-persist shape: { state: {...}, version: N }
    const source = 'state' in parsed && parsed.state ? parsed.state : parsed
    return {
      access: (source as AuthState).access ?? null,
      refresh: (source as AuthState).refresh ?? null,
      user: (source as AuthState).user ?? null,
    }
  } catch {
    return { access: null, refresh: null, user: null }
  }
}

function writeStored(s: AuthState) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s))
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(readStored)
  const stateRef = useRef(state)

  const persist = useCallback((next: AuthState) => {
    stateRef.current = next
    tokenSnapshot = next.access
    setState(next)
    writeStored(next)
  }, [])

  const setTokens = useCallback(
    (access: string, refresh: string) => {
      persist({ ...stateRef.current, access, refresh })
    },
    [persist],
  )

  const setUser = useCallback(
    (user: User | null) => {
      persist({ ...stateRef.current, user })
    },
    [persist],
  )

  const clear = useCallback(() => {
    persist({ access: null, refresh: null, user: null })
  }, [persist])

  // Keep snapshots in sync so api.ts can read the token / clear on 401.
  useEffect(() => {
    tokenSnapshot = state.access
    clearSnapshot = clear
    return () => {
      clearSnapshot = null
    }
  }, [state.access, clear])

  // Sync across tabs.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return
      const next = readStored()
      stateRef.current = next
      tokenSnapshot = next.access
      setState(next)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ ...state, setTokens, setUser, clear }),
    [state, setTokens, setUser, clear],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>')
  return ctx
}

// Non-hook accessors for modules that run outside the React tree (api util).
export function getAccessToken(): string | null {
  if (tokenSnapshot !== null) return tokenSnapshot
  // Cold read on first call before provider mounts.
  tokenSnapshot = readStored().access
  return tokenSnapshot
}

export function clearAuth(): void {
  if (clearSnapshot) {
    clearSnapshot()
    return
  }
  // Provider not mounted - wipe storage directly so the next read is clean.
  tokenSnapshot = null
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(STORAGE_KEY)
  }
}

export const isAuthenticated = () => !!getAccessToken()
