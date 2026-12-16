'use client'

import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import { ZappyStill } from '../../lesson-ui/mascot'

/**
 * Peças de desenho dos jogos 05–08 do Faísca Avançado (grupo B), com o visual dos protótipos do
 * canvas (ilha 2, verde). As cores da ilha vêm das variáveis do host; sem elas, o verde do canvas.
 */
export const VERDE = {
  main: 'var(--fg-ilha, #0f9a55)',
  deep: 'var(--fg-ilha-escura, #0a6e3c)',
  linha: 'var(--fg-ilha-linha, #9fd8b8)',
  clara: 'var(--fg-ilha-clara, #d5f2e1)',
  /** O fundo dos painéis (#eef7f1 no canvas). */
  painel: 'color-mix(in srgb, var(--fg-ilha-clara, #d5f2e1) 42%, white)',
  /** A faixa clara de cima/de baixo (#f2fbf5 no canvas). */
  faixa: 'color-mix(in srgb, var(--fg-ilha-clara, #d5f2e1) 30%, white)',
  /** A borda dos painéis (#bfe8d0 no canvas). */
  borda: 'color-mix(in srgb, var(--fg-ilha-linha, #9fd8b8) 62%, white)',
} as const

export const TINTA = '#0f1a33'
/** As cores dos achados, na ordem em que aparecem (como no canvas). */
export const PALETA = [
  '#0f9a55',
  '#ff8a3d',
  '#1b5cf3',
  '#c8246f',
  '#6d3bf5',
  '#e8a317',
  '#14a3b8',
  '#8a5a2b',
] as const

/** A malha de pontinhos do fundo dos brinquedos. */
export const MALHA: CSSProperties = {
  backgroundImage: 'radial-gradient(circle, #d7eadf 2.2px, transparent 2.8px)',
  backgroundSize: '28px 28px',
}

/** Os números falados (até doze), para as falas montadas na tela. */
const PALAVRAS = [
  'zero',
  'um',
  'dois',
  'três',
  'quatro',
  'cinco',
  'seis',
  'sete',
  'oito',
  'nove',
  'dez',
  'onze',
  'doze',
] as const
export const palavra = (n: number) => PALAVRAS[n] ?? String(n)
export const Maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

