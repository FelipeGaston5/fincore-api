import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AlertTriangle, ChevronLeft, ChevronRight, Loader2, PiggyBank, Plus } from 'lucide-react'
import type { Budget } from '@/api/types'
import { budgetsApi } from '@/api/endpoints'
import { useBudgets, useCategories, useSave, useTransactions } from '@/hooks/queries'
import { money, monthRange, monthTitle } from '@/lib/format'
import { cn } from '@/lib/utils'
import { PageHeader } from '@/components/layout/AppLayout'
import { Panel } from '@/components/ui/panel'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input, Select } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback'
import { RowActions } from '@/components/ui/row-actions'
import { useConfirm } from '@/components/ui/confirm'

export function BudgetsPage() {
  const [cursor, setCursor] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const month = cursor.getMonth() + 1, year = cursor.getFullYear()
  const budgets = useBudgets()
  const { start, end } = monthRange(cursor)
  const txs = useTransactions(start, end)
  const categories = useCategories().data ?? []
  const [editing, setEditing] = useState<Budget | 'new' | null>(null)
  const [confirm, confirmNode] = useConfirm()
  const remove = useSave(budgetsApi.remove, 'Orçamento excluído.')

  // Usa spentAmount da API quando existir; senão, calcula a partir das saídas do mês.
  const spentFor = (b: Budget) => b.spentAmount ?? (txs.data ?? [])
    .filter((t) => t.type === 'EXPENSE' && t.categoryId === b.categoryId).reduce((s, t) => s + t.amount, 0)
  const rows = (budgets.data ?? []).filter((b) => b.month === month && b.year === year)
    .map((b) => ({ ...b, spent: spentFor(b), name: b.categoryName ?? categories.find((c) => c.id === b.categoryId)?.name ?? 'Categoria' }))
    .sort((a, b) => b.spent / b.limitAmount - a.spent / a.limitAmount)
  const totalLimit = rows.reduce((s, r) => s + r.limitAmount, 0)
  const totalSpent = rows.reduce((s, r) => s + r.spent, 0)

  return (
    <>
      <PageHeader title="Orçamentos" description="Limites mensais por categoria de saída."
        actions={<Button onClick={() => setEditing('new')}><Plus />Definir limite</Button>} />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center rounded-md border border-line-strong bg-surface">
          <button onClick={() => setCursor(new Date(year, month - 2, 1))} className="p-2.5 text-muted hover:text-ink" aria-label="Mês anterior"><ChevronLeft className="size-4" /></button>
          <span className="min-w-36 text-center text-sm font-medium" aria-live="polite">{monthTitle(cursor)}</span>
          <button onClick={() => setCursor(new Date(year, month, 1))} className="p-2.5 text-muted hover:text-ink" aria-label="Próximo mês"><ChevronRight className="size-4" /></button>
        </div>
        {rows.length > 0 && (
          <p className="text-muted">Gasto <span className="num font-semibold text-ink">{money(totalSpent)}</span> de <span className="num">{money(totalLimit)}</span> planejados</p>
        )}
      </div>

      {budgets.isError && <ErrorState message="Não foi possível carregar os orçamentos." onRetry={() => budgets.refetch()} />}
      {budgets.isLoading ? <div className="grid gap-4 md:grid-cols-2">{[0, 1].map((i) => <Skeleton key={i} className="h-32 rounded-lg" />)}</div>
        : rows.length === 0 ? (
          <Panel><EmptyState icon={<PiggyBank />} title="Nenhum limite para este mês" text="Defina quanto pretende gastar em cada categoria e acompanhe aqui."
            action={<Button onClick={() => setEditing('new')}><Plus />Definir limite</Button>} /></Panel>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {rows.map((b) => {
              const pct = b.spent / b.limitAmount
              const state = pct > 1 ? 'over' : pct >= 0.8 ? 'near' : 'ok'
              return (
                <Panel key={b.id} className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-semibold">{b.name}</h2>
                      <p className="num text-sm text-muted">{money(b.spent)} de {money(b.limitAmount)}</p>
                    </div>
                    <RowActions label={b.name} onEdit={() => setEditing(b)}
                      onDelete={() => confirm(`Excluir limite de ${b.name}?`, 'As movimentações não são afetadas.', () => remove.mutate(b.id))} />
                  </div>
                  <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-canvas" role="progressbar" aria-valuenow={Math.round(pct * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={`${b.name}: ${Math.round(pct * 100)}% usado`}>
                    <div className={cn('h-full rounded-full', state === 'over' ? 'bg-expense' : state === 'near' ? 'bg-gold' : 'bg-plum-500')} style={{ width: `${Math.min(100, pct * 100)}%` }} />
                  </div>
                  <p className={cn('mt-2.5 flex items-center gap-1.5 text-sm', state === 'over' ? 'text-expense' : state === 'near' ? 'text-[#94650f]' : 'text-muted')}>
                    {state !== 'ok' && <AlertTriangle className="size-4" />}
                    {state === 'over' ? `Passou ${money(b.spent - b.limitAmount)} do limite`
                      : `Restam ${money(b.limitAmount - b.spent)} (${Math.round(pct * 100)}% usado)`}
                  </p>
                </Panel>
              )
            })}
          </div>
        )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)} title={editing === 'new' ? 'Definir limite' : 'Editar limite'}>
        {editing && <BudgetForm initial={editing === 'new' ? undefined : editing} month={month} year={year} onDone={() => setEditing(null)} />}
      </Dialog>
      {confirmNode}
    </>
  )
}

