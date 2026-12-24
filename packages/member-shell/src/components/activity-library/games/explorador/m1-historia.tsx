'use client'

import { historiaSum } from '@sistemazero/core/activity-games/explorador/m1'
import type { CSSProperties } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import { BALOO, COR, em, Frase, MaisMenos, NUNITO, Quadro, useRetrato } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * E04 · Desenhe a história (protótipo `E04-Historia`). As faixas (R1): Ana tem as dela; a criança
 * dá balas ao Beto tocando no pote (ou arrastando uma bala) e devolve tocando nelas. As barras
 * (R2): o mais e o menos mudam a Ana; Beto e “juntos” acompanham até a linha do total. As caixas
 * (brinquedo do cartão): as caixas iguais mudam juntas, com as soltas, até a linha do total.
 */
export function HistoriaView(props: ExploradorGameProps<'historia'>) {
  if (props.config.stage === 'objeto') return <Faixas {...props} />
  return <Barras {...props} />
}

const ROSA = COR.rosa
const ROSA_ESCURO = '#c8246f'
const ROSA_LINHA = '#e07aa6'
const LARANJA_TEXTO = '#8a5a00'
const OURO = '#e8a317'

/** O miolo da bala embrulhada, numa caixa de 60 × 40. */
function BalaMiolo({ cor }: Readonly<{ cor: string }>) {
  return (
    <>
      <path
        d="M2 7 Q8 12 17 20 Q8 28 2 33 Q6 20 2 7 Z M58 7 Q52 12 43 20 Q52 28 58 33 Q54 20 58 7 Z"
        fill={cor}
      />
      <path
        d="M8 16 L16 20 L8 24 M52 16 L44 20 L52 24"
        stroke="#fff"
        strokeWidth="2.5"
        fill="none"
        opacity=".55"
      />
      <ellipse cx="30" cy="20" rx="17" ry="14" fill={cor} />
      <path d="M36 7 Q47 12 47 20 Q46 32 30 34 Q43 24 36 7 Z" fill="#0f1a33" opacity=".16" />
      <path
        d="M20 16 Q23 10 30 10"
        stroke="#fff"
        strokeWidth="3.5"
        fill="none"
        strokeLinecap="round"
        opacity=".75"
      />
    </>
  )
}

/** A bala embrulhada (viewBox 60 × 40). */
function Bala({ cor }: Readonly<{ cor: string }>) {
  return (
    <svg width="100%" height="100%" viewBox="0 0 60 40" aria-hidden="true">
      <BalaMiolo cor={cor} />
    </svg>
  )
}

const grade = (u: number) =>
  `repeating-linear-gradient(90deg, transparent 0 ${u - 2}px, #dfe7f6 ${u - 2}px ${u}px)`

/** O nome à esquerda da faixa. */
function Nome({ y, children }: Readonly<{ y: number; children: string }>) {
  return (
    <span
      aria-hidden="true"
      style={{ ...em(28, y, 132), ...BALOO, fontSize: 30, color: COR.noite }}
    >
      {children}
    </span>
  )
}

/** A faixa vazia, com a grade das casas. */
function Faixa({
  x,
  y,
  w,
  h,
  u,
  borda,
}: Readonly<{ x: number; y: number; w: number; h: number; u: number; borda: string }>) {
  return (
    <div
      aria-hidden="true"
      style={{
        ...em(x, y, w, h),
        borderRadius: 14,
        background: '#fff',
        backgroundImage: grade(u),
        boxShadow: `inset 0 0 0 3px ${borda}`,
      }}
    />
  )
}

/** Um contorno sobre a faixa (“2 a mais”, “caixa”, “juntos”), com o rótulo embaixo. */
function Trecho({
  x,
  y,
  w,
  h,
  borda,
  fundo = 'transparent',
  rotulo,
  rotuloY,
  rotuloCor,
  className,
}: Readonly<{
  x: number
  y: number
  w: number
  h: number
  borda: string
  fundo?: string
  rotulo?: string
  rotuloY?: number
  rotuloCor?: string
  className?: string
}>) {
  return (
    <>
      <div
        aria-hidden="true"
        className={className}
        style={{
          ...em(x, y, w, h),
          boxSizing: 'border-box',
          borderRadius: 12,
          background: fundo,
          border: borda,
          pointerEvents: 'none',
        }}
      />
      {rotulo ? (
        <span
          style={{
            ...em(x + w / 2 - Math.max(w, 140) / 2, rotuloY ?? y + h, Math.max(w, 140)),
            ...NUNITO,
            fontSize: 20,
            textAlign: 'center',
            color: rotuloCor,
          }}
        >
          {rotulo}
        </span>
      ) : null}
    </>
  )
}