/** A lupa dos achados. */
export function Lupa({ size = 48 }: Readonly<{ size?: number }>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="shrink-0"
      style={{ color: VERDE.deep }}
    >
      <circle cx="10" cy="10" r="6.5" fill="#fff" stroke="currentColor" strokeWidth="2.6" />
      <path d="M15 15l5.5 5.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

/** A vaga do próximo achado: tracejada, com “?” (não diz quantos faltam). */
export function VagaAchado({ width, height }: Readonly<{ width: number; height: number }>) {
  return (
    <li
      className="sz-display grid shrink-0 place-items-center rounded-[18px] border-[3px] border-dashed text-[38px] font-extrabold"
      style={{ width, height, borderColor: VERDE.linha, color: VERDE.linha }}
    >
      <span aria-hidden="true">?</span>
      <span className="sr-only">Vaga</span>
    </li>
  )
}

/** Um achado da fileira (a moldura de branco, com o anel na cor dele quando é o último). */
export function Achado({
  width,
  height,
  cor,
  ativo,
  treme,
  label,
  children,
}: Readonly<{
  width: number
  height: number
  cor: string
  ativo: boolean
  treme: boolean
  label: string
  children: ReactNode
}>) {
  return (
    <li
      role="img"
      aria-label={label}
      className={cn('relative shrink-0 rounded-[18px] bg-white', treme && 'fg-wrong')}
      style={{ width, height, boxShadow: ativo ? `0 0 0 4px ${cor}` : '0 0 0 2px #d6deea' }}
    >
      {children}
    </li>
  )
}

/** O Zappy no círculo amarelo (a peça que anda na malha). */
export function ZappyNaMalha({
  size,
  className,
  style,
}: Readonly<{ size: number; className?: string; style?: CSSProperties }>) {
  return (
    <span
      className={cn('pointer-events-none absolute', className)}
      style={{ width: size, height: size, ...style }}
      role="img"
      aria-label="Zappy"
    >
      <span
        className="absolute rounded-full"
        style={{
          left: '14%',
          top: '14%',
          width: '72%',
          height: '72%',
          background: '#ffe7a3',
          boxShadow: '0 0 0 4px #ffc02e',
        }}
      />
      {/* A figura ocupa 88% da casa, um pouco acima do meio (como no canvas). */}
      <ZappyStill expression="happy" className="absolute top-[2%] left-[6%] h-[88%] w-[88%]" />
    </span>
  )
}

/** A casa do Zappy (telhado vermelho). */
export function CasaSvg({ size, style }: Readonly<{ size: number; style?: CSSProperties }>) {
  return (
    <svg
      role="img"
      aria-label="casa"
      width={size}
      height={size}
      viewBox="0 0 92 92"
      className="pointer-events-none absolute"
      style={style}
    >
      <path d="M14 44 L 46 16 L 78 44 Z" fill="#cf3f36" />
      <rect x="22" y="42" width="48" height="36" rx="4" fill="#ffc02e" />
      <rect x="40" y="54" width="14" height="24" rx="3" fill="#8a5a2b" />
      <circle cx="62" cy="30" r="5" fill="#fff" />
    </svg>
  )
}

/** A pedra cinza (bate e para). */
export function PedraSvg({ size, style }: Readonly<{ size: number; style?: CSSProperties }>) {
  return (
    <svg
      role="img"
      aria-label="pedra"
      width={size}
      height={size}
      viewBox="0 0 92 92"
      className="pointer-events-none absolute"
      style={style}
    >
      <path d="M12 70 C 8 44, 26 22, 48 22 C 72 22, 86 44, 80 70 Z" fill="#8a94a8" />
      <path d="M12 70 L 80 70" stroke="#5f6878" strokeWidth="6" strokeLinecap="round" />
      <ellipse cx="38" cy="38" rx="10" ry="6" fill="#b3bccc" />
    </svg>
  )
}

/** As setas do canvas (traço branco). */
export const SETA_D = {
  right: 'M5 12h12M12 6l6 6-6 6',
  left: 'M19 12H7M12 6l-6 6 6 6',
  up: 'M12 19V7M6 12l6-6 6 6',
  down: 'M12 5v12M6 12l6 6 6-6',
} as const

export function SetaSvg({
  dir,
  size,
  color = '#fff',
}: Readonly<{ dir: keyof typeof SETA_D; size: number; color?: string }>) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d={SETA_D[dir]}
        stroke={color}
        strokeWidth="3.2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** A formiga que conta a volta. */
export function FormigaSvg({ size = 46 }: Readonly<{ size?: number | string }>) {
  return (
    <svg width={size} height={size} viewBox="0 0 46 46" aria-hidden="true">
      <path
        d="M8 16l6 6M8 30l6-4M38 16l-6 6M38 30l-6-4M14 36l4-6M32 36l-4-6"
        stroke={TINTA}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <ellipse cx="12" cy="23" rx="7" ry="6" fill="#7a2e1a" />
      <ellipse cx="23" cy="23" rx="6" ry="5" fill="#9a3a20" />
      <ellipse cx="35" cy="23" rx="9" ry="7" fill="#7a2e1a" />
      <circle cx="9" cy="21" r="1.8" fill="#fff" />
      <path d="M6 18l-3-6M10 17l1-7" stroke={TINTA} strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}

/** Botão grande do canvas (Voar!, Desfazer, Conferir, Não dá!). */
export function BotaoCanvas({
  label,
  onClick,
  disabled,
  tom,
  className,
  style,
  children,
}: Readonly<{
  label: string
  onClick: () => void
  disabled?: boolean
  tom: 'amarelo' | 'branco' | 'verde' | 'naoda'
  className?: string
  style?: CSSProperties
  children: ReactNode
}>) {
  const tons: Record<typeof tom, CSSProperties> = {
    amarelo: { background: '#ffc02e', color: TINTA, boxShadow: '0 8px 0 #b98100' },
    branco: {
      background: '#fff',
      color: TINTA,
      boxShadow: '0 0 0 3px #d6deea, 0 7px 0 3px #b9c6d9',
    },
    verde: { background: VERDE.main, color: '#fff', boxShadow: `0 8px 0 ${VERDE.deep}` },
    naoda: {
      background: '#fff',
      color: '#9e2a22',
      boxShadow: '0 0 0 3px #f3b7b1, 0 8px 0 3px #e08d84',
    },
  }
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'sz-display flex shrink-0 items-center justify-center gap-2.5 rounded-[26px] font-extrabold transition active:translate-y-1 disabled:opacity-50',
        className,
      )}
      style={{ ...tons[tom], ...style }}
    >
      {children}
    </button>
  )
}

