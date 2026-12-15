import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { AuthProvider } from '@/auth/AuthProvider'
import { api, USE_MOCK } from '@/api/client'
import { App } from './App'
import './index.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: (count, err: unknown) => count < 1 && (err as { response?: { status: number } })?.response?.status !== 401, refetchOnWindowFocus: false },
  },
})

async function start() {
  if (USE_MOCK) (await import('@/api/mock')).installMock(api)
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <App />
          <Toaster position="bottom-right" richColors closeButton />
        </AuthProvider>
      </QueryClientProvider>
    </StrictMode>,
  )
}
start()
