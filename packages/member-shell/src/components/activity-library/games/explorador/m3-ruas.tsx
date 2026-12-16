'use client'

import type { FaiscaGameConfigOf, FaiscaGamePlayOf } from '@sistemazero/core/activity-games'
import {
  exploradorRuasArrived,
  exploradorRuasKey,
  exploradorRuasStep,
  exploradorRuasWork,
} from '@sistemazero/core/activity-games/explorador/m3'
import { type ReactNode, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { ZappyStill } from '../../../lesson-ui/mascot'
import {
  M3_COR,
  M3_TEXTO,
  M3Botao,
  M3Cena,
  M3FiguraCartao,
  M3Quadro,
  m3Extenso,
  m3Maiuscula,
} from './m3-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * E10 · Caminhos na cidade (protótipo `E10-Caminhos`). A malha de ruas com o Zappy; a criança
 * toca cruzamentos vizinhos e o caminho cresce (tocar no último apaga; tocar num do meio volta até
 * ele). Objeto: só direita e para cima, dois caminhos diferentes até a padaria (cada um fica
 * guardado na fileira; o repetido treme). Desenho: duas ruas em obras, o caminho mais curto
 * (chegar já confere). Brinquedo do cartão: a malha 2 × 1, A e B, os três caminhos (apoio).
 */

type Config = FaiscaGameConfigOf<'ruas'>
type Play = FaiscaGamePlayOf<'ruas'>
type Ponto = readonly [number, number]

/** As cores dos caminhos achados, na ordem (como no canvas). */
const PALETA = ['#6d3bf5', '#ff8a3d', '#0f9a55', '#1b5cf3', '#c8246f', '#b98100']
const SETA = {
  R: 'M5 12h12M12 6l6 6-6 6',
  L: 'M19 12H7M12 6l-6 6 6 6',
  U: 'M12 19V7M6 12l6-6 6 6',
  D: 'M12 5v12M6 12l6 6 6-6',
} as const

function Cone({ size }: Readonly<{ size: number }>) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <path
        d="M20 4L31 32H9Z"
        fill="#ff8a3d"
        stroke="#8f2f08"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M14.5 18h11M12 25h16" stroke="#fff" strokeWidth="3.4" />
      <rect x="5" y="31" width="30" height="5" rx="2" fill="#8f2f08" />
    </svg>
  )
}
const PADARIA = (
  <>
    <path
      d="M8 36L42 10L76 36Z"
      fill="#cf3f36"
      stroke="#0f1a33"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <rect
      x="14"
      y="34"
      width="56"
      height="44"
      rx="4"
      fill="#ffe7a3"
      stroke="#0f1a33"
      strokeWidth="3"
    />
    <rect x="34" y="52" width="16" height="26" rx="3" fill="#8a5a2b" />
    <path
      d="M20 44c4-6 12-6 16 0c-4 4-12 4-16 0z"
      fill="#d9a04a"
      stroke="#8a5a2b"
      strokeWidth="1.6"
    />
    <path
      d="M48 44c4-6 12-6 16 0c-4 4-12 4-16 0z"
      fill="#d9a04a"
      stroke="#8a5a2b"
      strokeWidth="1.6"
    />
  </>
)

