import { lazy } from 'react'
import type React from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { RequireAuth, PublicOnly } from '@/auth/guards'
import { AppLayout } from '@/components/layout/AppLayout'
import { LoginPage } from '@/pages/auth/LoginPage'
import { RegisterPage } from '@/pages/auth/RegisterPage'
import { NotFoundPage } from '@/pages/NotFoundPage'

const page = (load: () => Promise<Record<string, React.ComponentType>>, name: string) =>
  lazy(() => load().then((m) => ({ default: m[name] })))
const DashboardPage = page(() => import('@/pages/DashboardPage'), 'DashboardPage')
const TransactionsPage = page(() => import('@/pages/TransactionsPage'), 'TransactionsPage')
const AccountsPage = page(() => import('@/pages/AccountsPage'), 'AccountsPage')
const CategoriesPage = page(() => import('@/pages/CategoriesPage'), 'CategoriesPage')
const BudgetsPage = page(() => import('@/pages/BudgetsPage'), 'BudgetsPage')
const RecurringPage = page(() => import('@/pages/RecurringPage'), 'RecurringPage')

const router = createBrowserRouter([
  { element: <PublicOnly />, children: [
    { path: '/login', element: <LoginPage /> },
    { path: '/cadastro', element: <RegisterPage /> },
  ] },
  { element: <RequireAuth />, children: [
    { element: <AppLayout />, children: [
      { index: true, element: <DashboardPage /> },
      { path: 'movimentacoes', element: <TransactionsPage /> },
      { path: 'contas', element: <AccountsPage /> },
      { path: 'categorias', element: <CategoriesPage /> },
      { path: 'orcamentos', element: <BudgetsPage /> },
      { path: 'recorrencias', element: <RecurringPage /> },
      { path: '*', element: <NotFoundPage /> },
    ] },
  ] },
])

export function App() {
  return <RouterProvider router={router} />
}
