import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowLeftRight, Plus, Receipt } from 'lucide-react'
import { useAuth } from '@/auth/AuthProvider'
import { useAccounts, useBudgets, useTransactions } from '@/hooks/queries'
import { money, moneyCompact, monthLabel, parseDate, toISODate, dateBR } from '@/lib/format'
import { PageHeader } from '@/components/layout/AppLayout'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Amount, EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback'
import { TransactionForm } from '@/components/forms/TransactionForm'
import { TransferForm } from '@/components/forms/TransferForm'
import { accountTypeLabel } from '@/lib/labels'

const INCOME = '#13805a'
const EXPENSE = '#e58a99'

export function DashboardPage() {
  const { user } = useAuth()
  const [dialog, setDialog] = useState<null | 'tx' | 'transfer'>(null)

  const now = new Date()
  const start = toISODate(new Date(now.getFullYear(), now.getMonth() - 5, 1))
  const end = toISODate(new Date(now.getFullYear(), now.getMonth() + 1, 0))
  const accounts = useAccounts()
  const txs = useTransactions(start, end)
  const budgets = useBudgets()

  const stats = useMemo(() => {
    const list = txs.data ?? []
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1)
      return { key: `${d.getFullYear()}-${d.getMonth()}`, label: monthLabel(d), income: 0, expense: 0 }
    })
    const byCat = new Map<string, number>()
    for (const t of list) {
      const d = parseDate(t.date)
      const m = months.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`)
      if (!m) continue
      m[t.type === 'INCOME' ? 'income' : 'expense'] += t.amount
      if (m === months[5] && t.type === 'EXPENSE') {
        const name = t.categoryName ?? 'Sem categoria'
        byCat.set(name, (byCat.get(name) ?? 0) + t.amount)
      }
    }
    const cur = months[5]
    const prev = months[4]
    return {
      months,
      income: cur.income,
      expense: cur.expense,
      net: cur.income - cur.expense,
      prevExpense: prev.expense,
      categories: [...byCat.entries()].sort((a, b) => b[1] - a[1]),
      recent: list.slice(0, 6),
    }
  }, [txs.data])

  const total = (accounts.data ?? []).reduce((s, a) => s + a.currentBalance, 0)
  const limitByCat = new Map(
    (budgets.data ?? [])
      .filter((b) => b.month === now.getMonth() + 1 && b.year === now.getFullYear())
      .map((b) => [b.categoryName ?? '', b.limitAmount]),
  )
  const firstName = user?.name?.split(' ')[0]
  const monthName = now.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  const expenseDelta = stats.prevExpense ? (stats.expense - stats.prevExpense) / stats.prevExpense : null

  return (
    <>
      <PageHeader
        title={firstName ? `Olá, ${firstName}` : 'Painel'}
        description={`Resumo de ${monthName}`}
        actions={<>
          <Button variant="secondary" onClick={() => setDialog('transfer')}><ArrowLeftRight />Transferir</Button>
          <Button onClick={() => setDialog('tx')}><Plus />Nova movimentação</Button>
        </>}
      />

      {(accounts.isError || txs.isError) && (
        <div className="mb-5"><ErrorState message="Não foi possível carregar seus dados." onRetry={() => { accounts.refetch(); txs.refetch() }} /></div>
      )}

      {/* Extrato do mês: o saldo é a informação que a pessoa veio ver. */}
      <section className="overflow-hidden rounded-xl bg-plum-800 text-white">
        <div className="grid gap-6 p-6 sm:p-8 md:grid-cols-[1.2fr_2fr] md:items-end">
          <div>
            <p className="text-plum-200">Saldo em todas as contas</p>
            {accounts.isLoading
              ? <Skeleton className="mt-2 h-12 w-56 bg-white/10" />
              : <p className="num mt-1 font-display text-[44px] leading-none font-semibold tracking-tight sm:text-[52px]">{money(total)}</p>}
          </div>
          <dl className="grid gap-3 border-t sm:grid-cols-3 sm:gap-4 border-white/10 pt-5 md:border-t-0 md:border-l md:pt-0 md:pl-8">
            <Figure label="Entradas no mês" value={stats.income} loading={txs.isLoading} />
            <Figure label="Saídas no mês" value={stats.expense} loading={txs.isLoading}
              note={expenseDelta !== null ? `${expenseDelta > 0 ? '+' : ''}${Math.round(expenseDelta * 100)}% vs. mês anterior` : undefined} />
            <Figure label="Resultado" value={stats.net} loading={txs.isLoading} signed />
          </dl>
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.7fr_1fr]">
        <Panel>
          <PanelHeader title="Entradas e saídas" description="Últimos 6 meses" action={
            <div className="flex gap-4 text-[13px] text-muted">
              <Legend color={INCOME} label="Entradas" /><Legend color={EXPENSE} label="Saídas" />
            </div>
          } />
          <div className="h-[260px] px-2 pt-4 pb-3">
            {txs.isLoading ? <Skeleton className="mx-3 h-full" /> : (
              <ResponsiveContainer>
                <BarChart data={stats.months} barGap={2} barCategoryGap="28%" margin={{ top: 4, right: 12, left: 4, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#e2e4ec" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: '#5f6478', fontSize: 13 }} />
                  <YAxis tickLine={false} axisLine={false} width={64} tick={{ fill: '#8f93a3', fontSize: 12 }} tickFormatter={moneyCompact} />
                  <Tooltip cursor={{ fill: '#f5f1fa' }} content={<ChartTooltip />} />
                  <Bar dataKey="income" name="Entradas" fill={INCOME} radius={[4, 4, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="expense" name="Saídas" fill={EXPENSE} radius={[4, 4, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="Contas" action={<Link to="/contas" className="text-sm font-medium text-plum-700 hover:underline">Gerenciar</Link>} />
          <ul className="mt-3 px-2 pb-3">
            {accounts.isLoading && [0, 1, 2].map((i) => <li key={i} className="px-3 py-3"><Skeleton className="h-9" /></li>)}
            {accounts.data?.length === 0 && (
              <EmptyState icon={<Receipt />} title="Nenhuma conta ainda" text="Cadastre uma conta para começar a registrar movimentações."
                action={<Button asChild size="sm"><Link to="/contas">Adicionar conta</Link></Button>} />
            )}
            {accounts.data?.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 rounded-md px-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate font-medium">{a.name}</p>
                  <p className="text-[13px] text-muted">{accountTypeLabel[a.accountType] ?? a.accountType}</p>
                </div>
                <span className={`num font-medium ${a.currentBalance < 0 ? 'text-expense' : ''}`}>{money(a.currentBalance)}</span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel>
          <PanelHeader title="Gastos por categoria" description="Neste mês, com o limite do orçamento quando houver" />
          <div className="px-5 pt-4 pb-5">
            {txs.isLoading ? <Skeleton className="h-40" /> : stats.categories.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted">Nenhuma saída registrada neste mês.</p>
            ) : (
              <ul className="flex flex-col gap-3.5">
                {stats.categories.slice(0, 6).map(([name, value]) => {
                  const limit = limitByCat.get(name)
                  const scale = Math.max(stats.categories[0][1], ...[...limitByCat.values()])
                  const over = limit !== undefined && value > limit
                  return (
                    <li key={name}>
                      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                        <span className="font-medium">{name}</span>
                        <span className="num text-muted">
                          <span className={over ? 'font-medium text-expense' : 'text-ink'}>{money(value)}</span>
                          {limit !== undefined && <> de {money(limit)}</>}
                        </span>
                      </div>
                      <div className="relative h-2 rounded-full bg-canvas" title={`${name}: ${money(value)}`}>
                        <div className={`h-full rounded-full ${over ? 'bg-expense' : 'bg-plum-500'}`} style={{ width: `${Math.min(100, (value / scale) * 100)}%` }} />
                        {limit !== undefined && (
                          <div className="absolute -top-1 h-4 w-0.5 rounded-full bg-ink" style={{ left: `${Math.min(100, (limit / scale) * 100)}%` }} aria-label={`Limite ${money(limit)}`} />
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="Últimas movimentações" action={<Link to="/movimentacoes" className="text-sm font-medium text-plum-700 hover:underline">Ver todas</Link>} />
          <ul className="mt-2 px-2 pb-3">
            {txs.isLoading && [0, 1, 2, 3].map((i) => <li key={i} className="px-3 py-2.5"><Skeleton className="h-9" /></li>)}
            {!txs.isLoading && stats.recent.length === 0 && <li className="py-8 text-center text-sm text-muted">Nada registrado ainda.</li>}
            {stats.recent.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 rounded-md px-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate font-medium">{t.description}</p>
                  <p className="text-[13px] text-muted">{dateBR(t.date)}{t.categoryName ? ` · ${t.categoryName}` : ''}</p>
                </div>
                <Amount value={t.amount} type={t.type} />
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Dialog open={dialog === 'tx'} onOpenChange={(o) => !o && setDialog(null)} title="Nova movimentação">
        <TransactionForm onDone={() => setDialog(null)} />
      </Dialog>
      <Dialog open={dialog === 'transfer'} onOpenChange={(o) => !o && setDialog(null)} title="Transferir entre contas"
        description="O valor sai de uma conta e entra na outra, sem contar como entrada ou saída.">
        <TransferForm onDone={() => setDialog(null)} />
      </Dialog>
    </>
  )
}

function Figure({ label, value, loading, note, signed }: { label: string; value: number; loading?: boolean; note?: string; signed?: boolean }) {
  return (
    <div className="flex min-w-0 items-baseline justify-between gap-3 sm:block">
      <dt className="text-[13px] text-plum-200">{label}{note && !loading && <span className="block text-[12px] sm:hidden">{note}</span>}</dt>
      <dd className="num font-display text-lg font-semibold whitespace-nowrap sm:mt-1 sm:text-[22px]">
        {loading ? <Skeleton className="h-7 w-24 bg-white/10" /> : (signed && value > 0 ? '+' : '') + money(value)}
      </dd>
      {note && !loading && <p className="mt-0.5 hidden text-[12px] text-plum-200 sm:block">{note}</p>}
    </div>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-[3px]" style={{ background: color }} />{label}</span>
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null
  const [inc, exp] = payload
  return (
    <div className="rounded-md border border-line bg-surface px-3 py-2 text-sm shadow-panel">
      <p className="mb-1 font-medium capitalize">{label}</p>
      {payload.map((p) => (
        <p key={p.name} className="flex items-center justify-between gap-6">
          <span className="inline-flex items-center gap-1.5 text-muted"><span className="size-2 rounded-[2px]" style={{ background: p.color }} />{p.name}</span>
          <span className="num">{money(p.value)}</span>
        </p>
      ))}
      {inc && exp && <p className="mt-1 flex justify-between gap-6 border-t border-line pt-1"><span className="text-muted">Resultado</span><span className="num font-medium">{money(inc.value - exp.value)}</span></p>}
    </div>
  )
}
