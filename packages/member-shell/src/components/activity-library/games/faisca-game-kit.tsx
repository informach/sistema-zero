'use client'

import type {
  FAISCA_PICTURES,
  FaiscaGameConfigOf,
  FaiscaGameMechanic,
  FaiscaGamePlayOf,
} from '@sistemazero/core/activity-games'
import {
  Apple,
  Bean,
  Bird,
  Cat,
  Egg,
  Fish,
  Flower2,
  type LucideIcon,
  Moon,
  Sprout,
  Star,
  Sun,
  Sunrise,
  Sunset,
  TreeDeciduous,
  Worm,
} from 'lucide-react'
import {
  type CSSProperties,
  createContext,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import { cn } from '../../../lib/cn'
import type { FaiscaRound } from './faisca-av-kit'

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
   * O botão que decide a rodada (Voar!, Mostrar, Pronto!, Medir com dois blocos): muda a jogada e
   * confere na hora. Fora de um palco que confere, é o mesmo que `onPlay`.
   */
  onDecide?: (play: FaiscaGamePlayOf<M>) => void
  /** Fala curta do Zappy no balão (sem conferir nada). */
  onSay: (text: string) => void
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
  lagarta: 'lagarta',
  casulo: 'casulo',
  borboleta: 'borboleta',
  pintinho: 'pintinho',
  maca: 'maçã',
  estrela: 'estrela',
  gato: 'gatinho',
  peixe: 'peixinho',
}

const PICTURE_ICONS: Partial<Record<FaiscaPicture, { icon: LucideIcon; color: string }>> = {
  broto: { icon: Sprout, color: '#16a34a' },
  planta: { icon: TreeDeciduous, color: '#15803d' },
  flor: { icon: Flower2, color: '#db2777' },
  manha: { icon: Sunrise, color: '#f59e0b' },
  meiodia: { icon: Sun, color: '#eab308' },
  tarde: { icon: Sunset, color: '#ea580c' },
  noite: { icon: Moon, color: '#4f46e5' },
  ovos: { icon: Egg, color: '#a16207' },
  lagarta: { icon: Worm, color: '#65a30d' },
  casulo: { icon: Bean, color: '#92400e' },
  pintinho: { icon: Bird, color: '#ca8a04' },
  maca: { icon: Apple, color: '#dc2626' },
  estrela: { icon: Star, color: '#eab308' },
  gato: { icon: Cat, color: '#ea580c' },
  peixe: { icon: Fish, color: '#0284c7' },
}