function CaixaSeta({ seta, ok }: Readonly<{ seta: keyof typeof SETA; ok: boolean }>) {
  return (
    <span
      className="relative grid size-14 shrink-0 place-items-center rounded-2xl @max-[599px]/m3:size-11"
      style={{ background: ok ? M3_COR.verde : '#e9edf3' }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-9 @max-[599px]/m3:size-7">
        <path
          d={SETA[seta]}
          stroke={ok ? '#fff' : '#9aa6ba'}
          strokeWidth="3.2"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {ok ? null : (
        <svg viewBox="0 0 62 62" aria-hidden="true" className="absolute inset-0 size-full">
          <path d="M10 52L52 10" stroke="#cf3f36" strokeWidth="6" strokeLinecap="round" />
        </svg>
      )}
    </span>
  )
}

/** As medidas da malha: o passo entre cruzamentos e a margem (A e B precisam de lugar). */
function medidas(config: Config) {
  const G = Math.min(210, Math.floor(504 / (config.cols - 1)), Math.floor(378 / (config.rows - 1)))
  const M = config.stage === 'brinquedo' ? 84 : 46
  return { G, M, W: (config.cols - 1) * G + 2 * M, H: (config.rows - 1) * G + 2 * M }
}

/** A miniatura de um caminho achado (a malha e o traço). */
function Mini({
  config,
  path,
  cor,
}: Readonly<{ config: Config; path: readonly Ponto[] | null; cor: string }>) {
  const w = 112
  const h = 86
  const sp = Math.min((w - 24) / (config.cols - 1), (h - 24) / (config.rows - 1))
  const ox = (w - (config.cols - 1) * sp) / 2
  const oy = (h - (config.rows - 1) * sp) / 2
  const q = (p: Ponto) => `${ox + p[0] * sp} ${oy + p[1] * sp}`
  let grade = ''
  for (let j = 0; j < config.rows; j++) grade += `M${q([0, j])}L${q([config.cols - 1, j])}`
  for (let i = 0; i < config.cols; i++) grade += `M${q([i, 0])}L${q([i, config.rows - 1])}`
  return (
    <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true" className="h-auto w-[112px] max-w-[92%]">
      <path d={grade} stroke={M3_COR.linha} strokeWidth="4" fill="none" strokeLinecap="round" />
      {path ? (
        <path
          d={path.map((p, i) => `${i ? 'L' : 'M'}${q(p)}`).join(' ')}
          stroke={cor}
          strokeWidth="7"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : null}
    </svg>
  )
}

export function RuasGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
}: ExploradorGameProps<'ruas'>) {
  const [ruim, setRuim] = useState<
    Readonly<{ ponto?: Ponto; placa?: boolean; obra?: number; achado?: number }>
  >({})
  const toy = mode === 'toy'
  const { G, M, W, H } = medidas(config)
  const caminhos = config.ask === 'caminhos'
  const path = play.path
  const fim = path[path.length - 1] as Ponto
  const px = (p: Ponto) => [M + p[0] * G, M + p[1] * G] as const
  const igual = (a: Ponto, b: Ponto) => a[0] === b[0] && a[1] === b[1]
  const lugar = config.stage === 'brinquedo' ? 'Ponto B' : 'Padaria'

  const mexer = (next: Play, fala?: string) => {
    setRuim({})
    onPlay(next)
    if (fala) onSay(fala)
  }
  const chegou = (novo: readonly Ponto[]) => {
    const n = novo.length - 1
    if (!caminhos) {
      mexer({ ...play, path: novo })
      return
    }
    const key = exploradorRuasKey(novo)
    const ja = play.found.findIndex((item) => exploradorRuasKey(item) === key)
    if (ja >= 0) {
      onPlay({ ...play, path: [config.start] })
      setRuim({ achado: ja })
      onSay('Esse caminho já tem! Faça outro diferente.')
      return
    }
    const found = [...play.found, novo]
    const next = { ...play, found, path: [config.start] }
    if (found.length >= config.ways) {
      mexer(
        next,
        toy ? `Achou os ${m3Extenso(config.ways)} caminhos! Volte ao cartão e escolha.` : undefined,
      )
      return
    }
    mexer(
      next,
      toy
        ? found.length === 1
          ? 'Guardei! Tem outro caminho?'
          : 'Mais um! Falta algum?'
        : `${m3Maiuscula(m3Extenso(n))} quarteirões! Guardei. Agora ache outro caminho diferente.`,
    )
  }
  const tocar = (p: Ponto) => {
    if (igual(p, fim)) {
      if (path.length > 1) mexer({ ...play, path: path.slice(0, -1) })
      else onSay('Toque num cruzamento vizinho para andar.')
      return
    }
    const j = path.findIndex((q) => igual(q, p))
    if (j >= 0) {
      mexer({ ...play, path: path.slice(0, j + 1) }, 'Voltei até aqui.')
      return
    }
    const erro = exploradorRuasStep(config, fim, p)
    if (erro) {
      setRuim({
        ponto: p,
        placa: erro.startsWith('Só vale'),
        obra: exploradorRuasWork(config, fim, p),
      })
      onSay(erro)
      return
    }
    const novo = [...path, p]
    if (exploradorRuasArrived(config, novo)) chegou(novo)
    else mexer({ ...play, path: novo })
  }
  const apagar = () => mexer({ ...play, path: [config.start] }, 'Apaguei. Comece do Zappy.')

  // ── A malha ──
  const quadras: ReactNode[] = []
  for (let j = 0; j < config.rows - 1; j++)
    for (let i = 0; i < config.cols - 1; i++)
      quadras.push(
        <span
          key={`q${i}-${j}`}
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: M + i * G + 22,
            top: M + j * G + 22,
            width: G - 44,
            height: G - 44,
            boxSizing: 'border-box',
            borderRadius: 14,
            background: '#cfe9d6',
            border: '3px solid #9cd1b5',
          }}
        />,
      )
  let ruas = ''
  for (let j = 0; j < config.rows; j++) ruas += `M${M} ${M + j * G}H${M + (config.cols - 1) * G}`
  for (let i = 0; i < config.cols; i++) ruas += `M${M + i * G} ${M}V${M + (config.rows - 1) * G}`
  const trilha =
    path.length > 1 ? path.map((p, i) => `${i ? 'L' : 'M'}${px(p).join(' ')}`).join(' ') : ''
  const [gx, gy] = px(config.goal)
  const padaria = {
    x: gx - G + 22,
    y: config.goal[1] === config.rows - 1 ? gy - G + 22 : gy + 22,
  }
  // O toque é maior que o círculo (64): quase o passo todo da malha.
  const ALVO = Math.min(104, G - 22)
  const pontos: ReactNode[] = []
  for (let y = 0; y < config.rows; y++)
    for (let x = 0; x < config.cols; x++) {
      const p: Ponto = [x, y]
      const [cx, cy] = px(p)
      const noCaminho = path.some((q) => igual(q, p))
      const vizinho = Math.abs(x - fim[0]) + Math.abs(y - fim[1]) === 1
      const meta = igual(p, config.goal)
      const errado = ruim.ponto && igual(ruim.ponto, p)
      pontos.push(
        <button
          key={`p${x}-${y}`}
          type="button"
          aria-label={`${meta ? lugar : 'Cruzamento'} ${x + 1}, ${config.rows - y}${noCaminho ? ' no caminho' : ''}`}
          disabled={disabled}
          onClick={() => tocar(p)}
          className="grid place-items-center rounded-full border-0 bg-transparent p-0"
          style={{
            position: 'absolute',
            left: cx - ALVO / 2,
            top: cy - ALVO / 2,
            width: ALVO,
            height: ALVO,
            zIndex: 8,
          }}
        >
          <span
            className={cn('block rounded-full', errado && 'fg-wrong')}
            style={{
              width: 64,
              height: 64,
              background: errado
                ? M3_COR.vermelhoClaro
                : noCaminho
                  ? M3_COR.ilha
                  : meta
                    ? '#ffe7a3'
                    : 'rgba(255,255,255,.85)',
              boxShadow: errado
                ? `0 0 0 5px ${M3_COR.vermelho}`
                : vizinho && !noCaminho
                  ? `0 0 0 5px ${M3_COR.amarelo}`
                  : noCaminho
                    ? `0 0 0 4px ${M3_COR.funda}`
                    : meta
                      ? `0 0 0 4px ${M3_COR.vermelho}`
                      : `0 0 0 3px ${M3_COR.apagada}`,
            }}
          />
        </button>,
      )
    }
  const [zx, zy] = px(fim)
  const [ax, ay] = px(config.start)

  const malha = (
    <M3Quadro largura={W} altura={H}>
      {quadras}
      <svg
        aria-hidden="true"
        width={W}
        height={H}
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        <path d={ruas} stroke="#b9c1d0" strokeWidth="30" fill="none" strokeLinecap="round" />
        <path
          d={ruas}
          stroke="#fff"
          strokeWidth="3"
          fill="none"
          strokeDasharray="10 10"
          opacity=".8"
        />
        {trilha ? (
          <path
            d={trilha}
            strokeWidth="16"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity=".85"
            style={{ stroke: M3_COR.ilha }}
          />
        ) : null}
      </svg>
      <svg
        aria-hidden="true"
        width="72"
        height="72"
        viewBox="0 0 84 84"
        style={{ position: 'absolute', left: padaria.x, top: padaria.y, zIndex: 4 }}
      >
        {PADARIA}
      </svg>
      {config.works.map(([a, b], i) => {
        const [x1, y1] = px(a)
        const [x2, y2] = px(b)
        const errada = ruim.obra === i
        return (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: obras na ordem
            key={i}
            role="img"
            aria-label="Rua em obras"
            className={cn('grid place-items-center', errada && 'fg-wrong')}
            style={{
              position: 'absolute',
              left: (x1 + x2) / 2 - 27,
              top: (y1 + y2) / 2 - 27,
              width: 54,
              height: 54,
              borderRadius: 16,
              background: errada ? M3_COR.vermelhoClaro : M3_COR.creme,
              boxShadow: `0 0 0 3px ${M3_COR.vermelho}`,
              zIndex: 7,
            }}
          >
            <Cone size={44} />
          </div>
        )
      })}
      {pontos}
      {config.stage === 'brinquedo'
        ? (
            [
              ['A', ax - 72, ay + 10],
              ['B', gx + 30, gy - 74],
            ] as const
          ).map(([letra, x, y]) => (
            <span
              key={letra}
              aria-hidden="true"
              style={{
                ...M3_TEXTO,
                position: 'absolute',
                left: x,
                top: y,
                width: 44,
                height: 44,
                borderRadius: '50%',
                background: M3_COR.tinta,
                color: '#fff',
                fontSize: 26,
                display: 'grid',
                placeItems: 'center',
                zIndex: 9,
              }}
            >
              {letra}
            </span>
          ))
        : null}
      {/* A posição muda a cada passo: o Zappy anda pelas ruas. */}
      <div
        className="pointer-events-none absolute"
        style={{
          left: zx - 38,
          top: zy - 44,
          zIndex: 10,
          transition: 'left .25s ease, top .25s ease',
        }}
      >
        <ZappyStill expression="happy" className="size-[76px]" />
      </div>
    </M3Quadro>
  )

  // ── O painel ao lado ──
  const placa = (
    <div
      className={cn(
        'flex min-h-[88px] items-center gap-3 rounded-[26px] bg-white px-4 @max-[599px]/m3:order-1 @max-[599px]/m3:min-h-14 @max-[599px]/m3:min-w-[212px] @max-[599px]/m3:flex-1 @max-[599px]/m3:gap-2 @max-[599px]/m3:px-3',
        ruim.placa && 'fg-wrong',
      )}
      style={{ boxShadow: `0 0 0 3px ${ruim.placa ? M3_COR.vermelho : M3_COR.lilas}` }}
    >
      {config.only ? (
        <>
          <span
            className="@max-[599px]/m3:sr-only"
            style={{ ...M3_TEXTO, fontSize: 28, color: M3_COR.funda, marginRight: 4 }}
          >
            Só vale:
          </span>
          <span
            className="flex gap-2 @max-[599px]/m3:gap-1"
            role="img"
            aria-label="Só vale ir para a direita e para cima"
          >
            <CaixaSeta seta="R" ok />
            <CaixaSeta seta="U" ok />
            <CaixaSeta seta="L" ok={false} />
            <CaixaSeta seta="D" ok={false} />
          </span>
        </>
      ) : (
        <>
          <span
            className="grid size-[60px] shrink-0 place-items-center rounded-2xl @max-[599px]/m3:size-11 @max-[599px]/m3:[&>svg]:size-9"
            style={{
              background: M3_COR.creme,
              boxShadow: `0 0 0 3px ${M3_COR.vermelho}`,
            }}
          >
            <Cone size={48} />
          </span>
          <span
            className="text-[28px] @max-[599px]/m3:whitespace-nowrap @max-[599px]/m3:text-[19px]"
            style={{ ...M3_TEXTO, color: M3_COR.funda }}
          >
            Obra: não passa
          </span>
        </>
      )}
    </div>
  )
  const passos = path.length - 1
  const contador = (
    <div
      className="flex min-h-[88px] items-center gap-4 rounded-[26px] bg-white px-5 @max-[599px]/m3:order-3 @max-[599px]/m3:min-h-14 @max-[599px]/m3:flex-col @max-[599px]/m3:justify-center @max-[599px]/m3:gap-0 @max-[599px]/m3:px-3"
      style={{ boxShadow: `0 0 0 3px ${M3_COR.lilas}` }}
    >
      <svg
        width="48"
        height="48"
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="@max-[599px]/m3:hidden"
      >
        <path
          d="M6 20c0-3 3-3 3-6s-3-3-3-6M14 20c0-3 3-3 3-6s-3-3-3-6"
          strokeWidth="2.6"
          fill="none"
          strokeLinecap="round"
          strokeDasharray="2 3.4"
          style={{ stroke: M3_COR.ilha }}
        />
      </svg>
      <span
        className="text-[30px] @max-[599px]/m3:text-[13px]"
        style={{ ...M3_TEXTO, color: M3_COR.funda }}
      >
        Quarteirões:
      </span>
      <span
        aria-live="polite"
        className="text-[60px] @max-[599px]/m3:text-[32px]"
        style={{ ...M3_TEXTO, lineHeight: 1, color: M3_COR.ilha }}
      >
        {passos}
      </span>
    </div>
  )
  const achados = caminhos ? (
    <div className="flex flex-col gap-2 @max-[599px]/m3:order-4">
      <span
        className="@max-[599px]/m3:sr-only"
        style={{ ...M3_TEXTO, fontSize: 24, color: M3_COR.funda }}
      >
        Caminhos achados
      </span>
      <div
        className="flex flex-wrap gap-3 @max-[599px]/m3:gap-2"
        role="list"
        aria-label="Caminhos achados"
      >
        {Array.from({ length: config.ways }, (_, i) => {
          const item = play.found[i] ?? null
          const repetido = ruim.achado === i || marks.has(`achado-${i}`)
          return (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: as vagas da fileira, na ordem
              key={i}
              role="listitem"
              aria-label={
                item ? `Caminho ${i + 1}: ${item.length - 1} quarteirões` : 'Vaga de caminho'
              }
              className={cn(
                'relative grid h-[94px] w-[120px] place-items-center rounded-[20px] @max-[599px]/m3:h-12 @max-[599px]/m3:w-[56px]',
                repetido && 'fg-wrong',
                item && !repetido && 'fg-m3-chega',
              )}
              style={{
                boxSizing: 'border-box',
                background: item ? '#fff' : 'rgba(255,255,255,.5)',
                border: item
                  ? `4px solid ${repetido ? M3_COR.vermelho : M3_COR.verde}`
                  : `3px dashed ${M3_COR.linha}`,
              }}
            >
              {item ? (
                <Mini config={config} path={item} cor={PALETA[i % PALETA.length] ?? '#6d3bf5'} />
              ) : (
                <span style={{ ...M3_TEXTO, fontSize: 44, color: M3_COR.linha }}>?</span>
              )}
            </span>
          )
        })}
      </div>
    </div>
  ) : null

  return (
    <M3Cena className="flex flex-wrap items-center justify-center gap-5 @max-[599px]/m3:gap-3">
      {malha}
      <div className="flex w-[400px] max-w-full flex-col gap-4 @max-[599px]/m3:w-full @max-[599px]/m3:flex-row @max-[599px]/m3:flex-wrap @max-[599px]/m3:items-center @max-[599px]/m3:gap-2">
        {placa}
        {contador}
        {achados}
        <M3Botao
          label="Apagar o caminho"
          onClick={apagar}
          disabled={disabled || passos === 0}
          className="self-start @max-[599px]/m3:order-2 @max-[599px]/m3:min-h-14 @max-[599px]/m3:self-auto @max-[599px]/m3:px-3"
        >
          <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M9 5h11v14H9l-6-7z"
              fill="none"
              stroke="#0f1a33"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path
              d="M12 9l5 6M17 9l-5 6"
              stroke="#cf3f36"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </svg>
          <span className="@max-[599px]/m3:sr-only">Apagar o caminho</span>
        </M3Botao>
      </div>
    </M3Cena>
  )
}

