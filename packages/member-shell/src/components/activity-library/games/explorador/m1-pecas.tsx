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
import { FaiscaEscala } from '../faisca-game-kit'

/**
 * Peças de desenho do acampamento 1 do Explorador (E01–E04), com as medidas e as cores dos
 * protótipos do canvas (tema A, azul). A cor do acampamento vem das variáveis do host
 * (`--fg-ilha*`); sem elas, o azul do protótipo.
 */

export const COR = {
  ilha: 'var(--fg-ilha, #1b5cf3)',
  ilhaEscura: 'var(--fg-ilha-escura, #1343b8)',
  ilhaLinha: 'var(--fg-ilha-linha, #a9c0f0)',
  ilhaClara: 'var(--fg-ilha-clara, #c4d5fb)',
  azul: '#1b5cf3',
  azulEscuro: '#1343b8',
  azulClaro: '#c4d5fb',
  azulLinha: '#a9c0f0',
  fundo: '#f4f7ff',
  fundo2: '#dde7fb',
  fundo3: '#eef3ff',
  noite: '#0a2a7a',
  tinta: '#0f1a33',
  cinzaTexto: '#46536e',
  verde: '#0f9a55',
  verdeEscuro: '#0a6e3c',
  verdeClaro: '#d5f2e1',
  vermelho: '#cf3f36',
  vermelhoEscuro: '#9e2a22',
  vermelhoClaro: '#fde8e6',
  amarelo: '#ffc02e',
  amareloEscuro: '#b98100',
  amareloClaro: '#fff3c4',
  rosa: '#f368a6',
  laranja: '#ff8a3d',
  madeira: '#e8d3b0',
  madeiraBorda: '#c9a978',
  madeiraTexto: '#7a5a2b',
  borda: '#d6deea',
  bordaFundo: '#b9c6d9',
} as const

export const FONTE_BALOO = "var(--font-baloo, 'Baloo 2'), var(--font-display, sans-serif)"
export const FONTE_NUNITO = 'var(--font-nunito, Nunito), var(--font-sans, sans-serif)'

/** A fonte dos números e dos títulos do canvas (Baloo 2). */
export const BALOO: CSSProperties = { fontFamily: FONTE_BALOO, fontWeight: 800, lineHeight: 1 }
/** O rótulo pequeno do canvas (Nunito 900). */
export const NUNITO: CSSProperties = { fontFamily: FONTE_NUNITO, fontWeight: 900, lineHeight: 1.1 }

/** O anel de “acendeu” (o que o Zappy aponta depois de conferir). */
export const ANEL_ACESO = '0 0 0 6px #f36a2b, 0 0 24px 6px rgba(243,106,43,.5)'
/** O anel do escolhido (amarelo, com degrau). */
export const ANEL_ESCOLHIDO = `0 0 0 5px ${COR.amarelo}, 0 6px 0 5px ${COR.amareloEscuro}`
/** O botão branco com degrau. */
export const SOMBRA_BOTAO = `0 0 0 3px ${COR.borda}, 0 8px 0 3px ${COR.bordaFundo}`
export const SOMBRA_CERTO = `0 0 0 5px ${COR.verde}, 0 8px 0 5px ${COR.verdeEscuro}`
export const SOMBRA_ERRADO = `0 0 0 5px ${COR.vermelho}, 0 8px 0 5px ${COR.vermelhoEscuro}`

/** Posição absoluta curta (`left`, `top`, `width`, `height`). */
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
 * Um quadro de desenho de medida fixa (as do canvas), que numa largura menor (o celular) encolhe
 * inteiro, na proporção. O arraste de dentro acompanha o dedo: a escala do quadro entra na do palco.
 */
export function Quadro({
  largura,
  altura,
  children,
  className,
  fundo = COR.fundo,
  borda = true,
}: Readonly<{
  largura: number
  altura: number
  children: ReactNode
  className?: string
  fundo?: string
  borda?: boolean
}>) {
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
      // `overflow-hidden`: antes da primeira medida o desenho ainda tem a largura cheia; sem cortar,
      // ele empurra a página e o palco trava a área do jogo pequena no celular.
      className={cn('relative max-w-full overflow-hidden', className)}
      style={{ width: largura, minWidth: 0, flexShrink: 1, aspectRatio: `${largura} / ${altura}` }}
    >
      <div
        className="absolute top-0 left-0 overflow-hidden"
        style={{
          width: largura,
          height: altura,
          borderRadius: 28,
          background: fundo,
          boxShadow: borda ? `inset 0 0 0 3px ${COR.azulLinha}` : undefined,
          transform: escala < 1 ? `scale(${escala})` : undefined,
          transformOrigin: 'top left',
        }}
      >
        <FaiscaEscala.Provider value={palco * escala}>{children}</FaiscaEscala.Provider>
      </div>
    </div>
  )
}

/** Abaixo desta largura de palco (px reais), o jogo usa o desenho em pé (retrato). */
export const LARGURA_RETRATO = 640

/**
 * A tela é estreita (celular em pé)? Mede a largura do palco (a caixa em volta da área que o
 * palco escala, que não muda com a montagem) ou, fora do palco, a do próprio contêiner. Sem
 * medida (DOM de teste), fica o desenho largo.
 */
