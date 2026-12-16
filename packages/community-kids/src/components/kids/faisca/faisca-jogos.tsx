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
  type FaiscaPagina,
  faiscaPagina,
} from '@sistemazero/core/activity-games'
import { createActivityInteractionState } from '@sistemazero/core/activity-interactions'
import type { LearnerActivityContent } from '@sistemazero/core/activity-library'
import { cataloguePageQuery } from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import {
  FAISCA_OUVIR_BARRA,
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
  Pointer,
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
  Users,
} from 'lucide-react'
import Link from 'next/link'
import {
  type CSSProperties,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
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
  { back, onExit }: { back: { href: string; label: string }; onExit: () => void },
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
      finish: (finished, { busy, playAgain, error }) => (
        <FaiscaJogoFim
          title={finished.activityTitle}
          mechanic={mechanic}
          libraryId={finished.attempt.libraryId}
          back={back}
          busy={busy}
          error={error}
          onPlayAgain={playAgain}
        />
      ),
    },
  }
}

/** A página da parada (a fala, as rodadas e o texto do adulto), quando o jogo está numa trilha. */
function paginaDoJogo(title: string, mechanic: FaiscaGameMechanic): FaiscaPagina | null {
  const parada = faiscaParadaDoJogo(title, mechanic)
  return parada ? faiscaPagina(parada.trail.level, parada.stop.number) : null
}

