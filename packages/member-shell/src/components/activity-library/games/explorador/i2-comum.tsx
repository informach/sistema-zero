'use client'

import {
  type CSSProperties,
  type ReactNode,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { cn } from '../../../../lib/cn'
import { ControleDoJogo, FaiscaEscala } from '../faisca-game-kit'
import { LARGURA_RETRATO } from './m1-pecas'
import { ANEL_BRANCO, ANEL_OK, ANEL_RUIM, BALOO, NUNITO, TINTA, VERDE } from './m2-comum'

/**
 * Peças comuns dos jogos I05–I08 do Explorador Intermediário (acampamento 2, verde), com as medidas
 * dos protótipos do canvas: cada rodada desenha num quadro de medida fixa (o largo, 1152 de largura,
 * ou o em pé do celular, 340), com as posições do protótipo, e o quadro encolhe inteiro na largura
 * que tiver. As cores vêm de `m2-comum` (as variáveis do acampamento; sem elas, o verde do canvas).
 */
export { BALOO, NUNITO, TINTA, VERDE }

/** As cores do protótipo que não mudam com o acampamento. */
export const COR = {
  fundo: '#f2f8f4',
  amarelo: '#ffc02e',
  amareloEscuro: '#b98100',
  amareloClaro: '#fff3c4',
  vermelho: '#cf3f36',
  vermelhoClaro: '#fde8e6',
  verde: '#0f9a55',
  verdeEscuro: '#0a6e3c',
  verdeClaro: '#d5f2e1',
  cinza: '#46536e',
  borda: '#d6deea',
  bordaFundo: '#b9c6d9',
  linha: '#c7d3e6',
} as const

/**
 * O ritmo das animações (o robô anda, a seta gira). Mutável só para os testes de DOM andarem rápido.
 */
export const I2_PACE = { passo: 420 }

/** Largura do quadro largo (computador) e do quadro em pé (celular). */
export const LARGO = 1152
export const EM_PE = 340

/** Posição absoluta curta. */
export function em(left: number, top: number, width?: number, height?: number): CSSProperties {
  return {
    position: 'absolute',
    left,
    top,
    ...(width === undefined ? {} : { width }),
    ...(height === undefined ? {} : { height }),
  }
}

/**
 * O quadro de desenho de medida fixa (as do protótipo). Numa largura menor encolhe inteiro, na
 * proporção; o arraste de dentro acompanha o dedo (a escala do quadro entra na do palco).
 */
export function Tela({
  largura,
  altura,
  children,
}: Readonly<{ largura: number; altura: number; children: ReactNode }>) {
  const caixa = useRef<HTMLDivElement>(null)
  const [escala, setEscala] = useState(1)
  const palco = useContext(FaiscaEscala)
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
    <div
      ref={caixa}
      data-fg-quadro=""
      className="relative mx-auto max-w-full"
      // Recortado: antes de a escala valer (o 1º quadro), o desenho largo não alarga a página.
      style={{ width: largura, aspectRatio: `${largura} / ${altura}`, overflow: 'hidden' }}
    >
      <div
        className="absolute top-0 left-0 select-none"
        style={{
          width: largura,
          height: altura,
          borderRadius: 24,
          background: COR.fundo,
          transform: escala < 1 ? `scale(${escala})` : undefined,
          transformOrigin: 'top left',
          ['--fg-quadro' as string]: escala,
        }}
      >
        <FaiscaEscala.Provider value={palco * escala}>{children}</FaiscaEscala.Provider>
      </div>
    </div>
  )
}

/** Texto curto do quadro (Baloo, verde-escuro). */
export function Texto({
  children,
  style,
  tamanho = 26,
  nunito = false,
  cor,
}: Readonly<{
  children: ReactNode
  style?: CSSProperties
  tamanho?: number
  nunito?: boolean
  cor?: string
}>) {
  return (
    <span
      aria-hidden="true"
      style={{
        position: 'absolute',
        fontFamily: nunito ? NUNITO : BALOO,
        fontWeight: nunito ? 900 : 800,
        fontSize: tamanho,
        lineHeight: 1.15,
        color: cor ?? VERDE.texto,
        ...style,
      }}
    >
      {children}
    </span>
  )
}

const TONS = {
  verde: { background: VERDE.main, color: '#fff', boxShadow: `0 7px 0 ${VERDE.deep}` },
  amarelo: { background: COR.amarelo, color: TINTA, boxShadow: `0 7px 0 ${COR.amareloEscuro}` },
  branco: {
    background: '#fff',
    color: VERDE.texto,
    boxShadow: `0 0 0 3px ${VERDE.linha}, 0 7px 0 3px ${VERDE.linha}`,
  },
} satisfies Record<string, CSSProperties>

