import type { LiveRoomView } from '@sistemazero/core/live'
import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { followLiveSection, reviewDeadlineLabel } from '../../../lib/live/journey'
import type { LiveLessonOutline } from '../../../lib/live/lesson-slot'
import { durationLabel, friendlyWhen } from '../../../lib/live/schedule'
import { learnerSectionControl } from '../../../lib/live/sections'
import { ReviewDeadlineChip } from '../live-journey'
import type { PropsDoAlto } from '../telas-da-sala'

/**
 * Navegação COMPLETA de propósito: a câmera só é liberada pela política da rota da sala, e o
 * cabeçalho vale para o documento carregado. Saindo por `<Link>` a aba seguiria com a câmera
 * liberada nas outras telas.
 */
export function BackLink() {
  return (
    <a
      href="/oficinas"
      className="inline-flex min-h-11 items-center gap-2 rounded-full px-1 font-bold text-primary focus-visible:outline-2 focus-visible:outline-ring"
    >
      <ArrowLeft className="size-5" aria-hidden />
      Voltar às oficinas
    </a>
  )
}

function StatusPill({ tone, children }: { tone: 'live' | 'calm' | 'warn'; children: ReactNode }) {
  const styles = {
    live: 'bg-destructive text-white',
    calm: 'border bg-card text-foreground',
    warn: 'bg-[var(--aviso-tint,#fde68a)] text-[var(--aviso-texto,#1f2937)]',
  }
  return (
    <span
      role="status"
      className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-extrabold text-sm ${styles[tone]}`}
    >
      {tone === 'live' ? (
        <span className="relative flex size-2.5" aria-hidden>
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-white/80 motion-reduce:hidden" />
          <span className="relative inline-flex size-2.5 rounded-full bg-white" />
        </span>
      ) : null}
      {children}
    </span>
  )
}

export function Alto({ room, teacherName, stale, outline, currentSection }: PropsDoAlto) {
  const zone = room.cohort.timeZone
  const start = room.occurrence?.startsAt ?? room.session.startsAt
  const duration = durationLabel(start, room.occurrence?.endsAt ?? room.session.endsAt)
  const state = room.occurrence?.state
  const deadline =
    state === 'ended' && room.access.canOpen ? reviewDeadlineLabel(room.access.endsAt, zone) : null
  return (
    <>
      <BackLink />
      <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <p className="font-extrabold text-primary text-sm uppercase tracking-wide">
            {room.cohort.title}
          </p>
          <h1 className="sz-display text-[clamp(1.75rem,3vw,2.5rem)] leading-tight">
            {room.session.title}
          </h1>
          <p className="mt-1 font-medium text-muted-foreground">
            {friendlyWhen(start, zone)}
            {duration ? ` · ${duration}` : ''}
            {teacherName ? ` · com ${teacherName}` : ''}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2 md:justify-end">
          {state === 'live' ? (
            <ClassPartMarker room={room} outline={outline} currentSection={currentSection} />
          ) : null}
          {deadline ? <ReviewDeadlineChip label={deadline} /> : null}
          {stale ? (
            <StatusPill tone="warn">Reconectando…</StatusPill>
          ) : state === 'live' ? (
            <StatusPill tone="live">Ao vivo</StatusPill>
          ) : state === 'lobby' ? (
            <StatusPill tone="calm">A sala está abrindo</StatusPill>
          ) : state === 'ended' ? (
            <StatusPill tone="calm">Encontro encerrado</StatusPill>
          ) : state === 'cancelled' ? (
            <StatusPill tone="warn">Encontro cancelado</StatusPill>
          ) : (
            <StatusPill tone="calm">Encontro marcado</StatusPill>
          )}
        </div>
      </header>
    </>
  )
}

/**
 * "A turma está na parte 2 de 5", fixo no cabeçalho durante o encontro (o aviso do player some
 * em 6 s). Quem voltou para rever uma parte anterior ganha o "Ir junto", que leva à parte da
 * turma sem esperar quem conduz abrir a próxima.
 */
function ClassPartMarker({
  room,
  outline,
  currentSection,
}: {
  room: LiveRoomView
  outline: LiveLessonOutline | null
  currentSection: string | null
}) {
  const control = learnerSectionControl(room)
  const sections = outline?.sections ?? []
  const at = sections.findIndex((section) => section.id === control?.currentId)
  if (!control?.currentId || at < 0) return null
  const behind = currentSection !== null && currentSection !== control.currentId
  return (
    <div className="sz-card-sm flex items-center gap-3 px-4 py-2 font-extrabold text-sm">
      {/* Só o texto é anunciado: o botão dentro da região seria relido a cada troca de parte. */}
      <span role="status">
        A turma está na parte {at + 1} de {sections.length}
      </span>
      <span aria-hidden className="hidden gap-1 sm:flex">
        {sections.map((section, index) => (
          <span
            key={section.id}
            className={`h-2 w-4 rounded-full ${index < at ? 'bg-[var(--pen-sucesso,#0b7a54)]' : index === at ? 'bg-primary' : 'bg-border'}`}
          />
        ))}
      </span>
      {behind ? (
        <button
          type="button"
          onClick={() => followLiveSection(control.currentId!)}
          className="inline-flex min-h-9 items-center rounded-full bg-primary px-3 font-extrabold text-primary-foreground"
        >
          Ir junto
        </button>
      ) : null}
    </div>
  )
}