/** A fala da abertura: a do jogo na trilha; fora dela, a que a ficha publicada traz. */
export function faiscaFalaDaAbertura(
  content: LearnerActivityContent,
  mechanic: FaiscaGameMechanic,
) {
  return paginaDoJogo(content.title, mechanic)?.fala ?? content.startingInstructions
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
  const pagina = paginaDoJogo(content.title, mechanic)
  const skill = daTrilha?.stop.skill ?? FAISCA_GAME_MECHANIC_GUIDE[mechanic].skill
  const home = daTrilha?.stop.home ?? FAISCA_GAME_MECHANIC_GUIDE[mechanic].home
  const cartoes = content.steps.some(rodadaCartao)
  const ajudar = pagina?.ajudar ?? [
    home,
    'Errar faz parte: o jogo mostra onde olhar de novo.',
    'A Dica ajuda sem dar a resposta; usar a Dica fica registrado como ajuda.',
  ]
  const observar = pagina?.observar ?? [
    'Ela diz o que vai fazer antes de mexer, ou tenta ao acaso?',
    'Depois de errar, olha de novo onde o jogo marcou?',
  ]
  return (
    <div className="flex flex-col gap-4 text-base leading-relaxed">
      <p className="rounded-2xl p-4" style={{ background: 'var(--fg-ilha-clara, #d5f2e1)' }}>
        <strong>O que treina:</strong> {skill}. {pagina ? home : 'Lógica e raciocínio, brincando.'}
      </p>
      <section aria-labelledby="adulto-ajudar" className="flex flex-col gap-1.5 text-[#33405c]">
        <h3 id="adulto-ajudar" className="font-black text-[#0f1a33]">
          Como ajudar sem dar a resposta
        </h3>
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
          {ajudar.map((texto) => (
            <li key={texto}>• {texto}</li>
          ))}
        </ul>
        {cartoes ? (
          <p>
            A última rodada é um cartão de desafio, como nas provas: uma figura e cinco alternativas
            (A a E). Tocar numa alternativa já responde. O Testar no brinquedo abre a mesma
            brincadeira para experimentar antes; conta como uma ajuda.
          </p>
        ) : null}
      </section>
      <section aria-labelledby="adulto-observar" className="flex flex-col gap-1.5 text-[#33405c]">
        <h3 id="adulto-observar" className="font-black text-[#0f1a33]">
          O que observar
        </h3>
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
          {observar.map((texto) => (
            <li key={texto}>• {texto}</li>
          ))}
        </ul>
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

/**
 * Encolhe o desenho para caber: o jogo é desenhado na largura `largura` e reduzido (nunca
 * aumentado) até caber na largura da caixa e na altura `alturaMax`, centralizado.
 */
function Encaixe({
  largura,
  alturaMax,
  children,
  className,
  onMedida,
  aumentarAte = 1,
}: {
  largura: number
  alturaMax: number
  /** Quanto o desenho pode crescer, quando sobra lugar (a prévia grande da abertura). */
  aumentarAte?: number
  children: ReactNode
  className?: string
  /** Avisa a escala depois de cada medida (a mãozinha da prévia se posiciona por ela). */
  onMedida?: (caixa: HTMLDivElement) => void
}) {
  const caixa = useRef<HTMLDivElement>(null)
  const dentro = useRef<HTMLDivElement>(null)
  const [medida, setMedida] = useState<{ escala: number; altura: number; esquerda: number } | null>(
    null,
  )
  useLayoutEffect(() => {
    const medir = () => {
      const box = caixa.current
      const inner = dentro.current
      if (!box || !inner) return
      const altura = inner.offsetHeight
      if (!altura || !box.clientWidth) return
      const escala = Math.min(aumentarAte, box.clientWidth / largura, alturaMax / altura)
      setMedida((antes) => {
        const esquerda = Math.max(0, (box.clientWidth - largura * escala) / 2)
        return antes &&
          Math.abs(antes.escala - escala) < 0.002 &&
          Math.abs(antes.esquerda - esquerda) < 0.5 &&
          Math.abs(antes.altura - altura * escala) < 0.5
          ? antes
          : { escala, altura: altura * escala, esquerda }
      })
    }
    medir()
    if (typeof ResizeObserver === 'undefined') return
    const observador = new ResizeObserver(medir)
    if (caixa.current) observador.observe(caixa.current)
    if (dentro.current) observador.observe(dentro.current)
    return () => observador.disconnect()
  }, [largura, alturaMax, aumentarAte])
  useEffect(() => {
    if (medida && caixa.current) onMedida?.(caixa.current)
  }, [medida, onMedida])
  return (
    <div
      ref={caixa}
      className={cn('relative w-full overflow-hidden', className)}
      style={{ height: medida ? medida.altura : alturaMax }}
    >
      <div
        ref={dentro}
        className="absolute top-0"
        style={{
          width: largura,
          left: medida?.esquerda ?? 0,
          transform: `scale(${medida?.escala ?? 0.0001})`,
          transformOrigin: 'top left',
        }}
      >
        {children}
      </div>
    </div>
  )
}

const NENHUMA_MARCA: ReadonlySet<string> = new Set()

/** Uma rodada desenhada pela própria configuração (sem mexer). */
function RodadaDesenhada({
  step,
  mode,
}: {
  step: LearnerActivityContent['steps'][number]
  mode: 'play' | 'still'
}) {
  const interaction = step.workspace.kind === 'interactive' ? step.workspace.interaction : null
  if (interaction?.kind !== 'faisca_game') return null
  const state = createActivityInteractionState(interaction)
  if (state.kind !== 'faisca_game') return null
  return (
    <div className="fg-stage">
      <FaiscaGameFields
        id={`abertura-${step.id}`}
        config={interaction.config}
        state={state}
        disabled={mode === 'still'}
        marks={NENHUMA_MARCA}
        mode={mode}
        onChange={() => undefined}
        onSay={() => undefined}
      />
    </div>
  )
}

/**
 * "Assim é o jogo": a primeira rodada, grande, e uma mãozinha que passeia pelas peças e toca
 * nelas, mostrando onde mexer (sem escolher nada: o jogo da prévia não responde). Quem pede menos
 * movimento vê a mãozinha parada na primeira peça.
 */
function PreviaDoJogo({ content }: { content: LearnerActivityContent }) {
  const primeira = content.steps[0]
  const figura = useRef<HTMLElement>(null)
  const [alvos, setAlvos] = useState<readonly { x: number; y: number }[]>([])
  const [agora, setAgora] = useState(0)
  const celular = useAte(639)
  const medir = useCallback((caixa: HTMLDivElement) => {
    const base = (figura.current ?? caixa).getBoundingClientRect()
    const botoes = Array.from(caixa.querySelectorAll<HTMLElement>('button')).filter((botao) => {
      const box = botao.getBoundingClientRect()
      return box.width > 8 && box.height > 8
    })
    // Até cinco peças, espalhadas pela lista (as cartas, os ninhos, as setas...).
    const passo = Math.max(1, Math.floor(botoes.length / 5))
    const escolhidos = botoes.filter((_, index) => index % passo === 0).slice(0, 5)
    setAlvos(
      escolhidos.map((botao) => {
        const box = botao.getBoundingClientRect()
        return { x: box.left - base.left + box.width / 2, y: box.top - base.top + box.height / 2 }
      }),
    )
  }, [])
  useEffect(() => {
    if (alvos.length < 2) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const relogio = window.setInterval(() => setAgora((antes) => antes + 1), 1700)
    return () => window.clearInterval(relogio)
  }, [alvos.length])
  if (!primeira) return null
  const alvo = alvos.length ? alvos[agora % alvos.length] : null
  return (
    <figure
      ref={figura}
      aria-label="Assim é o jogo"
      className="relative m-0 overflow-hidden rounded-[1.75rem] bg-white p-3 pb-12 sm:rounded-[2.25rem] sm:p-6 sm:pb-16"
      style={{ boxShadow: '0 0 0 3px var(--fg-ilha-linha), 0 8px 0 3px var(--fg-ilha)' }}
    >
      <div inert aria-hidden className="pointer-events-none select-none">
        <Encaixe
          largura={celular ? 640 : 560}
          alturaMax={celular ? 250 : 420}
          aumentarAte={1.4}
          onMedida={medir}
        >
          <RodadaDesenhada step={primeira} mode="play" />
        </Encaixe>
      </div>
      {alvo ? (
        <span
          aria-hidden
          className="fg-mao pointer-events-none absolute top-0 left-0"
          style={{ translate: `${alvo.x - 10}px ${alvo.y - 4}px` }}
        >
          <span key={agora} className="fg-toque block">
            <Pointer className="size-12 fill-white text-[#0f1a33] drop-shadow" strokeWidth={1.8} />
          </span>
        </span>
      ) : null}
      <figcaption className="absolute right-3 bottom-3 rounded-xl bg-[#0f1a33]/80 px-3 py-1.5 font-extrabold text-sm text-white sm:right-5 sm:bottom-5 sm:text-base">
        Assim é o jogo
      </figcaption>
    </figure>
  )
}

/** `true` em telas até `max` px de largura (começa `false`, como no servidor). */
function useAte(max: number): boolean {
  const [vale, setVale] = useState(false)
  useEffect(() => {
    const consulta = window.matchMedia?.(`(max-width: ${max}px)`)
    if (!consulta) return
    const mudar = () => setVale(consulta.matches)
    mudar()
    consulta.addEventListener('change', mudar)
    return () => consulta.removeEventListener('change', mudar)
  }, [max])
  return vale
}

/** O cartão A–E desenhado pequeno, para a lista de rodadas. */
function CartaoPequeno() {
  return (
    <span aria-hidden className="flex flex-wrap justify-center gap-1">
      {['A', 'B', 'C', 'D', 'E'].map((letra) => (
        <span
          key={letra}
          className="grid size-6 place-items-center rounded-md bg-violet-100 font-black text-violet-700 text-xs sm:size-7 sm:text-sm"
        >
          {letra}
        </span>
      ))}
    </span>
  )
}

/** O botão grande da cor da ilha ("Vamos!", "Continuar o jogo"). */
const BOTAO_VAMOS =
  'fx-botao sz-display w-full !min-h-24 !rounded-[1.9rem] !text-[2.6rem] lg:!min-h-28 lg:!rounded-[2rem] lg:!text-5xl'

/**
 * A abertura do jogo (proposta "A tela é o jogo", 15/12/2026): a barra de jogo, o próprio jogo
 * grande se mexendo, as rodadas desenhadas, o "Vamos!", o Zappy com a fala do jogo e o adulto na
 * gaveta.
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
  const pagina = paginaDoJogo(content.title, mechanic)
  const fala = faiscaFalaDaAbertura(content, mechanic)
  const rodadas = content.steps.length
  const botaoAdulto = (
    <button
      type="button"
      onClick={() => setAdulto(true)}
      className="flex min-h-12 items-center gap-2 self-center rounded-2xl bg-white px-4 font-extrabold text-[#33405c] sm:hidden"
      style={{ boxShadow: '0 0 0 2px var(--fg-ilha-linha)' }}
    >
      <Users className="size-5" aria-hidden />
      Para o adulto
    </button>
  )
  return (
    <article aria-labelledby="jogo-titulo" className="flex flex-col gap-4 sm:gap-6">
      <h1 id="jogo-titulo" className="sr-only">
        {content.title}
      </h1>
      <FaiscaGameBar
        title={content.title}
        stop={naTrilha.stop}
        exitLabel={back.label}
        onExit={back.onExit}
        onAdult={() => setAdulto(true)}
        listen={[content.title, fala]}
      />

      {withdrawn ? (
        <p role="status" className="rounded-2xl bg-white p-3 font-bold text-sm">
          Esta versão foi substituída. Quem já começou continua; para começar, abra o jogo de novo
          pela biblioteca.
        </p>
      ) : null}

      <div className="grid items-start gap-4 sm:gap-6 md:grid-cols-[minmax(0,1fr)_17rem] lg:grid-cols-[minmax(0,1fr)_22.75rem] lg:gap-7">
        <div className="flex min-w-0 flex-col gap-4 sm:gap-6">
          <PreviaDoJogo content={content} />
          <div className="flex items-center gap-2.5 sm:gap-5">
            <KidsMascot
              expression="speaking"
              className="fg-float size-[4.75rem] shrink-0 sm:size-36"
            />
            <div
              className="relative flex min-w-0 flex-1 items-center gap-3 rounded-[1.4rem] bg-white px-4 py-3 sm:rounded-[1.6rem] sm:py-4 sm:pr-4 sm:pl-6"
              style={{
                boxShadow: '0 0 0 2px var(--fg-ilha-linha), 0 5px 0 2px var(--fg-ilha-linha)',
              }}
            >
              <p className="sz-display m-0 min-w-0 flex-1 text-xl leading-[1.12] sm:text-3xl">
                {fala}
              </p>
              <ZappyOuvirButton
                textos={[fala]}
                rotulo="Ouvir de novo"
                className={cn(FAISCA_OUVIR_BARRA, 'max-sm:hidden')}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:gap-3.5">
          <h2
            className="sz-display text-xl sm:text-[1.65rem]"
            style={{ color: 'var(--fg-ilha-escura)' }}
          >
            Hoje são {rodadas} rodadas
          </h2>
          <ol
            aria-label={`${rodadas} rodadas`}
            className="m-0 grid list-none grid-cols-3 gap-2.5 p-0 md:grid-cols-1 md:gap-3.5"
          >
            {content.steps.map((step, index) => {
              const rotulo = pagina?.rodadas[index] ?? (rodadaCartao(step) ? 'Cartão A–E' : null)
              return (
                <li
                  key={step.id}
                  aria-label={`Rodada ${index + 1}${rotulo ? `: ${rotulo}` : ''}`}
                  className="flex min-w-0 flex-col items-center gap-1.5 rounded-[1.1rem] bg-white p-2 md:flex-row md:gap-3 md:rounded-[1.5rem] md:p-3"
                  style={{
                    boxShadow: '0 0 0 2px var(--fg-ilha-linha), 0 4px 0 2px var(--fg-ilha-linha)',
                  }}
                >
                  <span
                    aria-hidden
                    className="sz-display grid size-9 shrink-0 place-items-center rounded-full text-lg text-white md:size-11 md:text-2xl"
                    style={{ background: 'var(--fg-ilha)' }}
                  >
                    {index + 1}
                  </span>
                  <span
                    aria-hidden
                    className="flex w-full min-w-0 flex-1 flex-col items-center gap-1 md:items-start"
                  >
                    <span className="flex h-14 w-full items-center justify-center md:h-16">
                      {rodadaCartao(step) ? (
                        <CartaoPequeno />
                      ) : (
                        <Encaixe largura={560} alturaMax={64} className="pointer-events-none">
                          <RodadaDesenhada step={step} mode="still" />
                        </Encaixe>
                      )}
                    </span>
                    {rotulo ? (
                      <span className="line-clamp-2 text-center font-extrabold text-[#33405c] text-xs leading-tight md:text-left md:text-sm">
                        {rotulo}
                      </span>
                    ) : null}
                  </span>
                </li>
              )
            })}
          </ol>
          {message ? (
            <p role="alert" className="rounded-2xl bg-white p-3 font-bold">
              {message}
            </p>
          ) : null}
          {acao.kind === 'continue' ? (
            <button
              type="button"
              className={cn(BOTAO_VAMOS, 'mt-1 !text-3xl lg:!text-4xl')}
              style={{ background: 'var(--fg-ilha)', boxShadow: '0 9px 0 var(--fg-ilha-escura)' }}
              onClick={acao.onContinue}
            >
              <IconeVamos />
              <span>Continuar o jogo</span>
            </button>
          ) : acao.kind === 'start' ? (
            <button
              type="button"
              className={cn(BOTAO_VAMOS, 'mt-1')}
              style={{ background: 'var(--fg-ilha)', boxShadow: '0 9px 0 var(--fg-ilha-escura)' }}
              disabled={acao.busy}
              aria-busy={acao.busy}
              onClick={acao.onStart}
            >
              <IconeVamos />
              <span>{acao.busy ? 'Abrindo...' : 'Vamos!'}</span>
            </button>
          ) : (
            <p role="status" className="font-bold">
              Este jogo não está liberado para você agora.
            </p>
          )}
          {botaoAdulto}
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

function IconeVamos() {
  return (
    <span className="grid size-14 shrink-0 place-items-center rounded-[1.1rem] bg-white lg:size-[4.4rem] lg:rounded-[1.4rem]">
      <Play
        className="size-7 lg:size-9"
        style={{ color: 'var(--fg-ilha)' }}
        fill="currentColor"
        aria-hidden
      />
    </span>
  )
}

/**
 * A tela de fim do jogo, na tela inteira e na cor da ilha: as três estrelas, a festa, a próxima
 * parada da trilha (do acervo da biblioteca e das tentativas da criança, os mesmos dados do mapa),
 * o mapa e o "Jogar de novo", que volta direto à rodada 1.
 */
export function FaiscaJogoFim({
  title,
  mechanic,
  libraryId,
  back,
  busy,
  error,
  onPlayAgain,
}: {
  title: string
  mechanic: FaiscaGameMechanic
  libraryId: string
  back: { href: string; label: string }
  busy: boolean
  error?: string | null
  onPlayAgain: () => void
}) {
  const proxima = useProximaParada(libraryId, title, mechanic)
  const fala = proxima.parada
    ? `Você fez o jogo todo! Três estrelas. A próxima parada é ${proxima.parada.title}.`
    : 'Você fez o jogo todo! Três estrelas.'
  const branco = { color: 'var(--fg-ilha)', boxShadow: '0 6px 0 var(--fg-ilha-escura)' }
  return (
    <div
      className="fixed inset-0 z-[45] overflow-y-auto text-white"
      style={{ background: 'var(--fg-ilha)' }}
      data-faisca-fim
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="fg-confete absolute top-0 left-[12%] size-4 rounded bg-[#ffc02e]" />
        <span className="fg-confete fg-confete-2 absolute top-0 left-[32%] h-5 w-3.5 rounded bg-[#f368a6]" />
        <span className="fg-confete fg-confete-3 absolute top-0 left-[68%] size-4 rounded-full bg-[#7cc8f5]" />
        <span className="fg-confete fg-confete-4 absolute top-0 left-[86%] size-4 rounded bg-[#ffc02e]" />
      </div>
      <div className="relative mx-auto flex min-h-full w-full max-w-[75rem] flex-col items-center gap-4 px-4 py-4 text-center sm:gap-6 sm:px-6 sm:py-5">
        <div className="flex w-full items-center justify-between gap-3">
          <Link
            href={back.href}
            aria-label={back.label}
            className="grid size-14 shrink-0 place-items-center rounded-[1.1rem] bg-white text-[#0f1a33] sm:size-[4.25rem] sm:rounded-[1.4rem]"
            style={{ boxShadow: '0 5px 0 var(--fg-ilha-escura)' }}
          >
            <ArrowLeft className="size-7 sm:size-8" strokeWidth={3} aria-hidden />
          </Link>
          {proxima.total ? (
            <span
              className="flex items-center gap-2 rounded-2xl bg-black/20 px-3 py-2 font-extrabold text-sm sm:hidden"
              role="status"
            >
              {proxima.feitas} de {proxima.total}
            </span>
          ) : null}
          <ZappyOuvirButton textos={[fala]} className={FAISCA_OUVIR_BARRA} />
        </div>
        <div
          className="mt-2 flex items-end gap-2 sm:gap-4"
          role="img"
          aria-label="Três estrelas: as três rodadas feitas"
        >
          <Star
            className="fg-voa size-24 fill-[#ffc02e] text-[#b98100] sm:size-36"
            strokeWidth={1}
            aria-hidden
          />
          <Star
            className="fg-voa-2 size-32 fill-[#ffc02e] text-[#b98100] sm:size-44"
            strokeWidth={1}
            aria-hidden
          />
          <Star
            className="fg-voa-3 size-24 fill-[#ffc02e] text-[#b98100] sm:size-36"
            strokeWidth={1}
            aria-hidden
          />
        </div>
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:gap-6 sm:text-left">
          <KidsMascot expression="celebrating" className="fg-float size-28 shrink-0 sm:size-36" />
          <div className="flex flex-col gap-1">
            <h2 className="sz-display text-[2.5rem] leading-none sm:text-6xl">
              Você fez o jogo todo!
            </h2>
            <p className="font-extrabold text-lg opacity-95 sm:text-2xl">
              Três rodadas, três estrelas.
            </p>
          </div>
        </div>
        <div className="flex-1 sm:hidden" />
        {proxima.parada && proxima.href ? (
          <Link
            href={proxima.href}
            className="flex w-full max-w-2xl items-center gap-4 rounded-[1.9rem] bg-[#ffc02e] p-3.5 pr-5 text-left text-[#0f1a33] sm:mt-2 sm:w-auto sm:min-w-[36rem] sm:rounded-[2.1rem] sm:p-4 sm:pr-9"
            style={{ boxShadow: '0 9px 0 #b98100' }}
          >
            <span className="grid size-[4.6rem] shrink-0 place-items-center rounded-[1.4rem] bg-white sm:size-[5.25rem] sm:rounded-[1.6rem]">
              <ProximoIcone mechanic={proxima.parada.mechanic} />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="font-black text-xs uppercase tracking-[0.06em] sm:text-base">
                Próxima parada · {proxima.parada.number}
              </span>
              <span className="sz-display break-words text-[1.75rem] leading-[1.02] sm:text-[2.5rem]">
                {proxima.parada.title}
              </span>
            </span>
          </Link>
        ) : proxima.fimDaTrilha ? (
          <p className="sz-display text-3xl">Você terminou a trilha inteira!</p>
        ) : null}
        {error ? (
          <p role="alert" className="max-w-xl rounded-2xl bg-white p-3 font-bold text-[#0f1a33]">
            {error}
          </p>
        ) : null}
        <div className="grid w-full max-w-xl grid-cols-2 gap-3 pb-2 sm:flex sm:w-auto sm:max-w-none sm:gap-4">
          <Link
            href={back.href}
            aria-label="Voltar ao mapa"
            className="sz-display flex min-h-16 items-center justify-center gap-2 rounded-[1.4rem] bg-white px-4 text-xl sm:min-h-[4.5rem] sm:px-7 sm:text-[1.65rem]"
            style={branco}
          >
            <MapIcon className="size-6 sm:size-7" aria-hidden />
            <span className="sm:hidden">Mapa</span>
            <span className="max-sm:hidden">Voltar ao mapa</span>
          </Link>
          <button
            type="button"
            disabled={busy}
            aria-busy={busy}
            onClick={onPlayAgain}
            aria-label="Jogar de novo"
            className="sz-display flex min-h-16 items-center justify-center gap-2 rounded-[1.4rem] bg-white px-4 text-xl disabled:opacity-70 sm:min-h-[4.5rem] sm:px-7 sm:text-[1.65rem]"
            style={branco}
          >
            <RotateCcw className="size-6 sm:size-7" aria-hidden />
            <span className="sm:hidden">De novo</span>
            <span className="max-sm:hidden">Jogar de novo</span>
          </button>
        </div>
        {proxima.total ? (
          <span
            className="flex items-center gap-2.5 self-end rounded-2xl bg-black/20 px-4 py-2.5 font-extrabold max-sm:hidden"
            role="status"
          >
            <span aria-hidden className="flex gap-1">
              {Array.from({ length: Math.min(proxima.total, 13) }, (_, index) => (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: bolinhas fixas, uma por parada
                  key={index}
                  className={cn(
                    'size-3 rounded-full',
                    index < proxima.feitas ? 'bg-[#ffc02e]' : 'bg-white/40',
                  )}
                />
              ))}
            </span>
            {proxima.feitas} de {proxima.total} paradas
          </span>
        ) : null}
      </div>
    </div>
  )
}

/** Enquanto a tela de jogo está aberta, o menu do Kids sai (a tela é o jogo). */
function useTelaCheia() {
  useEffect(() => {
    const raiz = document.documentElement
    raiz.setAttribute('data-faisca-tela-cheia', '')
    return () => raiz.removeAttribute('data-faisca-tela-cheia')
  }, [])
}

/**
 * A tela de jogo da Faísca, de borda a borda e sem o menu do Kids: o fundo claro da ilha, as
 * formas do canvas e a régua do jogo. A abertura e as rodadas moram aqui.
 */
export function FaiscaTelaDeJogo({
  cores,
  children,
}: {
  cores: CSSProperties
  children: ReactNode
}) {
  useTelaCheia()
  return (
    <div
      className="relative flex min-h-dvh w-full flex-1 overflow-x-clip"
      style={{ ...cores, background: 'var(--fg-ilha-clara)' }}
      data-faisca-tela
    >
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0 size-full"
        preserveAspectRatio="none"
      >
        <circle cx="96%" cy="96%" r="190" fill="var(--fg-ilha-linha)" opacity="0.45" />
        <circle cx="2%" cy="18%" r="110" fill="var(--fg-ilha-linha)" opacity="0.45" />
      </svg>
      <div className="relative mx-auto w-full max-w-[75rem] px-4 py-4 sm:px-6 sm:py-5">
        {children}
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
