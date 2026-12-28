'use client'

import { RefreshCw, Users, Video } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { followLiveSection } from '../../../lib/live/journey'
import { liveRoomIsOnsite } from '../../../lib/live/onsite'
import { friendlyWhen } from '../../../lib/live/schedule'
import { learnerSectionControl } from '../../../lib/live/sections'
import { Barra, Botao, desde, Selo, Voltar } from '../../kids'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'
import { useSalaDoKids } from '../live-room-options'
import type { PropsDoAlto } from '../telas-da-sala'

/**
 * Dentro da sala, a barra fina: sair, o nome do encontro, se está ao vivo e onde a turma está. Antes
 * e depois do encontro, o alto de toda página.
 */
export function Alto(props: PropsDoAlto) {
  const { room, teacherName, naChamada } = props
  const { Alto: AltoDaPagina } = useSalaDoKids()
  if (naChamada) return <BarraDaSala {...props} />
  const quando = friendlyWhen(
    room.occurrence?.startsAt ?? room.session.startsAt,
    room.cohort.timeZone,
  )
  return (
    <AltoDaPagina
      titulo={room.session.title}
      frase={`${quando}, ${teacherName ? `com ${teacherName}` : 'com a equipe'}`}
      fala={falaDoAlto(room)}
    />
  )
}

/** Só frase da plataforma: o nome do encontro quem escreve é a equipe, e muda a cada turma. */
function falaDoAlto({ occurrence, access }: PropsDoAlto['room']): string[] {
  if (occurrence?.state === 'cancelled') return ['Este encontro foi cancelado.']
  if (occurrence?.state === 'ended')
    return access.canWatchRecording
      ? ['Dá para ver o encontro de novo.']
      : ['O encontro terminou. Que criação!']
  return ['Este encontro está marcado.']
}

/** Para quem ainda não lê: onde fica cada coisa da barra de baixo, pelo desenho dela. */
const falaDaSala = (room: PropsDoAlto['room']) => [
  ...(liveRoomIsOnsite(room) ? [] : ['Na mão, você pede para falar.']),
  'Na boia, você pede ajuda.',
  'No balão, você vê a conversa da turma.',
  'No livro, você acha os materiais.',
]

function BarraDaSala({ room, stale, outline, currentSection }: PropsDoAlto) {
  const { faixa } = useSalaDoKids()
  const aoVivo = room.occurrence?.state === 'live'
  return (
    <Barra
      rotulo="A sala"
      className="kz-sala__barra -mx-(--fx-margem) -mt-6 flex-wrap md:-mt-8 max-md:[--fx-titulo:1.375rem]"
    >
      {/* Navegação COMPLETA de propósito: a câmera só é liberada pela política da rota da sala, e o
          cabeçalho vale para o documento carregado. */}
      <Voltar href="/oficinas" rotulo="Sair da sala" />
      <h1 className="kz-secao m-0 min-w-0 [overflow-wrap:anywhere] max-md:flex-[1_1_9rem]">
        {room.session.title}
      </h1>
      {desde(faixa, 'construtor') ? null : (
        <ZappyOuvirButton textos={falaDaSala(room)} rotulo="Ouvir o que tem na sala" compacto />
      )}
      <span role="status">
        {stale ? (
          <Selo tipo="lembrete" className="kz-sala__reconectando" icone={RefreshCw}>
            Reconectando
          </Selo>
        ) : aoVivo ? (
          <Selo className="kz-sala__ao-vivo" tipo="parou" icone={Video}>
            Ao vivo
          </Selo>
        ) : (
          <Selo tipo="feito" icone={Video}>
            A sala está abrindo
          </Selo>
        )}
      </span>
      {aoVivo ? (
        <OndeATurmaEsta room={room} outline={outline} currentSection={currentSection} />
      ) : null}
    </Barra>
  )
}

/**
 * "A turma está na parte 2 de 4". Quem voltou para rever uma parte anterior ganha o "Ir junto", que
 * leva à parte da turma sem esperar quem conduz abrir a próxima.
 */
function OndeATurmaEsta({
  room,
  outline,
  currentSection,
}: Pick<PropsDoAlto, 'room' | 'outline' | 'currentSection'>) {
  const control = learnerSectionControl(room)
  const sections = outline?.sections ?? []
  const at = sections.findIndex((section) => section.id === control?.currentId)
  // Na troca de parte a aula pode rolar até a atividade. Só substitua o aviso
  // flutuante pelo destaque no alto enquanto a frase inteira estiver à vista.
  const posicao = useRef<HTMLSpanElement>(null)
  const temParte = at >= 0 && Boolean(control?.currentId)
  useEffect(() => {
    const texto = posicao.current
    if (!temParte || !texto || typeof IntersectionObserver === 'undefined') return
    const observador = new IntersectionObserver(
      ([entrada]) => {
        texto.toggleAttribute('data-parte-visivel', entrada?.intersectionRatio === 1)
      },
      { threshold: 1 },
    )
    observador.observe(texto)
    return () => observador.disconnect()
  }, [temParte])
  if (!control?.currentId || at < 0) return null
  const parte = control.currentId
  return (
    <span className="ms-auto flex flex-wrap items-center gap-3">
      {/* Só o texto é anunciado: o botão dentro da região seria relido a cada troca de parte. */}
      <span ref={posicao} role="status" className="kz-apoio kz-sala__parte">
        A turma está na parte {at + 1} de {sections.length}
      </span>
      {currentSection !== null && currentSection !== parte ? (
        <Botao papel="outro" icone={Users} onClick={() => followLiveSection(parte)}>
          Ir junto
        </Botao>
      ) : null}
    </span>
  )
}