/** Os pontinhos de cada número nas cartas (como no canvas; 13 é o da carta E do cartão). */
const PONTOS: Record<number, readonly (readonly [number, number])[]> = {
  1: [[62, 52]],
  2: [
    [30, 26],
    [94, 78],
  ],
  3: [
    [24, 20],
    [62, 52],
    [100, 84],
  ],
  4: [
    [30, 26],
    [94, 26],
    [30, 78],
    [94, 78],
  ],
  5: [
    [26, 20],
    [98, 20],
    [62, 52],
    [26, 84],
    [98, 84],
  ],
  6: [
    [30, 16],
    [94, 16],
    [30, 52],
    [94, 52],
    [30, 88],
    [94, 88],
  ],
  7: [
    [30, 14],
    [94, 14],
    [30, 50],
    [62, 50],
    [94, 50],
    [30, 86],
    [94, 86],
  ],
  8: [
    [22, 18],
    [62, 18],
    [102, 18],
    [42, 52],
    [82, 52],
    [22, 86],
    [62, 86],
    [102, 86],
  ],
  9: [
    [22, 16],
    [62, 16],
    [102, 16],
    [22, 52],
    [62, 52],
    [102, 52],
    [22, 88],
    [62, 88],
    [102, 88],
  ],
  10: [
    [14, 20],
    [46, 20],
    [78, 20],
    [110, 20],
    [30, 52],
    [94, 52],
    [14, 84],
    [46, 84],
    [78, 84],
    [110, 84],
  ],
  12: [
    [14, 16],
    [46, 16],
    [78, 16],
    [110, 16],
    [14, 52],
    [46, 52],
    [78, 52],
    [110, 52],
    [14, 88],
    [46, 88],
    [78, 88],
    [110, 88],
  ],
}

/**
 * As cartas de resposta do canvas: pontinhos verdes e o número no canto. A carta errada que o
 * servidor marcou (`carta-n`) fica vermelha e treme; a certa, verde.
 */
export function CartasDoCanvas({
  options,
  value,
  disabled,
  marks,
  passou,
  onPick,
}: Readonly<{
  options: readonly number[]
  value: number | null
  disabled: boolean
  marks: ReadonlySet<string>
  passou: boolean
  onPick: (value: number) => void
}>) {
  return (
    <fieldset className="flex flex-wrap justify-center gap-[18px]" disabled={disabled}>
      <legend className="sr-only">Escolha uma carta</legend>
      {options.map((option) => {
        const on = value === option
        const ruim = on && marks.has(`carta-${option}`)
        const ok = on && passou
        return (
          <button
            key={option}
            type="button"
            aria-label={`${option}`}
            aria-pressed={on}
            onClick={() => onPick(option)}
            className={cn(
              'fg-card relative size-[150px] shrink-0 rounded-[30px] transition active:translate-y-1',
              ruim && 'fg-wrong',
            )}
            style={{
              background: ok ? '#d5f2e1' : ruim ? '#fde8e6' : '#fff',
              boxShadow: ok
                ? `0 0 0 5px ${VERDE.main}, 0 8px 0 5px ${VERDE.deep}`
                : ruim
                  ? '0 0 0 5px #cf3f36, 0 8px 0 5px #9e2a22'
                  : on
                    ? `0 0 0 5px ${VERDE.linha}, 0 8px 0 5px ${VERDE.linha}`
                    : '0 0 0 3px #d6deea, 0 8px 0 3px #b9c6d9',
            }}
          >
            {(PONTOS[option] ?? []).map(([x, y]) => (
              <span
                key={`${x},${y}`}
                className="absolute size-[26px] rounded-full"
                style={{ left: x, top: y, background: VERDE.main }}
              />
            ))}
            <span
              className="sz-display absolute right-3 bottom-1.5 text-[26px] font-extrabold"
              style={{ color: VERDE.deep }}
            >
              {option}
            </span>
          </button>
        )
      })}
    </fieldset>
  )
}

