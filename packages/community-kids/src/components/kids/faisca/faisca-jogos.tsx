'use client'

import {
  type ActivityAttemptCard,
  ActivityAttemptCardSchema,
  type ActivityCatalogueCursor,
  type ActivityCataloguePage,
  ActivityCataloguePageSchema,
  type ActivityPlayerView,
} from '@sistemazero/core/activity-attempts'
import {
  FAISCA_GAME_MECHANIC_GUIDE,
  type FaiscaGameMechanic,
  type FaiscaPagina,
  faiscaPagina,
  JOGOS_AVANCADOS,
} from '@sistemazero/core/activity-games'
import { createActivityInteractionState } from '@sistemazero/core/activity-interactions'
import type { LearnerActivityContent } from '@sistemazero/core/activity-library'
import { cataloguePageQuery } from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import {
  AmostraDecisao,
  DemoDecisao,
} from '@sistemazero/member-shell/components/activity-library/games/decisao-stage'
import {
  FAISCA_OUVIR_BARRA,
  FaiscaAdultDrawer,
  FaiscaGameBar,
  type FaiscaGameChrome,
} from '@sistemazero/member-shell/components/activity-library/games/faisca-game-chrome'
import { FaiscaGameFields } from '@sistemazero/member-shell/components/activity-library/games/faisca-game-fields'
import { larguraQuePassa } from '@sistemazero/member-shell/components/activity-library/games/faisca-game-stage'
import { MaoDaDemonstracao } from '@sistemazero/member-shell/components/activity-library/games/mao-da-demonstracao'
import { PlanoDemo } from '@sistemazero/member-shell/components/activity-library/games/plano-game'
import { FiguraPlano } from '@sistemazero/member-shell/components/activity-library/games/plano-pecas'
import { ZappyStill } from '@sistemazero/member-shell/components/lesson-ui/mascot'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import {
  Anchor,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp10,
  Axis3d,
  Backpack,
  Bird,
  Blend,
  Blocks,
  Bot,
  Box,
  Boxes,
  Calculator,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  Camera,
  ChartBar,
  ChartBarBig,
  ChartBarStacked,
  ChartColumn,
  ChartColumnIncreasing,
  ChartNoAxesColumn,
  ChartPie,
  ChartSpline,
  Clock3,
  Clock4,
  Cog,
  Coins,
  Columns2,
  Dice5,
  Divide,
  DraftingCompass,
  Equal,
  EyeOff,
  Factory,
  FlipHorizontal2,
  Footprints,
  Frame,
  Gem,
  GlassWater,
  Grid2x2,
  Grid3x3,
  Group,
  Hand,
  Hexagon,
  Hourglass,
  House,
  Images,
  IterationCw,
  KeyRound,
  Layers,
  LayoutGrid,
  ListChecks,
  ListOrdered,
  type LucideIcon,
  Map as MapIcon,
  Moon,
  Network,
  Package,
  PackageOpen,
  Pencil,
  Percent,
  PiggyBank,
  Play,
  Puzzle,
  Repeat,
  RotateCcw,
  RotateCw,
  RotateCwSquare,
  Route,
  Ruler,
  RulerDimensionLine,
  Sailboat,
  Scale,
  Scaling,
  Scissors,
  Search,
  SearchCheck,
  SeparatorVertical,
  Shapes,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  ShoppingBasket,
  Signpost,
  SquareFunction,
  SquareRadical,
  Star,
  Sticker,
  Table2,
  Timer,
  TrainFront,
  TramFront,
  TrendingUp,
  Triangle,
  TriangleRight,
  Trophy,
  Users,
  Variable,
  Vault,
  View,
  Vote,
  Waypoints,
  Weight,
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
} from '@/lib/faisca-biblioteca'
import { KidsMascot } from '../mascot'
import { COR_DA_ILHA, faiscaCorDaParada, variaveisDaIlha } from './faisca-cores'
import { FaiscaTrilhaBiblioteca, situacoesDaTrilha, useMapaDaBiblioteca } from './faisca-mapa'

