import { useMemo, useState } from 'react'
import { ArrowLeftRight, ChevronLeft, ChevronRight, Plus, Receipt, Search } from 'lucide-react'
import type { Transaction } from '@/api/types'
import { transactionsApi } from '@/api/endpoints'
import { useAccounts, useSave, useTransactions, useTransfers } from '@/hooks/queries'
import { dateBR, money, monthRange, monthTitle } from '@/lib/format'
import { cn } from '@/lib/utils'
import { PageHeader } from '@/components/layout/AppLayout'
import { Panel } from '@/components/ui/panel'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input, Select } from '@/components/ui/input'
import { Amount, EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback'
import { RowActions } from '@/components/ui/row-actions'
import { useConfirm } from '@/components/ui/confirm'
import { TransactionForm } from '@/components/forms/TransactionForm'
import { TransferForm } from '@/components/forms/TransferForm'

export function TransactionsPage() {
  const [cursor, setCursor] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const [tab, setTab] = useState<'tx' | 'transfers'>('tx')
  const [type, setType] = useState<'' | 'INCOME' | 'EXPENSE'>('')
  const [account, setAccount] = useState('')
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<Transaction | 'new' | null>(null)
  const [transfer, setTransfer] = useState(false)
  const [confirm, confirmNode] = useConfirm()

  const { start, end } = monthRange(cursor)
  const txs = useTransactions(start, end)
  const transfers = useTransfers()
  const accounts = useAccounts().data ?? []
  const remove = useSave(transactionsApi.remove, 'Movimentação excluída.')

  const rows = useMemo(() => (txs.data ?? []).filter((t) =>
    (!type || t.type === type) && (!account || String(t.accountId) === account) &&
    (!q || t.description.toLowerCase().includes(q.toLowerCase()))), [txs.data, type, account, q])
  const income = rows.filter((t) => t.type === 'INCOME').reduce((s, t) => s + t.amount, 0)
  const expense = rows.filter((t) => t.type === 'EXPENSE').reduce((s, t) => s + t.amount, 0)
  const accName = (id: string) => accounts.find((a) => a.id === id)?.name ?? `Conta ${id}`
  const monthTransfers = (transfers.data ?? []).filter((t) => t.date >= start && t.date <= end)
  const shift = (n: number) => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + n, 1))

  return (
    <>
      <PageHeader title="Movimentações" description="Tudo o que entrou, saiu e mudou de conta."
        actions={<>
          <Button variant="secondary" onClick={() => setTransfer(true)}><ArrowLeftRight />Transferir</Button>
          <Button onClick={() => setEditing('new')}><Plus />Nova movimentação</Button>
        </>} />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center rounded-md border border-line-strong bg-surface">
          <button onClick={() => shift(-1)} className="p-2.5 text-muted hover:text-ink" aria-label="Mês anterior"><ChevronLeft className="size-4" /></button>
          <span className="min-w-36 text-center text-sm font-medium" aria-live="polite">{monthTitle(cursor)}</span>
          <button onClick={() => shift(1)} className="p-2.5 text-muted hover:text-ink" aria-label="Próximo mês"><ChevronRight className="size-4" /></button>
        </div>
        <div className="flex rounded-md bg-line/60 p-1" role="tablist">
          {([['tx', 'Entradas e saídas'], ['transfers', 'Transferências']] as const).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
              className={cn('rounded-[7px] px-3 py-1.5 text-sm', tab === k ? 'bg-surface font-medium shadow-sm' : 'text-muted hover:text-ink')}>{l}</button>
          ))}
        </div>
      </div>

      {tab === 'tx' ? (
        <Panel>
          <div className="flex flex-wrap gap-3 border-b border-line p-4">
            <div className="relative min-w-48 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar pela descrição" className="pl-9" aria-label="Buscar" />
            </div>
            <Select value={type} onChange={(e) => setType(e.target.value as typeof type)} className="w-auto" aria-label="Tipo">
              <option value="">Entradas e saídas</option><option value="INCOME">Só entradas</option><option value="EXPENSE">Só saídas</option>
            </Select>
            <Select value={account} onChange={(e) => setAccount(e.target.value)} className="w-auto" aria-label="Conta">
              <option value="">Todas as contas</option>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </Select>
          </div>

          {txs.isError && <div className="p-4"><ErrorState message="Não foi possível carregar as movimentações." onRetry={() => txs.refetch()} /></div>}
          {txs.isLoading ? <div className="flex flex-col gap-2 p-4">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-11" />)}</div>
            : rows.length === 0 ? (
              <EmptyState icon={<Receipt />} title={txs.data?.length ? 'Nada encontrado com esses filtros' : 'Nenhuma movimentação neste mês'}
                text={txs.data?.length ? 'Tente limpar a busca ou mudar o tipo.' : 'Registre uma entrada ou saída para vê-la aqui.'}
                action={!txs.data?.length && <Button onClick={() => setEditing('new')}><Plus />Nova movimentação</Button>} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-[15px]">
                  <thead className="text-[13px] text-muted">
                    <tr className="border-b border-line">
                      <th className="px-5 py-3 font-medium">Data</th><th className="px-3 py-3 font-medium">Descrição</th>
                      <th className="px-3 py-3 font-medium">Categoria</th><th className="px-3 py-3 font-medium">Conta</th>
                      <th className="px-3 py-3 text-right font-medium">Valor</th><th className="w-24 px-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((t) => (
                      <tr key={t.id} className="border-b border-line last:border-0 hover:bg-canvas/60">
                        <td className="num px-5 py-2.5 text-muted">{dateBR(t.date)}</td>
                        <td className="px-3 py-2.5 font-medium">{t.description}</td>
                        <td className="px-3 py-2.5 text-muted">{t.categoryName ?? '—'}</td>
                        <td className="px-3 py-2.5 text-muted">{t.accountName ?? accName(t.accountId)}</td>
                        <td className="px-3 py-2.5 text-right"><Amount value={t.amount} type={t.type} /></td>
                        <td className="px-3 py-1"><RowActions label={t.description} onEdit={() => setEditing(t)}
                          onDelete={() => confirm('Excluir movimentação?', `“${t.description}” de ${money(t.amount)} será removida e o saldo da conta, recalculado.`, () => remove.mutate(t.id))} /></td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="text-sm">
                    <tr className="border-t border-line-strong">
                      <td colSpan={4} className="px-5 py-3 text-muted">{rows.length} {rows.length === 1 ? 'movimentação' : 'movimentações'}</td>
                      <td colSpan={2} className="num px-3 py-3 text-right">
                        <span className="text-income">+ {money(income)}</span><span className="mx-2 text-faint">/</span><span>− {money(expense)}</span>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
        </Panel>
      ) : (
        <Panel>
          {transfers.isError && <div className="p-4"><ErrorState message="Não foi possível carregar as transferências." onRetry={() => transfers.refetch()} /></div>}
          {transfers.isLoading ? <div className="p-4"><Skeleton className="h-24" /></div>
            : monthTransfers.length === 0 ? (
              <EmptyState icon={<ArrowLeftRight />} title="Nenhuma transferência neste mês" text="Mova dinheiro entre suas contas sem afetar entradas e saídas."
                action={<Button onClick={() => setTransfer(true)}><ArrowLeftRight />Transferir</Button>} />
            ) : (
              <ul>
                {monthTransfers.map((t) => (
                  <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3 last:border-0">
                    <div>
                      <p className="font-medium">{accName(t.sourceAccountId)} <span className="text-faint">para</span> {accName(t.targetAccountId)}</p>
                      <p className="text-[13px] text-muted">{dateBR(t.date)}{t.description ? ` · ${t.description}` : ''}</p>
                    </div>
                    <span className="num font-medium">{money(t.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
        </Panel>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)} title={editing === 'new' ? 'Nova movimentação' : 'Editar movimentação'}>
        {editing && <TransactionForm initial={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />}
      </Dialog>
      <Dialog open={transfer} onOpenChange={setTransfer} title="Transferir entre contas" description="O valor sai de uma conta e entra na outra, sem contar como entrada ou saída.">
        <TransferForm onDone={() => setTransfer(false)} />
      </Dialog>
      {confirmNode}
    </>
  )
}
