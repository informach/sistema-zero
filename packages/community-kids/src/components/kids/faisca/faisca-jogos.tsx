'use client'

import {
  type ActivityAttemptCard,
  ActivityAttemptCardSchema,
  ActivityCataloguePageSchema,
  type ActivityPlayerView,
} from '@sistemazero/core/activity-attempts'
import {
  FAISCA_GAME_MECHANIC_GUIDE,
  type FaiscaGameMechanic,
  type FaiscaTrail,
} from '@sistemazero/core/activity-games'
import { createActivityInteractionState } from '@sistemazero/core/activity-interactions'
import type { LearnerActivityContent } from '@sistemazero/core/activity-library'
import { cataloguePageQuery } from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import {
  FaiscaAdultDrawer,
  FaiscaGameBar,
  type FaiscaGameChrome,
} from '@sistemazero/member-shell/components/activity-library/games/faisca-game-chrome'
import { FaiscaGameFields } from '@sistemazero/member-shell/components/activity-library/games/faisca-game-fields'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import {
  ArrowLeft,
  Bird,
  Box,
  CalendarDays,
  Check,
  Clock3,
  FlipHorizontal2,
  Gem,
  House,
  type LucideIcon,
  Map as MapIcon,
  Pencil,
  Play,
  Puzzle,
  RotateCcw,
  Route,
  Ruler,
  Sailboat,
  Scale,
  Search,
  Shapes,
  Shirt,
  ShoppingBag,
  Star,
} from 'lucide-react'
import Link from 'next/link'
import { type CSSProperties, useEffect, useState } from 'react'
import { libraryActivityHref } from '@/lib/band-tracks'
import { cn } from '@/lib/cn'
import {
  type FaiscaParada,
  faiscaParadaDoJogo,
  faiscaTrilhaDaBiblioteca,
  faiscaTrilhaDasParadas,
  type Item,
} from '@/lib/faisca-biblioteca'
import { KidsMascot } from '../mascot'
import { ZappyFala } from './faisca-parts'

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

/**
 * As cores das ilhas, dos mapas aprovados das duas bibliotecas (Básico e Intermediário): Ilha 1
 * azul, Ilha 2 verde, Ilha 3 roxa e o Desafio 3D (a parada dos cubos) em azul-marinho. A mesma ilha
 * tem a mesma cor no mapa e na tela do jogo. `clara` é o fundo da tela de jogo e `linha`, as bordas.
 */
type CorDeIlha = Readonly<{ cor: string; degrau: string; clara: string; linha: string }>
const COR_DA_ILHA: Readonly<Record<1 | 2 | 3 | 'desafio', CorDeIlha>> = {
  1: { cor: '#1b5cf3', degrau: '#1343b8', clara: '#dbe6ff', linha: '#a9cdf0' },
  // O verde da proposta (#0f9a55) um tom mais fundo: o texto branco miúdo da pílula pede 4,5:1.
  2: { cor: '#0d874b', degrau: '#0a6e3c', clara: '#d5f2e1', linha: '#9fd8b8' },
  3: { cor: '#6d3bf5', degrau: '#4b22c9', clara: '#e5e0f7', linha: '#c8bdf0' },
  desafio: { cor: '#0f1a33', degrau: '#000000', clara: '#d6deea', linha: '#9fb3c8' },
}

/** A cor de uma parada: a da ilha, ou a do Desafio 3D na parada dos cubos. */
export function faiscaCorDaParada(
  island: 1 | 2 | 3,
  mechanic: FaiscaGameMechanic | null,
): CorDeIlha {
  return mechanic === 'cubos3d' ? COR_DA_ILHA.desafio : COR_DA_ILHA[island]
}

