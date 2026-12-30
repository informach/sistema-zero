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

/**
 * Peças de desenho do acampamento 3 do Explorador (E09–E12, roxo), com as cores e medidas dos
 * protótipos do canvas. As cores do acampamento vêm das variáveis do host (`--fg-ilha*`); sem
 * elas, o roxo do protótipo.
 */
export const M3_COR = {
  ilha: 'var(--fg-ilha, #6d3bf5)',
  escura: 'var(--fg-ilha-escura, #4b22c9)',
  clara: 'var(--fg-ilha-clara, #e6e0f8)',
  linha: 'var(--fg-ilha-linha, #c0b2ee)',
  /** O tom mais fundo do texto (#3a1a9e no protótipo). */
  funda: 'color-mix(in srgb, var(--fg-ilha, #6d3bf5) 55%, black)',
  /** O lilás do prato e das casas (#d4caf3). */
  lilas: 'color-mix(in srgb, var(--fg-ilha-linha, #c0b2ee) 60%, white)',
  /** O fundo do brinquedo (#f3f0fc). */
  fundo: 'color-mix(in srgb, var(--fg-ilha-clara, #e6e0f8) 45%, white)',
  /** A borda das casas apagadas (#a996e6). */
  apagada: 'color-mix(in srgb, var(--fg-ilha-linha, #c0b2ee) 80%, var(--fg-ilha, #6d3bf5))',
  tinta: '#0f1a33',
  verde: '#0f9a55',
  verdeEscuro: '#0a6e3c',
  verdeClaro: '#d5f2e1',
  vermelho: '#cf3f36',
  vermelhoEscuro: '#9e2a22',
  vermelhoClaro: '#fde8e6',
  amarelo: '#ffc02e',
  amareloEscuro: '#b98100',
  creme: '#fff3c4',
  borda: '#d6deea',
  bordaFundo: '#b9c6d9',
  cinza: '#46536e',
} as const

export const M3_BALOO = "var(--font-baloo, 'Baloo 2'), var(--font-display, sans-serif)"
export const M3_NUNITO = 'var(--font-nunito, Nunito), var(--font-sans, sans-serif)'

/** O texto grande do canvas (Baloo 2, 800). */
export const M3_TEXTO: CSSProperties = { fontFamily: M3_BALOO, fontWeight: 800, lineHeight: 1.1 }

/** O botão branco com degrau dos canvas. */
export const M3_SOMBRA_BOTAO = `0 0 0 3px ${M3_COR.linha}, 0 7px 0 3px ${M3_COR.apagada}`
/** O anel vermelho do erro (o porquê aparece no material). */
export const M3_ANEL_ERRO = `0 0 0 5px ${M3_COR.vermelho}, 0 8px 0 5px ${M3_COR.vermelhoEscuro}`
/** O anel verde do certo. */
export const M3_ANEL_CERTO = `0 0 0 5px ${M3_COR.verde}, 0 8px 0 5px ${M3_COR.verdeEscuro}`

/** O número falado, até vinte (o Zappy conta em voz alta). */
const EXTENSO = [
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
  'treze',
  'catorze',
  'quinze',
  'dezesseis',
  'dezessete',
  'dezoito',
  'dezenove',
  'vinte',
]
export const m3Extenso = (n: number) => EXTENSO[n] ?? String(n)
export const m3Maiuscula = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** As animações que o kit comum não tem: piscar (o buraco, o palito que falta). */
export function M3Estilos() {
  return (
    <style>{`@keyframes fg-m3-pisca{0%,100%{opacity:.35}50%{opacity:1}}
.fg-m3-pisca{animation:fg-m3-pisca .8s ease-in-out infinite}
@keyframes fg-m3-chega{0%{transform:scale(0)}100%{transform:scale(1)}}
.fg-m3-chega{animation:fg-m3-chega .3s ease}
@media (prefers-reduced-motion: reduce){.fg-m3-pisca,.fg-m3-chega{animation:none}}`}</style>
  )
}

/**
 * Um desenho de medida fixa (a do canvas) que, numa largura menor (o celular), encolhe inteiro, na
 * proporção. O arraste de dentro sabe da escala (o dedo e a peça andam juntos).
 */
export function M3Quadro({
  largura,
  altura,
  children,
  className,
  style,
}: Readonly<{
  largura: number
  altura: number
  children: ReactNode
  className?: string
  style?: CSSProperties
}>) {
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
    <div
      ref={caixa}
      data-fg-quadro=""
      className={cn('relative max-w-full', className)}
      style={{
        width: largura,
        minWidth: 0,
        flexShrink: 1,
        aspectRatio: `${largura} / ${altura}`,
        ...style,
      }}
    >
      <div
        className="absolute top-0 left-0"
        style={{
          width: largura,
          height: altura,
          transform: escala < 1 ? `scale(${escala})` : undefined,
          transformOrigin: 'top left',
          ['--fg-quadro' as string]: escala,
        }}
      >
        <FaiscaEscala.Provider value={fora * escala}>{children}</FaiscaEscala.Provider>
      </div>
    </div>
  )
}

