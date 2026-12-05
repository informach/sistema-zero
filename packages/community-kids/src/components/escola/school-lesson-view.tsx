'use client'

import { LessonPlayerProvider } from '@sistemazero/member-shell/components/lesson-player-context'
import { LessonVideo } from '@sistemazero/member-shell/components/lesson-video'
import { renderMarkdown } from '@sistemazero/member-shell/lib/markdown'
import type {
  LessonBlockView,
  RichTextBlock,
  VideoBlock,
} from '@sistemazero/member-shell/lib/types'
import Link from 'next/link'
import { useCallback, useMemo, useRef, useState } from 'react'
import { schoolTabletErrorText } from '@/lib/school-tablet'
import { trackSchoolWork } from '@/lib/school-tablet-work'
import { useSchoolActivity, useSchoolApi } from './school-session'

export interface SchoolLessonPart {
  id: string
  title: string
  blocks: LessonBlockView[]
}

const CARD = 'flex flex-col gap-4 rounded-3xl border border-border bg-card p-6 shadow-sm'
/** A posição do vídeo vai para a nuvem no máximo a cada 15 segundos (e quando o vídeo para). */
const POSITION_EVERY_MS = 15_000

type Done = { kind: 'idle' | 'busy' } | { kind: 'ok' | 'gated' | 'error'; text: string }

/** O que o tablet mostra de cada parte: o texto e o vídeo; o resto é com a professora. */
function Block({ block }: { block: LessonBlockView }) {
  const content = block.content as Record<string, unknown> | null
  if (!content) return null
  if (block.kind === 'rich_text') {
    const markdown = (content as unknown as RichTextBlock).markdown ?? ''
    return markdown ? <div className="lesson-prose">{renderMarkdown(markdown)}</div> : null
  }
  if (block.kind === 'video') return <LessonVideo content={content as unknown as VideoBlock} />
  return (
    <p className="rounded-2xl bg-(--band-creme) px-4 py-3 text-sm">
      Esta parte você faz com a professora.
    </p>
  )
}

/**
 * Lote K (K3): a aula da Jornada no tablet da escola, pela vaga da escola (sessão do crachá, sem
 * conta). Lê o texto e o vídeo de cada parte e guarda a posição do vídeo. O que pede conta (quiz,
 * Estúdio, Pinta, Molda, certificado) fica com a professora, e a aula com essas partes não conclui
 * no tablet (409 `SCHOOL_LESSON_GATED`): a tela diz isso em texto, nunca quebra.
 */
