import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowDown, Loader2 } from 'lucide-react'
import { transfersApi } from '@/api/endpoints'
import { useAccounts, useSave } from '@/hooks/queries'
import { money, today } from '@/lib/format'
import { Button } from '@/components/ui/button'
import { Input, Select } from '@/components/ui/input'
import { Field } from '@/components/ui/label'

const schema = z.object({
  sourceAccountId: z.coerce.number<string>().int().positive('Escolha a conta de origem.'),
  targetAccountId: z.coerce.number<string>().int().positive('Escolha a conta de destino.'),
  amount: z.coerce.number<string>().positive('Informe um valor maior que zero.'),
  date: z.string().min(1, 'Informe a data.'),
  description: z.string().optional(),
}).refine((d) => d.sourceAccountId !== d.targetAccountId, { path: ['targetAccountId'], message: 'Escolha uma conta diferente da origem.' })

export function TransferForm({ onDone }: { onDone: () => void }) {
  const accounts = useAccounts().data ?? []
  const save = useSave(transfersApi.create, 'Transferência realizada.', onDone)
  const { register, handleSubmit, formState: { errors } } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { sourceAccountId: String(accounts[0]?.id ?? ''), targetAccountId: String(accounts[1]?.id ?? ''), amount: '', date: today(), description: '' },
  })
  const opts = accounts.map((a) => (
    <option key={a.id} value={a.id}>
      {a.name} · {money(a.currentBalance)}
    </option>
  ))

  return (
    <form onSubmit={handleSubmit((v) => save.mutate({
      ...v,
      sourceAccountId: String(v.sourceAccountId),
      targetAccountId: String(v.targetAccountId),
    }))} noValidate className="flex flex-col gap-4">
      <Field label="De" htmlFor="sourceAccountId" error={errors.sourceAccountId?.message}>
        <Select id="sourceAccountId" {...register('sourceAccountId')}><option value="">Escolha…</option>{opts}</Select>
      </Field>
      <ArrowDown className="mx-auto -my-1 size-4 text-faint" aria-hidden />
      <Field label="Para" htmlFor="targetAccountId" error={errors.targetAccountId?.message}>
        <Select id="targetAccountId" aria-invalid={!!errors.targetAccountId} {...register('targetAccountId')}><option value="">Escolha…</option>{opts}</Select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Valor (R$)" htmlFor="tamount" error={errors.amount?.message}>
          <Input id="tamount" type="number" step="0.01" min="0" inputMode="decimal" className="num" {...register('amount')} />
        </Field>
        <Field label="Data" htmlFor="tdate" error={errors.date?.message}>
          <Input id="tdate" type="date" {...register('date')} />
        </Field>
      </div>
      <Field label="Observação (opcional)" htmlFor="tdesc"><Input id="tdesc" {...register('description')} /></Field>
      <div className="mt-2 flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onDone}>Cancelar</Button>
        <Button type="submit" disabled={save.isPending}>{save.isPending && <Loader2 className="animate-spin" />}Transferir</Button>
      </div>
    </form>
  )
}
