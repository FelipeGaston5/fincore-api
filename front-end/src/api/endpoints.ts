/**
 * Único ponto de contato com as rotas do back-end.
 * Ajuste os caminhos aqui caso os controllers usem nomes diferentes.
 */
import { api } from './client'
import type * as T from './types'

/** Aceita tanto List<T> quanto Page<T> do Spring. */
const list = <X>(data: X[] | T.SpringPage<X>): X[] => (Array.isArray(data) ? data : data.content ?? [])

const crud = <E, I>(path: string) => ({
  list: async (params?: Record<string, unknown>) =>
    list<E>((await api.get(path, { params })).data),

  get: async (id: string) =>
    (await api.get<E>(`${path}/${id}`)).data,

  create: async (body: I) =>
    (await api.post<E>(path, body)).data,

  update: async (id: string, body: I) =>
    (await api.put<E>(`${path}/${id}`, body)).data,

  remove: async (id: string) => {
    await api.delete(`${path}/${id}`)
  },
})

export const authApi = {
  login: async (body: T.LoginRequest) =>
    (await api.post<T.AuthResponse>('/auth/login', body)).data,

  register: async (body: T.RegisterRequest) =>
    (await api.post<T.UserResponse>('/users', body)).data,
}

export const accountsApi = crud<T.Account, T.AccountInput>('/accounts')
export const categoriesApi = crud<T.Category, T.CategoryInput>('/categories')
export const budgetsApi = crud<T.Budget, T.BudgetInput>('/budgets')
export const recurringApi = crud<T.RecurringTransaction, T.RecurringInput>('/recurring-transactions')

export const transactionsApi = {
  ...crud<T.Transaction, T.TransactionInput>('/transactions'),
  /** startDate / endDate no formato yyyy-MM-dd; size alto para trazer o período inteiro. */
  byPeriod: async (startDate: string, endDate: string) =>
    list<T.Transaction>((await api.get('/transactions', { params: { startDate, endDate, size: 1000, sort: 'date,desc' } })).data),
}

export const transfersApi = {
  list: async () => list<T.Transfer>((await api.get('/transfers')).data),
  create: async (body: T.TransferInput) => (await api.post<T.Transfer>('/transfers', body)).data,
}