/** A linha tracejada (o fim da Ana, o total). */
function Linha({
  x,
  y,
  h,
  cor,
  rotulo,
  rotuloY,
  brilha,
}: Readonly<{
  x: number
  y: number
  h: number
  cor: string
  rotulo: string
  rotuloY: number
  brilha: boolean
}>) {
  return (
    <>
      <span
        aria-hidden="true"
        style={{
          ...em(x - (brilha ? 4 : 3), y, 0, h),
          borderLeft: `${brilha ? 8 : 6}px dashed ${cor}`,
          pointerEvents: 'none',
        }}
      />
      <span
        style={{
          ...em(x, rotuloY),
          width: 'max-content',
          transform: 'translateX(-50%)',
          ...BALOO,
          fontSize: 26,
          textAlign: 'center',
          color: cor,
        }}
      >
        {rotulo}
      </span>
    </>
  )
}

// ── As faixas (R1) ───────────────────────────────────────────────────────────────────────

const U1 = 62
const X1 = 156

function Faixas({ config, play, disabled, marks, onPlay, onSay }: ExploradorGameProps<'historia'>) {
  const first = config.first ?? 0
  const more = config.more ?? 0
  const max = config.max
  const n = play.count
  const U = Math.min(U1, 868 / max)
  const largura = max * U
  const oito = marks.has('oito')
  const linha = marks.has('linha')
  const mais = marks.has('mais')

  function dar() {
    if (disabled) return
    if (n >= max) {
      onSay('A faixa do Beto está cheia!')
      return
    }
    onPlay({ ...play, count: n + 1 })
    onSay(String(n + 1))
  }
  function devolver() {
    if (disabled || n <= 0) return
    onPlay({ ...play, count: n - 1 })
  }
  const drag = useFaiscaDrag((_item, target) => {
    if (target === 'beto') dar()
  })
  const pote = drag.bind('bala', disabled)
  const [medida, retrato] = useRetrato()

  /**
   * Em pé (celular): as faixas quebram em linhas de 7 casas, em pares (Ana em cima, Beto embaixo),
   * para as casas continuarem alinhadas; o pote fica embaixo.
   */
  function faixasEmPe() {
    const W = 444
    const POR = 7
    const UP = 60
    const x0 = 12
    const pares = Math.ceil(max / POR)
    const parY = (p: number) => 46 + p * 196
    const anaY = (p: number) => parY(p) + 22
    const betoY = (p: number) => parY(p) + 110
    const casaX = (c: number) => x0 + (c % POR) * UP
    const parDe = (c: number) => Math.floor(c / POR)
    /** Um pedaço [de, ate) das casas, cortado em linhas. */
    const cortes = (de: number, ate: number) => {
      const lista: { p: number; c: number; len: number }[] = []
      for (let c = de; c < ate; ) {
        const fim = Math.min(ate, (parDe(c) + 1) * POR)
        lista.push({ p: parDe(c), c, len: fim - c })
        c = fim
      }
      return lista
    }
    const fimP = first % POR === 0 && first > 0 ? parDe(first) - 1 : parDe(first)
    const fimX = first % POR === 0 && first > 0 ? x0 + POR * UP : casaX(first)
    const poteY = parY(pares) + 4
    const H = poteY + 122
    const maisCortes = mais && n > first ? cortes(first, n) : []
    return (
      <Quadro largura={W} altura={H}>
        <Frase tamanho={24} style={em(x0, 10, W - 2 * x0)}>
          Ana tem {first} balas. Beto tem {more} a mais.
        </Frase>
        {Array.from({ length: pares }, (_, p) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: o par de linhas é a posição
          <div key={p}>
            <span style={{ ...em(x0, parY(p)), ...NUNITO, fontSize: 20, color: ROSA_ESCURO }}>
              {p === 0 ? `Ana · ${first}` : 'Ana'}
            </span>
            <Faixa
              x={x0}
              y={anaY(p)}
              w={Math.min(POR, max - p * POR) * UP}
              h={60}
              u={UP}
              borda="#f6b6d2"
            />
            <span
              style={{ ...em(x0, betoY(p) - 22), ...NUNITO, fontSize: 20, color: COR.azulEscuro }}
            >
              {p === 0 ? `Beto · ${n}` : 'Beto'}
            </span>
            <div
              data-fg-drop="beto"
              role="group"
              aria-label={`Faixa do Beto: ${n} ${n === 1 ? 'bala' : 'balas'}`}
              style={em(x0, betoY(p), Math.min(POR, max - p * POR) * UP, 60)}
            >
              <Faixa
                x={0}
                y={0}
                w={Math.min(POR, max - p * POR) * UP}
                h={60}
                u={UP}
                borda={COR.azulLinha}
              />
              {Array.from({ length: Math.max(0, Math.min(POR, n - p * POR)) }, (_, k) => {
                const c = p * POR + k
                const extra = c >= first
                const ruim = mais && c >= first + more
                return (
                  <button
                    key={c}
                    type="button"
                    aria-label="Bala do Beto. Toque para devolver ao pote."
                    disabled={disabled}
                    onClick={devolver}
                    className={cn(c === n - 1 && 'fg-pop')}
                    style={{
                      ...em(k * UP, 0, UP, 60),
                      padding: '8px 4px',
                      borderRadius: 10,
                      background: ruim
                        ? COR.vermelhoClaro
                        : extra && mais
                          ? COR.amareloClaro
                          : 'transparent',
                      boxShadow: ruim ? `inset 0 0 0 3px ${COR.vermelho}` : 'none',
                    }}
                  >
                    <Bala cor={COR.azul} />
                  </button>
                )
              })}
            </div>
          </div>
        ))}
        {Array.from({ length: first }, (_, c) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: as balas da Ana são iguais
            key={c}
            aria-hidden="true"
            style={{
              ...em(casaX(c) + 4, anaY(parDe(c)) + 6, UP - 8, 48),
              borderRadius: 10,
              boxShadow: oito ? `0 0 0 4px ${COR.amarelo}` : 'none',
            }}
          >
            <Bala cor={ROSA} />
          </span>
        ))}
        {oito
          ? cortes(0, first).map((corte) => (
              <Trecho
                key={`oito-${corte.c}`}
                x={casaX(corte.c) - 4}
                y={betoY(corte.p) - 4}
                w={corte.len * UP + 8}
                h={68}
                borda={`5px dashed ${COR.amarelo}`}
              />
            ))
          : null}
        {maisCortes.map((corte, k) => (
          <Trecho
            key={`mais-${corte.c}`}
            x={casaX(corte.c)}
            y={betoY(corte.p) - 4}
            w={corte.len * UP}
            h={68}
            borda={`4px solid ${OURO}`}
            rotulo={k === maisCortes.length - 1 ? `${n - first} a mais` : undefined}
            rotuloY={betoY(corte.p) + 64}
            rotuloCor={LARANJA_TEXTO}
          />
        ))}
        <Linha
          x={fimX}
          y={anaY(fimP) - 10}
          h={160}
          cor={linha || oito ? ROSA_ESCURO : ROSA_LINHA}
          rotulo="fim da Ana"
          rotuloY={betoY(fimP) + 62}
          brilha={linha}
        />
        <button
          type="button"
          aria-label="Pote de balas. Toque para dar uma bala ao Beto."
          disabled={disabled}
          onPointerDown={pote.onPointerDown}
          onPointerMove={pote.onPointerMove}
          onPointerUp={pote.onPointerUp}
          onPointerCancel={pote.onPointerCancel}
          onClick={drag.tap(dar)}
          style={{ ...em(x0, poteY, 116, 118), touchAction: 'none', cursor: 'grab', zIndex: 20 }}
        >
          <span
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              transform: 'scale(.53)',
              transformOrigin: '0 0',
            }}
          >
            <Pote />
          </span>
        </button>
        {drag.dragging ? (
          <span
            aria-hidden="true"
            style={{
              ...em(x0 + 30, poteY + 40, 62, 44),
              transform: pote.style?.transform,
              zIndex: 50,
              pointerEvents: 'none',
            }}
          >
            <Bala cor={COR.azul} />
          </span>
        ) : null}
        <Frase tamanho={24} style={em(x0 + 136, poteY + 24, W - x0 - 150)}>
          Toque no pote ou arraste uma bala para o Beto.
        </Frase>
      </Quadro>
    )
  }
  if (retrato) return <div ref={medida}>{faixasEmPe()}</div>

  return (
    <div ref={medida}>
      <Quadro largura={1152} altura={552}>
        <Frase style={em(28, 18, 1096)}>
          Ana tem {first} balas. Beto tem {more} a mais.
        </Frase>

        <Nome y={94}>Ana</Nome>
        <Faixa x={X1} y={84} w={largura} h={70} u={U} borda="#f6b6d2" />
        {Array.from({ length: first }, (_, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: as balas da Ana são iguais
            key={i}
            aria-hidden="true"
            style={{
              ...em(X1 + i * U + 4, 92, U - 8, 54),
              borderRadius: 10,
              boxShadow: oito ? `0 0 0 4px ${COR.amarelo}` : 'none',
            }}
          >
            <Bala cor={ROSA} />
          </span>
        ))}
        <span
          style={{
            ...em(X1 + largura + 10, 94),
            ...BALOO,
            minWidth: 60,
            fontSize: 36,
            lineHeight: '40px',
            textAlign: 'center',
            color: ROSA_ESCURO,
          }}
        >
          {first}
        </span>

        <Nome y={198}>Beto</Nome>
        <div
          data-fg-drop="beto"
          role="group"
          aria-label={`Faixa do Beto: ${n} ${n === 1 ? 'bala' : 'balas'}`}
          style={{ ...em(X1, 188, largura, 70) }}
        >
          <Faixa x={0} y={0} w={largura} h={70} u={U} borda={COR.azulLinha} />
          {Array.from({ length: n }, (_, i) => {
            const extra = i >= first
            const ruim = mais && i >= first + more
            return (
              <button
                // biome-ignore lint/suspicious/noArrayIndexKey: as balas do Beto são iguais
                key={i}
                type="button"
                aria-label="Bala do Beto. Toque para devolver ao pote."
                disabled={disabled}
                onClick={devolver}
                className={cn(i === n - 1 && 'fg-pop')}
                style={{
                  ...em(i * U + 2, 4, U - 4, 62),
                  padding: 4,
                  borderRadius: 10,
                  background: ruim
                    ? COR.vermelhoClaro
                    : extra && mais
                      ? COR.amareloClaro
                      : 'transparent',
                  boxShadow: ruim ? `0 0 0 3px ${COR.vermelho}` : 'none',
                }}
              >
                <Bala cor={COR.azul} />
              </button>
            )
          })}
        </div>
        <span
          style={{
            ...em(X1 + largura + 10, 198),
            ...BALOO,
            minWidth: 60,
            fontSize: 36,
            lineHeight: '40px',
            textAlign: 'center',
            color: COR.azulEscuro,
          }}
        >
          {n}
        </span>

        {oito ? (
          <Trecho x={X1 - 4} y={184} w={first * U + 8} h={78} borda={`5px dashed ${COR.amarelo}`} />
        ) : null}
        {mais && n > first ? (
          <Trecho
            x={X1 + first * U}
            y={184}
            w={(n - first) * U}
            h={78}
            borda={`4px solid ${OURO}`}
            rotulo={`${n - first} a mais`}
            rotuloY={268}
            rotuloCor={LARANJA_TEXTO}
          />
        ) : null}
        <Linha
          x={X1 + first * U}
          y={72}
          h={200}
          cor={linha || oito ? ROSA_ESCURO : ROSA_LINHA}
          rotulo="fim da Ana"
          rotuloY={272}
          brilha={linha}
        />

        <button
          type="button"
          aria-label="Pote de balas. Toque para dar uma bala ao Beto."
          disabled={disabled}
          onPointerDown={pote.onPointerDown}
          onPointerMove={pote.onPointerMove}
          onPointerUp={pote.onPointerUp}
          onPointerCancel={pote.onPointerCancel}
          onClick={drag.tap(dar)}
          style={{ ...em(126, 312, 220, 222), touchAction: 'none', cursor: 'grab', zIndex: 20 }}
        >
          <Pote />
        </button>
        {drag.dragging ? (
          <span
            aria-hidden="true"
            style={{
              ...em(204, 408, 62, 44),
              transform: pote.style?.transform,
              zIndex: 50,
              pointerEvents: 'none',
            }}
          >
            <Bala cor={COR.azul} />
          </span>
        ) : null}
        <Frase tamanho={28} style={em(368, 388, 420)}>
          Toque no pote ou arraste uma bala para o Beto.
        </Frase>
      </Quadro>
    </div>
  )
}

