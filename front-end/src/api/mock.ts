/**
 * Back-end simulado em memória, ativado com VITE_USE_MOCK=true.
 * Serve para desenvolver e demonstrar a interface sem o Spring Boot rodando.
 * Login: qualquer e-mail válido com senha "fincore123".
 */
import type { AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { AxiosError } from 'axios'
import type * as T from './types'
import { toISODate } from '@/lib/format'

type Store = {
  accounts: T.Account[]
  categories: T.Category[]
  transactions: T.Transaction[]
  transfers: T.Transfer[]
  budgets: T.Budget[]
  recurring: T.RecurringTransaction[]
}

let seq = 1000
const id = () => ++seq

function seed(): Store {
  const categories: T.Category[] = [
    { id: '1', name: 'Salário', categoryType: 'INCOME', color: '#13805A' },
    { id: '2', name: 'Freelas', categoryType: 'INCOME', color: '#3E9B7A' },
    { id: '3', name: 'Moradia', categoryType: 'EXPENSE', color: '#4B2C78' },
    { id: '4', name: 'Mercado', categoryType: 'EXPENSE', color: '#C23A4E' },
    { id: '5', name: 'Transporte', categoryType: 'EXPENSE', color: '#E2A93B' },
    { id: '6', name: 'Lazer', categoryType: 'EXPENSE', color: '#6B45A0' },
    { id: '7', name: 'Saúde', categoryType: 'EXPENSE', color: '#2F7FB8' },
  ]
  const accounts: T.Account[] = [
    {
      id: '1',
      name: 'Nubank',
      accountType: 'CHECKING',
      initialBalance: 3200,
      currentBalance: 3200,
      currency: 'BRL',
    },
    {
      id: '2',
      name: 'Caixa Poupança',
      accountType: 'SAVINGS',
      initialBalance: 12500,
      currentBalance: 12500,
      currency: 'BRL',
    },
    {
      id: '3',
      name: 'Carteira',
      accountType: 'WALLET',
      initialBalance: 950,
      currentBalance: 950,
      currency: 'BRL',
    },
  ]
  const tx: T.Transaction[] = []
  const now = new Date()
  const add = (d: Date, description: string, amount: number, type: T.TransactionType, categoryId: string, accountId: string = '1') =>
    tx.push({ id: String(id()), description, amount, type, date: toISODate(d), accountId, categoryId })
  for (let m = 5; m >= 0; m--) {
    const base = new Date(now.getFullYear(), now.getMonth() - m, 1)
    const day = (d: number) => new Date(base.getFullYear(), base.getMonth(), Math.min(d, m === 0 ? now.getDate() : 28))
    const wobble = (n: number, k: number) => Math.round(n * (1 + Math.sin(m * 1.7 + k) * 0.18))
    add(day(5), 'Salário', 7800, 'INCOME', '1')
    if (m % 2 === 0) add(day(18), 'Projeto freelance', wobble(1900, 1), 'INCOME', '2')
    add(day(8), 'Aluguel', 2300, 'EXPENSE', '3')
    add(day(10), 'Conta de luz', wobble(210, 2), 'EXPENSE', '3')
    add(day(12), 'Supermercado', wobble(890, 3), 'EXPENSE', '4')
    add(day(22), 'Feira e padaria', wobble(110, 4), 'EXPENSE', '4', '3')
    add(day(23), 'Supermercado (reposição)', wobble(200, 8), 'EXPENSE', '4')
    add(day(14), 'Combustível', wobble(380, 5), 'EXPENSE', '5')
    add(day(20), 'Cinema e jantar', wobble(260, 6), 'EXPENSE', '6')
    add(day(25), 'Farmácia', wobble(140, 7), 'EXPENSE', '7')
  }
  const y = now.getFullYear(), mo = now.getMonth() + 1
  const budgets: T.Budget[] = [
    { id: '1', categoryId: '4', limitAmount: 1300, month: mo, year: y },
    { id: '2', categoryId: '5', limitAmount: 400, month: mo, year: y },
    { id: '3', categoryId: '6', limitAmount: 250, month: mo, year: y },
    { id: '4', categoryId: '3', limitAmount: 2600, month: mo, year: y },
  ]
  const recurring: T.RecurringTransaction[] = [
    { id: '1', description: 'Aluguel', amount: 2300, type: 'EXPENSE', frequency: 'MONTHLY', startDate: '2025-01-08', accountId: '1', categoryId: '3', active: true },
    { id: '2', description: 'Salário', amount: 7800, type: 'INCOME', frequency: 'MONTHLY', startDate: '2025-01-05', accountId: '1', categoryId: '1', active: true },
    { id: '3', description: 'Academia', amount: 119.9, type: 'EXPENSE', frequency: 'MONTHLY', startDate: '2025-03-02', accountId: '1', categoryId: '7', active: false },
  ]
  return { accounts, categories, transactions: tx, transfers: [], budgets, recurring }
}

const db = seed()

function recompute() {
  for (const a of db.accounts) {
    let b = a.initialBalance ?? 0
    for (const t of db.transactions) if (t.accountId === a.id) b += t.type === 'INCOME' ? t.amount : -t.amount
    for (const tr of db.transfers) {
      if (tr.sourceAccountId === a.id) b -= tr.amount
      if (tr.targetAccountId === a.id) b += tr.amount
    }
    a.currentBalance = Math.round(b * 100) / 100
  }
}

function decorateTx(t: T.Transaction): T.Transaction {
  return {
    ...t,
    accountName: db.accounts.find((a) => a.id === t.accountId)?.name,
    categoryName: db.categories.find((c) => c.id === t.categoryId)?.name ?? null,
  }
}
function decorateBudget(b: T.Budget): T.Budget {
  const spentAmount = db.transactions
    .filter((t) => t.type === 'EXPENSE' && t.categoryId === b.categoryId)
    .filter((t) => { const [y, m] = t.date.split('-').map(Number); return y === b.year && m === b.month })
    .reduce((s, t) => s + t.amount, 0)
  return { ...b, spentAmount, categoryName: db.categories.find((c) => c.id === b.categoryId)?.name }
}

function fakeJwt(email: string) {
  const enc = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '')
  return `${enc({ alg: 'none' })}.${enc({ sub: email, name: 'Ana Souza', exp: Math.floor(Date.now() / 1000) + 8 * 3600 })}.mock`
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms))

