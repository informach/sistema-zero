'use client'

import { DoorOpen, Monitor, Users } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { devicesPassed } from '../../../lib/live/device-check'
import { recordingAbsentAfterEnd } from '../../../lib/live/journey'
import { Botao, Cartao, Figura, Janela, Zappy } from '../../kids'
import { useDeviceCheck } from '../live-journey'
import { useLivePreflight } from '../live-preflight'
import { useSalaDoKids } from '../live-room-options'
import { Gravacao, LiveStage, type StageModel } from '../live-stage'
import { Recadinho } from './preparar'
import { QuadroDaCamera, TestarOComputador } from './teste'

const QUADRO = 'rounded-(--fx-raio-carta) bg-(--menu)'

/** O que está no lugar da transmissão agora. */
export function Palco({ model }: { model: StageModel }) {
  if (model.mode === 'recording') return <Gravacao model={model} />
  if (model.mode === 'call') return <AoVivo model={model} />
  if (model.mode === 'door' && model.door) return <NaPorta model={model} door={model.door} />
  return <SemTransmissao model={model} />
}

function AoVivo({ model }: { model: StageModel }) {
  const { Rosto } = useSalaDoKids()
  const caiu = model.stale || (model.admitted && model.reconnecting)
  return (
    <LiveStage
      model={model}
      moldura={QUADRO}
      vazio={(frase) => (
        <div className="kz-sala__espera grid justify-items-center gap-3">
          <Rosto nome={model.teacherName} grande />
          {frase && !caiu ? <p className="m-0 max-w-xs font-extrabold">{frase}</p> : null}
        </div>
      )}
      porCima={caiu ? <AInternetOscilou /> : null}
    />
  )
}

/** A sala volta sozinha: não há o que apertar. */
function AInternetOscilou() {
  return (
    <div role="status" className="kz-sala__oscilou">
      <Cartao className="flex items-center gap-3 text-start">
        <Figura>
          <Zappy pose="thinking" />
        </Figura>
        <span className="flex min-w-0 flex-col gap-1">
          <b className="kz-secao">A internet oscilou</b>
          <span className="font-extrabold">A sala volta sozinha. Seu projeto continua aqui.</span>
        </span>
      </Cartao>
    </div>
  )
}

/** O lugar da transmissão sem vídeo: o rosto de quem conduz, o que vem ali e o que fazer. */
function Quadro({
  nome,
  rotulo,
  titulo,
  baixo,
  children,
}: {
  nome: string | null
  rotulo: string
  titulo?: string
  /** Presencial: não há vídeo para reservar o 16:9. */
  baixo: boolean
  children: ReactNode
}) {
  const { Rosto } = useSalaDoKids()
  return (
    <section
      aria-label={rotulo}
      className={`grid w-full place-content-center justify-items-center gap-3 overflow-hidden p-(--fx-vao) text-center font-extrabold text-white ${QUADRO} ${baixo ? '' : 'min-h-64 md:aspect-video md:min-h-0'}`}
    >
      <Rosto nome={nome} grande={!baixo} />
      {titulo ? <h2 className="kz-secao m-0 max-w-lg">{titulo}</h2> : null}
      {children}
    </section>
  )
}

/** A sala abriu a aula, mas ainda não a transmissão; ou o encontro é presencial. */
function NaPorta({ model, door }: { model: StageModel; door: NonNullable<StageModel['door']> }) {
  const [testando, setTestando] = useState(false)
  const check = useDeviceCheck()
  const passou = check !== null && devicesPassed(check)
  return (
    <Quadro
      nome={model.teacherName}
      rotulo={door.onsite ? 'Encontro presencial' : 'Transmissão'}
      titulo={door.title}
      baixo={door.onsite}
    >
      <p className="m-0 max-w-lg">{door.text}</p>
      {door.present ? <Recadinho icone={Users}>{door.present}.</Recadinho> : null}
      <div className="kz-acoes">
        {door.canJoin ? (
          <Botao
            papel="seguir"
            icone={door.takeover ? Monitor : DoorOpen}
            disabled={door.busy}
            data-live-target="room-join"
            onClick={door.onJoin}
          >
            {door.takeover ? 'Continuar aqui' : 'Entrar na sala'}
          </Botao>
        ) : null}
        {door.onsite ? null : (
          <Botao papel="outro" icone={Monitor} onClick={() => setTestando(true)}>
            {passou ? 'Testar de novo' : 'Testar meu computador'}
          </Botao>
        )}
      </div>
      {testando ? <JanelaDoTeste onFechar={() => setTestando(false)} /> : null}
    </Quadro>
  )
}

function JanelaDoTeste({ onFechar }: { onFechar(): void }) {
  const teste = useLivePreflight()
  return (
    <Janela
      titulo="Testar meu computador"
      frase="Nada do teste vai para a turma."
      ouvir={null}
      largura="larga"
      onFechar={onFechar}
    >
      <div className="grid w-full items-start gap-(--fx-vao) md:grid-cols-2">
        <QuadroDaCamera teste={teste} />
        <TestarOComputador teste={teste} />
      </div>
    </Janela>
  )
}

function SemTransmissao({ model }: { model: StageModel }) {
  const { onsite, ended, teacherName, recordingState } = model
  const semGravacao = recordingAbsentAfterEnd(recordingState)
  const naSala = model.mode === 'onsite'
  return (
    <Quadro
      nome={teacherName}
      rotulo={onsite ? 'Encontro presencial' : 'Transmissão'}
      titulo={naSala ? 'Encontro presencial' : undefined}
      baixo={onsite}
    >
      <p className="m-0 max-w-sm">
        {naSala
          ? teacherName
            ? `${teacherName} conduz a turma aí com você. Siga as partes da aula e crie no seu projeto.`
            : 'A turma está junta no mesmo lugar. Siga as partes da aula e crie no seu projeto.'
          : onsite
            ? ended
              ? 'Este encontro foi presencial e não tem gravação.'
              : 'Este encontro é presencial. Entre na sala para abrir a aula e o seu projeto.'
            : ended
              ? semGravacao
                ? 'Este encontro não tem gravação.'
                : 'A gravação aparece aqui quando ficar pronta.'
              : 'Entre na sala para ver e ouvir o encontro.'}
      </p>
    </Quadro>
  )
}
