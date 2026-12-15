import { cn } from '@/lib/utils'

export function Logo({ className, inverted }: { className?: string; inverted?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="8" fill={inverted ? '#ffffff' : '#3E2463'} fillOpacity={inverted ? 0.1 : 1} />
        <path d="M7 22 L13 15 L18 18 L25 9" fill="none" stroke="#E2A93B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className={cn('font-display text-xl font-semibold tracking-tight', inverted ? 'text-white' : 'text-ink')}>FinCore</span>
    </span>
  )
}
