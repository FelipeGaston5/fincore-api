import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, Plus, Repeat } from 'lucide-react'
import type { Frequency, RecurringInput, RecurringTransaction } from '@/api/types'
import { recurringApi } from '@/api/endpoints'
import { useAccounts, useCategories, useRecurring, useSave } from '@/hooks/queries'
import { dateBR, money, today } from '@/lib/format'
import { cn } from '@/lib/utils'
import { PageHeader } from '@/components/layout/AppLayout'
import { Panel } from '@/components/ui/panel'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input, Select } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { Amount, EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback'
import { RowActions } from '@/components/ui/row-actions'
import { useConfirm } from '@/components/ui/confirm'

const FREQ: Record<Frequency, string> = { DAILY: 'Todo dia', WEEKLY: 'Toda semana', MONTHLY: 'Todo mês', YEARLY: 'Todo ano' }

export function RecurringPage() {
  const rec = useRecurring()
  const accounts = useAccounts().data ?? []
  const categories = useCategories().data ?? []
  const [editing, setEditing] = useState<RecurringTransaction | 'new' | null>(null)
  const [confirm, confirmNode] = useConfirm()
  const remove = useSave(recurringApi.remove, 'Recorrência excluída.')
  const toggle = useSave((r: RecurringTransaction) => { const { id, nextDate: _n, ...body } = r; void _n; return recurringApi.update(id, { ...body, active: !r.active }) }, 'Recorrência atualizada.')

  const active = (rec.data ?? []).filter((r) => r.active && r.frequency === 'MONTHLY')
  const monthlyNet = active.reduce((s, r) => s + (r.type === 'INCOME' ? r.amount : -r.amount), 0)

  return (
    <>
      <PageHeader title="Recorrências" description="Contas fixas e receitas que se repetem."
        actions={<Button onClick={() => setEditing('new')}><Plus />Nova recorrência</Button>} />
      {rec.data && rec.data.length > 0 && (
        <p className="mb-5 text-muted">Saldo das recorrências mensais ativas: <span className={cn('num font-semibold', monthlyNet >= 0 ? 'text-income' : 'text-expense')}>{monthlyNet >= 0 ? '+ ' : '− '}{money(Math.abs(monthlyNet))}</span> por mês</p>
      )}
      {rec.isError && <ErrorState message="Não foi possível carregar as recorrências." onRetry={() => rec.refetch()} />}
      <Panel>
        {rec.isLoading ? <div className="flex flex-col gap-2 p-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-12" />)}</div>
          : rec.data?.length === 0 ? (
            <EmptyState icon={<Repeat />} title="Nenhuma recorrência" text="Cadastre aluguel, salário ou assinaturas para não precisar lançar todo mês."
              action={<Button onClick={() => setEditing('new')}><Plus />Nova recorrência</Button>} />
          ) : (
            <ul>
              {rec.data?.map((r) => (
                <li key={r.id} className={cn('flex flex-wrap items-center gap-4 border-b border-line px-5 py-3.5 last:border-0', !r.active && 'opacity-60')}>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{r.description}</p>
                    <p className="text-[13px] text-muted">
                      {FREQ[r.frequency]} · {accounts.find((a) => a.id === r.accountId)?.name ?? 'Conta'}
                      {r.categoryId ? ` · ${categories.find((c) => c.id === r.categoryId)?.name ?? ''}` : ''}
                      {r.nextDate ? ` · próxima em ${dateBR(r.nextDate)}` : ` · desde ${dateBR(r.startDate)}`}
                    </p>
                  </div>
                  <Amount value={r.amount} type={r.type} />
                  <button role="switch" aria-checked={r.active} onClick={() => toggle.mutate(r)} aria-label={r.active ? 'Pausar' : 'Ativar'}
                    className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors', r.active ? 'bg-plum-700' : 'bg-line-strong')}>
                    <span className={cn('absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform', r.active && 'translate-x-5')} />
                  </button>
                  <RowActions label={r.description} onEdit={() => setEditing(r)}
                    onDelete={() => confirm(`Excluir ${r.description}?`, 'Movimentações já geradas continuam registradas.', () => remove.mutate(r.id))} />
                </li>
              ))}
            </ul>
          )}
      </Panel>
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)} title={editing === 'new' ? 'Nova recorrência' : 'Editar recorrência'}>
        {editing && <RecurringForm initial={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />}
      </Dialog>
      {confirmNode}
    </>
  )
}

