import { Button, Dialog } from '@sistemazero/ui'
import { type ReactNode, useState } from 'react'
import { devicesPassed } from '../../../lib/live/device-check'
import { useDeviceCheck } from '../live-journey'
import { LivePreflight } from '../live-preflight'
import { Gravacao, LiveStage, type StageModel } from '../live-stage'
import { DoorNotes } from './antes'

/** O lugar da transmissão em 16:9 desde o primeiro quadro (nada pula quando ela conecta). */
function StageBox({
  label,
  children,
  compact = false,
}: {
  label: string
  children?: ReactNode
  compact?: boolean
}) {
  return (
    <section
      aria-label={label}
      className={`grid ${compact ? 'min-h-0' : 'aspect-video'} w-full place-items-center overflow-hidden rounded-[1.5rem] bg-[var(--menu,var(--topo,#1e293b))] ${compact ? 'p-4' : 'p-6'} text-center text-white shadow-lg`}
    >
      {children}
    </section>
  )
}

/** O que está no lugar da transmissão agora. */
export function Palco({ model }: { model: StageModel }) {
  if (model.mode === 'call')
    return (
      <LiveStage
        model={model}
        moldura="rounded-[1.5rem] bg-[var(--menu,var(--topo,#1e293b))] shadow-lg"
        vazio={(frase) => (
          <div className="space-y-3">
            <Inicial nome={model.teacherName} />
            {frase ? <p className="max-w-xs font-semibold">{frase}</p> : null}
          </div>
        )}
      />
    )
  if (model.mode === 'onsite') return <OnsiteStage model={model} />
  if (model.mode === 'door' && model.door) return <DoorStage door={model.door} />
  if (model.mode === 'recording') return <Gravacao model={model} />
  return <StagePlaceholder model={model} />
}

function Inicial({ nome }: { nome: string | null }) {
  return (
    <span className="mx-auto grid size-16 place-items-center rounded-full bg-white/15 font-extrabold text-2xl">
      {(nome ?? 'P').charAt(0).toUpperCase()}
    </span>
  )
}

/** A porta da sala no lugar da transmissão: entrar troca o que está no palco, nada pula. */
function DoorStage({ door }: { door: NonNullable<StageModel['door']> }) {
  const [testing, setTesting] = useState(false)
  const check = useDeviceCheck()
  const passed = !door.onsite && check !== null && devicesPassed(check)
  return (
    <StageBox label={door.onsite ? 'Encontro presencial' : 'Transmissão'} compact={door.onsite}>
      <div className="flex max-w-lg flex-col items-center gap-2 md:gap-3">
        <h2 id="live-door-title" className="sz-display text-xl md:text-2xl">
          {door.title}
        </h2>
        <p className="font-medium text-white/85 max-sm:hidden">{door.text}</p>
        <div className="mt-1 flex flex-wrap justify-center gap-2">
          {door.canJoin ? (
            <Button
              className="min-h-12 px-7 text-base"
              disabled={door.busy}
              onClick={door.onJoin}
              data-live-target="room-join"
            >
              {door.takeover ? 'Continuar aqui' : 'Entrar na sala'}
            </Button>
          ) : null}
          {door.onsite ? null : (
            <Button
              variant="outline"
              className="min-h-12 bg-white/10 text-white hover:bg-white/20"
              onClick={() => setTesting(true)}
            >
              {passed ? 'Testar de novo' : 'Testar meu computador'}
            </Button>
          )}
        </div>
        <DoorNotes passed={passed} present={door.present} onDark />
      </div>
      {door.onsite ? null : (
        <Dialog
          open={testing}
          onClose={() => setTesting(false)}
          title="Testar meu computador"
          description="Nada é enviado para ninguém."
        >
          <LivePreflight open />
        </Dialog>
      )}
    </StageBox>
  )
}

/** Antes de entrar (ou sem gravação ainda): o lugar da transmissão diz o que vem ali. */
function StagePlaceholder({ model }: { model: StageModel }) {
  const recording = model.recordingState
  return (
    <StageBox label={model.onsite ? 'Encontro presencial' : 'Transmissão'} compact={model.onsite}>
      <div className="space-y-3">
        <Inicial nome={model.teacherName} />
        <p className="max-w-xs font-semibold">
          {model.onsite
            ? model.ended
              ? 'Este encontro foi presencial e não tem gravação.'
              : 'Este encontro é presencial. Entre na sala para abrir a aula e o seu projeto.'
            : model.ended
              ? recording === 'failed' || recording === 'empty'
                ? 'A gravação deste encontro não ficou pronta.'
                : 'A gravação aparece aqui quando ficar pronta.'
              : 'Entre na sala para ver e ouvir o encontro.'}
        </p>
      </div>
    </StageBox>
  )
}

/** Na sala presencial o lugar da transmissão vira o recado do encontro: a turma está junta. */
function OnsiteStage({ model }: { model: StageModel }) {
  return (
    <StageBox label="Encontro presencial" compact>
      <div className="space-y-3">
        <Inicial nome={model.teacherName} />
        <p className="sz-display text-xl md:text-2xl">Encontro presencial</p>
        <p className="mx-auto max-w-sm font-semibold text-white/85">
          {model.teacherName
            ? `${model.teacherName} conduz a turma aí com você. Siga as partes da aula e crie no seu projeto.`
            : 'A turma está junta no mesmo lugar. Siga as partes da aula e crie no seu projeto.'}
        </p>
      </div>
    </StageBox>
  )
}
