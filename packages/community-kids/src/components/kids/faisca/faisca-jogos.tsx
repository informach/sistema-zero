'use client'

import type { ActivityAttemptCard } from '@sistemazero/core/activity-attempts'
import {
  FAISCA_GAME_MECHANIC_GUIDE,
  type FaiscaGameMechanic,
  type FaiscaTrail,
} from '@sistemazero/core/activity-games'
import type { LearnerActivityContent } from '@sistemazero/core/activity-library'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import {
  Bird,
  Box,
  CalendarDays,
  Check,
  Clock3,
  FlipHorizontal2,
  Gem,
  House,
  type LucideIcon,
  Pencil,
  Play,
  Puzzle,
  Route,
  Ruler,
  Sailboat,
  Scale,
  Search,
  Shapes,
  Shirt,
  ShoppingBag,
  Star,
  Users,
} from 'lucide-react'
import Link from 'next/link'
import { libraryActivityHref } from '@/lib/band-tracks'
import { cn } from '@/lib/cn'
import {
  type FaiscaParada,
  faiscaParadaDoJogo,
  faiscaTrilhaDasParadas,
  type Item,
} from '@/lib/faisca-biblioteca'
import { corDa, type FaiscaParte, ZappyFala } from './faisca-parts'

/**
 * Os jogos da Matemática · Faísca · Básico no Kids (proposta aprovada no Canvas, 15/12/2026): a
 * abertura de cada atividade (o desenho da brincadeira, as 3 rodadas, o "Vamos!" e a gaveta para o
 * adulto) e a trilha da biblioteca (3 ilhas, 13 paradas). Só dados públicos: a configuração das
 * rodadas que a ficha já entrega e a trilha de `@sistemazero/core/activity-games`.
 */
export const MECANICA_ICONE: Readonly<Record<FaiscaGameMechanic, LucideIcon>> = {
  ninhos: Bird,
  barquinho: Sailboat,
  balanca: Scale,
  colar: Gem,
  encaixe: Puzzle,
  caminho: Route,
  montagem: Shapes,
  medir: Ruler,
  sequencia: Clock3,
  pistas: Search,
  sorteio: ShoppingBag,
  desenho: Pencil,
  cubos3d: Box,
  espelho: FlipHorizontal2,
  roda: CalendarDays,
  casas: House,
  combinacoes: Shirt,
}

/** A mecânica, quando TODAS as etapas da variante são rodadas de jogo da Faísca; senão `null`. */
export function faiscaGameMechanic(content: LearnerActivityContent): FaiscaGameMechanic | null {
  let mechanic: FaiscaGameMechanic | null = null
  for (const step of content.steps) {
    if (step.workspace.kind !== 'interactive') return null
    const interaction = step.workspace.interaction
    if (interaction.kind !== 'faisca_game') return null
    mechanic ??= interaction.config.mechanic
  }
  return mechanic
}

/** O Básico em três cores; o Intermediário todo em verdes, como no mapa aprovado. */
const COR_DA_ILHA: Readonly<
  Record<FaiscaTrail['level'], Readonly<Record<1 | 2 | 3, FaiscaParte>>>
> = {
  basico: { 1: 'aprender', 2: 'estudio', 3: 'criar' },
  intermediario: { 1: 'aprender', 2: 'molda', 3: 'aprender' },
}

/** A rodada que é um cartão de desafio (a figura parada e as alternativas A–E). */
function rodadaCartao(step: LearnerActivityContent['steps'][number]): boolean {
  return (
    step.workspace.kind === 'interactive' &&
    step.workspace.interaction.kind === 'faisca_game' &&
    step.workspace.interaction.config.card !== undefined
  )
}

type AberturaAcao =
  | { kind: 'start'; busy: boolean; onStart: () => void }
  | { kind: 'continue'; onContinue: () => void }
  | { kind: 'locked' }

