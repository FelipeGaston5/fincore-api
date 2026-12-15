/**
 * Tipos espelhando os DTOs do back-end Spring Boot.
 * Se algum nome de campo divergir da API real, ajuste aqui e em endpoints.ts.
 */
export type TransactionType = 'INCOME' | 'EXPENSE'
export type AccountType = | 'CHECKING'| 'SAVINGS'| 'CASH'| 'WALLET'| 'PREPAID'| 'INVESTIMENT'| 'OTHER'
export type Frequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'

export interface User { id: string; name: string; email: string }

export interface AuthResponse {
  tokenType: string; 
  accessToken: string; 
  expiresIn: number; 
  email: string
}
export interface UserResponse {
  id: string;
  name: string;
  email: string;
  enabled: boolean;
  createdAt: string;
}
export interface LoginRequest { email: string; password: string }
export interface RegisterRequest { name: string; email: string; password: string }

export interface Account {
  id: string
  name: string
  accountType: AccountType
  institution?: string | null
  initialBalance: number
  currentBalance: number
  currency: string
  color?: string | null
  icon?: string | null
}
export type AccountInput = Omit<Account, 'id' | 'currentBalance'> & { initialBalance: number }

export interface Category { 
  id: string
  name: string
  categoryType: TransactionType
  description?: string | null
  color?: string | null
  icon?: string | null
  parentCategoryId?: string | null
}
export type CategoryInput = Omit<Category, 'id'>

export interface Transaction {
  id: string
  description: string
  amount: number
  type: TransactionType
  date: string
  accountId: string
  accountName?: string
  categoryId?: string | null
  categoryName?: string | null
}
export type TransactionInput = Omit<Transaction, 'id' | 'accountName' | 'categoryName'>

export interface Transfer {
  id: string
  sourceAccountId: string
  targetAccountId: string
  amount: number
  date: string
  description?: string
}
export type TransferInput = Omit<Transfer, 'id'>

export interface Budget {
  id: string
  categoryId: string
  categoryName?: string
  limitAmount: number
  spentAmount?: number
  month: number
  year: number
}
export type BudgetInput = Omit<Budget, 'id' | 'categoryName' | 'spentAmount'>

export interface RecurringTransaction {
  id: string
  description: string
  amount: number
  type: TransactionType
  frequency: Frequency
  startDate: string
  endDate?: string | null
  nextDate?: string | null
  accountId: string
  categoryId?: string | null
  active: boolean
}
export type RecurringInput = Omit<RecurringTransaction, 'id' | 'nextDate'>

/** Page<T> do Spring Data */
export interface SpringPage<T> { content: T[]; totalElements: number; totalPages: number; number: number; size: number }

export interface ApiError { status?: number; message?: string; errors?: Record<string, string> | { field: string; message: string }[] }
