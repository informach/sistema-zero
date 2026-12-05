'use client'

import { Library } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { KidsBand } from '@/components/kids/kids-band'

type Open = { attemptId: string; activityTitle: string; state: string }
const OPEN = new Set(['created', 'in_progress', 'paused', 'ready_for_review'])

/** Entrada das bibliotecas de atividades dentro de Cursos (P1-11). Sem XP, posto ou ranking. */
export function LibrariesEntry() {
  return (
    <KidsBand tone="menta">
      <Link href="/bibliotecas" className="kids-carta flex min-h-11 items-center gap-3 p-5">
        <Library aria-hidden className="size-6" />
        <span className="flex flex-col">
          <span className="font-semibold">Atividades</span>
          <span className="text-sm">
            Suas bibliotecas, o que sugeriram para você e o que você começou.
          </span>
        </span>
      </Link>
    </KidsBand>
  )
}

/**
 * "Continuar atividade" no Início, junto do continuar da Jornada. Só aparece quando há uma
 * tentativa aberta; sem biblioteca ou com falha, não mostra nada (a Jornada vem primeiro).
 */
export function ContinueActivityCard() {
  const [open, setOpen] = useState<Open | null>(null)
  useEffect(() => {
    let alive = true
    fetch('/api/bibliotecas', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { attempts?: Open[] } | null) => {
        const first = body?.attempts?.find((attempt) => OPEN.has(attempt.state)) ?? null
        if (alive) setOpen(first)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])
  if (!open) return null
  return (
    <Link
      href={`/bibliotecas/tentativa/${open.attemptId}`}
      className="kids-carta mt-6 flex min-h-11 items-center gap-3 p-5"
    >
      <Library aria-hidden className="size-6" />
      <span className="flex flex-col">
        <span className="font-semibold">Continuar atividade</span>
        <span className="text-sm">{open.activityTitle}</span>
      </span>
    </Link>
  )
}
