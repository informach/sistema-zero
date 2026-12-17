'use client'

import { AlertCircle, RotateCcw } from 'lucide-react'
import { useEffect } from 'react'
import { StatusScreen } from '@/components/community/status-screen'

/**
 * Página de erro (prancha `Estados`, padrão 8): "Esta página tropeçou.", sem culpa, com "Tentar de
 * novo". O botão é o `retry` do Next 16.3, e não o `reset`: este só redesenha com o que já veio do
 * servidor, então uma falha do servidor (o members fora ao carregar o layout) voltaria igual, sem
 * pedido nenhum.
 */
export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <StatusScreen
      icon={AlertCircle}
      tom="erro"
      title="Esta página tropeçou."
      text="Não foi nada que você fez. Tente de novo em alguns segundos."
    >
      <button type="button" onClick={() => retry()} className="sz-btn min-h-11 gap-2 px-4">
        <RotateCcw className="size-4" aria-hidden="true" />
        Tentar de novo
      </button>
    </StatusScreen>
  )
}