/**
 * Os jogos da Matemática · Faísca (Básico, Intermediário e Avançado) e da Educação financeira
 * (Básico, Intermediário e Avançado) no Kids (proposta aprovada no Canvas, 15/12/2026): a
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
  filas: Users,
  malha: Grid3x3,
  molduras: Frame,
  dominos: Columns2,
  regua: Ruler,
  contorno: Footprints,
  noites: Moon,
  tocaaqui: Hand,
  fotos: Camera,
  moldes: PackageOpen,
  // Explorador Básico: um ícone por jogo (o brinquedo da rodada 1).
  figurinhas: Sticker,
  trem: TrainFront,
  formas: RotateCwSquare,
  historia: ChartBar,
  fitas: RulerDimensionLine,
  robo: Bot,
  album: Images,
  grafico: ChartColumn,
  pesos: Weight,
  ruas: Signpost,
  cobrir: LayoutGrid,
  torres: Blocks,
  semolhar: EyeOff,
  codigo: KeyRound,
  bandejas: Boxes,
  jarras: GlassWater,
  calendario: CalendarClock,
  algarismos: ArrowUp10,
  mercado: ShoppingBasket,
  mochila: Backpack,
  cofrinho: PiggyBank,
  potes: Coins,
  aula_computacao: Bot,
  aula_exp_computacao: Bot,
  aula_rl_computacao: Bot,
  aula_vs_computacao: Bot,
  aula_aq_computacao: Bot,
  aula_iv_computacao: Bot,
  aula_ct_computacao: Bot,
  aula_financas: Coins,
  aula_exp_financas: Coins,
  aula_exp_ano: Shapes,
  aula_ct_financas: Coins,
  fin_realizador: Coins,
  fin_visionario: Coins,
  fin_arquiteto: Coins,
  fin_inventor: Coins,
  fin_construtor: Coins,
  vila: Coins,
  decisoes: Coins,
  planejamento: Coins,
  // Explorador Intermediário: um ícone por jogo.
  centenas: Factory,
  tunel: TramFront,
  vistas: View,
  doispassos: ListOrdered,
  metro: Coins,
  voltas: RotateCw,
  combinar: Network,
  pesquisa: Table2,
  trocas: ArrowLeftRight,
  esquinas: Waypoints,
  dobrar: Scissors,
  lanafrente: TrendingUp,
  certeza: ShieldCheck,
  cofre: Vault,
  agrupar: Group,
  quilo: Package,
  virada: CalendarRange,
  melhor: Trophy,
  naofalta: Network,
  meucolar: Gem,
  menoscubos: Boxes,
  duasvezes: Users,
  medidas: Ruler,
  giros: FlipHorizontal2,
  codigos: KeyRound,
  nivelar: ChartColumn,
  triplo: Scale,
  praca: Waypoints,
  metade: Scissors,
  toques: Clock3,
  piorcaso: Package,
  provar: Search,
  resto: Group,
  unidade: GlassWater,
  diasdatas: CalendarDays,
  perimetro: Frame,
  // As experiências do "Faça você" das aulas do curso: não ficam na trilha da biblioteca, mas o
  // mapa é total sobre as mecânicas.
  aula_lugares: LayoutGrid,
  aula_chegou: ShoppingBasket,
  aula_iguais: ArrowLeftRight,
  aula_bloco: Boxes,
  aula_gira: RotateCw,
  aula_passos: Footprints,
  aula_montar: Shapes,
  aula_fitas: Ruler,
  aula_semente: CalendarDays,
  aula_pistas: Search,
  aula_sacola: ShoppingBag,
  aula_pares: Users,
  // As do "Faça você" das aulas do curso do Explorador.
  aula_exp_casas: ArrowUp10,
  aula_exp_saltos: TrendingUp,
  aula_exp_vistas: View,
  aula_exp_barras: Columns2,
  aula_exp_regua: Ruler,
  aula_exp_direita: Signpost,
  aula_exp_tabela: Table2,
  aula_exp_grafico: ChartColumn,
  aula_exp_balanca: Scale,
  aula_exp_caminhos: Route,
  aula_exp_area: Grid3x3,
  aula_exp_crescer: Blocks,
  aula_exp_caixas: Package,
  aula_exp_codigo: KeyRound,
  aula_exp_guardar: PackageOpen,
  aula_exp_unidade: Weight,
  aula_exp_tempo: CalendarClock,
  aula_exp_retangulos: Frame,
  // As do "Faça você" das aulas do curso do Construtor.
  aula_con_casas: ArrowUp10,
  aula_con_duracao: Hourglass,
  aula_con_ciclo: Repeat,
  aula_con_fracoes: ChartPie,
  aula_con_balanca: Scale,
  aula_con_montar: Blocks,
  aula_con_giros: RotateCw,
  aula_con_area: Grid3x3,
  aula_con_tabela: Table2,
  aula_con_caminhos: Route,
  aula_con_mediana: ChartNoAxesColumn,
  aula_con_pistas: SearchCheck,
  aula_con_porcento: Percent,
  aula_con_escala: MapIcon,
  aula_con_caixas: Package,
  aula_con_aros: Blend,
  aula_con_codigo: KeyRound,
  aula_con_guardar: PackageOpen,
  aula_con_trocas: ArrowLeftRight,
  aula_con_produtos: Calculator,
  aula_con_divisao: Divide,
  aula_con_unidade: Weight,
  aula_con_tempo: CalendarClock,
  aula_con_retangulos: Frame,
  aula_con_diagonais: Hexagon,
  aula_inv_restos: Clock4,
  aula_inv_paridade: Dice5,
  aula_inv_sinais: Footprints,
  aula_inv_barras: ChartBarBig,
  aula_inv_malha: Grid2x2,
  aula_inv_piramide: Triangle,
  aula_inv_urna: Vote,
  aula_inv_invariante: Anchor,
  aula_inv_magico: LayoutGrid,
  aula_inv_maquina: Cog,
  aula_arq_candidatos: ListChecks,
  aula_arq_regras: ChartSpline,
  aula_arq_semelhanca: Scaling,
  aula_arq_pitagoras: TriangleRight,
  aula_arq_separadores: SeparatorVertical,
  aula_arq_raiz: SquareRadical,
  aula_arq_sistema: Equal,
  aula_vis_polinomio: Variable,
  aula_vis_recorrencia: IterationCw,
  aula_vis_inducao: Layers,
  aula_vis_trigonometria: DraftingCompass,
  aula_vis_funcional: SquareFunction,
  aula_vis_reta3d: Axis3d,
  aula_vis_separadores: SeparatorVertical,
  aula_vis_entre_quadrados: SquareRadical,
  aula_vis_tabela_casos: Table2,
  aula_rea_caminhos: Route,
  aula_rea_duracao: Timer,
  aula_rea_vistas: Box,
  aula_rea_barras: ChartBarStacked,
  aula_rea_fios: Ruler,
  aula_rea_mediana: ChartColumnIncreasing,
  aula_rea_balanca: Scale,
  aula_rea_giros: RotateCw,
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
  stop: FaiscaGameChrome['stop']
}>

export function faiscaJogoNaTrilha(
  title: string,
  mechanic: FaiscaGameMechanic,
): FaiscaJogoNaTrilha {
  const parada = faiscaParadaDoJogo(title, mechanic)
  const corDaIlha = parada ? faiscaCorDaParada(parada.stop, parada.trail.perfil) : COR_DA_ILHA[1]
  // No Explorador as ilhas são os acampamentos da expedição.
  const lugar = parada?.trail.perfil === 'explorador' ? 'Acampamento' : 'Ilha'
  const ilha = parada?.trail.islands.find((each) => each.number === parada.stop.island)
  return {
    parada,
    cores: {
      ...(mechanic === 'planejamento' || mechanic === 'decisoes' ? { '--fp-plano': 1 } : {}),
      ...variaveisDaIlha(
        mechanic === 'planejamento' || mechanic === 'decisoes'
          ? { cor: '#0b7a54', degrau: '#005639', clara: '#e9eef5', linha: '#9fd8b8' }
          : corDaIlha,
      ),
    } as CSSProperties,
    stop: {
      ...(mechanic === 'planejamento' || mechanic === 'decisoes'
        ? { planejamento: true, avancado: mechanic === 'decisoes' }
        : {}),
      number:
        parada?.trail.level === 'financas-intermediario' ||
        parada?.trail.level === 'financas-avancado'
          ? Math.ceil(parada.stop.number / 2)
          : (parada?.stop.number ?? null),
      eyebrow: ilha
        ? parada?.stop.desafio
          ? ilha.title
          : `${lugar} ${ilha.number} · ${ilha.title}`
        : 'Jogo de pensar',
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
  return parada ? faiscaPagina(parada.trail.level, parada.stop.number, parada.trail.perfil) : null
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
      {daTrilha?.rever ? (
        <p className="text-[#33405c]">
          <strong className="text-[#0f1a33]">Se travar:</strong> vale rever o jogo do{' '}
          {daTrilha.rever.nivel} “{daTrilha.rever.stop.title}”, que treina a mesma ideia com um
          passo a menos.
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
  const [medida, setMedida] = useState<{
    escala: number
    altura: number
    esquerda: number
    montagem: number
  } | null>(null)
  useLayoutEffect(() => {
    const medir = () => {
      const box = caixa.current
      const inner = dentro.current
      if (!box || !inner) return
      // O desenho de largura fixa que não cabe em `largura` (as cobrinhas com as setas) é montado na
      // largura de que precisa: senão as beiradas saíam cortadas.
      const estiloAntes = inner.style.cssText
      inner.style.width = `${largura}px`
      inner.style.transform = 'none'
      const montagem = largura + larguraQuePassa(inner)
      inner.style.width = `${montagem}px`
      const altura = inner.offsetHeight
      inner.style.cssText = estiloAntes
      if (!altura || !box.clientWidth) return
      const escala = Math.min(aumentarAte, box.clientWidth / montagem, alturaMax / altura)
      setMedida((antes) => {
        const esquerda = Math.max(0, (box.clientWidth - montagem * escala) / 2)
        return antes &&
          Math.abs(antes.escala - escala) < 0.002 &&
          Math.abs(antes.esquerda - esquerda) < 0.5 &&
          antes.montagem === montagem &&
          Math.abs(antes.altura - altura * escala) < 0.5
          ? antes
          : { escala, altura: altura * escala, esquerda, montagem }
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
          width: medida?.montagem ?? largura,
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
            <MaoDaDemonstracao className="size-14 drop-shadow" />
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

/**
 * O cartão A–E desenhado pequeno, para a lista de rodadas. No Explorador, como no canvas: a figura
 * do cartão (o ícone do jogo, na cor do acampamento) e as letras das cinco alternativas.
 */