/** A abertura da atividade de jogo: no lugar da ficha comum, sem texto para ler sozinho. */
export function FaiscaJogoAbertura({
  content,
  mechanic,
  withdrawn,
  message,
  acao,
}: {
  content: LearnerActivityContent
  mechanic: FaiscaGameMechanic
  withdrawn: boolean
  message: string | null
  acao: AberturaAcao
}) {
  const Icone = MECANICA_ICONE[mechanic]
  const daTrilha = faiscaParadaDoJogo(content.title, mechanic)
  const guia = {
    skill: daTrilha?.stop.skill ?? FAISCA_GAME_MECHANIC_GUIDE[mechanic].skill,
    home: daTrilha?.stop.home ?? FAISCA_GAME_MECHANIC_GUIDE[mechanic].home,
  }
  const cartoes = content.steps.some(rodadaCartao)
  const rodadas = content.steps.length
  return (
    <article aria-labelledby="jogo-titulo" className="flex flex-col gap-6">
      <section
        className="fx-hero flex flex-wrap items-center gap-6 px-6 py-6 md:px-9"
        style={corDa('aprender')}
      >
        <div className="flex min-w-0 flex-1 basis-64 flex-col gap-3">
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white/20 px-4 py-1.5 font-black text-sm uppercase tracking-[0.06em]">
            <Puzzle className="size-4" aria-hidden />
            Jogo de pensar
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <h2 id="jogo-titulo" className="sz-display fx-sombra text-4xl md:text-5xl">
              {content.title}
            </h2>
            <ZappyOuvirButton
              textos={[content.title, content.startingInstructions]}
              className="fx-ouvir shrink-0 px-5"
            />
          </div>
          <p className="font-extrabold text-lg opacity-95">{guia.skill}</p>
        </div>
        <span
          aria-hidden
          className="fx-peca fg-float mx-auto size-36 shrink-0 rounded-[2.2rem] md:size-44"
          style={{ color: 'var(--fx-cor)' }}
        >
          <Icone className="size-20 md:size-24" strokeWidth={2.2} />
        </span>
      </section>

      {withdrawn ? (
        <p role="status" className="rounded-2xl border border-border bg-white p-3 text-sm">
          Esta versão foi substituída. Quem já começou continua; para começar, abra o jogo de novo
          pela biblioteca.
        </p>
      ) : null}

      <ZappyFala texto={content.startingInstructions} pose="speaking" />

      <ol
        aria-label={`${rodadas} rodadas`}
        className="m-0 flex list-none flex-wrap items-center justify-center gap-3 p-0"
      >
        {content.steps.map((step, index) => (
          <li key={step.id} className="flex items-center gap-3">
            {index ? (
              <span aria-hidden className="h-1.5 w-8 rounded-full bg-white/80 sm:w-14" />
            ) : null}
            <span className="flex flex-col items-center gap-1">
              {rodadaCartao(step) ? (
                <span
                  className="fx-peca grid size-16 place-items-center rounded-2xl font-black text-[#0b7a54] text-lg tracking-tight"
                  aria-hidden
                >
                  A–E
                </span>
              ) : (
                <span className="fx-peca grid size-16 rounded-full text-[#ffc02e]">
                  <Star className="size-9" fill="currentColor" strokeWidth={1.5} aria-hidden />
                </span>
              )}
              <span className="font-black text-lg">
                {rodadaCartao(step) ? `Rodada ${index + 1}: cartão` : `Rodada ${index + 1}`}
              </span>
            </span>
          </li>
        ))}
      </ol>

      {message ? (
        <p role="alert" className="rounded-2xl border border-border bg-white p-3 font-bold">
          {message}
        </p>
      ) : null}
      <div className="flex justify-center">
        {acao.kind === 'continue' ? (
          <button
            type="button"
            className="fx-botao fx-botao--g"
            style={corDa('aprender')}
            onClick={acao.onContinue}
          >
            <Play className="size-9" fill="currentColor" aria-hidden />
            <span>Continuar o jogo</span>
          </button>
        ) : acao.kind === 'start' ? (
          <button
            type="button"
            className="fx-botao fx-botao--g"
            style={corDa('aprender')}
            disabled={acao.busy}
            aria-busy={acao.busy}
            onClick={acao.onStart}
          >
            <Play className="size-9" fill="currentColor" aria-hidden />
            <span>{acao.busy ? 'Abrindo...' : 'Vamos!'}</span>
          </button>
        ) : (
          <p role="status" className="font-bold">
            Este jogo não está liberado para você agora.
          </p>
        )}
      </div>

      <details className="rounded-3xl border-2 border-border bg-white p-4 [&_summary]:cursor-pointer">
        <summary className="flex min-h-11 items-center gap-2 font-black text-lg">
          <Users className="size-5" aria-hidden />
          Para o adulto
        </summary>
        <div className="mt-3 flex flex-col gap-2 text-base">
          <p>
            <strong>O que treina:</strong> {guia.skill}. Lógica, raciocínio e resolver problemas,
            brincando.
          </p>
          <p>{guia.home}</p>
          <p>
            São {rodadas} rodadas, cada uma um pouco mais difícil. A criança ouve o Zappy, mexe nas
            peças e toca em Conferir. Errar faz parte: o jogo mostra onde olhar de novo, e a Dica
            ajuda sem dar a resposta.
          </p>
          {cartoes ? (
            <p>
              A última rodada é um cartão de desafio, como nas provas: uma figura e cinco
              alternativas (A a E). O botão Testar no brinquedo abre a mesma brincadeira para
              experimentar antes de escolher; conta como uma ajuda.
            </p>
          ) : null}
          {daTrilha?.basico ? (
            <p>
              <strong>Se travar:</strong> vale rever o jogo do Básico “{daTrilha.basico.title}”, que
              treina a mesma ideia com um passo a menos.
            </p>
          ) : null}
        </div>
      </details>
    </article>
  )
}