export function useRetrato() {
  const ref = useRef<HTMLDivElement>(null)
  const [retrato, setRetrato] = useState(false)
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

/** Os quadros de uma cena lado a lado (no celular, um embaixo do outro). */
export function Cena({ children }: Readonly<{ children: ReactNode }>) {
  return <div className="flex flex-wrap items-start justify-center gap-3">{children}</div>
}

/** Texto curto da cena (o protótipo escreve frases de até ~10 palavras). */
export function Frase({
  children,
  style,
  tamanho = 30,
  cor = COR.noite,
}: Readonly<{ children: ReactNode; style?: CSSProperties; tamanho?: number; cor?: string }>) {
  return (
    <span
      style={{ ...BALOO, fontSize: tamanho, lineHeight: 1.15, color: cor, ...style }}
      aria-hidden="true"
    >
      {children}
    </span>
  )
}

/**
 * As cartas de número do Explorador (só o algarismo grande). A escolhida fica azul; a que o
 * servidor marcou (`carta-n`) fica vermelha e treme; a certa, depois de passar, verde.
 */
export function CartasDeAlgarismo({
  options,
  value,
  disabled,
  marks,
  onPick,
  label,
  largura = 100,
  altura = 100,
  fonte = 46,
}: Readonly<{
  options: readonly number[]
  value: number | null
  disabled: boolean
  marks: ReadonlySet<string>
  onPick: (value: number) => void
  label: string
  largura?: number
  altura?: number
  fonte?: number
}>) {
  return (
    <fieldset disabled={disabled} className="m-0 min-w-0 border-0 p-0">
      <legend className="sr-only">{label}</legend>
      <div className="flex gap-[14px]">
        {options.map((option) => {
          const chosen = value === option
          const wrong = chosen && marks.has(`carta-${option}`)
          return (
            <button
              key={option}
              type="button"
              aria-label={String(option)}
              aria-pressed={chosen}
              onClick={() => onPick(option)}
              className={cn('active:translate-y-1', wrong && 'fg-wrong')}
              style={{
                ...BALOO,
                width: largura,
                height: altura,
                borderRadius: 24,
                fontSize: fonte,
                color: COR.noite,
                background: wrong ? COR.vermelhoClaro : chosen ? COR.fundo3 : '#fff',
                boxShadow: wrong
                  ? SOMBRA_ERRADO
                  : chosen
                    ? `0 0 0 5px ${COR.ilha}, 0 7px 0 5px ${COR.ilhaEscura}`
                    : `0 0 0 3px ${COR.azulLinha}, 0 7px 0 3px ${COR.azulLinha}`,
              }}
            >
              {option}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

/** Os botões − e + do controle (80 × 80), com o número no meio. */
export function MaisMenos({
  nome,
  valor,
  disabled,
  onMenos,
  onMais,
  rotuloMenos,
  rotuloMais,
}: Readonly<{
  nome: string
  valor: number
  disabled: boolean
  onMenos: () => void
  onMais: () => void
  rotuloMenos: string
  rotuloMais: string
}>) {
  return (
    <div className="flex items-center justify-center gap-[18px]">
      <span style={{ ...BALOO, fontSize: 30, color: COR.noite }}>{nome}</span>
      <button
        type="button"
        aria-label={rotuloMenos}
        disabled={disabled}
        onClick={onMenos}
        className="grid place-items-center active:translate-y-1 disabled:opacity-60"
        style={{
          width: 80,
          height: 80,
          borderRadius: 24,
          background: '#fff',
          boxShadow: `0 0 0 3px ${COR.azulLinha}, 0 7px 0 3px ${COR.azulLinha}`,
        }}
      >
        <svg width="36" height="36" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12h14" stroke={COR.noite} strokeWidth="3.6" strokeLinecap="round" />
        </svg>
      </button>
      <span
        aria-live="polite"
        style={{
          ...BALOO,
          minWidth: 80,
          height: 80,
          borderRadius: 24,
          background: COR.amareloClaro,
          boxShadow: 'inset 0 0 0 3px #e8a317',
          display: 'grid',
          placeItems: 'center',
          fontSize: 46,
          color: COR.noite,
        }}
      >
        {valor}
      </span>
      <button
        type="button"
        aria-label={rotuloMais}
        disabled={disabled}
        onClick={onMais}
        className="grid place-items-center active:translate-y-1 disabled:opacity-60"
        style={{
          width: 80,
          height: 80,
          borderRadius: 24,
          background: COR.ilha,
          boxShadow: `0 7px 0 ${COR.ilhaEscura}`,
        }}
      >
        <svg width="36" height="36" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12h14M12 5v14" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  )
}

/** O botão branco da cena (Marcar blocos, Girar…). */
export function BotaoDaCena({
  label,
  children,
  onClick,
  disabled,
  style,
  azul = false,
}: Readonly<{
  label: string
  children: ReactNode
  onClick: () => void
  disabled?: boolean
  style?: CSSProperties
  azul?: boolean
}>) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex items-center justify-center gap-[10px] active:translate-y-1 disabled:opacity-60"
      style={{
        ...BALOO,
        borderRadius: 24,
        fontSize: 26,
        color: azul ? '#fff' : COR.noite,
        background: azul ? COR.ilha : '#fff',
        boxShadow: azul
          ? `0 7px 0 ${COR.ilhaEscura}`
          : `0 0 0 3px ${COR.azulLinha}, 0 6px 0 3px ${COR.azulLinha}`,
        ...style,
      }}
    >
      {children}
    </button>
  )
}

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
] as const
/** O número por extenso até dez (fala do Zappy); depois, o algarismo. */
export const extenso = (n: number) => PALAVRAS[n] ?? String(n)
export const maiuscula = (texto: string) => `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`