/** O fundo do brinquedo: o lilás claro do canvas, com os cantos redondos. */
export function M3Cena({
  children,
  className,
  sobreCenario = false,
}: Readonly<{ children: ReactNode; className?: string; sobreCenario?: boolean }>) {
  return (
    <div
      className={cn('@container/m3 relative isolate rounded-[28px] p-3', className)}
      style={{ background: sobreCenario ? 'transparent' : M3_COR.fundo }}
    >
      <M3Estilos />
      {children}
    </div>
  )
}

/** O número numa bolinha escura (a figura 1, 2, 3…). */
export function M3Selo({
  children,
  size = 44,
  cor,
  style,
}: Readonly<{ children: ReactNode; size?: number; cor?: string; style?: CSSProperties }>) {
  return (
    <span
      aria-hidden="true"
      style={{
        ...M3_TEXTO,
        width: size,
        height: size,
        borderRadius: '50%',
        background: cor ?? M3_COR.funda,
        color: '#fff',
        fontSize: size * 0.58,
        display: 'grid',
        placeItems: 'center',
        flex: 'none',
        ...style,
      }}
    >
      {children}
    </span>
  )
}

/** O botão branco grande do canvas (Girar, Apagar o caminho, Repartir de novo). */
export function M3Botao({
  label,
  onClick,
  disabled,
  children,
  className,
  style,
  tom = 'branco',
}: Readonly<{
  label: string
  onClick: () => void
  disabled?: boolean
  children: ReactNode
  className?: string
  style?: CSSProperties
  tom?: 'branco' | 'cheio'
}>) {
  const cheio = tom === 'cheio'
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex min-h-16 items-center justify-center gap-2.5 rounded-[24px] border-0 px-5 transition active:translate-y-1 disabled:opacity-50',
        className,
      )}
      style={{
        ...M3_TEXTO,
        fontSize: 26,
        color: cheio ? '#fff' : M3_COR.funda,
        background: cheio ? M3_COR.ilha : '#fff',
        boxShadow: cheio ? `0 8px 0 ${M3_COR.escura}` : M3_SOMBRA_BOTAO,
        cursor: disabled ? 'default' : 'pointer',
        ...style,
      }}
    >
      {children}
    </button>
  )
}

/** As cartas de algarismo do canvas (140 × 120): a certa fica verde, a errada vermelha. */
export function M3Cartas({
  options,
  value,
  certo,
  errado,
  disabled,
  label,
  onPick,
  tamanho = 1,
  retrato = tamanho,
}: Readonly<{
  options: readonly number[]
  value: number | null
  /** A escolhida acendeu verde (o brinquedo confirmou). */
  certo?: boolean
  /** A escolhida acendeu vermelha (a conferência ou o brinquedo disse que não). */
  errado?: boolean
  disabled: boolean
  label: string
  onPick: (value: number) => void
  tamanho?: number
  /** O tamanho no contêiner estreito (celular em pé): as cartas cabem numa fileira. */
  retrato?: number
}>) {
  return (
    <fieldset
      className="flex flex-wrap justify-center gap-[calc(18px*var(--t))] border-0 p-0 [--t:var(--t-largo)] @max-[599px]/m3:[--t:var(--t-retrato)]"
      style={{ '--t-largo': tamanho, '--t-retrato': retrato } as CSSProperties}
      disabled={disabled}
    >
      <legend className="sr-only">{label}</legend>
      {options.map((option) => {
        const on = value === option
        const ok = on && certo
        const ruim = on && errado
        return (
          <ControleDoJogo
            errado={ruim}
            certo={ok}
            key={option}
            type="button"
            aria-label={`${option}`}
            aria-pressed={on}
            onClick={() => onPick(option)}
            className={cn(
              'fg-card grid shrink-0 place-items-center rounded-[28px] border-0 transition active:translate-y-1',
              ruim && 'fg-wrong',
            )}
            style={{
              ...M3_TEXTO,
              width: 'calc(140px * var(--t))',
              height: 'calc(120px * var(--t))',
              fontSize: 'calc(60px * var(--t))',
              lineHeight: 1,
              color: M3_COR.funda,
              background: ok ? M3_COR.verdeClaro : ruim ? M3_COR.vermelhoClaro : '#fff',
              boxShadow: ok
                ? M3_ANEL_CERTO
                : ruim
                  ? M3_ANEL_ERRO
                  : on
                    ? `0 0 0 5px ${M3_COR.ilha}, 0 8px 0 5px ${M3_COR.escura}`
                    : `0 0 0 3px ${M3_COR.borda}, 0 8px 0 3px ${M3_COR.bordaFundo}`,
              cursor: disabled ? 'default' : 'pointer',
            }}
          >
            {option}
          </ControleDoJogo>
        )
      })}
    </fieldset>
  )
}

