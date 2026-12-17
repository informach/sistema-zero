'use client'

import {
  type CSSProperties,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { cn } from '../../../../lib/cn'
import { FaiscaAlgarismos, FaiscaEscala } from '../faisca-game-kit'

/**
 * Peças comuns das experiências das aulas A05–A08 (grupo 2, tema verde), com o visual dos
 * protótipos `A05-Gira` … `A08-Fitas`: a prancha de medida fixa (1152 de largura, a do protótipo)
 * que encolhe inteira numa tela menor, o arraste que sabe da escala, as cartas de bolinhas e as
 * animações que o kit comum não tem.
 */

/** O tema G do protótipo (aulas 5 a 8). */
export const A2_COR = {
  main: '#0f9a55',
  degrau: '#0a6e3c',
  clara: '#bfe8d0',
  borda: '#9fd8b8',
  fundo: '#d5f2e1',
  prancha: '#f2fbf5',
  tinta: '#0f1a33',
  vermelho: '#cf3f36',
  vermelhoClaro: '#fde8e6',
  ouro: '#ffc02e',
} as const
export const A2_BALOO = "var(--font-baloo, 'Baloo 2'), var(--font-display, sans-serif)"
export const A2_ANEL_BRANCO = '0 0 0 3px #d6deea, 0 8px 0 3px #b9c6d9'
export const A2_ANEL_OK = '0 0 0 5px #0f9a55, 0 8px 0 5px #0a6e3c'
export const A2_ANEL_RUIM = '0 0 0 5px #cf3f36, 0 8px 0 5px #9e2a22'

/** O ritmo das animações (os pulos, o giro, a contagem). Mutável só para os testes de DOM. */
export const A2_PACE = { passo: 620, giro: 1000, conta: 650, volta: 3400, aviso: 700 }

const PALAVRAS = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove']
export const a2Palavra = (n: number) => PALAVRAS[n] ?? String(n)
export const a2Maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)
const ORDINAIS = [
  'primeira',
  'segunda',
  'terceira',
  'quarta',
  'quinta',
  'sexta',
  'sétima',
  'oitava',
  'nona',
]
export const a2Ordinal = (i: number) => ORDINAIS[i] ?? `${i + 1}ª`

/** As animações que o kit comum não tem (piscar, aparecer, brilhar, voltar). */
export function A2Estilos() {
  return (
    <style>{`@keyframes fg-a2-acende{0%,100%{opacity:1}50%{opacity:.35}}
.fg-a2-acende{animation:fg-a2-acende 1s ease-in-out infinite}
@keyframes fg-a2-aparece{0%{transform:scale(0)}80%{transform:scale(1.15)}100%{transform:scale(1)}}
.fg-a2-aparece{animation:fg-a2-aparece .3s ease both}
@keyframes fg-a2-brilha{0%,100%{box-shadow:0 0 0 0 rgba(255,192,46,0)}50%{box-shadow:0 0 0 10px rgba(255,192,46,.55)}}
.fg-a2-brilha{animation:fg-a2-brilha 1.4s ease-in-out infinite}
@keyframes fg-a2-volta{0%{transform:translateX(0);opacity:1}100%{transform:translateX(160px);opacity:0}}
.fg-a2-volta{animation:fg-a2-volta .7s ease-in 1s both}
@media (prefers-reduced-motion: reduce){.fg-a2-acende,.fg-a2-aparece,.fg-a2-brilha,.fg-a2-volta{animation:none}}`}</style>
  )
}

/**
 * A prancha do protótipo: um desenho de medida fixa (`largura` × `altura`) que, numa largura menor
 * (o celular, o painel estreito), encolhe inteiro, na proporção. O arraste de dentro sabe da escala
 * (`FaiscaEscala`): o dedo e a peça andam juntos.
 */
