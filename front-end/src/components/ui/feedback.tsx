import * as React from 'react'
import { AlertTriangle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from './button'

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-line/70', className)} />
}

export function EmptyState({ icon, title, text, action }: { icon: React.ReactNode; title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <div className="mb-3 grid size-11 place-items-center rounded-full bg-plum-50 text-plum-700 [&_svg]:size-5">{icon}</div>
      <p className="font-medium">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex items-center gap-3 rounded-md border border-expense/25 bg-expense-soft px-4 py-3 text-sm text-expense">
      <AlertTriangle className="size-4 shrink-0" />
      <span className="flex-1">{message}</span>
      {onRetry && <Button size="sm" variant="secondary" onClick={onRetry}>Tentar de novo</Button>}
    </div>
  )
}

export function Amount({ value, type, className }: { value: number; type?: 'INCOME' | 'EXPENSE'; className?: string }) {
  const fmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Math.abs(value))
  const sign = type === 'INCOME' ? '+ ' : type === 'EXPENSE' ? '− ' : value < 0 ? '− ' : ''
  return (
    <span className={cn('num whitespace-nowrap font-medium', type === 'INCOME' && 'text-income', type === 'EXPENSE' && 'text-ink', className)}>
      {sign}{fmt}
    </span>
  )
}
