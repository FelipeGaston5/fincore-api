import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { accountsApi, budgetsApi, categoriesApi, recurringApi, transactionsApi, transfersApi } from '@/api/endpoints'
import { errorMessage } from '@/api/client'

export const qk = {
  accounts: ['accounts'] as const,
  categories: ['categories'] as const,
  transactions: (start: string, end: string) => ['transactions', start, end] as const,
  transfers: ['transfers'] as const,
  budgets: ['budgets'] as const,
  recurring: ['recurring'] as const,
}

export const useAccounts = () => useQuery({ queryKey: qk.accounts, queryFn: () => accountsApi.list() })
export const useCategories = () => useQuery({ queryKey: qk.categories, queryFn: () => categoriesApi.list() })
export const useBudgets = () => useQuery({ queryKey: qk.budgets, queryFn: () => budgetsApi.list() })
export const useRecurring = () => useQuery({ queryKey: qk.recurring, queryFn: () => recurringApi.list() })
export const useTransfers = () => useQuery({ queryKey: qk.transfers, queryFn: () => transfersApi.list() })
export const useTransactions = (start: string, end: string) =>
  useQuery({ queryKey: qk.transactions(start, end), queryFn: () => transactionsApi.byPeriod(start, end) })

/** Qualquer mudança em dinheiro afeta saldos, orçamentos e o painel: invalida tudo que depende disso. */
const MONEY_KEYS = [['accounts'], ['transactions'], ['transfers'], ['budgets'], ['recurring']]

export function useSave<TVars>(fn: (v: TVars) => Promise<unknown>, success: string, onDone?: () => void) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      MONEY_KEYS.forEach((queryKey) => qc.invalidateQueries({ queryKey }))
      qc.invalidateQueries({ queryKey: ['categories'] })
      toast.success(success)
      onDone?.()
    },
    onError: (e) => { toast.error(errorMessage(e)) },
  })
}
