'use client'

import {
  type LessonInvestigationLabel,
  type LessonInvestigationState,
  type ParentLessonInvestigations,
  ParentLessonInvestigationsSchema,
} from '@sistemazero/core/learning/lesson-learner-investigations'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { useEffect, useState } from 'react'

const ROTULO: Record<LessonInvestigationLabel, string> = {
  sei: 'Sei',
  suponho: 'Suponho',
  'vou-verificar': 'Vou verificar',
}

const ESTADO: Record<LessonInvestigationState, string> = {
  aberta: 'Ainda vai testar',
  confirmada: 'A hipótese se confirmou',
  'ainda-nao': 'Ainda não se confirmou',
}

type Read =
  | { profileId: string; status: 'loading' | 'unavailable' }
  | { profileId: string; status: 'ready'; items: ParentLessonInvestigations['investigations'] }

/**
 * "Testes do diário" (o Inventor, 11/12/2026): os testes que a criança fez nas aulas — o caso que
 * falhava, a hipótese (com Sei, Suponho ou Vou verificar) e o resultado da verificação —, os mais
 * recentes primeiro. Só leitura, do jeito que a criança registrou. Sem testes, o cartão não aparece.
 */
export function GuardianInvestigationsCard({ profileId }: { profileId: string }) {
  const [read, setRead] = useState<Read>({ profileId, status: 'loading' })
  useEffect(() => {
    const controller = new AbortController()
    setRead({ profileId, status: 'loading' })
    fetch(`/api/familia/children/${encodeURIComponent(profileId)}/investigations`, {
      cache: 'no-store',
      signal: controller.signal,
    })
      .then(async (response) => {
        const parsed = ParentLessonInvestigationsSchema.safeParse(
          response.ok ? await response.json() : null,
        )
        setRead(
          parsed.success && parsed.data.profileId === profileId
            ? { profileId, status: 'ready', items: parsed.data.investigations }
            : { profileId, status: 'unavailable' },
        )
      })
      .catch(() => {
        if (!controller.signal.aborted) setRead({ profileId, status: 'unavailable' })
      })
    return () => controller.abort()
  }, [profileId])
  if (read.profileId !== profileId || read.status === 'loading') return null
  // Fora do ar, o cartão some (o "O que contou nas aulas" já avisa quando a leitura falha).
  if (read.status !== 'ready' || !read.items.length) return null
  return (
    <section className="sz-card flex flex-col gap-4 p-6" aria-labelledby="testes-do-diario">
      <div>
        <h2 id="testes-do-diario" className="sz-display text-xl">
          Testes do diário
        </h2>
        <p className="text-muted-foreground text-sm">
          O que a criança testou nas aulas: o caso, o que ela achava e o que aconteceu.
        </p>
      </div>
      <ul className="flex flex-col gap-3">
        {read.items.map((teste) => (
          <li
            key={`${teste.lessonId}:${teste.updatedAt}:${teste.hipotese}`}
            className="rounded-xl bg-muted/50 px-4 py-3"
          >
            <p className="font-semibold text-sm">
              {teste.lessonTitle}
              {teste.sectionTitle ? ` · ${teste.sectionTitle}` : ''}
            </p>
            {teste.caso ? <p className="mt-1 break-words text-sm">Caso: {teste.caso}</p> : null}
            <p className="mt-1 break-words">
              {ROTULO[teste.rotulo]}: “{teste.hipotese}”
            </p>
            <p className="mt-1 text-muted-foreground text-sm">
              {ESTADO[teste.estado]}
              {teste.resultado ? ` · ${teste.resultado}` : ''}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}