const BALAS_DO_POTE: readonly (readonly [number, number, string])[] = [
  [36, 168, COR.azul],
  [84, 172, COR.amarelo],
  [132, 166, COR.rosa],
  [58, 136, COR.rosa],
  [108, 138, COR.azul],
  [148, 120, COR.amarelo],
  [40, 104, COR.amarelo],
  [88, 100, COR.azul],
]

function Pote() {
  return (
    <svg width="220" height="222" viewBox="0 0 220 222" aria-hidden="true">
      <path
        d="M50 38 L170 38 Q202 68 202 118 L202 190 Q202 216 176 216 L44 216 Q18 216 18 190 L18 118 Q18 68 50 38 Z"
        fill="#cfe4fa"
      />
      <path
        d="M56 46 L164 46 Q192 74 192 120 L192 188 Q192 206 174 206 L46 206 Q28 206 28 188 L28 120 Q28 74 56 46 Z"
        fill="#eef7ff"
      />
      <rect x="52" y="8" width="116" height="34" rx="12" fill="#ef6a3a" />
      <path d="M52 28 h116 v2 q0 12 -12 12 h-92 q-12 0 -12 -12 z" fill="#c94a20" />
      {BALAS_DO_POTE.map(([x, y, c]) => (
        <g key={`${x}-${y}`} transform={`translate(${x - 1} ${y}) scale(.74)`}>
          <BalaMiolo cor={c} />
        </g>
      ))}
      <path
        d="M42 96 Q46 74 60 62"
        stroke="#fff"
        strokeWidth="10"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  )
}