/** A tabela “Figura | Cubos” do E12 (a última linha, a que falta, fica amarela). */
export function M3Tabela({
  coluna,
  linhas,
  destaque,
}: Readonly<{
  coluna: string
  linhas: readonly (readonly [string, string])[]
  /** A linha da figura que a criança monta. */
  destaque: number
}>) {
  return (
    <>
      <M3TabelaDeitada coluna={coluna} linhas={linhas} destaque={destaque} />
      <table
        aria-label={`Tabela: figura e ${coluna.toLowerCase()}`}
        className="overflow-hidden rounded-[22px] bg-white @max-[599px]/m3:hidden"
        style={{
          width: 260,
          boxShadow: `0 0 0 3px ${M3_COR.linha}`,
          flex: 'none',
          borderCollapse: 'collapse',
          ...M3_TEXTO,
        }}
      >
        <thead>
          <tr style={{ height: 52, background: M3_COR.ilha, color: '#fff', fontSize: 22 }}>
            <th style={{ width: 120, fontWeight: 800 }}>Figura</th>
            <th style={{ width: 140, fontWeight: 800 }}>{coluna}</th>
          </tr>
        </thead>
        <tbody>
          {linhas.map(([a, b], i) => (
            <tr
              key={a}
              style={{
                height: 56,
                fontSize: 32,
                borderTop: `2px solid ${M3_COR.clara}`,
                background: i === destaque ? M3_COR.creme : '#fff',
              }}
            >
              <td style={{ textAlign: 'center', color: M3_COR.funda }}>{a}</td>
              <td
                style={{ textAlign: 'center', color: i === destaque ? M3_COR.ilha : M3_COR.tinta }}
              >
                {b}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

/** A mesma tabela deitada (duas linhas), para o celular em pé. */
function M3TabelaDeitada({
  coluna,
  linhas,
  destaque,
}: Readonly<{
  coluna: string
  linhas: readonly (readonly [string, string])[]
  destaque: number
}>) {
  const cabeca: CSSProperties = {
    background: M3_COR.ilha,
    color: '#fff',
    fontSize: 15,
    fontWeight: 800,
    padding: '0 8px',
    textAlign: 'left',
  }
  const celula = (i: number): CSSProperties => ({
    textAlign: 'center',
    borderLeft: `2px solid ${M3_COR.clara}`,
    background: i === destaque ? M3_COR.creme : '#fff',
  })
  return (
    <table
      aria-label={`Tabela: figura e ${coluna.toLowerCase()}`}
      className="hidden overflow-hidden rounded-[18px] bg-white @max-[599px]/m3:table"
      style={{
        boxShadow: `0 0 0 3px ${M3_COR.linha}`,
        flex: 'none',
        borderCollapse: 'collapse',
        ...M3_TEXTO,
      }}
    >
      <tbody>
        <tr style={{ height: 36, fontSize: 22 }}>
          <th style={cabeca}>Figura</th>
          {linhas.map(([a], i) => (
            <td key={a} style={{ ...celula(i), width: 44, color: M3_COR.funda }}>
              {a}
            </td>
          ))}
        </tr>
        <tr style={{ height: 40, fontSize: 24, borderTop: `2px solid ${M3_COR.clara}` }}>
          <th style={cabeca}>{coluna}</th>
          {linhas.map(([a, b], i) => (
            <td
              key={a}
              style={{ ...celula(i), color: i === destaque ? M3_COR.ilha : M3_COR.tinta }}
            >
              {b}
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  )
}

/**
 * A moldura das figuras paradas dos cartões (o `cartao_fig` do canvas, 1104 × 262). A pergunta fica
 * só no balão do Zappy: o desenho começa em `topo`, sem a faixa em que ela ficava.
 */
export function M3FiguraCartao({
  label,
  topo,
  children,
}: Readonly<{ label: string; topo: number; children: ReactNode }>) {
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 ${topo} 1104 ${262 - topo}`}
      className="block h-auto w-full"
      style={{ maxWidth: 1104, margin: '0 auto' }}
    >
      <rect
        x="0"
        y={topo}
        width="1104"
        height={262 - topo}
        rx="22"
        style={{ fill: M3_COR.fundo }}
      />
      {children}
    </svg>
  )
}