/** Figura fixa da lista do core; nunca um desenho livre vindo do conteúdo. */
export function FaiscaPictureIcon({
  picture,
  className,
}: Readonly<{ picture: FaiscaPicture; className?: string }>) {
  if (picture === 'semente')
    return (
      <svg viewBox="0 0 24 24" className={cn('size-10', className)} aria-hidden="true">
        <path d="M4 20h16" stroke="#92400e" strokeWidth="2.5" strokeLinecap="round" />
        <ellipse cx="12" cy="15" rx="4" ry="3" fill="#a16207" />
      </svg>
    )
  if (picture === 'borboleta')
    return (
      <svg viewBox="0 0 24 24" className={cn('size-10', className)} aria-hidden="true">
        <ellipse cx="7" cy="9" rx="5" ry="4.5" fill="#a855f7" />
        <ellipse cx="17" cy="9" rx="5" ry="4.5" fill="#a855f7" />
        <ellipse cx="8" cy="16" rx="3.5" ry="3" fill="#ec4899" />
        <ellipse cx="16" cy="16" rx="3.5" ry="3" fill="#ec4899" />
        <rect x="11" y="6" width="2" height="13" rx="1" fill="#3f3f46" />
      </svg>
    )
  const entry = PICTURE_ICONS[picture]
  if (!entry) return null
  const Icon = entry.icon
  return (
    <Icon
      className={cn('size-10', className)}
      style={{ color: entry.color }}
      strokeWidth={2.2}
      aria-hidden="true"
    />
  )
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

/** Crianças da fila e bichos das casas: cor do crachá e nome falado. */
export const FAISCA_PERSON_STYLE = {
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
            <button
              key={option}
              type="button"
              aria-pressed={chosen}
              aria-label={`${option}`}
              onClick={() => onPick(option)}
              className={cn(
                'fg-card flex min-h-24 min-w-20 flex-col items-center justify-center gap-2 rounded-2xl border-4 bg-white px-3 py-2 text-sky-700 shadow-[0_5px_0_#bae6fd] transition',
                chosen ? 'border-sky-500 bg-sky-50' : 'border-sky-100',
                chosen && marks.has(`carta-${option}`) && 'fg-wrong border-rose-400',
              )}
            >
              {algarismos ? null : option > 0 ? <Dots count={option} /> : <span className="h-3" />}
              <span className={cn('font-black leading-none', algarismos ? 'text-4xl' : 'text-2xl')}>
                {option}
              </span>
            </button>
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
  const tones = {
    sky: 'bg-sky-500 shadow-[0_5px_0_#0369a1]',
    amber: 'bg-amber-400 shadow-[0_5px_0_#b45309] text-amber-950',
    green: 'bg-emerald-500 shadow-[0_5px_0_#047857]',
    rose: 'bg-rose-500 shadow-[0_5px_0_#be123c]',
    violet: 'bg-violet-500 shadow-[0_5px_0_#5b21b6]',
    // A cor da ilha da tela de jogo (o host põe as variáveis); sem elas, o verde de sempre.
    ilha: 'bg-[var(--fg-ilha,#10b981)] shadow-[0_8px_0_var(--fg-ilha-escura,#047857)]',
  }
  return (
    <button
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
    </button>
  )
}

/**
 * Arraste com ponteiro que termina num alvo `[data-fg-drop]`. É sempre um atalho: os jogos
 * oferecem tocar-e-tocar (e teclado) para a mesma ação.
 */
/**
 * Quanto o palco aumentou o desenho (a área do jogo cresce até o fim da tela). O arraste divide
 * o movimento do dedo por ela, para a peça acompanhar o dedo.
 */
export const FaiscaEscala = createContext(1)

export function useFaiscaDrag(onDrop: (item: string, target: string) => void) {
  const escala = useContext(FaiscaEscala)
  const [dragging, setDragging] = useState<{ item: string; dx: number; dy: number } | null>(null)
  const start = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  const suppress = useRef(false)
  /** O clique que o navegador manda depois de um arraste não conta como toque. */
  function tap(action: () => void) {
    return () => {
      if (suppress.current) return
      action()
    }
  }
  function bind(item: string, disabled: boolean) {
    return {
      onPointerDown(event: ReactPointerEvent<HTMLElement | SVGElement>) {
        if (disabled || event.button !== 0) return
        start.current = { x: event.clientX, y: event.clientY, moved: false }
        event.currentTarget.setPointerCapture?.(event.pointerId)
      },
      onPointerMove(event: ReactPointerEvent<HTMLElement | SVGElement>) {
        const origin = start.current
        if (!origin) return
        const dx = event.clientX - origin.x
        const dy = event.clientY - origin.y
        if (!origin.moved && Math.hypot(dx, dy) < 8) return
        origin.moved = true
        setDragging({ item, dx: dx / escala, dy: dy / escala })
      },
      onPointerUp(event: ReactPointerEvent<HTMLElement | SVGElement>) {
        const origin = start.current
        start.current = null
        setDragging(null)
        if (!origin?.moved) return
        suppress.current = true
        setTimeout(() => {
          suppress.current = false
        }, 0)
        const element = event.currentTarget as HTMLElement
        const previous = element.style.pointerEvents
        element.style.pointerEvents = 'none'
        const below = document.elementFromPoint?.(event.clientX, event.clientY)
        element.style.pointerEvents = previous
        const target = below?.closest?.('[data-fg-drop]')?.getAttribute('data-fg-drop')
        if (target) onDrop(item, target)
      },
      onPointerCancel() {
        start.current = null
        setDragging(null)
      },
      style:
        dragging?.item === item
          ? {
              transform: `translate(${dragging.dx}px, ${dragging.dy}px)`,
              zIndex: 30,
              position: 'relative' as const,
            }
          : undefined,
    }
  }
  return { bind, tap, dragging: dragging?.item ?? null }
}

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
