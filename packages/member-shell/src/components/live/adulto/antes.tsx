import type { LiveRoomView } from '@sistemazero/core/live'
import { liveRecordingPolicyOf } from '@sistemazero/core/live'
import { Button } from '@sistemazero/ui'
import { CalendarDays, Check, CheckCircle2, Headphones, Laptop, Mic, Users } from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import { devicesPassed, recordHeadphones } from '../../../lib/live/device-check'
import { canShareLiveTab } from '../../../lib/live/device-errors'
import { liveRoomIsOnsite } from '../../../lib/live/onsite'
import { countdown, friendlyDay, friendlyWhen, liveHour } from '../../../lib/live/schedule'
import { AddToCalendarButton, useDeviceCheck } from '../live-journey'
import { LivePreflight } from '../live-preflight'
import { calledBy, doorCopy, presentLabel, teacherNameOf } from '../sala'
import type { PropsDaPorta } from '../telas-da-sala'

/** Antes do dia: expectativa, contagem e o que preparar. Nada do conteúdo é antecipado. */
export function Marcado({ room, teacherName }: { room: LiveRoomView; teacherName: string | null }) {
  const zone = room.cohort.timeZone
  const start = room.occurrence?.startsAt ?? room.session.startsAt
  const left = countdown(start, zone)
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-5">
        <section className="bg-(--topo) text-(--sz-community-on-action,#fff) flex flex-col justify-between gap-6 rounded-[1.75rem] p-7 md:p-9">
          <div>
            <p className="inline-flex items-center gap-2 font-extrabold text-sm uppercase tracking-wide opacity-90">
              <CalendarDays className="size-4" aria-hidden />
              {left ?? 'Falta pouco'}
            </p>
            <p className="sz-display mt-3 text-[clamp(1.75rem,3vw,2.6rem)] leading-tight">
              {friendlyWhen(start, zone)}
            </p>
          </div>
          <p className="max-w-md font-medium text-lg">
            {teacherName
              ? `Você cria junto com ${teacherName} e a turma em “${room.session.title}”.`
              : `Você cria junto com a turma em “${room.session.title}”.`}{' '}
            A sala abre 15 minutos antes.
          </p>
          <AddToCalendarButton
            className="inline-flex min-h-12 items-center justify-center gap-2 self-start rounded-[0.6rem] px-6 font-bold text-lg shadow-[inset_0_0_0_2px_var(--sz-community-action-light)]"
            event={{
              id: room.session.id,
              title: room.session.title,
              startsAt: start,
              endsAt: room.occurrence?.endsAt ?? room.session.endsAt,
              path: `/oficinas/aulas/${room.session.id}`,
              description: `${room.cohort.title}${teacherName ? `, com ${teacherName}` : ''}. A sala abre 15 minutos antes.`,
            }}
          />
        </section>
        <section className="sz-card-sm flex items-start gap-4 p-6" aria-labelledby="live-who">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <Users className="size-5" aria-hidden />
          </span>
          <div className="space-y-1">
            <h2 id="live-who" className="sz-display text-xl">
              Quem vai estar lá
            </h2>
            <p className="font-medium text-muted-foreground">
              {teacherName
                ? `${teacherName} conduz o encontro com uma turma de até ${room.cohort.capacity} pessoas. Cada um cria no próprio projeto, e ${teacherName} acompanha o de cada um.`
                : `A turma tem até ${room.cohort.capacity} pessoas. Cada um cria no próprio projeto, com alguém da equipe acompanhando.`}
            </p>
          </div>
        </section>
      </div>
      {liveRoomIsOnsite(room) ? <OnsitePrepare /> : <DeviceChecklist />}
      <RecordingNotice room={room} />
    </div>
  )
}

/**
 * A turma que grava avisa antes do encontro (proposta Família, Etapa 4). A gravação só acontece
 * com a autorização de todas as famílias; quem decide é o Members, a tela só conta.
 */
function RecordingNotice({ room }: { room: LiveRoomView }) {
  const policy = liveRecordingPolicyOf(room.cohort)
  if (!policy) return null
  const days = `${policy.retentionDays} ${policy.retentionDays === 1 ? 'dia' : 'dias'}`
  return (
    <section
      className="sz-card-sm space-y-2 p-6"
      aria-labelledby="live-recording-notice"
      data-live-recording-notice
    >
      <h2 id="live-recording-notice" className="sz-display text-xl">
        Este encontro pode ser gravado
      </h2>
      <p className="font-medium text-muted-foreground">
        Se todas as famílias da turma autorizarem, o encontro fica gravado para a turma rever por{' '}
        {days}. A gravação é só da turma e não aparece em nenhum outro lugar.
      </p>
    </section>
  )
}

