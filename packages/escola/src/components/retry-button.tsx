'use client'

/** Tentar de novo: recarrega a mesma página (o proxy tenta renovar o acesso outra vez). */
export function RetryButton({ className }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.location.reload()}>
      Tentar de novo
    </button>
  )
}