/** O cartão: a malha 2 × 1 com A embaixo à esquerda, B em cima à direita e as setas que valem. */
export function figuraRuas(config: Config): ReactNode {
  if (!config.card) return null
  const G = 124
  const X0 = 360
  const Y0 = 96
  const cols = config.cols
  const rows = config.rows
  const linhas: ReactNode[] = []
  for (let j = 0; j < rows; j++)
    linhas.push(
      <line
        key={`h${j}`}
        x1={X0}
        y1={Y0 + j * G}
        x2={X0 + (cols - 1) * G}
        y2={Y0 + j * G}
        stroke="#b9c1d0"
        strokeWidth="22"
        strokeLinecap="round"
      />,
    )
  for (let i = 0; i < cols; i++)
    linhas.push(
      <line
        key={`v${i}`}
        x1={X0 + i * G}
        y1={Y0}
        x2={X0 + i * G}
        y2={Y0 + (rows - 1) * G}
        stroke="#b9c1d0"
        strokeWidth="22"
        strokeLinecap="round"
      />,
    )
  const quadras: ReactNode[] = []
  for (let j = 0; j < rows - 1; j++)
    for (let i = 0; i < cols - 1; i++)
      quadras.push(
        <rect
          key={`q${i}-${j}`}
          x={X0 + i * G + 18}
          y={Y0 + j * G + 18}
          width={G - 36}
          height={G - 36}
          rx="12"
          fill="#cfe9d6"
          stroke="#9cd1b5"
          strokeWidth="3"
        />,
      )
  const bolas: ReactNode[] = []
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++)
      bolas.push(
        <circle
          key={`b${i}-${j}`}
          cx={X0 + i * G}
          cy={Y0 + j * G}
          r="14"
          fill="#fff"
          strokeWidth="4"
          style={{ stroke: M3_COR.ilha }}
        />,
      )
  const selo = (x: number, y: number, t: string) => (
    <g key={t}>
      <circle cx={x} cy={y} r="26" fill="#0f1a33" />
      <text
        x={x}
        y={y + 10}
        textAnchor="middle"
        style={{ fontFamily: M3_TEXTO.fontFamily, fontWeight: 800, fontSize: 30, fill: '#fff' }}
      >
        {t}
      </text>
    </g>
  )
  const ax = X0 + config.start[0] * G
  const ay = Y0 + config.start[1] * G
  const bx = X0 + config.goal[0] * G
  const by = Y0 + config.goal[1] * G
  return (
    <M3FiguraCartao
      label="Duas quadras lado a lado. A fica no canto de baixo, à esquerda. B fica no canto de cima, à direita. Só vale ir para a direita e para cima."
      pergunta="Só para a direita e para cima: quantos caminhos de A até B?"
    >
      {quadras}
      {linhas}
      {bolas}
      {selo(ax - 50, ay, 'A')}
      {selo(bx + 50, by, 'B')}
      <text
        x="808"
        y="226"
        textAnchor="middle"
        style={{ fontFamily: M3_TEXTO.fontFamily, fontWeight: 800, fontSize: 24, fill: '#3a1a9e' }}
      >
        Só vale
      </text>
      {(['R', 'U'] as const).map((k, i) => (
        <g key={k}>
          <rect x={760 + i * 96} y="104" width="78" height="78" rx="20" fill="#0f9a55" />
          <path
            d={SETA[k]}
            transform={`translate(${769 + i * 96} 113) scale(2.5)`}
            stroke="#fff"
            strokeWidth="2.8"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      ))}
    </M3FiguraCartao>
  )
}
