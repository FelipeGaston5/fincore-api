
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Landmark, Loader2, Plus } from 'lucide-react'
import type { Account, AccountType } from '@/api/types'
import { accountTypeLabel } from '@/lib/labels'
import { accountsApi } from '@/api/endpoints'
import { useAccounts, useSave } from '@/hooks/queries'
import { money } from '@/lib/format'
import { PageHeader } from '@/components/layout/AppLayout'
import { Panel } from '@/components/ui/panel'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input, Select } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback'
import { RowActions } from '@/components/ui/row-actions'
import { useConfirm } from '@/components/ui/confirm'

export function AccountsPage() {
  const accounts = useAccounts()
  const [editing, setEditing] = useState<Account | 'new' | null>(null)
  const [confirm, confirmNode] = useConfirm()

  const remove = useSave(accountsApi.remove, 'Conta excluída.')

  const total = (accounts.data ?? []).reduce(
    (sum, account) => sum + account.currentBalance,
    0,
  )

  return (
    <>
      <PageHeader
        title="Contas"
        description="Onde seu dinheiro está guardado."
        actions={
          <Button onClick={() => setEditing('new')}>
            <Plus />
            Adicionar conta
          </Button>
        }
      />

      {accounts.isError && (
        <ErrorState
          message="Não foi possível carregar as contas."
          onRetry={() => accounts.refetch()}
        />
      )}

      {accounts.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-36 rounded-lg" />
          ))}
        </div>
      ) : accounts.data?.length === 0 ? (
        <Panel>
          <EmptyState
            icon={<Landmark />}
            title="Nenhuma conta cadastrada"
            text="Adicione sua conta corrente, poupança ou carteira para acompanhar os saldos."
            action={
              <Button onClick={() => setEditing('new')}>
                <Plus />
                Adicionar conta
              </Button>
            }
          />
        </Panel>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {accounts.data?.map((account) => (
              <Panel
                key={account.id}
                className="flex flex-col p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold">
                      {account.name}
                    </h2>

                    <p className="text-sm text-muted">
                      {accountTypeLabel[account.accountType] ??
                        account.accountType}
                    </p>

                    {account.institution && (
                      <p className="text-xs text-muted">
                        {account.institution}
                      </p>
                    )}
                  </div>

                  <RowActions
                    label={account.name}
                    onEdit={() => setEditing(account)}
                    onDelete={() =>
                      confirm(
                        `Excluir ${account.name}?`,
                        'A conta será removida. Contas com movimentações podem ser recusadas pela API.',
                        () => remove.mutate(account.id),
                      )
                    }
                  />
                </div>

                <p
                  className={`num mt-6 font-display text-[28px] font-semibold tracking-tight ${
                    account.currentBalance < 0 ? 'text-expense' : ''
                  }`}
                >
                  {money(account.currentBalance)}
                </p>

                <p className="num text-[13px] text-faint">
                  Saldo inicial {money(account.initialBalance)}
                </p>
              </Panel>
            ))}
          </div>

          <p className="mt-5 text-right text-muted">
            Total
            <span className="num ml-2 font-semibold text-ink">
              {money(total)}
            </span>
          </p>
        </>
      )}

      <Dialog
        open={!!editing}
        onOpenChange={(open) => !open && setEditing(null)}
        title={editing === 'new' ? 'Nova conta' : 'Editar conta'}
      >
        {editing && (
          <AccountForm
            initial={editing === 'new' ? undefined : editing}
            onDone={() => setEditing(null)}
          />
        )}
      </Dialog>

      {confirmNode}
    </>
  )
}

const schema = z.object({
  name: z.string().trim().min(1, 'Dê um nome à conta.'),
  accountType: z.enum([
    'CHECKING',
    'SAVINGS',
    'CASH',
    'WALLET',
    'PREPAID',
    'INVESTIMENT',
    'OTHER',
  ]),
  institution: z.string().optional(),
  initialBalance: z.coerce.number<string>({
    message: 'Informe um valor.',
  }),
  currency: z.string().default('BRL'),
  color: z.string().default('#1B4FE4'),
  icon: z.string().default('landmark'),
})

type AccountFormValues = z.input<typeof schema>

function AccountForm({
  initial,
  onDone,
}: {
  initial?: Account
  onDone: () => void
}) {
  const save = useSave(
    (body: z.output<typeof schema>) =>
      initial
        ? accountsApi.update(initial.id, body)
        : accountsApi.create(body),
    initial ? 'Conta atualizada.' : 'Conta criada.',
    onDone,
  )

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AccountFormValues, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: initial?.name ?? '',
      accountType: initial?.accountType ?? 'CHECKING',
      institution: initial?.institution ?? '',
      initialBalance: String(initial?.initialBalance ?? 0),
      currency: initial?.currency ?? 'BRL',
      color: initial?.color ?? '#1B4FE4',
      icon: initial?.icon ?? 'landmark',
    },
  })

  return (
    <form
      onSubmit={handleSubmit((values) => save.mutate(values))}
      noValidate
      className="flex flex-col gap-4"
    >
      <Field
        label="Nome"
        htmlFor="name"
        error={errors.name?.message}
      >
        <Input
          id="name"
          placeholder="Ex.: Nubank"
          autoFocus
          {...register('name')}
        />
      </Field>

      <Field label="Tipo" htmlFor="accountType">
        <Select
          id="accountType"
          {...register('accountType')}
        >
          <option value="CHECKING">Conta corrente</option>
          <option value="SAVINGS">Poupança</option>
          <option value="CASH">Dinheiro</option>
          <option value="WALLET">Carteira</option>
          <option value="PREPAID">Pré-paga</option>
          <option value="INVESTIMENT">Investimento</option>
          <option value="OTHER">Outra</option>
        </Select>
      </Field>

      <Field
        label="Instituição"
        htmlFor="institution"
        error={errors.institution?.message}
      >
        <Input
          id="institution"
          placeholder="Ex.: Banco do Brasil"
          {...register('institution')}
        />
      </Field>

      <Field
        label="Saldo inicial (R$)"
        htmlFor="initialBalance"
        error={errors.initialBalance?.message}
      >
        <Input
          id="initialBalance"
          type="number"
          step="0.01"
          className="num"
          {...register('initialBalance')}
        />
      </Field>

      <div className="mt-2 flex justify-end gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={onDone}
        >
          Cancelar
        </Button>

        <Button type="submit" disabled={save.isPending}>
          {save.isPending && <Loader2 className="animate-spin" />}
          {initial ? 'Salvar alterações' : 'Criar conta'}
        </Button>
      </div>
    </form>
  )
}
