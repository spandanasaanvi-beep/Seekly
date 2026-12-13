import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

export type CurrentUser = {
  id: string
  name: string
  email: string
  emailVerified: boolean
  role: 'user' | 'admin' | string
  isActive: boolean
  image: string | null
}

type AuthContextValue = {
  user: CurrentUser | null
  loading: boolean
  configStatus: ConfigStatus | null
  configLoading: boolean
  refreshSession: () => Promise<void>
  logout: () => Promise<void>
}

export type ConfigStatus = {
  databaseConfigured: boolean
  drizzleConfigured: boolean
  authConfigured: boolean
  supabaseConfigured: boolean
  aiVisionConfigured: boolean
  emailConfigured: boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)
const configuredApiUrl = import.meta.env.VITE_API_URL?.trim()
if (import.meta.env.PROD && !configuredApiUrl) {
  throw new Error('VITE_API_URL is required in production')
}
const apiBaseURL = configuredApiUrl?.replace(/\/$/, '') || (import.meta.env.DEV ? 'http://127.0.0.1:8787' : window.location.origin)
let configStatusPromise: Promise<ConfigStatus | null> | null = null

function loadConfigStatus() {
  if (!configStatusPromise) {
    configStatusPromise = fetch(`${apiBaseURL}/api/config/status`, {
      credentials: 'include',
    }).then(async response => {
      if (!response.ok) return null
      return await response.json() as ConfigStatus
    }).catch(() => null)
  }
  return configStatusPromise
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [configStatus, setConfigStatus] = useState<ConfigStatus | null>(null)
  const [configLoading, setConfigLoading] = useState(true)

  async function refreshConfigStatus(isActive: () => boolean) {
    setConfigLoading(true)
    try {
      const data = await loadConfigStatus()
      if (isActive()) setConfigStatus(data)
    } finally {
      if (isActive()) setConfigLoading(false)
    }
  }

  async function refreshSession() {
    setLoading(true)
    try {
      const response = await fetch(`${apiBaseURL}/api/session`, { credentials: 'include' })
      if (!response.ok) {
        setUser(null)
        return
      }
      const data = await response.json() as { authenticated: boolean; user: CurrentUser }
      setUser(data.authenticated ? data.user : null)
    } catch {
      setUser(null)
    } finally {
      setLoading(false)
    }
  }

  async function logout() {
    try {
      await fetch(`${apiBaseURL}/api/auth/sign-out`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      })
    } finally {
      setUser(null)
    }
  }

  useEffect(() => {
    let active = true
    void refreshSession()
    void refreshConfigStatus(() => active)
    return () => {
      active = false
    }
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, configStatus, configLoading, refreshSession, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return context
}