const schema = z.object({
  type: z.enum(['INCOME', 'EXPENSE']),
  description: z.string().trim().min(1, 'Descreva a recorrência.'),
  amount: z.coerce.number<string>().positive('Informe um valor maior que zero.'),
  frequency: z.enum(['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY']),
  startDate: z.string().min(1, 'Informe a data de início.'),
  endDate: z.string().optional(),
  accountId: z.coerce.number<string>().int().positive('Escolha uma conta.'),
  categoryId: z.string().optional(),
})

function RecurringForm({ initial, onDone }: { initial?: RecurringTransaction; onDone: () => void }) {
  const accounts = useAccounts().data ?? []
  const categories = useCategories().data ?? []
  const save = useSave(
    (b: RecurringInput) => (initial ? recurringApi.update(initial.id, b) : recurringApi.create(b)),
    initial ? 'Recorrência atualizada.' : 'Recorrência criada.', onDone,
  )
  const { register, handleSubmit, watch, formState: { errors } } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: initial?.type ?? 'EXPENSE', description: initial?.description ?? '', amount: initial ? String(initial.amount) : '',
      frequency: initial?.frequency ?? 'MONTHLY', startDate: initial?.startDate ?? today(), endDate: initial?.endDate ?? '',
      accountId: String(initial?.accountId ?? accounts[0]?.id ?? ''), categoryId: initial?.categoryId ? String(initial.categoryId) : '',
    },
  })
  const type = watch('type')
  const submit = (v: z.output<typeof schema>) => save.mutate({
    ...v, accountId: String(v.accountId), endDate: v.endDate || null, categoryId: v.categoryId || null, active: initial?.active ?? true,
  })
  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tipo" htmlFor="rtype"><Select id="rtype" {...register('type')}><option value="EXPENSE">Saída</option><option value="INCOME">Entrada</option></Select></Field>
        <Field label="Frequência" htmlFor="rfreq"><Select id="rfreq" {...register('frequency')}>{Object.entries(FREQ).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
      </div>
      <Field label="Descrição" htmlFor="rdesc" error={errors.description?.message}><Input id="rdesc" placeholder="Ex.: Aluguel" {...register('description')} /></Field>
      <Field label="Valor (R$)" htmlFor="ramount" error={errors.amount?.message}><Input id="ramount" type="number" step="0.01" min="0" className="num" {...register('amount')} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Começa em" htmlFor="rstart" error={errors.startDate?.message}><Input id="rstart" type="date" {...register('startDate')} /></Field>
        <Field label="Termina em (opcional)" htmlFor="rend"><Input id="rend" type="date" {...register('endDate')} /></Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Conta" htmlFor="racc" error={errors.accountId?.message}>
          <Select id="racc" {...register('accountId')}><option value="">Escolha…</option>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</Select>
        </Field>
        <Field label="Categoria" htmlFor="rcat">
          <Select id="rcat" {...register('categoryId')}><option value="">Sem categoria</option>{categories.filter((c) => c.type === type).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
        </Field>
      </div>
      <div className="mt-2 flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onDone}>Cancelar</Button>
        <Button type="submit" disabled={save.isPending}>{save.isPending && <Loader2 className="animate-spin" />}{initial ? 'Salvar alterações' : 'Criar recorrência'}</Button>
      </div>
    </form>
  )
}