/** Botão do quadro (Andar, Guardar, Trocar…), na posição dada. */
export function BotaoI2({
  label,
  onClick,
  disabled,
  tom = 'verde',
  style,
  tamanho = 28,
  className,
  children,
}: Readonly<{
  label: string
  onClick: () => void
  disabled?: boolean
  tom?: keyof typeof TONS
  style: CSSProperties
  tamanho?: number
  className?: string
  children?: ReactNode
}>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex items-center justify-center gap-2.5 rounded-[24px] px-2 text-center transition active:translate-y-1 disabled:opacity-50',
        className,
      )}
      style={{
        fontFamily: BALOO,
        fontWeight: 800,
        fontSize: tamanho,
        lineHeight: 1.1,
        ...TONS[tom],
        ...style,
      }}
    >
      {children ?? label}
    </button>
  )
}

/**
 * As cartas de número do protótipo (só o algarismo, grande). A escolhida que o servidor marcou
 * (`carta-n`) fica vermelha e treme; `certa` (o brinquedo sabe sozinho) fica verde.
 */
export function Cartas({
  options,
  value,
  disabled,
  marks,
  onPick,
  x,
  y,
  w,
  h,
  fs,
  gap,
  colunas,
  certa,
}: Readonly<{
  options: readonly number[]
  value: number | null
  disabled: boolean
  marks: ReadonlySet<string>
  onPick: (value: number) => void
  x: number
  y: number
  w: number
  h: number
  fs: number
  gap: number
  colunas?: number
  certa?: number | null
}>) {
  const cols = colunas ?? options.length
  return (
    <fieldset
      disabled={disabled}
      className="m-0 min-w-0 border-0 p-0"
      style={{
        ...em(x, y),
        display: 'grid',
        gridTemplateColumns: `repeat(${cols}, ${w}px)`,
        gap,
      }}
    >
      <legend className="sr-only">Escolha uma carta</legend>
      {options.map((option) => {
        const on = value === option
        const ruim = on && marks.has(`carta-${option}`)
        const ok = on && certa === option
        return (
          <ControleDoJogo
            errado={ruim}
            certo={ok}
            key={option}
            type="button"
            aria-label={String(option)}
            aria-pressed={on}
            onClick={() => onPick(option)}
            className={cn(
              'fg-card grid place-items-center transition active:translate-y-1',
              ruim && 'fg-wrong',
            )}
            style={{
              width: w,
              height: h,
              borderRadius: Math.min(26, h * 0.26),
              fontFamily: BALOO,
              fontWeight: 800,
              fontSize: fs,
              lineHeight: 1,
              color: VERDE.texto,
              background: ok
                ? COR.verdeClaro
                : ruim
                  ? COR.vermelhoClaro
                  : on
                    ? COR.amareloClaro
                    : '#fff',
              boxShadow: ok
                ? ANEL_OK
                : ruim
                  ? ANEL_RUIM
                  : on
                    ? `0 0 0 4px ${COR.amarelo}, 0 6px 0 4px ${COR.amareloEscuro}`
                    : ANEL_BRANCO,
            }}
          >
            {option}
          </ControleDoJogo>
        )
      })}
    </fieldset>
  )
}

/** O anel amarelo de “escolhido” (a carta, a planta, a casa que espera). */
export const ANEL_ESCOLHIDO = `0 0 0 5px ${COR.amarelo}, 0 7px 0 5px ${COR.amareloEscuro}`
export { ANEL_BRANCO, ANEL_OK, ANEL_RUIM }

/**
 * O desenho em pé (celular) ou o largo: como o `useRetrato` do Básico (mede a caixa do palco), mas
 * já começa pelo palpite da janela. Começar pelo largo e trocar depois deixava um quadro alto por um
 * instante, a página rolava e o palco guardava essa folga como se fosse da página (o jogo encolhia).
 */
export function useRetratoI2() {
  const ref = useRef<HTMLDivElement>(null)
  const [retrato, setRetrato] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < LARGURA_RETRATO + 48,
  )
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const caixa = () =>
      (el.closest('[data-fg-escala]')?.parentElement as HTMLElement | null) ?? el.parentElement
    const medir = () => {
      const largura = caixa()?.clientWidth ?? 0
      if (largura > 0) setRetrato(largura < LARGURA_RETRATO)
    }
    medir()
    window.addEventListener('resize', medir)
    if (typeof ResizeObserver === 'undefined')
      return () => window.removeEventListener('resize', medir)
    const observador = new ResizeObserver(medir)
    observador.observe(el)
    const box = caixa()
    if (box) observador.observe(box)
    return () => {
      window.removeEventListener('resize', medir)
      observador.disconnect()
    }
  }, [])
  return [ref, retrato] as const
}
