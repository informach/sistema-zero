import type { LiveRoomView } from '@sistemazero/core/live'
import { CalendarDays, Check, PlayCircle } from 'lucide-react'
import { liveRoomIsOnsite } from '../../../lib/live/onsite'
import { friendlyDay, friendlyWhen } from '../../../lib/live/schedule'
import { AddToCalendarButton } from '../live-journey'
import { useNextSession } from '../use-next-session'

export function Fim({ room }: { room: LiveRoomView }) {
  const cancelled = room.occurrence?.state === 'cancelled'
  const until = friendlyDay(room.access.endsAt, room.cohort.timeZone)
  return (
    <section className="sz-card-sm space-y-4 p-6 md:p-7" aria-labelledby="live-end-title">
      <div className="space-y-2">
        <h2 id="live-end-title" className="sz-display text-2xl md:text-[1.75rem]">
          {cancelled ? 'Este encontro foi cancelado' : 'O encontro terminou'}
        </h2>
        <p className="font-medium text-muted-foreground">
          {/* A comunidade adulta não tem "família": a nova data é combinada com a própria pessoa. */}
          {cancelled
            ? 'Vamos avisar você da nova data. Seu projeto continua guardado.'
            : `Seu projeto ficou guardado. Dá para rever a aula e seguir no seu ritmo até ${until}.`}
        </p>
      </div>
      {cancelled ? null : <MeetingEndTiles room={room} until={until} />}
    </section>
  )
}

/**
 * O fim do encontro num cartão só (proposta de 23/10/2026): a gravação, o projeto e o próximo
 * encontro, cada um com a sua ação. O próximo encontro vem da agenda (a sala carrega só este
 * encontro, de propósito); enquanto ela chega, o lugar já está reservado.
 */
function MeetingEndTiles({ room, until }: { room: LiveRoomView; until: string }) {
  const recording = room.occurrence?.recording.state
  const onsite = liveRoomIsOnsite(room)
  const next = useNextSession(room)
  const action =
    'inline-flex min-h-12 items-center gap-2 self-start rounded-[0.6rem] border-2 border-foreground bg-card px-5 font-bold'
  const scrollTo = (selector: string) =>
    document.querySelector(selector)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const failed = recording === 'failed' || recording === 'empty'
  const nextStart =
    next.status === 'found' ? (next.session.occurrenceStartsAt ?? next.session.startsAt) : ''
  return (
    <div className="grid gap-3 md:grid-cols-3">
      <div className="sz-card-sm flex flex-col gap-2 p-4">
        <p className="flex items-center gap-2 font-extrabold text-primary text-sm">
          <PlayCircle className="size-4" aria-hidden />
          Gravação
        </p>
        <p className="sz-display text-lg">
          {onsite
            ? 'Sem gravação'
            : room.access.canWatchRecording
              ? 'Pronta para rever'
              : failed
                ? 'Não ficou pronta'
                : 'Fica pronta em breve'}
        </p>
        <p className="font-medium text-muted-foreground text-sm">
          {onsite
            ? 'O encontro foi presencial. A aula continua aberta para você rever cada parte.'
            : room.access.canWatchRecording
              ? 'Cada parte tem o trecho dela.'
              : failed
                ? 'A aula continua aberta para você rever cada parte.'
                : 'Ela aparece no lugar da transmissão.'}
        </p>
        {!onsite && room.access.canWatchRecording ? (
          <button type="button" className={action} onClick={() => scrollTo('.sz-lesson-stage')}>
            Assistir
          </button>
        ) : null}
      </div>
      <div className="sz-card-sm flex flex-col gap-2 p-4">
        <p className="flex items-center gap-2 font-extrabold text-primary text-sm">
          <Check className="size-4" aria-hidden />
          Seu projeto
        </p>
        <p className="sz-display text-lg">Guardado na sua conta</p>
        <p className="font-medium text-muted-foreground text-sm">Dá para continuar até {until}.</p>
        <button
          type="button"
          className={action}
          onClick={() => scrollTo('.sz-lesson-section-head')}
        >
          Continuar criando
        </button>
      </div>
      <div
        className="sz-card-sm flex min-h-36 flex-col gap-2 p-4"
        aria-busy={next.status === 'loading'}
      >
        <p className="flex items-center gap-2 font-extrabold text-primary text-sm">
          <CalendarDays className="size-4" aria-hidden />
          Próximo encontro
        </p>
        {next.status === 'found' ? (
          <>
            <p className="sz-display text-lg">{friendlyWhen(nextStart, room.cohort.timeZone)}</p>
            <p className="font-medium text-muted-foreground text-sm">{next.session.title}</p>
            <AddToCalendarButton
              className={action}
              event={{
                id: next.session.id,
                title: next.session.title,
                startsAt: nextStart,
                endsAt: next.session.occurrenceEndsAt ?? next.session.endsAt,
                path: `/oficinas/aulas/${next.session.id}`,
                description: `${room.cohort.title}. A sala abre 15 minutos antes.`,
              }}
            />
          </>
        ) : next.status === 'last' ? (
          <>
            <p className="sz-display text-lg">Este foi o último</p>
            <p className="font-medium text-muted-foreground text-sm">
              O que você criou continua guardado.
            </p>
          </>
        ) : next.status === 'loading' ? (
          <p className="sr-only" role="status">
            Buscando o próximo encontro…
          </p>
        ) : (
          <p className="font-medium text-muted-foreground text-sm">
            A data aparece em Oficinas, na sua agenda.
          </p>
        )}
      </div>
    </div>
  )
}