/** Um índice que treme por meio segundo (o achado repetido, o pulinho fora da fita). */
export function useTreme<T>(): readonly [T | null, (value: T) => void] {
  const [valor, setValor] = useState<T | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  const tremer = (value: T) => {
    if (timer.current) clearTimeout(timer.current)
    setValor(value)
    timer.current = setTimeout(() => setValor(null), 900)
  }
  return [valor, tremer] as const
}

/** Um recado que vem um pouco depois (o Zappy conta o último e depois explica). */
export function useDepois() {
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(
    () => () => {
      for (const timer of timers.current) clearTimeout(timer)
    },
    [],
  )
  return (action: () => void, ms: number) => {
    timers.current.push(setTimeout(action, ms))
  }
}

/**
 * “Achei todos” (o mesmo desenho do kit), com a ação de quem chama: na rodada soma `done` e o
 * palco confere; no brinquedo do cartão o jogo responde sem conferir.
 */
export function BotaoAchei({
  texto = 'Achei todos',
  disabled,
  onClick,
}: Readonly<{ texto?: string; disabled?: boolean; onClick: () => void }>) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="sz-display ml-auto min-h-20 shrink-0 rounded-[28px] bg-white px-6 text-[1.75rem] text-[var(--fg-ilha-escura,#0a6e3c)] shadow-[0_0_0_3px_var(--fg-ilha-linha,#9fd8b8),0_8px_0_3px_var(--fg-ilha-linha,#9fd8b8)] transition active:translate-y-1 disabled:opacity-50"
    >
      {texto}
    </button>
  )
}

/** Uma medida do desenho fixo, que encolhe junto quando a área é mais estreita (ver `Encolhe`). */
export const u = (n: number) => `calc(${n} * var(--fg-u, 1px))`

/**
 * Uma medida que muda de lugar na área estreita (celular): `a` na larga, `b` na estreita. Só vale
 * dentro de um `Encolhe` com `estreito` (é ele que liga `--e` pela largura da área, em CSS).
 */
export const m = (a: number, b: number) =>
  a === b ? u(a) : `calc((${a} + ${b - a} * var(--e, 0)) * var(--fg-u, 1px))`

/**
 * Um desenho de medidas fixas (a régua, as figuras da formiga) que cabe na largura sem rolar: até
 * `largura` px fica do tamanho certo; numa área mais estreita tudo encolhe junto (cada medida usa
 * `u(n)`, que vira `n × min(1px, 100cqw / largura)`). Só CSS: a altura acompanha na mesma hora.
 * Com `estreito`, abaixo de 44rem o desenho troca de arrumação (medidas com `m(larga, estreita)`):
 * é CSS também, então o palco mede certo em qualquer largura.
 */
export function Encolhe({
  largura,
  altura,
  estreito,
  label,
  children,
}: Readonly<{
  largura: number
  altura: number
  estreito?: Readonly<{ largura: number; altura: number }>
  label?: string
  children: ReactNode
}>) {
  const w = estreito ? `(${largura} + ${estreito.largura - largura} * var(--e))` : `${largura}`
  return (
    <div className="@container w-full">
      <div
        role="group"
        aria-label={label}
        className={cn('relative mx-auto', estreito && '[--e:1] @min-[44rem]:[--e:0]')}
        style={
          {
            '--fg-u': `min(1px, calc(100cqw / ${w}))`,
            width: estreito ? m(largura, estreito.largura) : u(largura),
            height: estreito ? m(altura, estreito.altura) : u(altura),
          } as CSSProperties
        }
      >
        {children}
      </div>
    </div>
  )
}
