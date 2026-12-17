'use client'

import {
  type CSSProperties,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import { cn } from '../../../../lib/cn'
import { FaiscaEscala } from '../faisca-game-kit'
import { BALOO, COR, NUNITO, Quadro } from './m1-pecas'

/**
 * Peças comuns das experiências das aulas 5–9 do Explorador (grupo 2), com as medidas e as cores
 * dos protótipos `E05-Regua` … `E09-Balanca`: a área do brinquedo tem 1152 × 552 (a `board` do
 * protótipo) e encolhe inteira no celular. As cores do tema vêm das variáveis do host
 * (`--fg-ilha*`); sem elas, o verde (aulas 5–8) ou o roxo (aula 9) do protótipo.
 *
 * Os protótipos desenham em coordenadas da tela (1200 × 800, a área em left 24, top 112): aqui
 * tudo é na área, `x − 24` e `y − 112`.
 */

export const X2_LARGURA = 1152
export const X2_ALTURA = 552

export type X2Tema = Readonly<{
  main: string
  step: string
  light: string
  edge: string
  deep: string
  bg: string
  board: string
}>

/** O tema B do protótipo (aulas 5 a 8). */
export const X2_VERDE: X2Tema = {
  main: 'var(--fg-ilha, #0b7a54)',
  step: 'var(--fg-ilha-escura, #075c3f)',
  light: 'var(--fg-ilha-clara, #bfe3cf)',
  edge: 'var(--fg-ilha-linha, #9cd1b5)',
  deep: '#06472f',
  bg: '#d9efe4',
  board: '#f2faf6',
}
/** O tema C do protótipo (aulas 9 a 12). */
export const X2_ROXO: X2Tema = {
  main: 'var(--fg-ilha, #6d3bf5)',
  step: 'var(--fg-ilha-escura, #4b22c9)',
  light: 'var(--fg-ilha-clara, #d4caf3)',
  edge: 'var(--fg-ilha-linha, #c0b2ee)',
  deep: '#3a1a9e',
  bg: '#e6e0f8',
  board: '#f7f4ff',
}

export const X2_COR = {
  ...COR,
  certo: '#0f9a55',
  certoEscuro: '#0a6e3c',
  certoClaro: '#d5f2e1',
  ouroClaro: '#fff3c4',
  ouroBorda: '#e8a317',
} as const
export const X2_ANEL_BRANCO = '0 0 0 3px #d6deea, 0 8px 0 3px #b9c6d9'
export const X2_ANEL_CERTO = '0 0 0 5px #0f9a55, 0 8px 0 5px #0a6e3c'
export const X2_ANEL_ERRADO = '0 0 0 5px #cf3f36, 0 8px 0 5px #9e2a22'
export const X2_ANEL_ESCOLHIDO = '0 0 0 5px #ffc02e, 0 8px 0 5px #e8a317'
/** Animações (as do protótipo): tremer, piscar, aparecer, pular. */
export const X2_TREME = 'x2-treme .35s ease 2'
export const X2_PISCA = 'x2-pulsa .6s ease-in-out 3'
export const X2_APARECE = 'x2-aparece .3s ease both'

export const X2_ESTRELA = 'M12 2l3 6.5 7 .9-5.2 4.8 1.4 7L12 17.8 5.8 21.2l1.4-7L2 9.4l7-.9z'
/** As setas grandes (viewBox 0 0 24 24) e o “desfazer”. */
export const X2_SETAS = {
  dir: 'M4 12h14M12 5l7 7-7 7',
  esq: 'M20 12H6M12 5l-7 7 7 7',
  cima: 'M12 20V6M5 12l7-7 7 7',
  baixo: 'M12 4v14M5 12l7 7 7-7',
} as const
export const X2_DESFAZER = 'M9 5L4 10l5 5M4 10h10a5 5 0 0 1 0 10h-3'

/** As animações que o kit comum não tem. */
function X2Estilos() {
  return (
    <style>{`@keyframes x2-treme{0%,100%{transform:translateX(0)}25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
@keyframes x2-pulsa{0%,100%{transform:scale(1)}50%{transform:scale(1.2)}}
@keyframes x2-aparece{0%{transform:scale(0)}80%{transform:scale(1.15)}100%{transform:scale(1)}}
@keyframes x2-pula{0%{transform:translateY(10px);opacity:0}100%{transform:translateY(0);opacity:1}}
@keyframes x2-brilha{0%,100%{opacity:1}50%{opacity:.55}}
@media (prefers-reduced-motion: reduce){.x2-anima,.x2-anima *{animation:none !important}}`}</style>
  )
}

/** A área do brinquedo (1152 × 552), com o fundo e a borda do tema. */
export function X2Area({
  tema,
  label,
  children,
}: Readonly<{ tema: X2Tema; label: string; children: ReactNode }>) {
  return (
    <Quadro largura={X2_LARGURA} altura={X2_ALTURA} fundo={tema.board} borda={false}>
      <X2Estilos />
      <section aria-label={label} className="x2-anima absolute inset-0">
        {children}
      </section>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ borderRadius: 28, boxShadow: `inset 0 0 0 3px ${tema.edge}`, zIndex: 60 }}
      />
    </Quadro>
  )
}