export { type FaiscaParada, faiscaTrilhaDaBiblioteca } from '@/lib/faisca-biblioteca'

type Situacao = 'feita' | 'jogando' | 'agora' | 'depois'

/** Feita, jogando (há tentativa aberta), a de agora (a primeira que falta) ou depois. */
export function situacoesDaTrilha(
  paradas: readonly FaiscaParada[],
  attempts: readonly ActivityAttemptCard[],
): Situacao[] {
  const feitas = new Set<string>(),
    abertas = new Set<string>()
  for (const attempt of attempts) {
    if (attempt.sharedSessionId) continue
    if (attempt.state === 'completed' || attempt.state === 'closed_pending_validation')
      feitas.add(attempt.activityId)
    else if (['created', 'in_progress', 'paused', 'ready_for_review'].includes(attempt.state))
      abertas.add(attempt.activityId)
  }
  let agora = false
  return paradas.map((parada) => {
    if (parada.item.done || feitas.has(parada.item.activityId)) return 'feita'
    if (abertas.has(parada.item.activityId)) {
      agora = true
      return 'jogando'
    }
    if (agora) return 'depois'
    agora = true
    return 'agora'
  })
}

/** A trilha da biblioteca: as ilhas, cada uma com as suas paradas num caminho de ondinha. */
export function FaiscaTrilhaBiblioteca({
  paradas,
  attempts,
  href,
}: {
  paradas: readonly FaiscaParada[]
  attempts: readonly ActivityAttemptCard[]
  href: (item: Item) => string
}) {
  const trilha = faiscaTrilhaDasParadas(paradas)
  const situacoes = situacoesDaTrilha(paradas, attempts)
  const feitas = situacoes.filter((situacao) => situacao === 'feita').length
  const fala =
    feitas === paradas.length
      ? 'Você fez a trilha inteira! Pode jogar de novo quando quiser.'
      : 'Escolha uma parada da trilha. A que pisca é a próxima!'
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center gap-4">
        <ZappyFala texto={fala} pose="speaking" tamanho="size-24" className="flex-1 basis-72" />
        <span
          className="rounded-full bg-white px-5 py-2 font-black text-lg shadow-sm"
          role="status"
        >
          {feitas} de {paradas.length} feitas
        </span>
      </div>
      {trilha.islands.map((ilha) => {
        const daIlha = paradas
          .map((parada, index) => ({ parada, situacao: situacoes[index] ?? 'depois' }))
          .filter(({ parada }) => parada.island === ilha.number)
        if (!daIlha.length) return null
        const titulo = `Ilha ${ilha.number}: ${ilha.title}`
        return (
          <section
            key={ilha.number}
            aria-label={titulo}
            className="fx-hero flex flex-col gap-5 px-5 py-6 md:px-8"
            style={corDa(COR_DA_ILHA[trilha.level][ilha.number as 1 | 2 | 3])}
          >
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="sz-display fx-sombra text-2xl md:text-3xl">{titulo}</h2>
              <ZappyOuvirButton
                textos={[titulo, ...daIlha.map(({ parada }) => parada.title)]}
                rotulo={`Ouvir a ilha ${ilha.number}`}
                className="fx-ouvir shrink-0 px-4"
              />
            </div>
            <ol className="relative m-0 flex list-none flex-wrap justify-center gap-x-4 gap-y-10 p-0 pt-8 sm:justify-start sm:pb-10">
              {daIlha.map(({ parada, situacao }, index) => (
                <Parada
                  key={parada.item.activityId}
                  parada={parada}
                  situacao={situacao}
                  baixa={index % 2 === 1}
                  href={href(parada.item)}
                />
              ))}
            </ol>
          </section>
        )
      })}
    </div>
  )
}

