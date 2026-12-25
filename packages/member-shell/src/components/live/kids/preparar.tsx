'use client'

import {
  CalendarDays,
  CircleCheck,
  DoorOpen,
  type LucideIcon,
  Monitor,
  Shield,
  Users,
} from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import { devicesPassed } from '../../../lib/live/device-check'
import { canShareLiveTab } from '../../../lib/live/device-errors'
import { friendlyWhen } from '../../../lib/live/schedule'
import { AvisoDeFalha, Botao, desde, Lembrete } from '../../kids'
import { useDeviceCheck } from '../live-journey'
import { useLivePreflight } from '../live-preflight'
import { useSalaDoKids } from '../live-room-options'
import { doorCopy, presentLabel } from '../sala'
import type { PropsDaPorta } from '../telas-da-sala'
import { QuadroDaCamera, TestarOComputador } from './teste'

const TITULO = 'Tudo pronto para entrar?'
const ADULTO = 'Chame um adulto para ficar por perto no começo.'
const NADA_VAI = 'Nada do teste vai para a turma.'

/** Uma frase pequena com o desenho na frente. */
export function Recadinho({ icone: Icone, children }: { icone: LucideIcon; children: ReactNode }) {
  return (
    <p className="kz-apoio m-0 flex items-start gap-2">
      <Icone className="mt-[.1em] size-5 flex-none" aria-hidden />
      <span>{children}</span>
    </p>
  )
}

/** Só no computador com o Chrome ou o Edge dá para mostrar a tela. `null` até a página abrir. */
export function useDaParaMostrarATela() {
  const [da, setDa] = useState<boolean | null>(null)
  useEffect(() => setDa(canShareLiveTab()), [])
  return da
}

const minuscula = (texto: string) => `${texto.charAt(0).toLowerCase()}${texto.slice(1)}`

/**
 * Antes de entrar, nas sete faixas: o microfone, a câmera e o som testados aqui mesmo. A pessoa
 * entra com a câmera e o microfone desligados, e entrar não depende do teste. Se a sala ainda não
 * abriu, o botão espera por ela.
 */
export function PrepararOficina({
  room,
  teacherName,
  takeover,
  busy,
  onJoin,
  erro,
}: PropsDaPorta & { erro: string | null }) {
  const { Alto, faixa } = useSalaDoKids()
  const teste = useLivePreflight()
  const check = useDeviceCheck()
  const mostraATela = useDaParaMostrarATela()
  const crianca = !desde(faixa, 'construtor')
  const porta = doorCopy(room, teacherName, takeover, room.access.status === 'scheduled')
  const colegas = presentLabel(room.presentCount, false)
  const quando = friendlyWhen(
    room.occurrence?.startsAt ?? room.session.startsAt,
    room.cohort.timeZone,
  )
  return (
    <div data-live-preparar className="mx-auto flex w-full max-w-261 flex-col gap-(--fx-vao)">
      <Alto
        titulo={TITULO}
        frase={`${room.session.title}, ${minuscula(quando)}`}
        fala={[
          TITULO,
          'Você entra com a câmera e o microfone desligados.',
          NADA_VAI,
          ...(crianca ? [ADULTO] : []),
        ]}
      />
      {takeover ? (
        <Lembrete icone={Monitor} tom="mudou">
          {porta.title}. {porta.text}
        </Lembrete>
      ) : null}
      {erro ? <AvisoDeFalha>{erro}</AvisoDeFalha> : null}
      <div className="grid items-start gap-(--fx-vao) lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <QuadroDaCamera teste={teste} />
        <section aria-label="Testar o computador">
          <TestarOComputador teste={teste} />
        </section>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-(--fx-vao)">
        <div className="flex min-w-0 flex-1 basis-72 flex-col gap-1">
          <Recadinho icone={Shield}>{NADA_VAI}</Recadinho>
          {crianca ? <Recadinho icone={Users}>{ADULTO}</Recadinho> : null}
          {check && devicesPassed(check) ? (
            <Recadinho icone={CircleCheck}>Seu computador já passou no teste.</Recadinho>
          ) : null}
          {colegas ? <Recadinho icone={Users}>{colegas}.</Recadinho> : null}
          {mostraATela === false ? (
            <Recadinho icone={Monitor}>
              Para mostrar a sua tela, entre por um computador com o Chrome ou o Edge.
            </Recadinho>
          ) : null}
        </div>
        {porta.canJoin ? (
          <Botao
            papel="seguir"
            grande
            icone={DoorOpen}
            disabled={busy}
            data-live-target="room-join"
            onClick={() => {
              teste.stop()
              onJoin()
            }}
          >
            {takeover ? 'Continuar aqui' : 'Entrar na oficina'}
          </Botao>
        ) : (
          <Lembrete icone={CalendarDays} className="flex-1 basis-80">
            {porta.title}. {porta.text}
          </Lembrete>
        )}
      </div>
    </div>
  )
}
