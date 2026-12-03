'use client'

import { Puzzle } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { KidsAccessUnavailable } from '@/components/kids/kids-access-unavailable'
import { KidsEmptyState } from '@/components/kids/kids-empty-state'

type Activity = { activityId: string; revisionId: string; title: string }

/** Atividades publicadas de uma biblioteca (a licença é conferida pelo servidor). */
export function LibraryActivities({ libraryId }: { libraryId: string }) {
  const [items, setItems] = useState<Activity[] | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const load = useCallback(async () => {
    setFailure(null)
    try {
      const response = await fetch(`/api/bibliotecas/acervo/${libraryId}`, { cache: 'no-store' })
      const body = (await response.json().catch(() => null)) as
        | Activity[]
        | { error?: { message?: string } }
        | null
      if (!response.ok || !Array.isArray(body))
        throw new Error(
          (body as { error?: { message?: string } } | null)?.error?.message ??
            'Não deu para abrir a biblioteca agora.',
        )
      setItems(body)
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'Não deu para abrir a biblioteca agora.')
    }
  }, [libraryId])
  useEffect(() => {
    void load()
  }, [load])
  if (failure) return <KidsAccessUnavailable title={failure} onRetry={load} />
  if (!items)
    return (
      <p role="status" aria-busy="true">
        Carregando as atividades...
      </p>
    )
  if (!items.length)
    return (
      <KidsEmptyState
        icon={Puzzle}
        title="Nenhuma atividade publicada ainda"
        description="Volte depois: a biblioteca recebe atividades novas."
        tone="pausa"
      />
    )
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <li key={item.activityId}>
          <Link
            href={`/bibliotecas/atividade/${item.activityId}?revisao=${item.revisionId}&biblioteca=${libraryId}`}
            className="kids-carta flex min-h-11 flex-col gap-1 p-4"
          >
            <span className="font-semibold">{item.title}</span>
            <span className="text-sm">Ver a atividade</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