function CartaoPequeno({ explorador }: { explorador: FaiscaGameMechanic | null }) {
  if (explorador) {
    const Icone = MECANICA_ICONE[explorador]
    return (
      <span
        aria-hidden
        className="flex flex-col items-center gap-1 md:flex-row md:gap-2.5"
        data-cartao-pequeno
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-lg border-[2.5px] border-[#0f1a33] bg-[#fffdf6] md:size-12 md:rounded-[0.7rem] md:border-[3px]">
          <Icone
            className="size-5 md:size-7"
            style={{ color: 'var(--fg-ilha)' }}
            strokeWidth={2.4}
          />
        </span>
        <span className="sz-display whitespace-nowrap text-[#0f1a33] text-sm tracking-[0.08em] md:text-xl">
          A B C D E
        </span>
      </span>
    )
  }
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
  const explorador = naTrilha.parada?.trail.perfil === 'explorador' ? mechanic : null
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
  const first = content.steps[0]?.workspace
  const config =
    first?.kind === 'interactive' && first.interaction.kind === 'faisca_game'
      ? first.interaction.config
      : null
  const plano = config?.mechanic === 'planejamento' ? config : null
  const scene = plano?.steps[0]
  const decision = config?.mechanic === 'decisoes' ? config : null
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

      {(plano && scene) || decision ? (
        <div className="fp-intro">
          <div className="fp-story">
            <div className="fp-awning" />
            <small>Rodada 1 de 3 · Experimentar</small>
            <ZappyStill expression="speaking" className="size-20 lg:size-24" />
            <h2>
              {decision
                ? JOGOS_AVANCADOS[decision.game - 1]?.scene
                : scene?.mode === 'cesta'
                  ? 'A cesta do piquenique'
                  : (pagina?.rodadas[0] ?? content.title)}
            </h2>
            <p className="fp-bubble">{fala}</p>
            {decision ? (
              <AmostraDecisao config={decision} />
            ) : (
              scene && (
                <div className="fp-sample" aria-hidden>
                  {scene.mode === 'cesta' ? (
                    <>
                      <FiguraPlano icon="maca" size={66} />
                      <FiguraPlano icon="bolo" size={66} />
                      <FiguraPlano icon="cesta" size={66} />
                    </>
                  ) : (
                    (scene.scene.length ? scene.scene : scene.options.flatMap((o) => o.pieces))
                      .slice(0, 3)
                      .map((p, i) => (
                        <FiguraPlano key={p.icon + String(i)} icon={p.icon} size={66} />
                      ))
                  )}
                </div>
              )
            )}
          </div>
          {decision ? <DemoDecisao config={decision} /> : plano && <PlanoDemo config={plano} />}
          <div className="fp-intro-foot">
            <ol aria-label="Rodadas">
              {['Experimentar', 'O que mudou?', 'Desafio'].map((t, n) => (
                <li key={t}>
                  <Star size={25} color="#56bb8f" />
                  {n + 1} · {t}
                </li>
              ))}
            </ol>
            {acao.kind === 'locked' ? (
              <p role="status">Este jogo não está liberado para você agora.</p>
            ) : (
              <button
                type="button"
                className="fp-go"
                disabled={acao.kind === 'start' && acao.busy}
                onClick={acao.kind === 'continue' ? acao.onContinue : acao.onStart}
              >
                {acao.kind === 'continue'
                  ? 'Continuar o jogo'
                  : acao.busy
                    ? 'Abrindo...'
                    : 'Vamos!'}
                <ArrowRight size={40} strokeWidth={3} />
              </button>
            )}
          </div>
          {message && <p role="alert">{message}</p>}
          {botaoAdulto}
        </div>
      ) : (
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
            {explorador &&
            (naTrilha.parada?.trail.level === 'intermediario' ||
              naTrilha.parada?.trail.level === 'avancado') ? (
              // O selo dos canvas do Explorador: o Intermediário junta duas ideias; no Avançado a
              // ideia vale sempre.
              <span
                data-selo-nivel
                className="self-start rounded-full bg-white px-3.5 py-1.5 font-black text-sm"
                style={{
                  color: 'var(--fg-ilha-escura)',
                  boxShadow: '0 0 0 2px var(--fg-ilha-linha)',
                }}
              >
                {naTrilha.parada?.trail.level === 'avancado'
                  ? 'Avançado · vale sempre'
                  : 'Intermediário · duas ideias'}
              </span>
            ) : null}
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
                          <CartaoPequeno explorador={explorador} />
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
      )}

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
  const shortTitle = (name: string) =>
    mechanic === 'decisoes' ? name.replace(/ · Moedinhas e planos$/, '') : name
  const fala = proxima.parada
    ? `Você fez o jogo todo! Três estrelas. A próxima parada é ${shortTitle(proxima.parada.title)}.`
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
                {mechanic === 'planejamento' || mechanic === 'decisoes'
                  ? 'Próximo jogo'
                  : 'Próxima parada'}{' '}
                · {proxima.parada.number}
              </span>
              <span className="sz-display break-words text-[1.75rem] leading-[1.02] sm:text-[2.5rem]">
                {shortTitle(proxima.parada.title)}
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
              {Array.from({ length: Math.min(proxima.total, 18) }, (_, index) => (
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
            {proxima.feitas} de {proxima.total}{' '}
            {mechanic === 'planejamento' || mechanic === 'decisoes' ? 'jogos' : 'paradas'}
          </span>
        ) : null}
      </div>
    </div>
  )
}

/** Enquanto a tela de jogo está aberta, o menu do Kids sai (a tela é o jogo). */
export function useTelaCheia() {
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
      className={cn(
        'relative flex min-h-dvh w-full flex-1 overflow-x-clip',
        '--fp-plano' in cores && 'fp-shell',
      )}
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

/** O acervo inteiro da biblioteca, página a página (vem de 20 em 20, e há trilha de 32 paradas). */
async function acervoInteiro(libraryId: string, signal: AbortSignal) {
  const items: ActivityCataloguePage['items'] = []
  let cursor: ActivityCatalogueCursor | null = null
  do {
    const response = await fetch(
      `/api/bibliotecas/acervo/${encodeURIComponent(libraryId)}?${cataloguePageQuery(cursor)}`,
      { cache: 'no-store', signal },
    )
    if (!response.ok) return []
    const page: ActivityCataloguePage = ActivityCataloguePageSchema.parse(await response.json())
    items.push(...page.items)
    // Uma página vazia não avança: para em vez de repetir o pedido.
    cursor = page.items.length ? page.nextCursor : null
  } while (cursor)
  return items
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
      acervoInteiro(libraryId, request.signal),
      fetch(`/api/bibliotecas/tentativas?libraryId=${encodeURIComponent(libraryId)}`, {
        cache: 'no-store',
        signal: request.signal,
      }).then(async (response) =>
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
  const next = dados.paradas.find((parada) => parada.number === atual.stop.number + 1) ?? null
  // O mapa confere também as estrelas de tentativas parciais antes de abrir o baú.
  const seguinte =
    (mechanic === 'planejamento' || mechanic === 'decisoes') && next?.desafio && feitas < 16
      ? null
      : next
  return {
    parada: seguinte,
    href: seguinte ? activityHrefDe(libraryId, seguinte.item, undefined) : null,
    feitas,
    total: dados.paradas.length,
    fimDaTrilha:
      dados.paradas.length > 0 &&
      next === null &&
      ((mechanic !== 'planejamento' && mechanic !== 'decisoes') || feitas === dados.paradas.length),
  }
}

export { type FaiscaParada, faiscaTrilhaDaBiblioteca } from '@/lib/faisca-biblioteca'

export { FaiscaTrilhaBiblioteca, type Situacao, situacoesDaTrilha } from './faisca-mapa'

/** Os links da etapa voltam à trilha de origem. A etapa traz as conclusões e as tentativas trazem as estrelas parciais. */
export function FaiscaEtapaBiblioteca({
  paradas,
  trackId,
  libraryId,
}: {
  paradas: readonly FaiscaParada[]
  trackId: string
  libraryId: string
}) {
  const dados = useMapaDaBiblioteca(
    paradas.every((p) => p.item.done) ? null : paradas,
    libraryId,
    false,
  )
  return (
    <FaiscaTrilhaBiblioteca
      paradas={paradas}
      attempts={dados.attempts}
      rodadas={dados.rodadas}
      href={(item) =>
        libraryActivityHref(trackId, libraryId, {
          id: item.activityId,
          revisionId: item.revisionId,
        })
      }
    />
  )
}
