import { useState } from 'react'
import { Dialog } from './dialog'
import { Button } from './button'

/** Confirmação antes de excluir. Uso: const [confirm, node] = useConfirm(); confirm('Excluir X?', () => ...) */
export function useConfirm() {
  const [state, setState] = useState<{ title: string; text: string; action: () => void } | null>(null)
  const node = (
    <Dialog open={!!state} onOpenChange={(o) => !o && setState(null)} title={state?.title ?? ''} description={state?.text}>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={() => setState(null)}>Cancelar</Button>
        <Button variant="danger" onClick={() => { state?.action(); setState(null) }}>Excluir</Button>
      </div>
    </Dialog>
  )
  const ask = (title: string, text: string, action: () => void) => setState({ title, text, action })
  return [ask, node] as const
}