/** Encontro presencial: nada de câmera, microfone ou teste do computador para preparar. */
function OnsitePrepare() {
  return (
    <section className="sz-card-sm space-y-2 p-6" aria-labelledby="live-prepare-title">
      <h2 id="live-prepare-title" className="sz-display text-2xl">
        Encontro presencial
      </h2>
      <p className="font-medium text-muted-foreground">
        Este encontro acontece no mesmo lugar, com a turma junta. Não tem transmissão, câmera nem
        microfone, e não fica gravado. O projeto de cada um é guardado aqui, como sempre.
      </p>
    </section>
  )
}

/**
 * "Para o dia chegar tranquilo": o computador, o fone e a câmera e o microfone, com o que já está
 * pronto NESTE aparelho (o teste fica lembrado, `lib/live/device-check.ts`) e o que falta.
 */
function DeviceChecklist() {
  const check = useDeviceCheck()
  // Decidido depois de montar: o servidor não sabe qual navegador abriu a página. A régua é a da
  // sala (`canShareLiveTab`, só o Chrome e o Edge no computador): celular e Safari abrem a câmera,
  // mas não mostram a tela nem criam do mesmo jeito.
  const [browserReady, setBrowserReady] = useState<boolean | null>(null)
  useEffect(
    () => setBrowserReady(Boolean(navigator.mediaDevices?.getUserMedia) && canShareLiveTab()),
    [],
  )
  const tested = check ? devicesPassed(check) : false
  const missing = [
    tested ? null : 'testar a câmera e o microfone',
    check?.headphones ? null : 'separar o fone',
  ].filter(Boolean)
  return (
    <section className="sz-card-sm space-y-4 p-6" aria-labelledby="live-prepare-title">
      <div>
        <h2 id="live-prepare-title" className="sz-display text-2xl">
          Para o dia chegar tranquilo
        </h2>
        <p className="mt-1 font-medium text-muted-foreground">
          Dá para deixar tudo pronto hoje. Nada do teste vai para a turma.
        </p>
      </div>
      <ol className="space-y-4">
        <ChecklistItem
          icon={<Laptop className="size-5" aria-hidden />}
          title="Computador com Chrome ou Edge"
          done={browserReady === true}
        >
          {browserReady === null
            ? null
            : browserReady
              ? 'Este navegador está pronto.'
              : 'Para criar junto com a turma, entre por um computador com o Chrome ou o Edge.'}
        </ChecklistItem>
        <ChecklistItem
          icon={<Headphones className="size-5" aria-hidden />}
          title="Um fone de ouvido"
          done={check?.headphones === true}
        >
          Assim o som da turma não volta pelo seu microfone.
          <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3 font-bold text-foreground">
            <input
              type="checkbox"
              className="size-5 accent-(--primary)"
              checked={check?.headphones === true}
              disabled={check === null}
              onChange={(event) => recordHeadphones(event.target.checked)}
            />
            Já separei o meu
          </label>
        </ChecklistItem>
        <ChecklistItem
          icon={<Mic className="size-5" aria-hidden />}
          title="Câmera e microfone"
          done={tested}
        >
          {tested
            ? 'A câmera e o microfone funcionaram neste computador.'
            : 'Teste os dois aqui embaixo. Só você vê e ouve.'}
        </ChecklistItem>
      </ol>
      <LivePreflight open />
      {check ? (
        <p
          role="status"
          className={`flex items-center gap-2 rounded-2xl p-3 font-extrabold ${missing.length ? 'bg-muted' : 'bg-[var(--sucesso-tint,#dcf0e4)]'}`}
        >
          <CheckCircle2 className="size-5 shrink-0" aria-hidden />
          {missing.length
            ? `Quase tudo pronto. Só falta ${missing.join(' e ')}.`
            : 'Tudo pronto. No dia, é só entrar.'}
        </p>
      ) : null}
    </section>
  )
}

function ChecklistItem({
  icon,
  title,
  done,
  children,
}: {
  icon: ReactNode
  title: string
  done: boolean
  children?: ReactNode
}) {
  return (
    <li className="flex items-start gap-3">
      <span
        className={`grid size-9 shrink-0 place-items-center rounded-xl ${done ? 'bg-[var(--sucesso-tint,#dcf0e4)] text-[var(--pen-sucesso,#0b7a54)]' : 'bg-primary/10 text-primary'}`}
      >
        {done ? <Check className="size-5" aria-hidden /> : icon}
      </span>
      <div className="min-w-0 pt-1">
        <p className="font-bold">
          {title}
          {done ? <span className="sr-only"> (pronto)</span> : null}
        </p>
        {children ? <div className="font-medium text-muted-foreground">{children}</div> : null}
      </div>
    </li>
  )
}