function Parada({
  parada,
  situacao,
  baixa,
  href,
}: {
  parada: FaiscaParada
  situacao: Situacao
  baixa: boolean
  href: string
}) {
  const Icone = MECANICA_ICONE[parada.mechanic]
  const estado =
    situacao === 'feita'
      ? 'feita'
      : situacao === 'jogando'
        ? 'começada'
        : situacao === 'agora'
          ? 'a próxima'
          : 'para jogar'
  return (
    <li className={cn('flex w-32 flex-col items-center sm:w-36', baixa && 'sm:translate-y-8')}>
      <Link
        href={href}
        prefetch={false}
        aria-label={`Parada ${parada.number}: ${parada.item.title}, ${estado}`}
        className="group flex min-h-11 flex-col items-center gap-2 rounded-3xl p-1 text-center focus-visible:outline-4 focus-visible:outline-white focus-visible:outline-offset-2"
      >
        <span className="relative">
          {situacao === 'agora' || situacao === 'jogando' ? (
            <span className="absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-3 py-1 font-black text-[var(--fx-degrau)] text-sm shadow">
              {situacao === 'agora' ? 'Agora!' : 'Continuar'}
            </span>
          ) : null}
          <span
            className={cn(
              'fx-peca grid size-24 rounded-full transition-transform group-hover:scale-105',
              situacao === 'agora' && 'fg-agora',
              situacao === 'feita' && 'bg-[#e7f8ef]',
            )}
            style={{ color: 'var(--fx-cor)' }}
          >
            <Icone className="size-11" strokeWidth={2.3} aria-hidden />
          </span>
          <span
            aria-hidden
            className="absolute -bottom-1 -left-1 grid size-9 place-items-center rounded-full bg-[var(--fx-degrau)] font-black text-white"
          >
            {parada.number}
          </span>
          {situacao === 'feita' ? (
            <span
              aria-hidden
              className="absolute -top-1 -right-1 grid size-9 place-items-center rounded-full bg-[#ffc02e] text-white shadow"
            >
              <Check className="size-6" strokeWidth={3.5} />
            </span>
          ) : null}
        </span>
        <span className="font-extrabold text-base leading-tight">{parada.item.title}</span>
      </Link>
    </li>
  )
}

/** Os links da etapa voltam à trilha de origem. O Members já enviou o progresso com a etapa. */
export function FaiscaEtapaBiblioteca({
  paradas,
  trackId,
  libraryId,
}: {
  paradas: readonly FaiscaParada[]
  trackId: string
  libraryId: string
}) {
  return (
    <FaiscaTrilhaBiblioteca
      paradas={paradas}
      attempts={[]}
      href={(item) =>
        libraryActivityHref(trackId, libraryId, {
          id: item.activityId,
          revisionId: item.revisionId,
        })
      }
    />
  )
}
