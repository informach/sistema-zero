import type { AgeBand } from '@sistemazero/core/age-bands'
import type { LearnerTrackItemView, LearnerTrackView } from '@sistemazero/core/band-tracks'
import {
  Botao,
  Cartao,
  desde,
  Ladrilho,
  TituloDaParte,
} from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { Award, Check, Play, Trophy } from 'lucide-react'
import Link from 'next/link'
import { itemHref, itemStatus } from '@/lib/band-tracks'
import { cn } from '@/lib/cn'
import { fromTrack } from '@/lib/course-return'
import { EtapaQueAbre } from './etapa'
import { SeloDaEtapa } from './selo-da-etapa'

/** O que acompanha a trilha: embaixo do caminho até o Inventor e ao lado dele do Arquiteto em diante. */

export interface DesafioDaTrilha {
  readonly href: string
  readonly quantos: number
  /** "Computação". */
  readonly area: string | null
  /** Os primeiros desafios, pelo nome. */
  readonly nomes: readonly string[]
}

const CARTAO = 'flex flex-col gap-[calc(var(--fx-vao)*0.6)]'

/** "Nesta trilha você vai": o que a pessoa aprende até o fim. */
export function Metas({ track, faixa }: { track: LearnerTrackView; faixa: AgeBand }) {
  if (!track.goals.length) return null
  const crianca = !desde(faixa, 'construtor')
  // Com uma meta por etapa, a figura da meta é a da etapa que a ensina.
  const porEtapa = crianca && track.goals.length === track.items.length
  return (
    <Cartao como="section" aria-labelledby="trilha-metas" className={CARTAO}>
      <TituloDaParte
        id="trilha-metas"
        ouvir={
          crianca ? ['Nesta trilha você vai:', ...track.goals.map((meta) => `${meta}.`)] : null
        }
      >
        Nesta trilha você vai
      </TituloDaParte>
      <ul
        className={cn(
          'm-0 grid list-none gap-x-[calc(var(--fx-vao)*0.9)] gap-y-[calc(var(--fx-vao)*0.5)] p-0',
          faixa === 'faisca' ? 'sm:grid-cols-3' : 'sm:grid-cols-2',
          desde(faixa, 'arquiteto') && 'xl:grid-cols-1',
        )}
      >
        {track.goals.map((meta, i) => {
          const etapa = porEtapa ? track.items[i] : undefined
          return (
            <li key={meta} className="flex items-center gap-3">
              {etapa ? (
                <SeloDaEtapa item={{ ...etapa, done: false }} lugar="meta" />
              ) : (
                <Ladrilho
                  icone={Check}
                  cor="verde"
                  className="[--kz-lado:calc(var(--fx-ladrilho)*0.8)]"
                />
              )}
              <span className="min-w-0">{meta}</span>
            </li>
          )
        })}
      </ul>
    </Cartao>
  )
}

/** O convite para os desafios da faixa seguinte. O Realizador é a última faixa e não tem. */
export function IrAlem({ desafio, faixa }: { desafio: DesafioDaTrilha; faixa: AgeBand }) {
  const { href, quantos, area, nomes } = desafio
  const ver = (
    <Botao papel="outro" icone={Trophy} como={Link} href={href} prefetch={false}>
      {faixa === 'faisca' ? 'Tentar' : quantos === 1 ? 'Ver o desafio' : 'Ver os desafios'}
    </Botao>
  )
  if (desde(faixa, 'arquiteto'))
    return (
      <Cartao como="section" aria-labelledby="trilha-alem" className={cn(CARTAO, 'items-start')}>
        <h2 id="trilha-alem" className="kz-secao">
          Quer ir além?
        </h2>
        <p className="kz-apoio m-0">
          {faixa === 'arquiteto'
            ? nomes.join(' · ')
            : `Tem ${quantos === 1 ? '1 desafio' : `${quantos} desafios`}${area ? ` de ${area}` : ''} que ${quantos === 1 ? 'vem' : 'vêm'} da próxima faixa.`}
        </p>
        {ver}
      </Cartao>
    )
  return (
    <Cartao
      como="section"
      aria-labelledby="trilha-alem"
      className="flex flex-wrap items-center gap-[calc(var(--fx-vao)*0.7)]"
    >
      <Ladrilho icone={Trophy} cor="noite" className="[--kz-lado:calc(var(--fx-ladrilho)*1.2)]" />
      <h2 id="trilha-alem" className="kz-secao min-w-0 flex-[1_1_11rem]">
        Quer ir além? Tem desafio!
      </h2>
      {faixa === 'faisca' ? (
        <ZappyOuvirButton textos={['Quer ir além? Tem desafio!']} compacto />
      ) : null}
      {ver}
    </Cartao>
  )
}

/** Só no Arquiteto, com o caminho aberto: a etapa de agora em palavras. */
export function ProximaSugestao({
  track,
  item,
}: {
  track: LearnerTrackView
  item: LearnerTrackItemView
}) {
  const href = itemHref(item, fromTrack(track.id))
  return (
    <Cartao como="section" aria-labelledby="trilha-proxima" className={cn(CARTAO, 'items-start')}>
      <h2 id="trilha-proxima" className="kz-secao">
        Próxima sugestão
      </h2>
      <p className="m-0">
        {item.title}
        {item.lessons && item.lessons.done > 0
          ? ` · aula ${item.lessons.done + 1} de ${item.lessons.total}`
          : ''}
      </p>
      {href ? (
        <EtapaQueAbre
          item={item}
          href={href}
          agora
          sugestao
          botao={{ papel: 'outro', icone: Play }}
        >
          {itemStatus(item).action}
        </EtapaQueAbre>
      ) : null}
    </Cartao>
  )
}

/** Só no Arquiteto: o que a trilha inteira vale. */
export function PremioDaTrilha({ xp, completa }: { xp: number; completa: boolean }) {
  return (
    <Cartao className="flex items-center gap-3">
      <Ladrilho icone={Award} cor="amarelo" className="[--kz-lado:calc(var(--fx-ladrilho)*1.2)]" />
      <p className="m-0">
        <b className="kz-nome block">{completa ? 'Trilha completa' : `+${xp} XP`}</b>
        <span className="kz-apoio">
          {completa ? `Você ganhou +${xp} XP` : 'ao completar a trilha'}
        </span>
      </p>
    </Cartao>
  )
}