/**
 * As cartas de número do protótipo (130 × 110, o algarismo grande). A escolhida fica amarela; a
 * que o servidor marcou (`carta-n`) fica vermelha e treme; a certa, depois de passar, verde.
 */
export function X2Cartas({
  opcoes,
  escolha,
  marks,
  certa,
  disabled,
  onPick,
  tema,
  style,
  coluna = false,
  largura = 130,
  altura = 110,
  fonte = 54,
}: Readonly<{
  opcoes: readonly number[]
  escolha: number | null
  marks: ReadonlySet<string>
  /** A escolhida passou: fica verde. */
  certa: boolean
  disabled: boolean
  onPick: (n: number) => void
  tema: X2Tema
  style?: CSSProperties
  coluna?: boolean
  largura?: number
  altura?: number
  fonte?: number
}>) {
  return (
    <fieldset
      disabled={disabled}
      className={cn('absolute m-0 flex min-w-0 border-0 p-0', coluna ? 'flex-col' : '')}
      style={{ gap: coluna ? 16 : 18, zIndex: 30, ...style }}
    >
      <legend className="sr-only">Escolha uma carta</legend>
      {opcoes.map((n) => {
        const on = escolha === n
        const ruim = on && marks.has(`carta-${n}`)
        const boa = on && certa
        return (
          <button
            key={n}
            type="button"
            aria-label={String(n)}
            aria-pressed={on}
            onClick={() => onPick(n)}
            className="shrink-0 border-0 p-0 active:translate-y-1"
            style={{
              ...BALOO,
              minWidth: largura,
              height: altura,
              padding: '0 16px',
              borderRadius: 28,
              fontSize: fonte,
              color: tema.deep,
              background: boa
                ? X2_COR.certoClaro
                : ruim
                  ? COR.vermelhoClaro
                  : on
                    ? X2_COR.ouroClaro
                    : '#fff',
              boxShadow: boa
                ? X2_ANEL_CERTO
                : ruim
                  ? X2_ANEL_ERRADO
                  : on
                    ? X2_ANEL_ESCOLHIDO
                    : X2_ANEL_BRANCO,
              animation: ruim ? X2_TREME : undefined,
            }}
          >
            {n}
          </button>
        )
      })}
    </fieldset>
  )
}

/** O rótulo curto ao lado das cartas (“a fita mede:”). */
export function X2Rotulo({
  children,
  style,
  tamanho = 30,
  cor,
}: Readonly<{ children: ReactNode; style?: CSSProperties; tamanho?: number; cor: string }>) {
  return (
    <span
      aria-hidden="true"
      style={{ ...BALOO, position: 'absolute', fontSize: tamanho, color: cor, ...style }}
    >
      {children}
    </span>
  )
}

/** O rótulo pequeno (Nunito 900) do protótipo. */
export const X2_NUNITO: CSSProperties = { ...NUNITO, color: '#46536e' }

/**
 * Arrastar na área, em pixels do protótipo: a peça acompanha o dedo (`arrasto.dx/dy`) e, ao
 * soltar, `onSolta` recebe o deslocamento. Tocar sem arrastar é outro gesto (o `onClick` do
 * botão); o clique que o navegador manda depois de um arraste não conta (`toque`).
 */
export function useX2Arrasto(onSolta: (item: string, dx: number, dy: number) => void) {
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

/** O que treme por um instante quando o componente recusa um toque (a peça, a casa, a Debinha). */
export function useX2Treme() {
  const [treme, setTreme] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  const tremer = (item: string) => {
    if (timer.current) clearTimeout(timer.current)
    setTreme(item)
    timer.current = setTimeout(() => setTreme(null), 750)
  }
  return [treme, tremer] as const
}

/** O selo verde de certo. */
export function X2Certo({ size = 48, style }: Readonly<{ size?: number; style?: CSSProperties }>) {
  return (
    <span
      aria-hidden="true"
      className="absolute grid place-items-center rounded-full"
      style={{
        width: size,
        height: size,
        background: X2_COR.certo,
        animation: X2_APARECE,
        ...style,
      }}
    >
      <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M5 12.5l4.5 4.5L19 7.5"
          stroke="#fff"
          strokeWidth="3.4"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  )
}
