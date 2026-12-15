import axios, { AxiosError } from 'axios'
import { tokenStore } from '@/auth/token'
import type { ApiError } from './types'

export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15_000,
})

api.interceptors.request.use((config) => {
  const token = tokenStore.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

/** Disparado quando a API responde 401: o AuthProvider escuta e faz logout. */
export const UNAUTHORIZED_EVENT = 'fincore:unauthorized'

api.interceptors.response.use(
  (r) => r,
  (error: AxiosError) => {
    const isAuthCall = error.config?.url?.startsWith('/auth')
    if (error.response?.status === 401 && !isAuthCall) {
      tokenStore.clear()
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    }
    return Promise.reject(error)
  },
)

/** Extrai uma mensagem legível de erros do Spring (ProblemDetail, ErrorResponse, validação). */
export function errorMessage(err: unknown, fallback = 'Não foi possível concluir a operação.') {
  if (axios.isAxiosError(err)) {
    if (!err.response) return 'Sem conexão com a API. Verifique se o back-end está rodando.'
    if (err.response.status >= 502 || (err.response.status === 500 && !err.response.data))
      return 'A API não respondeu. Verifique se o back-end está rodando.'
    const data = err.response.data as (ApiError & { detail?: string; error?: string }) | undefined
    if (Array.isArray(data?.errors) && data.errors.length) return data.errors.map((e) => e.message).join(' ')
    if (data?.errors && !Array.isArray(data.errors)) return Object.values(data.errors).join(' ')
    if (data?.message) return data.message
    if (data?.detail) return data.detail
    if (err.response.status === 401) return 'E-mail ou senha incorretos.'
    if (err.response.status === 403) return 'Você não tem permissão para esta ação.'
  }
  return fallback
}