/** A recepção, 15 minutos antes: a pessoa só espera (nada para criar ainda). */
export function Porta({ room, teacherName, takeover, busy, onJoin }: PropsDaPorta) {
  const [testing, setTesting] = useState(false)
  const copy = doorCopy(room, teacherName, takeover, true)
  const open = copy.canJoin
  const check = useDeviceCheck()
  const onsite = liveRoomIsOnsite(room)
  const passed = !onsite && check !== null && devicesPassed(check)
  const present = presentLabel(room.presentCount, true)
  return (
    <section
      aria-labelledby="live-door-title"
      className="sz-card-sm flex flex-col gap-5 p-6 md:flex-row md:items-center md:justify-between md:p-7"
    >
      <div className="min-w-0 space-y-1.5">
        <h2 id="live-door-title" className="sz-display text-2xl md:text-[1.75rem]">
          {copy.title}
        </h2>
        <p className="font-medium text-muted-foreground">{copy.text}</p>
        <DoorNotes passed={passed} present={present} />
        {testing && !onsite ? <LivePreflight open /> : null}
      </div>
      <div className="flex shrink-0 flex-col gap-2 sm:flex-row md:flex-col lg:flex-row">
        {open ? (
          <Button
            className="min-h-12 px-7 text-base"
            disabled={busy}
            onClick={onJoin}
            data-live-target="room-join"
          >
            {takeover ? 'Continuar aqui' : 'Entrar na sala'}
          </Button>
        ) : null}
        {!testing && !onsite ? (
          <Button variant="outline" className="min-h-12" onClick={() => setTesting(true)}>
            {passed ? 'Testar de novo' : 'Testar meu computador'}
          </Button>
        ) : null}
      </div>
    </section>
  )
}

/** "Seu computador já passou no teste" e "3 colegas já chegaram", embaixo do texto da porta. */
export function DoorNotes({
  passed,
  present,
  onDark = false,
}: {
  passed: boolean
  present: string | null
  onDark?: boolean
}) {
  if (!passed && !present) return null
  return (
    <p
      className={`flex flex-wrap items-center gap-x-4 gap-y-1 font-bold text-sm ${onDark ? 'justify-center text-white/90' : ''}`}
    >
      {passed ? (
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="size-4 shrink-0" aria-hidden />
          Seu computador já passou no teste
        </span>
      ) : null}
      {present ? (
        <span className="inline-flex items-center gap-1.5">
          <Users className="size-4 shrink-0" aria-hidden />
          {present}
        </span>
      ) : null}
    </p>
  )
}

/** Já na recepção, antes do horário: o que acontece agora, em uma frase. */
export function Recepcao({ room, admitted }: { room: LiveRoomView; admitted: boolean }) {
  const self = room.occurrence?.participants.find((item) => item.learnerId === room.actorId)
  const start = room.occurrence?.startsAt ?? room.session.startsAt
  const hour = liveHour(new Date(start), room.cohort.timeZone)
  const present = presentLabel(room.presentCount, true)
  return (
    <section role="status" className="sz-card-sm space-y-2 p-6 md:p-7">
      <h2 className="sz-display text-2xl md:text-[1.75rem]">
        {self?.admission === 'removed'
          ? 'Sua participação foi encerrada'
          : admitted
            ? 'Você já está na sala!'
            : 'Você está na recepção'}
      </h2>
      <p className="font-medium text-muted-foreground">
        {self?.admission === 'removed'
          ? 'Para voltar, quem conduz a turma precisa liberar sua entrada.'
          : admitted
            ? `O encontro começa às ${hour}. A turma aparece aqui.`
            : `${calledBy(teacherNameOf(room))} O encontro começa às ${hour}.`}
      </p>
      {self?.admission === 'removed' ? null : <DoorNotes passed={false} present={present} />}
    </section>
  )
}

export function Encerrado({ room }: { room: LiveRoomView }) {
  return (
    <section className="sz-card-sm mx-auto max-w-2xl space-y-3 p-7 text-center">
      <h2 className="sz-display text-2xl">O prazo deste encontro terminou</h2>
      <p className="font-medium text-muted-foreground">
        Dava para rever e continuar até {friendlyDay(room.access.endsAt, room.cohort.timeZone)}.
      </p>
      <a
        href="/oficinas"
        className="mx-auto inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-6 font-bold text-primary-foreground"
      >
        Voltar às oficinas
      </a>
    </section>
  )
}
