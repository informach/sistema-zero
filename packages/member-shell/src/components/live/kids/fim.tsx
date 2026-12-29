'use client'

import type { LiveRoomView } from '@sistemazero/core/live'
import { Blocks, CalendarDays, Clock, Film, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { recordingAbsentAfterEnd, reviewDeadlineLabel } from '../../../lib/live/journey'
import { liveRoomIsOnsite } from '../../../lib/live/onsite'
import { friendlyDay, friendlyWhen } from '../../../lib/live/schedule'
import {
  Botao,
  Cartao,
  type CorDeFuncao,
  desde,
  Figura,
  Grade,
  Ladrilho,
  Recado,
  Selo,
  Zappy,
} from '../../kids'
import { useSalaDoKids } from '../live-room-options'
import { useNextSession } from '../use-next-session'

import { useRevisaoDaOficina } from './revisao'

type Gravacao = 'pronta' | 'chegando' | 'sem' | 'presencial'

function gravacaoDe({ occurrence, access, cohort }: LiveRoomView): Gravacao {
  if (liveRoomIsOnsite({ cohort })) return 'presencial'
  if (access.canWatchRecording) return 'pronta'
  const estado = occurrence?.recording.state
  return recordingAbsentAfterEnd(estado) ? 'sem' : 'chegando'
}

/** Até o Explorador, uma frase só no destaque. Do Construtor em diante, o cartão da gravação. */
const CURTA: Record<Gravacao, string> = {
  pronta: 'Dá para ver o encontro de novo.',
  chegando: 'A gravação ainda está ficando pronta.',
  sem: 'Este encontro ficou sem gravação. A aula continua aqui.',
  presencial: 'A turma estava junta, sem gravação. A aula continua aqui.',
}
const NO_CARTAO: Record<Gravacao, string> = {
  pronta: 'Cada parte tem o trecho dela.',
  chegando: 'Fica pronta em breve. Ela aparece aqui, no lugar da transmissão.',
  sem: 'Este encontro não tem gravação. Você pode rever as partes da aula aqui.',
  presencial:
    'Sem gravação: o encontro foi presencial. A aula continua aberta para você rever cada parte.',
}

/**
 * Depois do encontro. Enquanto a gravação não vem, a comemoração e o caminho de volta ao projeto.
 * Com ela pronta, o vídeo já está no alto da página, e aqui ficam o projeto e o próximo encontro.
 */
export function Fim({ room }: { room: LiveRoomView; teacherName: string | null }) {
  const { faixa } = useSalaDoKids()
  const revisao = useRevisaoDaOficina()
  if (room.occurrence?.state === 'cancelled')
    return (
      <Recado
        titulo="Este encontro foi cancelado"
        ouvir={['Este encontro foi cancelado.', 'Seu projeto continua guardado.']}
      >
        A equipe vai combinar uma nova data com a sua família. Seu projeto continua guardado.
      </Recado>
    )
  const crianca = !desde(faixa, 'construtor')
  const gravacao = gravacaoDe(room)
  const ate = friendlyDay(room.access.endsAt, room.cohort.timeZone)
  const prazo = reviewDeadlineLabel(room.access.endsAt, room.cohort.timeZone)
  return (
    <>
      {gravacao === 'pronta' ? null : (
        <Cartao
          como="section"
          cor="teal"
          aria-labelledby="fim-da-oficina"
          className="kz-oficina-fim flex flex-wrap items-center"
        >
          <Figura vezes={1.6}>
            <Zappy pose="celebrating" />
          </Figura>
          <div className="flex min-w-0 flex-1 basis-64 flex-col items-start gap-[0.3em]">
            {prazo ? (
              <Selo tipo="novo" icone={Clock}>
                {prazo}
              </Selo>
            ) : null}
            <h2 id="fim-da-oficina" className="kz-titulo m-0">
              O encontro terminou. Que criação!
            </h2>
            <p className="m-0">
              {crianca
                ? CURTA[gravacao]
                : `Seu projeto ficou guardado. Agora cada um segue no próprio ritmo, até ${ate}.`}
            </p>
          </div>
          <Botao
            papel="seguir"
            grande
            icone={Blocks}
            onClick={revisao?.abrirProjeto}
            title={crianca ? `Fica aberto até ${ate}.` : undefined}
          >
            {crianca ? 'Abrir o jogo do encontro' : 'Continuar criando'}
          </Botao>
        </Cartao>
      )}
      {crianca && gravacao !== 'pronta' ? null : (
        <Grade className="kz-oficina-depois" colunas={gravacao === 'pronta' ? 2 : 3}>
          {gravacao === 'pronta' ? null : (
            <CartaoDoFim icone={Film} cor="roxo" titulo="Gravação" frase={NO_CARTAO[gravacao]} />
          )}
          <CartaoDoFim
            icone={Blocks}
            cor="azul"
            titulo="Seu projeto"
            frase={
              gravacao === 'pronta'
                ? `Está guardado na sua conta, do jeito que você deixou. Dá para continuar até ${ate}.`
                : 'Está guardado na sua conta, do jeito que você deixou.'
            }
          >
            <Botao papel="outro" onClick={revisao?.abrirProjeto}>
              Abrir o projeto
            </Botao>
          </CartaoDoFim>
          {crianca ? null : <ProximoEncontro room={room} />}
        </Grade>
      )}
    </>
  )
}

function CartaoDoFim({
  icone,
  cor,
  titulo,
  frase,
  buscando = false,
  children,
}: {
  icone: LucideIcon
  cor: CorDeFuncao
  titulo: string
  frase: ReactNode
  buscando?: boolean
  children?: ReactNode
}) {
  return (
    <Cartao
      como="li"
      aria-busy={buscando || undefined}
      className="flex min-h-40 flex-col items-start gap-[0.6em]"
    >
      <Ladrilho icone={icone} cor={cor} />
      <h2 className="kz-nome m-0">{titulo}</h2>
      <p className="kz-apoio m-0 flex-1">{frase}</p>
      {children}
    </Cartao>
  )
}

/** Vem da agenda: a sala carrega só este encontro. Enquanto ela chega, o lugar já está reservado. */
function ProximoEncontro({ room }: { room: LiveRoomView }) {
  const next = useNextSession(room)
  const cartao = { icone: CalendarDays, cor: 'teal', titulo: 'Próximo encontro' } as const
  if (next.status === 'found') {
    const quando = friendlyWhen(
      next.session.occurrenceStartsAt ?? next.session.startsAt,
      room.cohort.timeZone,
    )
    return (
      <CartaoDoFim {...cartao} frase={`${next.session.title}. ${quando}.`}>
        <Botao como="a" papel="outro" href={`/oficinas/aulas/${next.session.id}`}>
          Ver o encontro
        </Botao>
      </CartaoDoFim>
    )
  }
  return (
    <CartaoDoFim
      {...cartao}
      buscando={next.status === 'loading'}
      frase={
        next.status === 'last' ? (
          'Este foi o último. O que você criou continua guardado.'
        ) : next.status === 'loading' ? (
          <span role="status">Buscando o próximo encontro.</span>
        ) : (
          'A data aparece em Oficinas, na sua agenda.'
        )
      }
    />
  )
}
