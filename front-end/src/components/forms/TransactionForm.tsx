import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import type { Transaction, TransactionInput } from '@/api/types'
import { transactionsApi } from '@/api/endpoints'
import { useAccounts, useCategories, useSave } from '@/hooks/queries'
import { today } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input, Select } from '@/components/ui/input'
import { Field } from '@/components/ui/label'

const schema = z.object({
  type: z.enum(['INCOME', 'EXPENSE']),
  description: z.string().trim().min(1, 'Descreva a movimentação.'),
  amount: z.coerce.number<string>().positive('Informe um valor maior que zero.'),
  date: z.string().min(1, 'Informe a data.'),
  accountId: z.string().trim().min(1, 'Escolha uma conta.'),
  categoryId: z.string().optional(),
})
type FormIn = z.input<typeof schema>
type FormOut = z.output<typeof schema>

export function TransactionForm({ initial, onDone }: { initial?: Transaction; onDone: () => void }) {
  const accounts = useAccounts().data ?? []
  const categories = useCategories().data ?? []
  const save = useSave(
    (body: TransactionInput) => (initial ? transactionsApi.update(initial.id, body) : transactionsApi.create(body)),
    initial ? 'Movimentação atualizada.' : 'Movimentação registrada.',
    onDone,
  )
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: initial?.type ?? 'EXPENSE',
      description: initial?.description ?? '',
      amount: initial ? String(initial.amount) : '',
      date: initial?.date ?? today(),
      accountId: String(initial?.accountId ?? accounts[0]?.id ?? ''),
      categoryId: initial?.categoryId ? String(initial.categoryId) : '',
    },
  })
  const type = watch('type')
  const options = categories

  const submit = (v: FormOut) =>
    save.mutate({ ...v, categoryId: v.categoryId || null })

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="flex flex-col gap-4">
      <div role="radiogroup" aria-label="Tipo" className="grid grid-cols-2 gap-1 rounded-md bg-canvas p-1">
        {(['EXPENSE', 'INCOME'] as const).map((t) => (
          <button key={t} type="button" role="radio" aria-checked={type === t}
            onClick={() => { setValue('type', t); setValue('categoryId', '') }}
            className={cn('h-9 rounded-[7px] text-sm font-medium transition-colors',
              type === t ? (t === 'INCOME' ? 'bg-surface text-income shadow-sm' : 'bg-surface text-expense shadow-sm') : 'text-muted hover:text-ink')}>
            {t === 'INCOME' ? 'Entrada' : 'Saída'}
          </button>
        ))}
      </div>
      <Field label="Descrição" htmlFor="description" error={errors.description?.message}>
        <Input id="description" placeholder={type === 'INCOME' ? 'Ex.: Salário' : 'Ex.: Supermercado'} aria-invalid={!!errors.description} {...register('description')} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Valor (R$)" htmlFor="amount" error={errors.amount?.message}>
          <Input id="amount" type="number" step="0.01" min="0" inputMode="decimal" className="num" aria-invalid={!!errors.amount} {...register('amount')} />
        </Field>
        <Field label="Data" htmlFor="date" error={errors.date?.message}>
          <Input id="date" type="date" aria-invalid={!!errors.date} {...register('date')} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Conta" htmlFor="accountId" error={errors.accountId?.message}>
          <Select id="accountId" aria-invalid={!!errors.accountId} {...register('accountId')}>
            <option value="">Escolha…</option>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </Select>
        </Field>
        <Field label="Categoria" htmlFor="categoryId">
          <Select id="categoryId" {...register('categoryId')}>
            <option value="">Sem categoria</option>
            {options.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </Field>
      </div>
      <div className="mt-2 flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onDone}>Cancelar</Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending && <Loader2 className="animate-spin" />}
          {initial ? 'Salvar alterações' : 'Registrar'}
        </Button>
      </div>
    </form>
  )
}