export function A2Prancha({
  largura = 1152,
  altura,
  children,
  label,
}: Readonly<{ largura?: number; altura: number; children: ReactNode; label: string }>) {
  const caixa = useRef<HTMLDivElement>(null)
  const [escala, setEscala] = useState(1)
  const fora = useContext(FaiscaEscala)
  useLayoutEffect(() => {
    const el = caixa.current
    if (!el) return
    const medir = () => {
      const agora = el.clientWidth ? Math.min(1, el.clientWidth / largura) : 1
      setEscala((antes) => (Math.abs(antes - agora) < 0.002 ? antes : agora))
    }
    medir()
    if (typeof ResizeObserver === 'undefined') return
    const observador = new ResizeObserver(medir)
    observador.observe(el)
    return () => observador.disconnect()
  }, [largura])
  return (
    <section
      ref={caixa}
      aria-label={label}
      className="relative mx-auto max-w-full overflow-hidden rounded-[32px]"
      style={{
        width: largura,
        minWidth: 0,
        aspectRatio: `${largura} / ${altura}`,
        background: A2_COR.prancha,
        boxShadow: `inset 0 0 0 3px ${A2_COR.borda}`,
      }}
    >
      <A2Estilos />
      <div
        className="absolute top-0 left-0"
        style={{
          width: largura,
          height: altura,
          transform: escala < 1 ? `scale(${escala})` : undefined,
          transformOrigin: 'top left',
        }}
      >
        <FaiscaEscala.Provider value={fora * escala}>{children}</FaiscaEscala.Provider>
      </div>
    </section>
  )
}

/**
 * Arrastar na prancha, em pixels do protótipo: a peça acompanha o dedo (`arrasto.dx/dy`) e, ao
 * soltar, `onSolta` recebe o deslocamento. Tocar sem arrastar é outro gesto (o `onClick` do botão);
 * o clique que o navegador manda depois de um arraste não conta (`toque`).
 */
export function useA2Arrasto(onSolta: (item: string, dx: number, dy: number) => void) {
  const escala = useContext(FaiscaEscala)
  const [arrasto, setArrasto] = useState<{ item: string; dx: number; dy: number } | null>(null)
  const origem = useRef<{ item: string; x: number; y: number; moved: boolean } | null>(null)
  const suprime = useRef(false)
  const solta = useRef(onSolta)
  solta.current = onSolta
  function bind(item: string, disabled: boolean) {
    return {
      onPointerDown(event: ReactPointerEvent<HTMLElement>) {
        if (disabled || event.button !== 0) return
        origem.current = { item, x: event.clientX, y: event.clientY, moved: false }
        event.currentTarget.setPointerCapture?.(event.pointerId)
      },
      onPointerMove(event: ReactPointerEvent<HTMLElement>) {
        const o = origem.current
        if (!o) return
        const dx = (event.clientX - o.x) / (escala || 1)
        const dy = (event.clientY - o.y) / (escala || 1)
        if (!o.moved && Math.hypot(dx, dy) < 8) return
        o.moved = true
        setArrasto({ item, dx, dy })
      },
      onPointerUp(event: ReactPointerEvent<HTMLElement>) {
        const o = origem.current
        origem.current = null
        setArrasto(null)
        if (!o?.moved) return
        suprime.current = true
        setTimeout(() => {
          suprime.current = false
        }, 0)
        solta.current(
          item,
          (event.clientX - o.x) / (escala || 1),
          (event.clientY - o.y) / (escala || 1),
        )
      },
      onPointerCancel() {
        origem.current = null
        setArrasto(null)
      },
    }
  }
  const toque = (action: () => void) => () => {
    if (!suprime.current) action()
  }
  return { bind, toque, arrasto }
}

/** Recados e passos que vêm depois (o pulo, o giro, a contagem), desfeitos ao sair. */
export function useA2Depois() {
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(
    () => () => {
      for (const timer of timers.current) clearTimeout(timer)
    },
    [],
  )
  const depois = (action: () => void, ms: number) => {
    timers.current.push(setTimeout(action, ms))
  }
  const cancelar = () => {
    for (const timer of timers.current) clearTimeout(timer)
    timers.current = []
  }
  return { depois, cancelar }
}

/** As bolinhas como num dado (as do protótipo, na carta de 150 × 150). */
const DADO: Readonly<Record<number, readonly (readonly [number, number])[]>> = {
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
}