export function SchoolLessonView({
  lessonId,
  activityId,
  courseSlug,
  title,
  parts,
  positionSeconds,
  completed,
  completionAvailable,
}: {
  lessonId: string
  activityId: string | null
  courseSlug: string
  title: string
  parts: SchoolLessonPart[]
  positionSeconds: number | null
  completed: boolean
  completionAvailable: boolean
}) {
  const { call } = useSchoolApi()
  const { markActivity } = useSchoolActivity()
  const lastSaved = useRef(0)
  /** A gravação mais nova (posição ou conclusão): só ela diz ao "Sair" se a aula está salva. */
  const lastWrite = useRef(0)
  const [done, setDone] = useState<Done>(
    completed ? { kind: 'ok', text: 'Você já concluiu esta aula.' } : { kind: 'idle' },
  )
  const [help, setHelp] = useState<{ part: string; text: string } | null>(null)
  const workKey = `aula:${lessonId}`

  const savePosition = useCallback(
    async (seconds: number, force: boolean) => {
      const now = Date.now()
      if (!force && now - lastSaved.current < POSITION_EVERY_MS) return
      lastSaved.current = now
      lastWrite.current += 1
      const write = lastWrite.current
      trackSchoolWork(workKey, title, 'saving')
      const result = await call(`/api/escola/aulas/${lessonId}/posicao`, {
        method: 'PUT',
        body: { seconds: Math.max(0, Math.min(86_400, Math.floor(seconds))) },
      })
      // Uma gravação mais antiga que volta depois não desfaz o estado da mais nova.
      if (write !== lastWrite.current) return
      trackSchoolWork(workKey, title, result.status === 200 ? 'saved' : 'failed')
    },
    [call, lessonId, title, workKey],
  )

  // O player do YouTube e do Vimeo é um iframe: o andamento, a pausa e o play dizem ao relógio do
  // tablet que a criança está assistindo (sem isso, aos 8 minutos de vídeo vinha "Você ainda está
  // aí?" e aos 10 o tablet saía sozinho).
  const player = useMemo(
    () => ({
      lessonId,
      courseSlug,
      viewerWatermark: null,
      viewerId: null,
      initialPositionSeconds: positionSeconds,
      helpRequests: false,
      helpLinks: false,
      onVideoProgress: (seconds: number) => {
        markActivity()
        void savePosition(seconds, false)
      },
      onVideoFlush: (seconds: number) => {
        markActivity()
        void savePosition(seconds, true)
      },
      onVideoPlayingChange: (playing: boolean) => {
        if (playing) markActivity()
      },
    }),
    [courseSlug, lessonId, markActivity, positionSeconds, savePosition],
  )

  async function complete() {
    setDone({ kind: 'busy' })
    const result = await call(`/api/escola/aulas/${lessonId}/concluir`, { method: 'POST' })
    if (result.status === 200) {
      // A conclusão confirmada passa na frente das posições que ainda vão voltar.
      lastWrite.current += 1
      trackSchoolWork(workKey, title, 'saved')
      setDone({ kind: 'ok', text: 'Aula concluída! A professora vê que você terminou.' })
    } else if (result.code === 'SCHOOL_LESSON_GATED')
      setDone({
        kind: 'gated',
        text: 'Essa aula você termina com a professora. Chame a professora quando chegar lá.',
      })
    else setDone({ kind: 'error', text: schoolTabletErrorText(result.status, result.code) })
  }

  async function stuck(part: string) {
    if (!activityId) return
    const result = await call(`/api/escola/atividades/${activityId}/ajuda`, {
      method: 'POST',
      body: { part },
    })
    setHelp({
      part,
      text:
        result.status === 201 || result.status === 200
          ? 'A professora foi chamada. Ela vem até você ou responde aqui no tablet.'
          : schoolTabletErrorText(result.status, result.code),
    })
  }

  return (
    <LessonPlayerProvider value={player}>
      <div className="flex flex-col gap-2">
        <Link
          href={activityId ? `/escola/atividades/${activityId}` : '/escola/atividades'}
          prefetch={false}
          className="self-start font-bold underline"
        >
          Voltar para a atividade
        </Link>
        <h1 className="sz-display text-[clamp(2rem,4vw,2.75rem)]">{title}</h1>
      </div>
      {parts.map((part, index) => (
        <section key={part.id} className={CARD} aria-labelledby={`parte-${part.id}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id={`parte-${part.id}`} className="sz-display text-2xl">
              {`${index + 1}. ${part.title}`}
            </h2>
            {activityId ? (
              <button
                type="button"
                className="inline-flex min-h-11 items-center rounded-2xl border-2 border-border px-4 font-bold"
                onClick={() => void stuck(part.title)}
              >
                Travei nesta parte
              </button>
            ) : null}
          </div>
          {help?.part === part.title ? (
            <p role="status" className="font-bold">
              {help.text}
            </p>
          ) : null}
          {part.blocks.map((block) => (
            <Block key={block.id} block={block} />
          ))}
        </section>
      ))}
      <section className={CARD} aria-label="Concluir a aula">
        {done.kind === 'ok' || done.kind === 'gated' || done.kind === 'error' ? (
          <p
            role={done.kind === 'error' ? 'alert' : 'status'}
            className="rounded-2xl bg-(--band-menta) px-4 py-3 font-bold"
          >
            {done.text}
          </p>
        ) : null}
        {!completionAvailable && done.kind !== 'ok' && done.kind !== 'gated' ? (
          <p className="rounded-2xl bg-(--band-creme) px-4 py-3 font-bold">
            Essa aula você termina com a professora: algumas partes só abrem com ela.
          </p>
        ) : null}
        {completionAvailable &&
        (done.kind === 'idle' || done.kind === 'busy' || done.kind === 'error') ? (
          <button
            type="button"
            className="kids-marca inline-flex min-h-14 items-center justify-center self-start rounded-2xl px-6 font-bold text-lg disabled:opacity-60"
            disabled={done.kind === 'busy'}
            onClick={() => void complete()}
          >
            {done.kind === 'busy' ? 'Concluindo' : 'Concluir a aula'}
          </button>
        ) : null}
      </section>
    </LessonPlayerProvider>
  )
}