// ── As barras (R2) e as caixas (brinquedo do cartão) ─────────────────────────────────────

const X2 = 164

/** A fila de balas de uma barra. */
function fila(n: number, x: number, y: number, u: number, cor: string, chave: string) {
  return Array.from({ length: n }, (_, i) => (
    <span
      // biome-ignore lint/suspicious/noArrayIndexKey: as balas da fila são iguais
      key={`${chave}-${i}`}
      aria-hidden="true"
      style={{ ...em(x + i * u + 2, y + 6, u - 4, 40), transition: 'left .2s ease' }}
    >
      <Bala cor={cor} />
    </span>
  ))
}

function Barras({
  config,
  play,
  disabled,
  mode = 'play',
  onPlay,
  onSay,
}: ExploradorGameProps<'historia'>) {
  const caixas = config.stage === 'brinquedo'
  const total = config.total ?? 0
  const more = config.more ?? 0
  const loose = config.loose ?? 0
  const boxes = config.boxes ?? 2
  const k = play.count
  const soma = historiaSum(config, k)
  const casas = caixas ? boxes * config.max + loose : 2 * config.max + more
  const U = Math.min(44, 968 / Math.max(casas, total + 1))
  const largura = Math.max(casas, total + 1) * U
  const cor = soma === total ? COR.verde : soma > total ? COR.vermelho : COR.noite
  const passou = soma > total

  function ajustar(d: number) {
    if (disabled) return
    const next = k + d
    if (next < 1 || next > config.max) return
    onPlay({ ...play, count: next })
    const t = historiaSum(config, next)
    if (t > total) onSay(`Passou de ${total}. Toque no menos.`)
    else if (t < total) onSay(`Juntos: ${t}.`)
    else if (mode === 'toy')
      onSay(`Bateu no ${total}! Veja quantas balas há em cada caixa e volte ao cartão.`)
  }

  const controle: CSSProperties = { ...em(0, 436, 1152), display: 'flex', justifyContent: 'center' }
  const [medida, retrato] = useRetrato()

  /**
   * Em pé (celular): as barras quebram em linhas do tamanho do total (12 casas). A linha do total
   * fica no fim da primeira linha; o que passa dele vai para a segunda.
   */
  function barrasEmPe() {
    const W = 520
    const POR = Math.max(1, total)
    const UP = Math.min(38, 456 / POR)
    const x0 = 32
    const casaX = (c: number) => x0 + (c % POR) * UP
    const linhaDe = (c: number) => Math.floor(c / POR)
    const cortes = (de: number, ate: number) => {
      const lista: { l: number; c: number; len: number }[] = []
      for (let c = de; c < ate; ) {
        const fim = Math.min(ate, (linhaDe(c) + 1) * POR)
        lista.push({ l: linhaDe(c), c, len: fim - c })
        c = fim
      }
      return lista
    }
    const linhas = (n: number) => Math.max(1, Math.ceil(n / POR))
    const filaP = (
      de: number,
      n: number,
      y: number,
      passo: number,
      corBala: string,
      chave: string,
    ) =>
      Array.from({ length: n }, (_, i) => {
        const c = de + i
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: as balas da fila são iguais
            key={`${chave}-${i}`}
            aria-hidden="true"
            style={{
              ...em(casaX(c) + 2, y + linhaDe(c) * passo + 4, UP - 4, 36),
              transition: 'left .2s ease, top .2s ease',
            }}
          >
            <Bala cor={corBala} />
          </span>
        )
      })
    const faixaP = (y: number, passo: number, n: number, borda: string, chave: string) =>
      Array.from({ length: linhas(n) }, (_, l) => (
        <Faixa
          // biome-ignore lint/suspicious/noArrayIndexKey: a linha é a posição
          key={`${chave}-${l}`}
          x={x0}
          y={y + l * passo}
          w={Math.min(POR, n - l * POR) * UP}
          h={44}
          u={UP}
          borda={borda}
        />
      ))
    const rotulo = (texto: string, y: number) => (
      <span style={{ ...em(x0, y), ...NUNITO, fontSize: 20, color: COR.noite }}>{texto}</span>
    )
    const fim = x0 + POR * UP
    const frase = (texto: string) => (
      <Frase tamanho={24} style={em(20, 10, W - 40)}>
        {texto}
      </Frase>
    )
    const mm = (nome: string, y: number) => (
      <div style={{ ...em(0, y, W), display: 'flex', justifyContent: 'center' }}>
        <MaisMenos
          nome={nome}
          valor={k}
          disabled={disabled}
          onMenos={() => ajustar(-1)}
          onMais={() => ajustar(1)}
          rotuloMenos="Menos uma"
          rotuloMais="Mais uma"
        />
      </div>
    )

    if (caixas) {
      const y = 96
      const passo = 74
      const nl = linhas(casas)
      const yj = y + nl * passo + 4
      const nj = linhas(Math.max(soma, 1))
      const yMM = yj + nj * 22 + 34
      const H = yMM + 90
      const partes = [
        ...Array.from({ length: boxes }, (_, b) => ({
          de: b * k,
          len: k,
          fundo: 'rgba(232,211,176,.55)',
          borda: `4px solid ${COR.madeiraTexto}`,
          rotulo: 'caixa',
          cor: COR.madeiraTexto,
        })),
        ...(loose
          ? [
              {
                de: boxes * k,
                len: loose,
                fundo: 'transparent',
                borda: `4px solid ${ROSA_LINHA}`,
                rotulo: `${loose} soltas`,
                cor: ROSA_ESCURO,
              },
            ]
          : []),
      ]
      return (
        <Quadro largura={W} altura={H}>
          {frase(
            `${boxes === 2 ? 'Duas' : 'Três'} caixas iguais e mais ${loose} balas. Chegue no ${total}.`,
          )}
          {rotulo('Balas', y - 22)}
          {faixaP(y, passo, casas, '#c9d3e3', 'balas')}
          {Array.from({ length: boxes }, (_, b) => filaP(b * k, k, y, passo, COR.azul, `c${b}`))}
          {filaP(boxes * k, loose, y, passo, ROSA, 'soltas')}
          {partes.flatMap((parte, n) =>
            cortes(parte.de, parte.de + parte.len).map((corte, i, todos) => (
              <Trecho
                // biome-ignore lint/suspicious/noArrayIndexKey: a parte é a posição na barra
                key={`p${n}-${corte.c}`}
                x={casaX(corte.c)}
                y={y + corte.l * passo - 4}
                w={corte.len * UP}
                h={52}
                fundo={parte.fundo}
                borda={parte.borda}
                rotulo={i === todos.length - 1 ? parte.rotulo : undefined}
                rotuloY={y + corte.l * passo + 50}
                rotuloCor={parte.cor}
              />
            )),
          )}
          {cortes(0, soma).map((corte, i, todos) => (
            <Trecho
              key={`j-${corte.c}`}
              x={casaX(corte.c)}
              y={yj + corte.l * 22}
              w={corte.len * UP}
              h={12}
              fundo={cor}
              borda="0"
              rotulo={i === todos.length - 1 ? `juntos: ${soma}` : undefined}
              rotuloY={yj + nj * 22}
              rotuloCor={cor}
              className={cn(passou && 'fg-wrong')}
            />
          ))}
          <Linha
            x={fim}
            y={y - 10}
            h={64}
            cor={cor}
            rotulo={String(total)}
            rotuloY={y - 36}
            brilha={passou}
          />
          <Linha x={fim} y={yj - 6} h={24} cor={cor} rotulo="" rotuloY={yj} brilha={passou} />
          {mm('Em cada caixa:', yMM)}
        </Quadro>
      )
    }

    const yAna = 96
    const yBeto = yAna + linhas(config.max) * 50 + 24
    const yJuntos = yBeto + linhas(config.max + more) * 50 + 46
    const nj = linhas(casas)
    const yMM = yJuntos + nj * 50 + 30
    const H = yMM + 90
    const cortesMais = cortes(k, k + more)
    const cortesJuntos = cortes(0, soma)
    return (
      <Quadro largura={W} altura={H}>
        {frase(`Juntos têm ${total} balas. Beto tem ${more} a mais que a Ana.`)}
        {rotulo('Ana', yAna - 22)}
        {faixaP(yAna, 50, config.max, '#f6b6d2', 'ana')}
        {filaP(0, k, yAna, 50, ROSA, 'ana')}
        {rotulo('Beto', yBeto - 22)}
        {faixaP(yBeto, 50, config.max + more, COR.azulLinha, 'beto')}
        {filaP(0, k, yBeto, 50, COR.azul, 'beto')}
        {filaP(k, more, yBeto, 50, COR.amarelo, 'mais')}
        {rotulo('Juntos', yJuntos - 22)}
        {faixaP(yJuntos, 50, casas, '#c9d3e3', 'juntos')}
        {filaP(0, k, yJuntos, 50, ROSA, 'jana')}
        {filaP(k, k + more, yJuntos, 50, COR.azul, 'jbeto')}
        {cortesMais.map((corte, i) => (
          <Trecho
            key={`m-${corte.c}`}
            x={casaX(corte.c)}
            y={yBeto + corte.l * 50 - 4}
            w={corte.len * UP}
            h={52}
            borda={`4px solid ${OURO}`}
            rotulo={i === cortesMais.length - 1 ? `${more} a mais` : undefined}
            rotuloY={yBeto + corte.l * 50 + 50}
            rotuloCor={LARANJA_TEXTO}
          />
        ))}
        {cortesJuntos.map((corte, i) => (
          <Trecho
            key={`j-${corte.c}`}
            x={casaX(corte.c)}
            y={yJuntos + corte.l * 50 - 4}
            w={corte.len * UP}
            h={52}
            borda={`4px solid ${cor}`}
            rotulo={i === cortesJuntos.length - 1 ? `juntos: ${soma}` : undefined}
            rotuloY={yJuntos + nj * 50}
            rotuloCor={cor}
            className={cn(passou && 'fg-wrong')}
          />
        ))}
        <Linha
          x={fim}
          y={yJuntos - 10}
          h={64}
          cor={cor}
          rotulo={String(total)}
          rotuloY={yJuntos - 36}
          brilha={passou}
        />
        {mm('Ana:', yMM)}
      </Quadro>
    )
  }
  if (retrato) return <div ref={medida}>{barrasEmPe()}</div>

  if (caixas)
    return (
      <div ref={medida}>
        <Quadro largura={1152} altura={552}>
          <Frase style={em(28, 18, 1096)}>
            {boxes === 2 ? 'Duas' : 'Três'} caixas iguais e mais {loose} balas. Chegue no {total}.
          </Frase>
          <Nome y={188}>Balas</Nome>
          <Faixa x={X2} y={184} w={largura} h={60} u={U} borda="#c9d3e3" />
          {Array.from({ length: boxes }, (_, b) =>
            fila(k, X2 + b * k * U, 184, U, COR.azul, `c${b}`),
          )}
          {fila(loose, X2 + boxes * k * U, 184, U, ROSA, 'soltas')}
          {Array.from({ length: boxes }, (_, b) => (
            <Trecho
              // biome-ignore lint/suspicious/noArrayIndexKey: as caixas são iguais
              key={b}
              x={X2 + b * k * U}
              y={178}
              w={k * U}
              h={72}
              fundo="rgba(232,211,176,.55)"
              borda={`4px solid ${COR.madeiraTexto}`}
              rotulo="caixa"
              rotuloY={256}
              rotuloCor={COR.madeiraTexto}
            />
          ))}
          {loose ? (
            <Trecho
              x={X2 + boxes * k * U}
              y={178}
              w={loose * U}
              h={72}
              borda={`4px solid ${ROSA_LINHA}`}
              rotulo={`${loose} soltas`}
              rotuloY={256}
              rotuloCor={ROSA_ESCURO}
            />
          ) : null}
          <Trecho
            x={X2}
            y={290}
            w={soma * U}
            h={12}
            fundo={cor}
            borda="0"
            rotulo={`juntos: ${soma}`}
            rotuloY={308}
            rotuloCor={cor}
            className={cn(passou && 'fg-wrong')}
          />
          <Linha
            x={X2 + total * U}
            y={158}
            h={160}
            cor={cor}
            rotulo={String(total)}
            rotuloY={120}
            brilha={passou}
          />
          <div style={controle}>
            <MaisMenos
              nome="Em cada caixa:"
              valor={k}
              disabled={disabled}
              onMenos={() => ajustar(-1)}
              onMais={() => ajustar(1)}
              rotuloMenos="Menos uma"
              rotuloMais="Mais uma"
            />
          </div>
        </Quadro>
      </div>
    )

  return (
    <div ref={medida}>
      <Quadro largura={1152} altura={552}>
        <Frase style={em(28, 18, 1096)}>
          Juntos têm {total} balas. Beto tem {more} a mais que a Ana.
        </Frase>
        <Nome y={86}>Ana</Nome>
        <Faixa x={X2} y={84} w={largura} h={52} u={U} borda="#f6b6d2" />
        {fila(k, X2, 84, U, ROSA, 'ana')}
        <Nome y={166}>Beto</Nome>
        <Faixa x={X2} y={164} w={largura} h={52} u={U} borda={COR.azulLinha} />
        {fila(k, X2, 164, U, COR.azul, 'beto')}
        {fila(more, X2 + k * U, 164, U, COR.amarelo, 'mais')}
        <Nome y={296}>Juntos</Nome>
        <Faixa x={X2} y={294} w={largura} h={52} u={U} borda="#c9d3e3" />
        {fila(k, X2, 294, U, ROSA, 'jana')}
        {fila(k + more, X2 + k * U, 294, U, COR.azul, 'jbeto')}
        <Trecho
          x={X2 + k * U}
          y={160}
          w={more * U}
          h={60}
          borda={`4px solid ${OURO}`}
          rotulo={`${more} a mais`}
          rotuloY={222}
          rotuloCor={LARANJA_TEXTO}
        />
        <Trecho
          x={X2}
          y={290}
          w={soma * U}
          h={60}
          borda={`4px solid ${cor}`}
          rotulo={`juntos: ${soma}`}
          rotuloY={352}
          rotuloCor={cor}
          className={cn(passou && 'fg-wrong')}
        />
        <Linha
          x={X2 + total * U}
          y={268}
          h={104}
          cor={cor}
          rotulo={String(total)}
          rotuloY={234}
          brilha={passou}
        />
        <div style={controle}>
          <MaisMenos
            nome="Ana:"
            valor={k}
            disabled={disabled}
            onMenos={() => ajustar(-1)}
            onMais={() => ajustar(1)}
            rotuloMenos="Menos uma"
            rotuloMais="Mais uma"
          />
        </div>
      </Quadro>
    </div>
  )
}

