'use client'

import { GameCardDialog } from '@sistemazero/member-shell/components/creator/game-card-dialog'
import { SystemLogo } from '@sistemazero/ui/system-logo'
import { Printer, RotateCw } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

/**
 * As ilhas de cliente do Início (Mesa da família, lote 2): o resto da página é do servidor.
 */

/** "Tentar de novo": lê a página de novo no servidor (`router.refresh`), sem recarregar tudo. */
export function TentarDeNovo({ className }: { className?: string }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  return (
    <button
      type="button"
      className={className}
      disabled={pending}
      aria-busy={pending || undefined}
      onClick={() => startTransition(() => router.refresh())}
    >
      <RotateCw aria-hidden />
      {pending ? 'Lendo de novo…' : 'Tentar de novo'}
    </button>
  )
}

/** "Imprimir o cartão do jogo": o cartão com o QR do jogo no Kids (`GameCardDialog`). */
export function CartaoDoJogo({
  title,
  playUrl,
  className,
}: {
  title: string
  playUrl: string
  className?: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        <Printer aria-hidden />
        Imprimir o cartão do jogo
      </button>
      {open ? (
        <GameCardDialog
          title={title}
          playUrl={playUrl}
          onClose={() => setOpen(false)}
          brand={<SystemLogo system="familia" surface="claro" />}
        />
      ) : null}
    </>
  )
}
