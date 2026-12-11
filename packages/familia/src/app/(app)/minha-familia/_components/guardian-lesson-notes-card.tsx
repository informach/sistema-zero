'use client'

import {
  type LessonLearnerNoteKind,
  type ParentLessonNotes,
  ParentLessonNotesSchema,
} from '@sistemazero/core/learning/lesson-learner-notes'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Mic } from 'lucide-react'
import { useEffect, useState } from 'react'

const TIPO: Record<LessonLearnerNoteKind, string> = {
  reflexao: 'O que mudou',
  previsao: 'O que esperava',
  aprendi: 'O que aprendeu',
}

type Read =
  | { profileId: string; status: 'loading' | 'unavailable' }
  | { profileId: string; status: 'ready'; notes: ParentLessonNotes['notes'] }

/**
 * "O que contou nas aulas" (11/12/2026): o que a criança escreveu ou falou na aula — a previsão
 * antes de rodar, o que aprendeu e o que mudou —, os mais recentes primeiro. Só leitura: é a fala
 * da criança, do jeito que ela escreveu. Sem registros, o cartão não aparece.
 */
export function GuardianLessonNotesCard({ profileId }: { profileId: string }) {
  const [read, setRead] = useState<Read>({ profileId, status: 'loading' })
  useEffect(() => {
    const controller = new AbortController()
    setRead({ profileId, status: 'loading' })
    fetch(`/api/familia/children/${encodeURIComponent(profileId)}/lesson-notes`, {
      cache: 'no-store',
      signal: controller.signal,
    })
      .then(async (response) => {
        const parsed = ParentLessonNotesSchema.safeParse(response.ok ? await response.json() : null)
        setRead(
          parsed.success && parsed.data.profileId === profileId
            ? { profileId, status: 'ready', notes: parsed.data.notes }
            : { profileId, status: 'unavailable' },
        )
      })
      .catch(() => {
        if (!controller.signal.aborted) setRead({ profileId, status: 'unavailable' })
      })
    return () => controller.abort()
  }, [profileId])
  if (read.profileId !== profileId) return null
  if (read.status === 'loading') return null
  if (read.status !== 'ready')
    return (
      <section className="sz-card flex flex-col gap-2 p-6" aria-label="O que contou nas aulas">
        <h2 className="sz-display text-xl">O que contou nas aulas</h2>
        <p role="status" className="text-muted-foreground text-sm">
          Não foi possível mostrar agora. Abra esta página de novo daqui a pouco.
        </p>
      </section>
    )
  if (!read.notes.length) return null
  return (
    <section className="sz-card flex flex-col gap-4 p-6" aria-labelledby="contou-nas-aulas">
      <div>
        <h2 id="contou-nas-aulas" className="sz-display text-xl">
          O que contou nas aulas
        </h2>
        <p className="text-muted-foreground text-sm">
          O que a criança escreveu ou falou nas aulas, do jeito que ela contou.
        </p>
      </div>
      <ul className="flex flex-col gap-3">
        {read.notes.map((nota) => (
          <li
            key={`${nota.lessonId}:${nota.kind}:${nota.sectionTitle ?? ''}`}
            className="rounded-xl bg-muted/50 px-4 py-3"
          >
            <p className="font-semibold text-sm">
              {TIPO[nota.kind]} · {nota.lessonTitle}
              {nota.sectionTitle ? ` · ${nota.sectionTitle}` : ''}
            </p>
            <p className="mt-1 break-words">“{nota.text}”</p>
            <p className="mt-1 flex items-center gap-1.5 text-muted-foreground text-xs">
              {nota.courseTitle} ·{' '}
              {new Date(nota.updatedAt).toLocaleDateString('pt-BR', {
                day: 'numeric',
                month: 'short',
              })}
              {nota.spoken ? (
                <span className="inline-flex items-center gap-1">
                  · <Mic className="size-3" aria-hidden /> falado
                </span>
              ) : null}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}