const schema = z.object({
  categoryId: z.coerce.number<string>().int().positive('Escolha uma categoria.'),
  limitAmount: z.coerce.number<string>().positive('Informe um limite maior que zero.'),
  month: z.coerce.number<string>().int().min(1).max(12),
  year: z.coerce.number<string>().int().min(2000),
})

function BudgetForm({ initial, month, year, onDone }: { initial?: Budget; month: number; year: number; onDone: () => void }) {
  const categories = (useCategories().data ?? []).filter((c) => c.type === 'EXPENSE')
  const save = useSave(
    (b: z.output<typeof schema>) => {
      const input = { ...b, categoryId: String(b.categoryId) }
      return initial ? budgetsApi.update(initial.id, input) : budgetsApi.create(input)
    },
    initial ? 'Limite atualizado.' : 'Limite definido.', onDone,
  )
  const { register, handleSubmit, formState: { errors } } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      categoryId: String(initial?.categoryId ?? ''), limitAmount: initial ? String(initial.limitAmount) : '',
      month: String(initial?.month ?? month), year: String(initial?.year ?? year),
    },
  })
  return (
    <form onSubmit={handleSubmit((v) => save.mutate(v))} noValidate className="flex flex-col gap-4">
      <Field label="Categoria" htmlFor="bcat" error={errors.categoryId?.message}>
        <Select id="bcat" {...register('categoryId')}><option value="">Escolha…</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
      </Field>
      <Field label="Limite (R$)" htmlFor="blimit" error={errors.limitAmount?.message}>
        <Input id="blimit" type="number" step="0.01" min="0" className="num" {...register('limitAmount')} />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Mês" htmlFor="bmonth">
          <Select id="bmonth" {...register('month')}>
            {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1} className="capitalize">{new Date(2000, i, 1).toLocaleDateString('pt-BR', { month: 'long' })}</option>)}
          </Select>
        </Field>
        <Field label="Ano" htmlFor="byear"><Input id="byear" type="number" className="num" {...register('year')} /></Field>
      </div>
      <div className="mt-2 flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onDone}>Cancelar</Button>
        <Button type="submit" disabled={save.isPending}>{save.isPending && <Loader2 className="animate-spin" />}{initial ? 'Salvar alterações' : 'Definir limite'}</Button>
      </div>
    </form>
  )
}
