import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'

export function NotFoundPage() {
  return (
    <div className="grid min-h-[60vh] place-items-center text-center">
      <div>
        <h1 className="text-3xl font-semibold">Página não encontrada</h1>
        <p className="mt-2 text-muted">O endereço pode ter mudado ou não existe.</p>
        <Button asChild className="mt-6"><Link to="/">Voltar ao painel</Link></Button>
      </div>
    </div>
  )
}
