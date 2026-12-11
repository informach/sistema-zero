'use client'

import {
  type LessonLearnerNoteKind,
  type ParentLessonDrawings,
  ParentLessonDrawingsSchema,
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
  // O "Conte o que você aprendeu" do Inventor, em três partes.
  aprendi_sei: 'O que sabe',
  aprendi_suponho: 'O que supõe',
  aprendi_verificar: 'O que vai verificar',
}

type Note = ParentLessonNotes['notes'][number]
type Drawing = ParentLessonDrawings['drawings'][number]
/** Uma linha do cartão: o texto, o desenho ou os dois (a reflexão da mesma aula). */
type Item = Omit<Note, 'text'> & { text: string | null; drawing: Drawing | null }

type Read =
  | { profileId: string; status: 'loading' | 'unavailable' }
  | { profileId: string; status: 'ready'; items: readonly Item[] }

/**
 * Junta os textos e os desenhos: o desenho da reflexão entra na linha do "O que mudou" da mesma
 * aula; sem o texto, vira uma linha só dele. Os mais recentes primeiro.
 */
export function juntarTextosEDesenhos(
  notes: ParentLessonNotes['notes'],
  drawings: ParentLessonDrawings['drawings'],
): Item[] {
  const items: Item[] = notes.map((note) => ({ ...note, drawing: null }))
  for (const drawing of drawings) {
    const reflexao = items.find(
      (item) => item.kind === drawing.kind && item.lessonId === drawing.lessonId && !item.drawing,
    )
    if (reflexao) reflexao.drawing = drawing
    else
      items.push({
        lessonId: drawing.lessonId,
        lessonTitle: drawing.lessonTitle,
        courseTitle: drawing.courseTitle,
        sectionTitle: null,
        kind: drawing.kind,
        text: null,
        spoken: false,
        updatedAt: drawing.updatedAt,
        drawing,
      })
  }
  return items.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
}

/** Os desenhos são um acréscimo: sem eles (fora do ar), o cartão mostra só os textos. */
async function readDrawings(profileId: string, signal: AbortSignal) {
  try {
    const response = await fetch(
      `/api/familia/children/${encodeURIComponent(profileId)}/lesson-drawings`,
      { cache: 'no-store', signal },
    )
    const parsed = ParentLessonDrawingsSchema.safeParse(response.ok ? await response.json() : null)
    return parsed.success && parsed.data.profileId === profileId ? parsed.data.drawings : []
  } catch {
    return []
  }
}

/**
 * "O que contou nas aulas" (11/12/2026): o que a criança escreveu, falou ou desenhou na aula — a
 * previsão antes de rodar, o que aprendeu e o que mudou —, os mais recentes primeiro. Só leitura: é
 * a fala da criança, do jeito que ela contou. O desenho (Explorador) vem por um link curto do
 * bucket privado. Sem registros, o cartão não aparece.
 */
export function GuardianLessonNotesCard({ profileId }: { profileId: string }) {
  const [read, setRead] = useState<Read>({ profileId, status: 'loading' })
  useEffect(() => {
    const controller = new AbortController()
    setRead({ profileId, status: 'loading' })
    const notes = fetch(`/api/familia/children/${encodeURIComponent(profileId)}/lesson-notes`, {
      cache: 'no-store',
      signal: controller.signal,
    })
    const drawings = readDrawings(profileId, controller.signal)
    notes
      .then(async (response) => {
        const parsed = ParentLessonNotesSchema.safeParse(response.ok ? await response.json() : null)
        setRead(
          parsed.success && parsed.data.profileId === profileId
            ? {
                profileId,
                status: 'ready',
                items: juntarTextosEDesenhos(parsed.data.notes, await drawings),
              }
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
  if (!read.items.length) return null
  return (
    <section className="sz-card flex flex-col gap-4 p-6" aria-labelledby="contou-nas-aulas">
      <div>
        <h2 id="contou-nas-aulas" className="sz-display text-xl">
          O que contou nas aulas
        </h2>
        <p className="text-muted-foreground text-sm">
          O que a criança escreveu, falou ou desenhou nas aulas, do jeito que ela contou.
        </p>
      </div>
      <ul className="flex flex-col gap-3">
        {read.items.map((nota) => (
          <li
            key={`${nota.lessonId}:${nota.kind}:${nota.sectionTitle ?? ''}`}
            className="rounded-xl bg-muted/50 px-4 py-3"
          >
            <p className="font-semibold text-sm">
              {TIPO[nota.kind]} · {nota.lessonTitle}
              {nota.sectionTitle ? ` · ${nota.sectionTitle}` : ''}
            </p>
            {nota.text ? <p className="mt-1 break-words">“{nota.text}”</p> : null}
            {nota.drawing ? (
              <img
                src={nota.drawing.url}
                alt={`Desenho da criança · ${nota.lessonTitle}`}
                width={nota.drawing.width}
                height={nota.drawing.height}
                loading="lazy"
                className="mt-2 w-full max-w-xs rounded-lg bg-white"
              />
            ) : null}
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
