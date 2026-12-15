import type { AccountType } from '@/api/types'

export const accountTypeLabel: Record<AccountType, string> = {
  CHECKING: 'Conta corrente',
  SAVINGS: 'Poupança',
  CASH: 'Dinheiro',
  WALLET: 'Carteira digital',
  PREPAID: 'Pré-pago',
  INVESTIMENT: 'Investimentos',
  OTHER: 'Outro',
}
