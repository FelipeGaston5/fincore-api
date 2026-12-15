import type { ReactNode } from 'react'
import { Logo } from '@/components/layout/Logo'

/**
 * Lado esquerdo: a curva de saldo que se desenha uma vez ao abrir — o único
 * movimento automático do produto. Lado direito: o formulário.
 */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative flex flex-col justify-between overflow-hidden bg-plum-800 px-6 py-6 text-white sm:px-10 lg:py-10">
        <Logo inverted />
        <div className="relative hidden lg:block">
          <BalanceCurve />
          <p className="mt-8 max-w-md font-display text-[34px] leading-[1.1] font-medium tracking-tight">
            Cada real que entra e sai, no lugar certo.
          </p>
          <p className="mt-3 max-w-sm text-[15px] text-plum-200">
            Contas, categorias, orçamentos e recorrências reunidos num só painel.
          </p>
        </div>
        <p className="hidden text-sm text-plum-200/80 lg:block">© {new Date().getFullYear()} FinCore</p>
      </aside>
      <main className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-[400px]">{children}</div>
      </main>
    </div>
  )
}

function BalanceCurve() {
  const d = 'M0 150 C40 146 60 120 95 124 S150 150 185 112 S245 88 280 96 S340 60 380 52 S440 30 480 18'
  return (
    <svg viewBox="0 0 480 170" className="w-full max-w-[520px] overflow-visible" aria-hidden>
      {[40, 85, 130].map((y) => (
        <line key={y} x1="0" x2="480" y1={y} y2={y} stroke="white" strokeOpacity="0.08" />
      ))}
      <path d={`${d} L480 170 L0 170 Z`} fill="url(#fill)" opacity="0.5" />
      <path d={d} fill="none" stroke="#E2A93B" strokeWidth="3" strokeLinecap="round" pathLength={1} strokeDasharray="1" className="animate-draw" />
      <circle cx="480" cy="18" r="6" fill="#E2A93B" className="animate-[fadein_.3s_1.7s_both]" />
      <defs>
        <linearGradient id="fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#E2A93B" stopOpacity="0.35" />
          <stop offset="1" stopColor="#E2A93B" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  )
}
