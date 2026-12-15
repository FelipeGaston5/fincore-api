import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { authApi } from '@/api/endpoints'
import { UNAUTHORIZED_EVENT } from '@/api/client'
import type { LoginRequest, RegisterRequest, User } from '@/api/types'
import { decodeJwt, isExpired, tokenStore } from './token'

interface AuthState {
  token: string | null
  user: User | null
  isAuthenticated: boolean
  login: (body: LoginRequest) => Promise<void>
  register: (body: RegisterRequest) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthState | null>(null)

function userFromToken(token: string): User | null {
  const p = decodeJwt(token)
  if (!p?.sub) return null
  return { id: p.sub, name: p.name ?? p.sub.split('@')[0], email: p.email ?? p.sub }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  const [token, setToken] = useState<string | null>(() => {
    const t = tokenStore.get()
    if (t && isExpired(t)) { tokenStore.clear(); return null }
    return t
  })
  const [user, setUser] = useState<User | null>(() => (token ? userFromToken(token) : null))

  const logout = useCallback(() => {
    tokenStore.clear()
    setToken(null)
    setUser(null)
    qc.clear()
  }, [qc])

  const accept = useCallback((t: string, u?: User) => {
    tokenStore.set(t)
    setToken(t)
    setUser(u ?? userFromToken(t))
  }, [])

  const login = useCallback(async (body: LoginRequest) => {
    const res = await authApi.login(body)
    accept(res.accessToken)
  }, [accept])

  const register = useCallback(async (body: RegisterRequest) => {
    await authApi.register(body)
    await login({
      email: body.email,
      password: body.password,
    })
  }, [login])

  // Logout quando a API devolver 401 ou quando o token expirar com a aba aberta.
  useEffect(() => {
    window.addEventListener(UNAUTHORIZED_EVENT, logout)
    let timer: number | undefined
    const exp = token ? decodeJwt(token)?.exp : undefined
    if (exp) timer = window.setTimeout(logout, Math.max(0, exp * 1000 - Date.now()))
    return () => { window.removeEventListener(UNAUTHORIZED_EVENT, logout); clearTimeout(timer) }
  }, [token, logout])

  const value = useMemo(
    () => ({ token, user, isAuthenticated: !!token, login, register, logout }),
    [token, user, login, register, logout],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth precisa estar dentro de <AuthProvider>')
  return ctx
}