// ── Cartão (rodada 3) ────────────────────────────────────────────────────────────────────

/** A figura do cartão: a barra do total em caixas iguais e as soltas, com “?” nas caixas. */
export function HistoriaCartao({
  total,
  loose,
  boxes,
}: Readonly<{ total: number; loose: number; boxes: number }>) {
  const U = Math.min(62, 744 / total)
  const X0 = 552 - (total * U) / 2
  const cada = (total - loose) / boxes
  const nomeCaixas = boxes === 2 ? 'Duas' : 'Três'
  const texto = { fontFamily: 'Nunito, sans-serif', fontWeight: 900 } as const
  const baloo = { fontFamily: "'Baloo 2', sans-serif", fontWeight: 800 } as const
  return (
    <svg
      role="img"
      aria-label={`Uma barra de ${total} balas dividida em partes: ${boxes} caixas iguais e ${loose} balas soltas.`}
      viewBox="0 0 1104 262"
      className="h-auto w-full"
    >
      <rect x="0" y="0" width="1104" height="262" rx="22" fill={COR.fundo} />
      <text x="552" y="38" textAnchor="middle" fontSize="26" fill={COR.tinta} {...texto}>
        {nomeCaixas} caixas iguais e mais {loose} balas somam {total} balas.
      </text>
      <text x="552" y="72" textAnchor="middle" fontSize="26" fill={COR.tinta} {...texto}>
        Quantas balas há em cada caixa?
      </text>
      <path
        d={`M${X0} 124 L${X0} 112 L${X0 + total * U} 112 L${X0 + total * U} 124`}
        stroke={COR.noite}
        strokeWidth="4"
        fill="none"
      />
      <text
        x={X0 + (total * U) / 2}
        y="106"
        textAnchor="middle"
        fontSize="24"
        fill={COR.noite}
        {...baloo}
      >
        {total} balas
      </text>
      {Array.from({ length: boxes }, (_, b) => {
        const x = X0 + b * cada * U
        const w = cada * U
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: as caixas são iguais
          <g key={b}>
            <rect
              x={x + 4}
              y="134"
              width={w - 8}
              height="78"
              rx="10"
              fill={COR.madeira}
              stroke={COR.tinta}
              strokeWidth="4"
            />
            <path d={`M${x + 4} 156 L${x + w - 4} 156`} stroke={COR.tinta} strokeWidth="3" />
            <text
              x={x + w / 2}
              y="202"
              textAnchor="middle"
              fontSize="40"
              fill={COR.madeiraTexto}
              {...baloo}
            >
              ?
            </text>
            <text
              x={x + w / 2}
              y="250"
              textAnchor="middle"
              fontSize="24"
              fill={COR.madeiraTexto}
              {...baloo}
            >
              {b === 0 ? 'caixa' : 'caixa igual'}
            </text>
          </g>
        )
      })}
      {loose ? (
        <g>
          <rect
            x={X0 + boxes * cada * U + 4}
            y="134"
            width={loose * U - 8}
            height="78"
            rx="10"
            fill="#fff"
            stroke={COR.tinta}
            strokeWidth="4"
          />
          {Array.from({ length: loose }, (_, i) => (
            <g
              // biome-ignore lint/suspicious/noArrayIndexKey: as balas soltas são iguais
              key={i}
              transform={`translate(${X0 + boxes * cada * U + 6 + i * U} 154) scale(${(0.9 * U) / 62})`}
            >
              <path
                d="M4 8 L16 20 L4 32 Z M56 8 L44 20 L56 32 Z"
                fill={ROSA}
                stroke={COR.tinta}
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <ellipse
                cx="30"
                cy="20"
                rx="16"
                ry="13"
                fill={ROSA}
                stroke={COR.tinta}
                strokeWidth="2.5"
              />
            </g>
          ))}
          <text
            x={X0 + boxes * cada * U + (loose * U) / 2}
            y="250"
            textAnchor="middle"
            fontSize="24"
            fill={ROSA_ESCURO}
            {...baloo}
          >
            {loose} balas
          </text>
        </g>
      ) : null}
    </svg>
  )
}