/**
 * O número em bolinhas (como num dado), com o algarismo pequeno no canto. `tamanho` é o lado da
 * caixa; dentro do Explorador (`FaiscaAlgarismos`) fica só o algarismo.
 */
export function A2Bolinhas({
  n,
  tamanho,
  cor = A2_COR.main,
  texto = A2_COR.degrau,
}: Readonly<{ n: number; tamanho: number; cor?: string; texto?: string }>) {
  const algarismos = useContext(FaiscaAlgarismos)
  if (algarismos)
    return (
      <span
        aria-hidden="true"
        className="absolute inset-0 grid place-items-center font-extrabold"
        style={{ fontFamily: A2_BALOO, color: texto, fontSize: tamanho * 0.5 }}
      >
        {n}
      </span>
    )
  const k = tamanho / 150
  const bola = Math.max(10, Math.round(26 * k))
  return (
    <>
      {(DADO[n] ?? []).map(([x, y]) => (
        <span
          key={`${x}-${y}`}
          aria-hidden="true"
          className="absolute rounded-full"
          style={{
            left: Math.round(x * k),
            top: Math.round(y * k),
            width: bola,
            height: bola,
            background: cor,
          }}
        />
      ))}
      <span
        aria-hidden="true"
        className="absolute font-extrabold leading-none"
        style={{
          right: Math.max(4, 12 * k),
          bottom: Math.max(2, 6 * k),
          fontFamily: A2_BALOO,
          fontSize: Math.max(14, Math.round(26 * k)),
          color: texto,
        }}
      >
        {n}
      </span>
    </>
  )
}

/**
 * As cartas de número do protótipo (150 × 150, bolinhas e o algarismo no canto). A escolhida que o
 * servidor marcou (`carta-n`) fica vermelha e treme; a certa, depois de passar, verde.
 */
export function A2Cartas({
  options,
  value,
  passou,
  marks,
  disabled,
  onPick,
  className,
  style,
}: Readonly<{
  options: readonly number[]
  value: number | null
  passou: boolean
  marks: ReadonlySet<string>
  disabled: boolean
  onPick: (n: number) => void
  className?: string
  style?: CSSProperties
}>) {
  return (
    <fieldset
      className={cn('absolute flex gap-[18px] border-0 p-0', className)}
      style={style}
      disabled={disabled}
    >
      <legend className="sr-only">Escolha uma carta</legend>
      {options.map((n) => {
        const on = value === n
        const ruim = on && marks.has(`carta-${n}`)
        const ok = on && passou
        return (
          <button
            key={n}
            type="button"
            aria-label={`${n}`}
            aria-pressed={on}
            onClick={() => onPick(n)}
            className={cn(
              'relative shrink-0 rounded-[30px] p-0 transition active:translate-y-1',
              ruim && 'fg-wrong',
            )}
            style={{
              width: 150,
              height: 150,
              background: ok ? A2_COR.fundo : ruim ? A2_COR.vermelhoClaro : '#fff',
              boxShadow: ok ? A2_ANEL_OK : ruim ? A2_ANEL_RUIM : A2_ANEL_BRANCO,
            }}
          >
            <A2Bolinhas n={n} tamanho={150} />
          </button>
        )
      })}
    </fieldset>
  )
}

/** A marca de certo (o selo verde da figura achada). */
export function A2Certo({ size = 46, style }: Readonly<{ size?: number; style?: CSSProperties }>) {
  return (
    <span
      aria-hidden="true"
      className="fg-a2-aparece absolute grid place-items-center rounded-full"
      style={{ width: size, height: size, background: A2_COR.main, ...style }}
    >
      <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M5 12.5l4.5 4.5L19 7.5"
          stroke="#fff"
          strokeWidth="3.6"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  )
}

/** A seta de girar (o ícone do botão Girar e da peça escolhida). */
export function A2IconeGirar({ size, cor }: Readonly<{ size: number; cor: string }>) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M20 12a8 8 0 1 1-2.6-5.9"
        stroke={cor}
        strokeWidth="2.8"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M20 3.5v5h-5"
        stroke={cor}
        strokeWidth="2.8"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
