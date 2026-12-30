'use client'

import type {
  FAISCA_PICTURES,
  FaiscaGameConfigOf,
  FaiscaGameMechanic,
  FaiscaGamePlayOf,
} from '@sistemazero/core/activity-games'
import { Cartao, usePecasDoKids } from '@sistemazero/ui/kids'
import { Star } from 'lucide-react'
import {
  type ComponentPropsWithoutRef,
  type ComponentType,
  type CSSProperties,
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import { cn } from '../../../lib/cn'
import {
  BorboletaArte,
  BrotoArte,
  CasuloArte,
  EstrelaArte,
  FlorArte,
  GatoArte,
  LagartaArte,
  MacaArte,
  ManhaArte,
  MeioDiaArte,
  NoiteArte,
  OvinhosNaFolhaArte,
  OvosArte,
  PeixeArte,
  PintinhoArte,
  PlantaArte,
  SementeArte,
  TardeArte,
} from './faisca-arte'
import type { FaiscaRound } from './faisca-av-kit'

/** A fala curta no balão. `quase` marca o que não deu certo. */
export type DizerNoBalao = (text: string | null, tipo?: 'dica' | 'quase') => void

/**
 * Peças comuns dos jogos da Faísca (5–6 anos): sem leitura obrigatória, alvos grandes, e todo
 * arraste tem o par tocar-e-tocar (e teclado). Nada aqui conhece a solução.
 */
export type FaiscaGameProps<M extends FaiscaGameMechanic> = Readonly<{
  id: string
  config: FaiscaGameConfigOf<M>
  play: FaiscaGamePlayOf<M>
  disabled: boolean
  /** O que a última conferência destacou (ids públicos). Vazio enquanto a criança mexe. */
  marks: ReadonlySet<string>
  onPlay: (play: FaiscaGamePlayOf<M>) => void
  /**
   * O botão que decide a rodada (Voar!, Conferir, Medir com dois blocos): muda a jogada e
   * confere na hora. Fora de um palco que confere, é o mesmo que `onPlay`.
   */
  onDecide?: (play: FaiscaGamePlayOf<M>) => void
  /** Fala curta do Zappy no balão (sem conferir nada). */
  onSay: DizerNoBalao
  /**
   * play: a rodada comum. still: a figura parada do cartão de desafio (sem mexer, sem cartas).
   * toy: o brinquedo do cartão (mexe à vontade, sem as cartas de resposta da própria mecânica:
   * quem responde é o cartão).
   */
  mode?: FaiscaGameMode
  /** Avançado: o que a rodada guarda fora da jogada (placa, jeitos achados, “Achei todos”). */
  round?: FaiscaRound
}>
export type FaiscaGameMode = 'play' | 'still' | 'toy'

export type FaiscaPicture = (typeof FAISCA_PICTURES)[number]

export const PICTURE_NAMES: Record<FaiscaPicture, string> = {
  semente: 'semente',
  broto: 'broto',
  planta: 'planta',
  flor: 'flor',
  manha: 'manhã',
  meiodia: 'meio-dia',
  tarde: 'tarde',
  noite: 'noite',
  ovos: 'ovinhos',
  ovinhos: 'ovinhos na folha',
  lagarta: 'lagarta',
  casulo: 'casulo',
  borboleta: 'borboleta',
  pintinho: 'pintinho',
  maca: 'maçã',
  estrela: 'estrela',
  gato: 'gatinho',
  peixe: 'peixinho',
}

const PICTURE_ART: Record<FaiscaPicture, ComponentType<{ className?: string }>> = {
  semente: SementeArte,
  broto: BrotoArte,
  planta: PlantaArte,
  flor: FlorArte,
  manha: ManhaArte,
  meiodia: MeioDiaArte,
  tarde: TardeArte,
  noite: NoiteArte,
  ovos: OvosArte,
  ovinhos: OvinhosNaFolhaArte,
  lagarta: LagartaArte,
  casulo: CasuloArte,
  borboleta: BorboletaArte,
  pintinho: PintinhoArte,
  maca: MacaArte,
  estrela: EstrelaArte,
  gato: GatoArte,
  peixe: PeixeArte,
}

/** Figura fixa da lista do core; nunca um desenho livre vindo do conteúdo. */
export function FaiscaPictureIcon({
  picture,
  className,
}: Readonly<{ picture: FaiscaPicture; className?: string }>) {
  const Arte = PICTURE_ART[picture]
  return Arte ? <Arte className={cn('size-10', className)} /> : null
}

/** Placas dos dias da semana (0 = domingo): cor e sigla, iguais na roda e no cartão. */
export const FAISCA_DAY_STYLE = [
  { short: 'DOM', name: 'domingo', color: '#ef4444' },
  { short: 'SEG', name: 'segunda', color: '#f97316' },
  { short: 'TER', name: 'terça', color: '#eab308' },
  { short: 'QUA', name: 'quarta', color: '#22c55e' },
  { short: 'QUI', name: 'quinta', color: '#06b6d4' },
  { short: 'SEX', name: 'sexta', color: '#3b82f6' },
  { short: 'SÁB', name: 'sábado', color: '#8b5cf6' },
] as const

/** Crianças da fila e bichos das casas: cor do crachá e nome falado (a família não usa crachá). */
export const FAISCA_PERSON_STYLE = {
  debinha: { name: 'Debinha', color: '#f9669f', initial: '' },
  dede: { name: 'Dedé', color: '#4f8df5', initial: '' },
  zappy: { name: 'Zappy', color: '#8b5cf6', initial: '' },
  ana: { name: 'Ana', color: '#ec4899', initial: 'A' },
  bia: { name: 'Bia', color: '#8b5cf6', initial: 'B' },
  caio: { name: 'Caio', color: '#0ea5e9', initial: 'C' },
  gato: { name: 'gato', color: '#f97316', initial: 'G' },
  cachorro: { name: 'cachorro', color: '#a16207', initial: 'C' },
  coelho: { name: 'coelho', color: '#94a3b8', initial: 'C' },
  lia: { name: 'Lia', color: '#f59e0b', initial: 'L' },
  teo: { name: 'Téo', color: '#10b981', initial: 'T' },
} as const

/**
 * O Explorador lê algarismos: dentro dele (o palco põe `true`), as bolinhas somem e fica só o
 * número. Na Faísca continua `false` e nada muda.
 */
export const FaiscaAlgarismos = createContext(false)

/** Bolinhas como num dado: o número sem precisar ler o algarismo (só na Faísca). */
export function Dots({ count, className }: Readonly<{ count: number; className?: string }>) {
  if (useContext(FaiscaAlgarismos)) return null
  return (
    <span
      className={cn(
        'grid gap-1',
        count > 12 ? 'grid-cols-5' : count > 9 ? 'grid-cols-4' : 'grid-cols-3',
        className,
      )}
      aria-hidden="true"
    >
      {Array.from({ length: count }, (_, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: bolinhas iguais, sem identidade própria
        <span key={index} className="size-3 rounded-full bg-current" />
      ))}
    </span>
  )
}

type TomDoJogo =
  | 'branco'
  | 'amarelo'
  | 'verde'
  | 'azul'
  | 'rosa'
  | 'roxo'
  | 'ilha'
  | 'contorno'
  | 'cinza'
  | 'laranja'
  | 'azulado'

/** Cartas, teclas e comandos no plano de coordenadas do jogo. Conserva o nó
 * de botão, o conteúdo e a geometria (inclusive a escala aplicada pelo palco).
 * Só o jogo decide quando a escolha já foi conferida. */
export function ControleDoJogo({
  tom = 'branco',
  certo,
  errado,
  style,
  className,
  ...props
}: ComponentPropsWithoutRef<'button'> & {
  tom?: TomDoJogo
  certo?: boolean
  errado?: boolean
}) {
  if (!usePecasDoKids()) return <button {...props} className={className} style={style} />
  const geometria = { ...style }
  delete geometria.background
  delete geometria.color
  delete geometria.boxShadow
  delete geometria.borderRadius
  return (
    <Cartao
      como="button"
      solto
      {...props}
      className={cn('kz-jogo-acao', className)}
      data-tom={tom}
      data-resultado={errado ? 'quase' : certo ? 'certo' : undefined}
      style={geometria}
    />
  )
}

/** Cartas de resposta: bolinhas e o algarismo, um toque escolhe. */
export function AnswerCards({
  options,
  value,
  disabled,
  marks,
  label,
  onPick,
}: Readonly<{
  options: readonly number[]
  value: number | null
  disabled: boolean
  marks: ReadonlySet<string>
  label: string
  onPick: (value: number) => void
}>) {
  const algarismos = useContext(FaiscaAlgarismos)
  return (
    <fieldset className="flex flex-col items-center gap-2" disabled={disabled}>
      <legend className="sr-only">{label}</legend>
      <div className="flex flex-wrap justify-center gap-3">
        {options.map((option) => {
          const chosen = value === option
          return (
            <ControleDoJogo
              errado={chosen && marks.has(`carta-${option}`)}
              key={option}
              type="button"
              aria-pressed={chosen}
              aria-label={`${option}`}
              onClick={() => onPick(option)}
              className={cn(
                'fg-card flex min-h-24 min-w-20 flex-col items-center justify-center gap-2 rounded-2xl border-4 bg-white px-3 py-2 text-sky-700 shadow-[0_5px_0_var(--sz-card-step)] transition',
                chosen ? 'border-sky-500 bg-sky-50' : 'border-sky-100',
                chosen && marks.has(`carta-${option}`) && 'fg-wrong border-rose-400',
              )}
            >
              {algarismos ? null : option > 0 ? <Dots count={option} /> : <span className="h-3" />}
              <span className={cn('font-black leading-none', algarismos ? 'text-4xl' : 'text-2xl')}>
                {option}
              </span>
            </ControleDoJogo>
          )
        })}
      </div>
    </fieldset>
  )
}

/** Botão grande e redondo da Faísca. */
export function GameButton({
  children,
  label,
  onClick,
  disabled,
  pressed,
  tone = 'sky',
  className,
  style,
}: Readonly<{
  children: ReactNode
  label: string
  onClick: () => void
  disabled?: boolean
  pressed?: boolean
  tone?: 'sky' | 'amber' | 'green' | 'rose' | 'violet' | 'ilha'
  className?: string
  style?: CSSProperties
}>) {
  const cores = {
    sky: 'azul',
    amber: 'amarelo',
    green: 'verde',
    rose: 'rosa',
    violet: 'roxo',
    ilha: 'ilha',
  } as const
  const tones = {
    sky: 'bg-sky-500 shadow-[0_5px_0_var(--kz-azul-degrau)]',
    amber: 'bg-amber-400 shadow-[0_5px_0_var(--kz-amarelo-degrau)] text-amber-950',
    green: 'bg-emerald-500 shadow-[0_5px_0_var(--kz-verde-degrau)]',
    rose: 'bg-rose-500 shadow-[0_5px_0_var(--kz-rosa-degrau)]',
    violet: 'bg-violet-500 shadow-[0_5px_0_var(--kz-roxo-degrau)]',
    // A cor da ilha da tela de jogo (o host põe as variáveis); sem elas, o verde de sempre.
    ilha: 'bg-[var(--fg-ilha,var(--kz-verde))] shadow-[0_8px_0_var(--fg-ilha-escura,var(--kz-verde-degrau))]',
  }
  return (
    <ControleDoJogo
      data-fluido=""
      tom={cores[tone]}
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      disabled={disabled}
      onClick={onClick}
      style={style}
      className={cn(
        'inline-flex min-h-14 min-w-14 items-center justify-center gap-2 rounded-full px-4 font-bold text-white transition active:translate-y-1 active:shadow-none disabled:opacity-50',
        tones[tone],
        pressed && 'ring-4 ring-amber-300',
        className,
      )}
    >
      {children}
    </ControleDoJogo>
  )
}

/** O arraste mora em `arraste.ts`; os jogos continuam a pegá-lo daqui. */
export { FaiscaEscala, useFaiscaDrag } from './arraste'

/**
 * O ritmo das animações que falam (contar junto, a viagem parada por parada), como no canvas.
 * Mutável só para os testes de DOM andarem rápido.
 */
export const FAISCA_PACE = { count: 800, stop: 1600 }

/**
 * Contar junto, em voz alta: o Zappy diz cada número (ou a palavra de `say`) no ritmo do canvas e,
 * um passo depois do último, chama `done`. `count` diz quantos já foram contados, para numerar.
 */
export function useFaiscaCountAloud(onSay: (text: string) => void) {
  const [count, setCount] = useState(0)
  const [running, setRunning] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const speak = useRef(onSay)
  speak.current = onSay
  const clear = () => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  const start = (
    total: number,
    done?: () => void,
    say: (step: number) => string = (step) => String(step),
  ) => {
    clear()
    setCount(0)
    setRunning(true)
    const tick = (step: number) => {
      if (step > total) {
        timer.current = null
        setRunning(false)
        done?.()
        return
      }
      if (step > 0) {
        setCount(step)
        speak.current(say(step))
      }
      timer.current = setTimeout(() => tick(step + 1), FAISCA_PACE.count)
    }
    tick(0)
  }
  const stop = () => {
    clear()
    setCount(0)
    setRunning(false)
  }
  return { count, running, start, stop }
}

const destinosDasEstrelas = [
  [-160, -90],
  [-70, -140],
  [0, -170],
  [80, -140],
  [170, -90],
] as const

/** A rodada ganha: cinco estrelas que sobem por cima das peças. */
export function EstrelasQueSobem() {
  return (
    <div
      className="fg-celebrate pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
      aria-hidden="true"
    >
      {destinosDasEstrelas.map(([x, y], index) => (
        <Star
          key={x}
          className="fg-star absolute size-14 fill-yellow-300 text-yellow-500"
          style={{ '--fg-i': index, '--fg-x': `${x}px`, '--fg-y': `${y}px` } as CSSProperties}
        />
      ))}
    </div>
  )
}