export function installMock(instance: AxiosInstance) {
  instance.defaults.adapter = async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
    await delay(250)
    const method = (config.method ?? 'get').toUpperCase()
    const url = (config.url ?? '').replace(/^\/+/, '/')
    const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data
    const respond = (status: number, data: unknown): AxiosResponse => {
      const res = { data, status, statusText: String(status), headers: {}, config }
      if (status >= 400) throw new AxiosError(String((data as { message?: string })?.message), String(status), config, null, res)
      return res
    }

    if (url === '/auth/login') {
      if (body?.password !== 'fincore123') return respond(401, { message: 'E-mail ou senha incorretos.' })
      return respond(200, { token: fakeJwt(body.email), user: { id: 1, name: 'Ana Souza', email: body.email } })
    }
    if (url === '/auth/register') return respond(201, { token: fakeJwt(body.email), user: { id: 1, name: body.name, email: body.email } })
    if (!String(config.headers?.Authorization ?? '').startsWith('Bearer ')) return respond(401, { message: 'Não autenticado' })
    if (url === '/users/me') return respond(200, { id: 1, name: 'Ana Souza', email: 'ana@fincore.dev' })

    recompute()
    const [, resource, rawId] = url.split('/')
    const key = ({ accounts: 'accounts', categories: 'categories', transactions: 'transactions', transfers: 'transfers', budgets: 'budgets', 'recurring-transactions': 'recurring' } as const)[resource]
    if (!key) return respond(404, { message: 'Rota não encontrada' })
    const coll = db[key] as unknown as { id: string | number }[]
    const numId = rawId

    if (method === 'GET' && numId === undefined) {
      let rows: unknown[] = coll
      if (key === 'transactions') {
        const { startDate, endDate } = (config.params ?? {}) as Record<string, string>
        rows = db.transactions
          .filter((t) => (!startDate || t.date >= startDate) && (!endDate || t.date <= endDate))
          .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
          .map(decorateTx)
      }
      if (key === 'budgets') rows = db.budgets.map(decorateBudget)
      return respond(200, rows)
    }
    const idx = coll.findIndex((r) => r.id === numId)
    if (method === 'GET') return idx < 0 ? respond(404, { message: 'Não encontrado' }) : respond(200, coll[idx])
    if (method === 'POST') {
      if (key === 'transfers' && body.sourceAccountId === body.targetAccountId)
        return respond(400, { message: 'Conta de origem e destino devem ser diferentes.' })
      const row = { ...body, id: id() }
      coll.push(row)
      recompute()
      return respond(201, row)
    }
    if (idx < 0) return respond(404, { message: 'Não encontrado' })
    if (method === 'PUT') { coll[idx] = { ...coll[idx], ...body, id: numId }; recompute(); return respond(200, coll[idx]) }
    if (method === 'DELETE') {
      if (key === 'accounts' && db.transactions.some((t) => t.accountId === numId))
        return respond(409, { message: 'Esta conta possui movimentações e não pode ser excluída.' })
      coll.splice(idx, 1)
      return respond(204, null)
    }
    return respond(405, { message: 'Método não suportado' })
  }
}
