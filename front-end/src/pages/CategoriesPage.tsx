import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, Plus, Tags } from 'lucide-react'
import type { Category, TransactionType } from '@/api/types'

declare module '@/api/types' {
  interface Category {
    categoryType: TransactionType
  }
}

import { categoriesApi } from '@/api/endpoints'
import { useCategories, useSave } from '@/hooks/queries'
import { PageHeader } from '@/components/layout/AppLayout'
import { Panel, PanelHeader } from '@/components/ui/panel'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input, Select } from '@/components/ui/input'
import { Field } from '@/components/ui/label'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback'
import { RowActions } from '@/components/ui/row-actions'
import { useConfirm } from '@/components/ui/confirm'

const SWATCHES = [
  '#4B2C78',
  '#6B45A0',
  '#13805A',
  '#2F7FB8',
  '#C23A4E',
  '#E2A93B',
  '#5F6478',
]

export function CategoriesPage() {
  const cats = useCategories()
  const [editing, setEditing] = useState<Category | TransactionType | null>(null)
  const [confirm, confirmNode] = useConfirm()

  const remove = useSave(
    categoriesApi.remove,
    'Categoria excluída.',
  )

  const group = (
    type: TransactionType,
    title: string,
    description: string,
  ) => {
    const rows = (cats.data ?? []).filter(
      (category) => category.categoryType === type,
    )

    return (
      <Panel>
        <PanelHeader
          title={title}
          description={description}
          action={
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setEditing(type)}
            >
              <Plus />
              Adicionar
            </Button>
          }
        />

        <ul className="mt-3 px-2 pb-3">
          {cats.isLoading &&
            [0, 1, 2].map((i) => (
              <li key={i} className="px-3 py-2">
                <Skeleton className="h-8" />
              </li>
            ))}

          {!cats.isLoading && rows.length === 0 && (
            <EmptyState
              icon={<Tags />}
              title="Nenhuma categoria"
              text="Categorias ajudam a entender para onde vai o dinheiro."
            />
          )}

          {rows.map((category) => (
            <li
              key={category.id}
              className="flex items-center gap-3 rounded-md px-3 py-1.5 hover:bg-canvas"
            >
              <span
                className="size-3 shrink-0 rounded-full"
                style={{ background: category.color ?? '#8f93a3' }}
                aria-hidden
              />

              <span className="flex-1 font-medium">
                {category.name}
              </span>

              <RowActions
                label={category.name}
                onEdit={() => setEditing(category)}
                onDelete={() =>
                  confirm(
                    `Excluir ${category.name}?`,
                    'Movimentações dessa categoria podem ficar sem categoria.',
                    () => remove.mutate(category.id),
                  )
                }
              />
            </li>
          ))}
        </ul>
      </Panel>
    )
  }

  return (
    <>
      <PageHeader
        title="Categorias"
        description="Organize entradas e saídas do jeito que faz sentido para você."
      />

      {cats.isError && (
        <div className="mb-5">
          <ErrorState
            message="Não foi possível carregar as categorias."
            onRetry={() => cats.refetch()}
          />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {group('EXPENSE', 'Saídas', 'Para onde o dinheiro vai')}
        {group('INCOME', 'Entradas', 'De onde o dinheiro vem')}
      </div>

      <Dialog
        open={!!editing}
        onOpenChange={(open) => !open && setEditing(null)}
        title={
          typeof editing === 'object' && editing
            ? 'Editar categoria'
            : 'Nova categoria'
        }
      >
        {editing && (
          <CategoryForm
            initial={
              typeof editing === 'object' ? editing : undefined
            }
            type={
              typeof editing === 'string'
                ? editing
                : editing.categoryType
            }
            onDone={() => setEditing(null)}
          />
        )}
      </Dialog>

      {confirmNode}
    </>
  )
}

const schema = z.object({
  name: z.string().trim().min(1, 'Dê um nome à categoria.'),
  categoryType: z.enum(['INCOME', 'EXPENSE']),
  color: z.string(),
})

type CategoryFormData = z.infer<typeof schema>

function CategoryForm({
  initial,
  type,
  onDone,
}: Readonly<{
  initial?: Category
  type: TransactionType
  onDone: () => void
}>) {
  const save = useSave(
    (body: CategoryFormData) => {
      const categoryInput = {
        name: body.name,
        categoryType: body.categoryType,
        color: body.color,
      }

      return initial
        ? categoriesApi.update(initial.id, categoryInput)
        : categoriesApi.create(categoryInput)
    },
    initial ? 'Categoria atualizada.' : 'Categoria criada.',
    onDone,
  )

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CategoryFormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: initial?.name ?? '',
      categoryType: initial?.categoryType ?? type,
      color: initial?.color ?? SWATCHES[0],
    },
  })

  const color = watch('color')

  return (
    <form
      onSubmit={handleSubmit((values) => save.mutate(values))}
      noValidate
      className="flex flex-col gap-4"
    >
      <Field
        label="Nome"
        htmlFor="cname"
        error={errors.name?.message}
      >
        <Input
          id="cname"
          autoFocus
          {...register('name')}
        />
      </Field>

      <Field label="Tipo" htmlFor="ctype">
        <Select
          id="ctype"
          {...register('categoryType')}
        >
          <option value="EXPENSE">Saída</option>
          <option value="INCOME">Entrada</option>
        </Select>
      </Field>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">
          Cor
        </legend>

        <div className="flex flex-wrap gap-2">
          {SWATCHES.map((swatch) => (
            <button
              key={swatch}
              type="button"
              onClick={() =>
                setValue('color', swatch, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              aria-label={`Cor ${swatch}`}
              aria-pressed={color === swatch}
              className={`size-8 rounded-full ring-offset-2 ${
                color === swatch ? 'ring-2 ring-ink' : ''
              }`}
              style={{ background: swatch }}
            />
          ))}
        </div>
      </fieldset>

      <div className="mt-2 flex justify-end gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={onDone}
        >
          Cancelar
        </Button>

        <Button
          type="submit"
          disabled={save.isPending}
        >
          {save.isPending && (
            <Loader2 className="animate-spin" />
          )}
          {initial ? 'Salvar alterações' : 'Criar categoria'}
        </Button>
      </div>
    </form>
  )
}