/** As variáveis de cor (`--fx-*` das peças e `--fg-ilha*` da tela de jogo) de uma cor de ilha. */
function variaveisDaIlha({ cor, degrau, clara, linha }: CorDeIlha): CSSProperties {
  return {
    '--fx-cor': cor,
    '--fx-degrau': degrau,
    '--fg-ilha': cor,
    '--fg-ilha-escura': degrau,
    '--fg-ilha-clara': clara,
    '--fg-ilha-linha': linha,
  } as CSSProperties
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

/** O jogo na trilha: a parada, a cor da ilha (variáveis da tela de jogo) e o rótulo da pílula. */
export type FaiscaJogoNaTrilha = Readonly<{
  parada: ReturnType<typeof faiscaParadaDoJogo>
  cores: CSSProperties
  stop: Readonly<{ number: number | null; eyebrow: string | null }>
}>

export function faiscaJogoNaTrilha(
  title: string,
  mechanic: FaiscaGameMechanic,
): FaiscaJogoNaTrilha {
  const parada = faiscaParadaDoJogo(title, mechanic)
  const corDaIlha = parada
    ? faiscaCorDaParada(parada.stop.island, parada.stop.mechanic)
    : COR_DA_ILHA[1]
  const ilha = parada?.trail.islands.find((each) => each.number === parada.stop.island)
  return {
    parada,
    cores: variaveisDaIlha(corDaIlha),
    stop: {
      number: parada?.stop.number ?? null,
      eyebrow: ilha ? `Ilha ${ilha.number} · ${ilha.title}` : 'Jogo de pensar',
    },
  }
}

/** A casca da tela de jogo na tentativa: as cores da ilha e o que o player pede ao host. */
export function faiscaTelaDoJogo(
  view: ActivityPlayerView,
  mechanic: FaiscaGameMechanic,
  {
    back,
    origin,
    onExit,
  }: { back: { href: string; label: string }; origin?: string; onExit: () => void },
): { cores: CSSProperties; game: FaiscaGameChrome } {
  const naTrilha = faiscaJogoNaTrilha(view.activityTitle, mechanic)
  return {
    cores: naTrilha.cores,
    game: {
      stop: naTrilha.stop,
      exitLabel: back.label,
      onExit,
      adult: ({ done, total }) => (
        <FaiscaAdultoConteudo
          content={view.content}
          mechanic={mechanic}
          andamento={`${done} de ${total} rodadas feitas. Se sair no meio, o jogo fica guardado e volta na mesma rodada.`}
        />
      ),
      finish: (finished) => (
        <FaiscaJogoFim
          title={finished.activityTitle}
          mechanic={mechanic}
          libraryId={finished.attempt.libraryId}
          activityId={finished.attempt.activityId}
          revisionId={finished.attempt.revisionId}
          back={back}
          from={origin}
        />
      ),
    },
  }
}

/** O que a gaveta do adulto diz, igual na abertura e nas rodadas. */
export function FaiscaAdultoConteudo({
  content,
  mechanic,
  andamento,
}: {
  content: LearnerActivityContent
  mechanic: FaiscaGameMechanic
  andamento: string
}) {
  const daTrilha = faiscaParadaDoJogo(content.title, mechanic)
  const skill = daTrilha?.stop.skill ?? FAISCA_GAME_MECHANIC_GUIDE[mechanic].skill
  const home = daTrilha?.stop.home ?? FAISCA_GAME_MECHANIC_GUIDE[mechanic].home
  const cartoes = content.steps.some(rodadaCartao)
  const rodadas = content.steps.length
  return (
    <div className="flex flex-col gap-4 text-base leading-relaxed">
      <p className="rounded-2xl p-4" style={{ background: 'var(--fg-ilha-clara, #d5f2e1)' }}>
        <strong>O que treina:</strong> {skill}. Lógica, raciocínio e resolver problemas, brincando.
      </p>
      <section aria-labelledby="adulto-ajudar" className="flex flex-col gap-1.5 text-[#33405c]">
        <h3 id="adulto-ajudar" className="font-black text-[#0f1a33]">
          Como ajudar sem dar a resposta
        </h3>
        <p>{home}</p>
        <p>
          São {rodadas} rodadas, cada uma um pouco mais difícil. A criança ouve o Zappy, mexe nas
          peças e toca em Conferir. Errar faz parte: o jogo mostra onde olhar de novo. A Dica ajuda
          sem dar a resposta, e usar a Dica fica registrado como ajuda.
        </p>
        {cartoes ? (
          <p>
            A última rodada é um cartão de desafio, como nas provas: uma figura e cinco alternativas
            (A a E). O botão Testar no brinquedo abre a mesma brincadeira para experimentar antes de
            escolher; conta como uma ajuda.
          </p>
        ) : null}
      </section>
      <section aria-labelledby="adulto-observar" className="flex flex-col gap-1.5 text-[#33405c]">
        <h3 id="adulto-observar" className="font-black text-[#0f1a33]">
          O que observar
        </h3>
        <p>• Ela diz o que vai fazer antes de mexer, ou tenta ao acaso?</p>
        <p>• Depois de errar, olha de novo onde o jogo marcou?</p>
        {cartoes ? <p>• No cartão, testa no brinquedo antes de escolher?</p> : null}
      </section>
      {daTrilha?.basico ? (
        <p className="text-[#33405c]">
          <strong className="text-[#0f1a33]">Se travar:</strong> vale rever o jogo do Básico “
          {daTrilha.basico.title}”, que treina a mesma ideia com um passo a menos.
        </p>
      ) : null}
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0 font-extrabold text-sm">
        <li className="rounded-full bg-[#e9eef6] px-3 py-1.5">
          Cerca de {content.estimatedMinutes} minutos
        </li>
        <li className="rounded-full bg-[#e9eef6] px-3 py-1.5">Sem tempo e sem nota</li>
        <li className="rounded-full bg-[#e9eef6] px-3 py-1.5">Pode repetir</li>
      </ul>
      <section
        aria-labelledby="adulto-andamento"
        className="flex flex-col gap-1 border-[#e9eef6] border-t-2 pt-3 text-[#33405c]"
      >
        <h3 id="adulto-andamento" className="font-black text-[#0f1a33]">
          Andamento
        </h3>
        <p>{andamento}</p>
      </section>
    </div>
  )
}

/** A primeira rodada parada, como figura: "assim é o jogo". */
function JogoParado({ content }: { content: LearnerActivityContent }) {
  const primeira = content.steps[0]
  const interaction =
    primeira?.workspace.kind === 'interactive' ? primeira.workspace.interaction : null
  if (interaction?.kind !== 'faisca_game') return null
  const state = createActivityInteractionState(interaction)
  if (state.kind !== 'faisca_game') return null
  return (
    <div className="fg-stage pointer-events-none select-none" aria-hidden>
      <FaiscaGameFields
        id="abertura"
        config={interaction.config}
        state={state}
        disabled
        marks={NENHUMA_MARCA}
        mode="still"
        onChange={() => undefined}
        onSay={() => undefined}
      />
    </div>
  )
}
const NENHUMA_MARCA: ReadonlySet<string> = new Set()

/**
 * A abertura do jogo (proposta "A tela é o jogo", 15/12/2026): a barra de jogo, o próprio jogo
 * parado, as rodadas de hoje, o "Vamos!", o Zappy falando e o adulto na gaveta.
 */
export function FaiscaJogoAbertura({
  content,
  mechanic,
  withdrawn,
  message,
  acao,
  back,
}: {
  content: LearnerActivityContent
  mechanic: FaiscaGameMechanic
  withdrawn: boolean
  message: string | null
  acao: AberturaAcao
  /** O voltar da barra (ao mapa da trilha ou à origem). */
  back: { label: string; onExit: () => void }
}) {
  const [adulto, setAdulto] = useState(false)
  const naTrilha = faiscaJogoNaTrilha(content.title, mechanic)
  const rodadas = content.steps.length
  return (
    <article aria-labelledby="jogo-titulo" className="flex flex-col gap-5">
      <h1 id="jogo-titulo" className="sr-only">
        {content.title}
      </h1>
      <FaiscaGameBar
        title={content.title}
        stop={naTrilha.stop}
        exitLabel={back.label}
        onExit={back.onExit}
        onAdult={() => setAdulto(true)}
        listen={[content.title, content.startingInstructions]}
      />

      {withdrawn ? (
        <p role="status" className="rounded-2xl bg-white p-3 font-bold text-sm">
          Esta versão foi substituída. Quem já começou continua; para começar, abra o jogo de novo
          pela biblioteca.
        </p>
      ) : null}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="flex min-w-0 flex-col gap-5">
          <figure
            aria-label="Assim é o jogo"
            className="relative m-0 overflow-hidden rounded-[2rem] bg-white p-3 sm:p-5"
            style={{
              boxShadow: '0 0 0 3px var(--fg-ilha-linha), 0 8px 0 3px var(--fg-ilha)',
            }}
          >
            <JogoParado content={content} />
            <figcaption className="absolute right-3 bottom-3 rounded-xl bg-[#0f1a33]/85 px-3 py-1 font-extrabold text-sm text-white">
              Assim é o jogo
            </figcaption>
          </figure>
          <ZappyFala texto={content.startingInstructions} pose="speaking" tamanho="size-24" />
        </div>

        <div className="flex flex-col gap-3">
          <h2 className="sz-display text-2xl" style={{ color: 'var(--fg-ilha-escura)' }}>
            Hoje são {rodadas} rodadas
          </h2>
          <ol
            aria-label={`${rodadas} rodadas`}
            className="m-0 grid list-none grid-cols-3 gap-3 p-0 lg:grid-cols-1"
          >
            {content.steps.map((step, index) => (
              <li
                key={step.id}
                className="flex flex-col items-center gap-1.5 rounded-2xl bg-white p-3 lg:flex-row lg:gap-3"
                style={{
                  boxShadow: '0 0 0 2px var(--fg-ilha-linha), 0 4px 0 2px var(--fg-ilha-linha)',
                }}
              >
                <span
                  className="sz-display grid size-10 shrink-0 place-items-center rounded-full text-white text-xl"
                  style={{ background: 'var(--fg-ilha)' }}
                >
                  {index + 1}
                </span>
                {rodadaCartao(step) ? (
                  <span
                    className="whitespace-nowrap font-black text-sm sm:text-base"
                    style={{ color: 'var(--fg-ilha-escura)' }}
                  >
                    Cartão A–E
                  </span>
                ) : (
                  <Star
                    className="size-8 fill-[#ffc02e] text-[#b98100]"
                    strokeWidth={1.5}
                    aria-label={`Rodada ${index + 1}`}
                  />
                )}
              </li>
            ))}
          </ol>
          {message ? (
            <p role="alert" className="rounded-2xl bg-white p-3 font-bold">
              {message}
            </p>
          ) : null}
          {acao.kind === 'continue' ? (
            <button type="button" className="fx-botao fx-botao--g w-full" onClick={acao.onContinue}>
              <Play className="size-9" fill="currentColor" aria-hidden />
              <span>Continuar o jogo</span>
            </button>
          ) : acao.kind === 'start' ? (
            <button
              type="button"
              className="fx-botao fx-botao--g w-full"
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
      </div>

      {adulto ? (
        <FaiscaAdultDrawer onClose={() => setAdulto(false)}>
          <FaiscaAdultoConteudo
            content={content}
            mechanic={mechanic}
            andamento={
              acao.kind === 'continue'
                ? 'Já começou: o jogo continua de onde parou.'
                : `Ainda não começou: 0 de ${rodadas} rodadas. Se sair no meio, o jogo fica guardado e volta na mesma rodada.`
            }
          />
        </FaiscaAdultDrawer>
      ) : null}
    </article>
  )
}

/**
 * A tela de fim do jogo: as três estrelas, a festa e a próxima parada da trilha (do acervo da
 * biblioteca e das tentativas da criança, os mesmos dados do mapa).
 */
export function FaiscaJogoFim({
  title,
  mechanic,
  libraryId,
  activityId,
  revisionId,
  back,
  from,
}: {
  title: string
  mechanic: FaiscaGameMechanic
  libraryId: string
  activityId: string
  revisionId: string
  back: { href: string; label: string }
  from?: string
}) {
  const proxima = useProximaParada(libraryId, title, mechanic)
  const deNovo = activityHrefDe(libraryId, { activityId, revisionId }, from)
  const fala = proxima.parada
    ? `Você fez o jogo todo! Três estrelas. A próxima parada é ${proxima.parada.title}.`
    : 'Você fez o jogo todo! Três estrelas.'
  return (
    <div
      className="relative flex flex-col items-center gap-5 overflow-hidden rounded-[2rem] px-4 py-6 text-center text-white sm:px-8 sm:py-10"
      style={{ background: 'var(--fg-ilha)' }}
    >
      <div className="flex w-full items-center justify-between gap-3">
        <Link
          href={back.href}
          aria-label={back.label}
          className="grid size-14 place-items-center rounded-[1.1rem] bg-white text-[#0f1a33]"
          style={{ boxShadow: '0 5px 0 var(--fg-ilha-escura)' }}
        >
          <ArrowLeft className="size-7" strokeWidth={3} aria-hidden />
        </Link>
        {proxima.total ? (
          <span className="rounded-2xl bg-black/20 px-3 py-2 font-extrabold text-sm" role="status">
            {proxima.feitas} de {proxima.total} paradas
          </span>
        ) : null}
        <ZappyOuvirButton textos={[fala]} className="fx-ouvir min-h-14 px-4" />
      </div>
      <div
        className="flex items-end gap-2"
        role="img"
        aria-label="Três estrelas: as três rodadas feitas"
      >
        <Star
          className="fg-voa size-20 fill-[#ffc02e] text-[#b98100] sm:size-28"
          strokeWidth={1}
          aria-hidden
        />
        <Star
          className="fg-voa-2 size-28 fill-[#ffc02e] text-[#b98100] sm:size-36"
          strokeWidth={1}
          aria-hidden
        />
        <Star
          className="fg-voa-3 size-20 fill-[#ffc02e] text-[#b98100] sm:size-28"
          strokeWidth={1}
          aria-hidden
        />
      </div>
      <div className="flex flex-wrap items-center justify-center gap-4">
        <KidsMascot expression="celebrating" className="fg-float size-28 sm:size-32" />
        <div className="flex flex-col gap-1">
          <h2 className="sz-display text-4xl leading-none sm:text-5xl">Você fez o jogo todo!</h2>
          <p className="font-extrabold text-lg opacity-95">Três rodadas, três estrelas.</p>
        </div>
      </div>
      {proxima.parada && proxima.href ? (
        <Link
          href={proxima.href}
          className="flex w-full max-w-xl items-center gap-4 rounded-[1.75rem] bg-[#ffc02e] p-3 pr-5 text-left text-[#0f1a33]"
          style={{ boxShadow: '0 8px 0 #b98100' }}
        >
          <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-white sm:size-20">
            <ProximoIcone mechanic={proxima.parada.mechanic} />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="font-black text-xs uppercase tracking-[0.06em] sm:text-sm">
              Próxima parada · {proxima.parada.number}
            </span>
            <span className="sz-display break-words text-2xl leading-tight sm:text-4xl">
              {proxima.parada.title}
            </span>
          </span>
        </Link>
      ) : proxima.fimDaTrilha ? (
        <p className="sz-display text-2xl">Você terminou a trilha inteira!</p>
      ) : null}
      <div className="grid w-full max-w-xl grid-cols-2 gap-3">
        <Link
          href={back.href}
          className="fx-botao fx-botao--branco whitespace-nowrap px-3 text-xl"
          style={{ color: 'var(--fg-ilha)' }}
        >
          <MapIcon className="size-6" aria-hidden />
          Mapa
        </Link>
        <Link
          href={deNovo}
          className="fx-botao fx-botao--branco whitespace-nowrap px-3 text-xl"
          style={{ color: 'var(--fg-ilha)' }}
        >
          <RotateCcw className="size-6" aria-hidden />
          De novo
        </Link>
      </div>
    </div>
  )
}

function ProximoIcone({ mechanic }: { mechanic: FaiscaGameMechanic }) {
  const Icone = MECANICA_ICONE[mechanic]
  return <Icone className="size-9 sm:size-11" style={{ color: 'var(--fg-ilha)' }} aria-hidden />
}

function activityHrefDe(
  libraryId: string,
  item: { activityId: string; revisionId: string },
  from: string | undefined,
): string {
  const query = new URLSearchParams({ revisao: item.revisionId, biblioteca: libraryId })
  if (from) query.set('de', from)
  return `/bibliotecas/atividade/${encodeURIComponent(item.activityId)}?${query}`
}

/** A parada seguinte na trilha da biblioteca e quantas a criança já fez. */
function useProximaParada(libraryId: string, title: string, mechanic: FaiscaGameMechanic) {
  const [dados, setDados] = useState<{
    paradas: readonly FaiscaParada[]
    attempts: readonly ActivityAttemptCard[]
  } | null>(null)
  useEffect(() => {
    const request = new AbortController()
    void Promise.all([
      fetch(
        `/api/bibliotecas/acervo/${encodeURIComponent(libraryId)}?${cataloguePageQuery(null)}`,
        {
          cache: 'no-store',
          signal: request.signal,
        },
      ).then(async (response) =>
        response.ok ? ActivityCataloguePageSchema.parse(await response.json()).items : [],
      ),
      fetch('/api/bibliotecas/tentativas', { cache: 'no-store', signal: request.signal }).then(
        async (response) =>
          response.ok ? ActivityAttemptCardSchema.array().parse(await response.json()) : [],
      ),
    ])
      .then(([items, attempts]) => {
        if (request.signal.aborted) return
        setDados({ paradas: faiscaTrilhaDaBiblioteca(items) ?? [], attempts })
      })
      .catch(() => undefined)
    return () => request.abort()
  }, [libraryId])
  const atual = faiscaParadaDoJogo(title, mechanic)
  if (!dados || !atual) return { parada: null, href: null, feitas: 0, total: 0, fimDaTrilha: false }
  const situacoes = situacoesDaTrilha(dados.paradas, dados.attempts)
  const feitas = dados.paradas.filter(
    (parada, index) => situacoes[index] === 'feita' || parada.title === title,
  ).length
  const seguinte = dados.paradas.find((parada) => parada.number === atual.stop.number + 1) ?? null
  return {
    parada: seguinte,
    href: seguinte ? activityHrefDe(libraryId, seguinte.item, undefined) : null,
    feitas,
    total: dados.paradas.length,
    fimDaTrilha: dados.paradas.length > 0 && seguinte === null,
  }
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
            style={variaveisDaIlha(COR_DA_ILHA[ilha.number as 1 | 2 | 3])}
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
    <li
      className={cn('flex w-32 flex-col items-center sm:w-36', baixa && 'sm:translate-y-8')}
      style={parada.mechanic === 'cubos3d' ? variaveisDaIlha(COR_DA_ILHA.desafio) : undefined}
    >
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
