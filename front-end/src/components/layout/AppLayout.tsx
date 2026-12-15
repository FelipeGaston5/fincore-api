import { Suspense, useState, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { ArrowLeftRight, LayoutGrid, LogOut, Menu, PiggyBank, Repeat, Tags, Wallet, X } from 'lucide-react'
import { useAuth } from '@/auth/AuthProvider'
import { USE_MOCK } from '@/api/client'
import { cn } from '@/lib/utils'
import { Logo } from './Logo'

const NAV = [
  { to: '/', label: 'Painel', icon: LayoutGrid, end: true },
  { to: '/movimentacoes', label: 'Movimentações', icon: ArrowLeftRight },
  { to: '/contas', label: 'Contas', icon: Wallet },
  { to: '/categorias', label: 'Categorias', icon: Tags },
  { to: '/orcamentos', label: 'Orçamentos', icon: PiggyBank },
  { to: '/recorrencias', label: 'Recorrências', icon: Repeat },
]

export function AppLayout() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const [lastPath, setLastPath] = useState(pathname)
  if (pathname !== lastPath) { setLastPath(pathname); setOpen(false) }

  const initials = (user?.name ?? '?').split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_1fr]">
      {/* Barra superior no celular */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-plum-800 px-4 lg:hidden">
        <Logo inverted />
        <button onClick={() => setOpen(true)} className="rounded-md p-2 text-white hover:bg-white/10" aria-label="Abrir menu">
          <Menu className="size-5" />
        </button>
      </header>

      {open && <div className="fixed inset-0 z-40 bg-plum-900/40 lg:hidden" onClick={() => setOpen(false)} />}

      <aside className={cn(
        'fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col bg-plum-800 px-4 py-5 text-white transition-transform lg:sticky lg:top-0 lg:h-dvh lg:w-auto lg:translate-x-0',
        open ? 'translate-x-0' : '-translate-x-full',
      )}>
        <div className="flex items-center justify-between px-2">
          <Logo inverted />
          <button onClick={() => setOpen(false)} className="rounded-md p-1.5 hover:bg-white/10 lg:hidden" aria-label="Fechar menu"><X className="size-5" /></button>
        </div>
        <nav className="mt-8 flex flex-col gap-0.5" aria-label="Principal">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => cn(
              'flex items-center gap-3 rounded-md px-3 py-2.5 text-[15px] transition-colors',
              isActive ? 'bg-white text-plum-800 font-medium' : 'text-plum-100 hover:bg-white/8 hover:text-white',
            )}>
              <Icon className="size-[18px]" />{label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto border-t border-white/10 pt-4">
          {USE_MOCK && <p className="mb-3 rounded-md bg-gold/15 px-3 py-2 text-[13px] text-gold">Dados simulados</p>}
          <div className="flex items-center gap-3 px-1">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gold text-sm font-semibold text-plum-900">{initials}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{user?.name}</p>
              <p className="truncate text-[13px] text-plum-200">{user?.email}</p>
            </div>
            <button onClick={logout} className="rounded-md p-2 text-plum-200 hover:bg-white/10 hover:text-white" aria-label="Sair" title="Sair">
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </aside>

      <main className="min-w-0 px-4 py-6 sm:px-8 lg:py-9">
        <div className="mx-auto max-w-[1180px]"><Suspense fallback={null}><Outlet /></Suspense></div>
      </main>
    </div>
  )
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[28px] font-semibold leading-tight sm:text-[32px]">{title}</h1>
        {description && <p className="mt-1 text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}
