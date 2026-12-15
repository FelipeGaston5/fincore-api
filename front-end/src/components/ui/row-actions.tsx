import { Pencil, Trash2 } from 'lucide-react'

export function RowActions({ onEdit, onDelete, label }: { onEdit?: () => void; onDelete?: () => void; label: string }) {
  return (
    <div className="flex justify-end gap-1">
      {onEdit && <button onClick={onEdit} className="rounded-md p-2 text-muted hover:bg-plum-50 hover:text-ink" aria-label={`Editar ${label}`}><Pencil className="size-4" /></button>}
      {onDelete && <button onClick={onDelete} className="rounded-md p-2 text-muted hover:bg-expense-soft hover:text-expense" aria-label={`Excluir ${label}`}><Trash2 className="size-4" /></button>}
    </div>
  )
}
