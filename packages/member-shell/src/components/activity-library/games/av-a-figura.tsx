'use client'

import { type FAISCA_BEAD_COLORS, faiscaShapeKey } from '@sistemazero/core/activity-games'
import { useState } from 'react'
import { cn } from '../../../lib/cn'
import {
  ANEL_ACESO,
  BALOO,
  BotaoDaCena,
  Cena,
  COR,
  Encolhe,
  FONTE_BALOO,
  IconeTique,
  Selo,
  SOMBRA_BOTAO,
} from './av-a-pecas'
import { BEAD_HEX } from './counting-games'
import { type FaiscaAvGameProps, useGuardarJeito } from './faisca-av-kit'

/**
 * Jogo 04 · A figura que cresce (protótipo `V04-FiguraCresce`): as figuras 1, 2 e 3 em L e a
 * malha para pintar a próxima (rodada 1 e o brinquedo do cartão); e o colar inventado (rodada 2):
 * um bloco de três contas que se repete, com a conta da bandeirinha da cor pedida.
 */

type Cell = readonly [number, number]

/** As casas de uma figura, desenhadas em quadradinhos (o canto embaixo à esquerda). */
function FiguraDeCasas({
  cells,
  cell,
  x0,
  base,
}: Readonly<{ cells: readonly Cell[]; cell: number; x0: number; base: number }>) {
  const minX = Math.min(...cells.map(([x]) => x))
  const maxY = Math.max(...cells.map(([, y]) => y))
  return (
    <>
      {cells.map(([x, y]) => (
        <rect
          key={`${x},${y}`}
          x={x0 + (x - minX) * cell + 2}
          y={base - (maxY - y + 1) * cell + 2}
          width={cell - 4}
          height={cell - 4}
          rx="6"
          fill={COR.azul}
          stroke="#1343b8"
          strokeWidth="3"
        />
      ))}
    </>
  )
}

const larguraDe = (cells: readonly Cell[], cell: number) =>
  cells.length
    ? (Math.max(...cells.map(([x]) => x)) - Math.min(...cells.map(([x]) => x)) + 1) * cell
    : cell

/** As figuras mostradas (1, 2, 3…), lado a lado e com o número embaixo. */
export function FigurasMostradas({
  shown,
  cell,
  gap,
  base,
  x0 = 0,
}: Readonly<{
  shown: readonly (readonly Cell[])[]
  cell: number
  gap: number
  base: number
  x0?: number
}>) {
  let x = x0
  return (
    <>
      {shown.map((cells, i) => {
        const w = larguraDe(cells, cell)
        const at = x
        x += w + gap
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: a ordem é o número da figura
          <g key={i}>
            <FiguraDeCasas cells={cells} cell={cell} x0={at} base={base} />
            <circle cx={at + w / 2} cy={base + 38} r="22" fill={COR.tinta} />
            <text
              x={at + w / 2}
              y={base + 47}
              textAnchor="middle"
              style={{ fontFamily: FONTE_BALOO }}
              fontWeight="800"
              fontSize="26"
              fill="#fff"
            >
              {i + 1}
            </text>
          </g>
        )
      })}
    </>
  )
}

export const larguraDasFiguras = (shown: readonly (readonly Cell[])[], cell: number, gap: number) =>
  shown.reduce((sum, cells) => sum + larguraDe(cells, cell), 0) + gap * (shown.length - 1)

const falaFiguras = (shown: readonly (readonly Cell[])[]) =>
  shown
    .map(
      (cells, i) =>
        `Figura ${i + 1}: ${cells.length === 1 ? 'um quadradinho' : `${cells.length} quadradinhos`}`,
    )
    .join('. ')

// ── A figura que cresce: pintar a próxima na malha ──────────────────────────────────────

export function MalhaView({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
}: FaiscaAvGameProps<'malha'>) {
  const pintada = new Set(play.painted.map(([x, y]) => `${x},${y}`))
  // As marcas do erro (como no canvas): a casa que falta fica com contorno verde tracejado e a
  // que sobra ganha um X vermelho. Vêm da conferência e somem quando a criança mexe de novo.
  const pintar = (x: number, y: number) => {
    const key = `${x},${y}`
    const painted = pintada.has(key)
      ? play.painted.filter(([a, b]) => `${a},${b}` !== key)
      : [...play.painted, [x, y] as [number, number]]
    onPlay({ ...play, painted })
    // No brinquedo do cartão ninguém confere: o Zappy avisa quando a figura ficou certa.
    if (
      mode === 'toy' &&
      faiscaShapeKey(painted).join(';') === faiscaShapeKey(config.target).join(';')
    )
      onSay(`Pintou a figura ${config.label}! Conte e escolha no cartão.`)
  }
  const largura = larguraDasFiguras(config.shown, 48, 50)
  const casa = 72
  const passo = 76
  return (
    <Cena
      cor="#eef4ff"
      className="@container/malha flex flex-wrap items-center justify-center gap-x-6 gap-y-4 px-3 py-3"
    >
      {/* No celular as figuras encolhem e a malha cresce: as casas são o que a criança toca. */}
      <div className="flex items-center gap-4">
        <svg
          role="img"
          aria-label={falaFiguras(config.shown)}
          viewBox="0 0 410 350"
          className="h-[350px] w-[410px] @max-[999px]/malha:h-[188px] @max-[999px]/malha:w-[220px]"
        >
          <rect
            x="2"
            y="2"
            width="406"
            height="346"
            rx="26"
            fill="#fff"
            stroke="#c4d5fb"
            strokeWidth="4"
          />
          <FigurasMostradas
            shown={config.shown}
            cell={48}
            gap={50}
            base={280}
            x0={(410 - largura) / 2}
          />
        </svg>
        <svg
          aria-hidden="true"
          width="56"
          height="40"
          viewBox="448 250 56 40"
          className="@max-[999px]/malha:hidden"
        >
          <path
            d="M452 270 h 44 M480 252 l 18 18 l -18 18"
            stroke="#46536e"
            strokeWidth="7"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="flex flex-col items-center gap-3">
        <div
          role="group"
          aria-label={`Malha da figura ${config.label}`}
          className="grid"
          style={{
            gridTemplateColumns: `repeat(${config.columns}, auto)`,
            gap: passo - casa,
            padding: 8,
            borderRadius: 22,
            background: '#fff',
            boxShadow: `0 0 0 3px ${COR.ilhaLinha}`,
          }}
        >
          {Array.from({ length: config.rows }, (_, y) =>
            Array.from({ length: config.columns }, (_, x) => {
              const on = pintada.has(`${x},${y}`)
              const falta = marks.has(`falta-${x}-${y}`)
              const sobra = marks.has(`sobra-${x}-${y}`)
              return (
                <button
                  // biome-ignore lint/suspicious/noArrayIndexKey: a casa é a identidade do botão
                  key={`${x},${y}`}
                  type="button"
                  disabled={disabled}
                  aria-pressed={on}
                  aria-label={`Casa linha ${y + 1} coluna ${x + 1}${on ? ', pintada' : ''}${falta ? ', faltou pintar' : ''}${sobra ? ', sobrando' : ''}`}
                  onClick={() => pintar(x, y)}
                  className="relative grid size-[72px] place-items-center disabled:cursor-default @max-[999px]/malha:size-[88px]"
                  style={{
                    borderRadius: 10,
                    background: on ? COR.azul : '#eef4ff',
                    boxShadow: on ? 'inset 0 0 0 3px #1343b8' : 'inset 0 0 0 2px #c4d5fb',
                    outline: falta ? `5px dashed ${COR.verde}` : undefined,
                    outlineOffset: falta ? -2 : undefined,
                    zIndex: falta || sobra ? 1 : undefined,
                    transition: 'background .15s',
                  }}
                >
                  {sobra ? (
                    <svg
                      data-sobra=""
                      width="40"
                      height="40"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        d="M5 5l14 14M19 5L5 19"
                        stroke={COR.vermelho}
                        strokeWidth="3.6"
                        strokeLinecap="round"
                      />
                    </svg>
                  ) : null}
                </button>
              )
            }),
          )}
        </div>
        <Selo>{config.label}</Selo>
      </div>
      <div
        role="status"
        aria-label={`Pintados: ${play.painted.length}`}
        className="flex items-center justify-center gap-3.5 @max-[999px]/malha:[zoom:0.7]"
        style={{
          width: 170,
          height: 120,
          borderRadius: 28,
          background: '#fff',
          boxShadow: SOMBRA_BOTAO,
        }}
      >
        <span
          style={{
            width: 46,
            height: 46,
            borderRadius: 10,
            background: COR.azul,
            boxShadow: 'inset 0 0 0 3px #1343b8',
          }}
        />
        <span style={{ ...BALOO, fontSize: 60, color: '#1343b8' }}>{play.painted.length}</span>
      </div>
    </Cena>
  )
}

// ── O colar inventado: o bloco de três que se repete ────────────────────────────────────

type BeadColor = (typeof FAISCA_BEAD_COLORS)[number]
/** As cores do canvas para o colar (o resto, as de sempre). */
const COR_DA_CONTA: Partial<Record<BeadColor, string>> = {
  vermelho: '#e0362c',
  azul: '#1b5cf3',
  amarelo: '#ffc02e',
}
const hexDa = (cor: BeadColor) => COR_DA_CONTA[cor] ?? BEAD_HEX[cor]
const FEMININO: Record<BeadColor, string> = {
  amarelo: 'amarela',
  azul: 'azul',
  verde: 'verde',
  rosa: 'rosa',
  roxo: 'roxa',
  vermelho: 'vermelha',
  laranja: 'laranja',
}

function Brilho({
  left,
  top,
  w,
  h,
}: Readonly<{ left: number; top: number; w: number; h: number }>) {
  return (
    <span
      aria-hidden="true"
      style={{
        position: 'absolute',
        left,
        top,
        width: w,
        height: h,
        borderRadius: '50%',
        background: '#fff',
        opacity: 0.45,
      }}
    />
  )
}

export function ColarCriarView({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
  round,
}: FaiscaAvGameProps<'colar'>) {
  const create = config.create ?? { length: 9, position: 7, color: 'vermelho' as const, colors: 2 }
  const bloco = play.filled
  const n = bloco.length || 1
  const at = (create.position - 1) % n
  const ways = config.ways ?? 1
  const [sel, setSel] = useState<number | null>(null)
  const [pincel, setPincel] = useState<BeadColor | null>(null)
  const [marcadoEm, setMarcadoEm] = useState<string | null>(null)
  const [guardar, locais, shake] = useGuardarJeito(config, round, onSay)
  const chave = bloco.join(',')
  const acesa = (locais.has(`conta-${at}`) && marcadoEm === chave) || marks.has(`conta-${at}`)

  const pintar = (i: number, cor: BeadColor, alterna: boolean) => {
    const filled = bloco.map((value, index) =>
      index === i ? (alterna && value === cor ? null : cor) : value,
    )
    onPlay({ ...play, filled })
  }
  const tocarConta = (i: number) => {
    if (pincel) {
      pintar(i, pincel, true)
      setSel(i)
      return
    }
    setSel(i)
    onSay('Agora toque numa cor.')
  }
  const tocarCor = (cor: BeadColor) => {
    onSay(cor)
    setPincel(cor)
    if (sel !== null) {
      pintar(sel, cor, false)
      setSel(null)
    }
  }
  const guardarColar = () => {
    const ok = guardar(
      play,
      play,
      round.found.length + 1 < ways
        ? 'Deu certo! Faça outro colar que também dá certo.'
        : undefined,
    )
    setMarcadoEm(ok ? null : chave)
  }

  const contas = Array.from({ length: create.length }, (_, i) => bloco[i % n] ?? null)
  const grupos = Math.ceil(create.length / n)
  return (
    <Cena
      cor="#eef4ff"
      className="@container/colar flex flex-col items-center gap-5 px-3 pt-4 pb-5"
    >
      <div className="flex w-full flex-wrap items-center justify-center gap-x-8 gap-y-4 @max-[350px]/colar:[zoom:0.72]">
        <div
          role="group"
          aria-label="O bloco do colar"
          className="flex items-center justify-center gap-[18px]"
          style={{
            width: 376,
            height: 150,
            boxSizing: 'border-box',
            borderRadius: 30,
            background: '#fff',
            border: '5px dashed #ffc02e',
          }}
        >
          {bloco.map((cor, i) => {
            const luz = acesa && i === at
            return (
              <button
                // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade da conta
                key={i}
                type="button"
                disabled={disabled}
                aria-pressed={sel === i}
                aria-label={`Conta ${i + 1} do bloco, ${cor ? FEMININO[cor] : 'vazia'}`}
                onClick={() => tocarConta(i)}
                className={cn('relative active:translate-y-1', luz && 'fg-wrong')}
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: '50%',
                  background: cor ? hexDa(cor) : '#fff',
                  boxShadow: luz
                    ? ANEL_ACESO
                    : sel === i
                      ? '0 0 0 6px #ffc02e, 0 6px 0 6px #b98100'
                      : cor
                        ? '0 6px 0 rgba(15,26,51,.25)'
                        : `inset 0 0 0 4px ${COR.cinza}, 0 6px 0 ${COR.borda}`,
                }}
              >
                <Brilho left={22} top={16} w={22} h={14} />
              </button>
            )
          })}
        </div>
        <div className="flex flex-col items-center gap-4">
          <div role="group" aria-label="Cores" className="flex gap-5">
            {config.colors.map((cor) => (
              <button
                key={cor}
                type="button"
                disabled={disabled}
                aria-pressed={pincel === cor}
                aria-label={`Cor ${FEMININO[cor]}`}
                onClick={() => tocarCor(cor)}
                className="grid place-items-center active:translate-y-1"
                style={{
                  width: 88,
                  height: 88,
                  borderRadius: 26,
                  background: hexDa(cor),
                  boxShadow:
                    pincel === cor
                      ? '0 0 0 6px #0f1a33, 0 7px 0 6px #0f1a33'
                      : '0 7px 0 rgba(15,26,51,.3)',
                }}
              >
                {pincel === cor ? (
                  <svg width="44" height="44" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M3 21l3.5-1 11-11-2.5-2.5-11 11zM14 5.5l2.5 2.5 2-2a1.8 1.8 0 0 0-2.5-2.5z"
                      fill="#fff"
                      stroke="#0f1a33"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : null}
              </button>
            ))}
          </div>
          <BotaoDaCena
            label="Guardar"
            disabled={disabled}
            onClick={guardarColar}
            icon={<IconeTique />}
          >
            Guardar
          </BotaoDaCena>
        </div>
        <ol aria-label="Colares achados" className="m-0 flex list-none gap-[18px] p-0">
          {Array.from({ length: ways }, (_, i) => {
            const achado = round.found[i]
            const cores = achado?.mechanic === 'colar' ? achado.filled : null
            const treme = shake === i || marks.has(`achado-${i}`)
            return (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a ordem em que achou
                key={i}
                aria-label={
                  cores
                    ? `Colar ${i + 1}: ${cores.map((c) => (c ? FEMININO[c] : 'vazia')).join(', ')}`
                    : `Colar ${i + 1}: vazio`
                }
                className={cn('flex items-center justify-center gap-1.5', treme && 'fg-wrong')}
                style={{
                  width: 150,
                  height: 140,
                  boxSizing: 'border-box',
                  borderRadius: 26,
                  background: cores ? '#fff' : 'rgba(255,255,255,.5)',
                  border: `4px ${cores ? 'solid' : 'dashed'} ${cores ? COR.verde : COR.cinza}`,
                }}
              >
                {cores?.map((c, k) => (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade
                    key={k}
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: '50%',
                      background: c ? hexDa(c) : '#fff',
                      boxShadow: 'inset 0 0 0 3px rgba(15,26,51,.25)',
                    }}
                  />
                ))}
              </li>
            )
          })}
        </ol>
      </div>
      <Encolhe largura={1080} altura={256}>
        <div className="relative w-full pt-[96px]">
          <svg
            aria-hidden="true"
            width="100%"
            height="60"
            viewBox="0 0 1080 60"
            preserveAspectRatio="none"
            style={{ position: 'absolute', left: 0, top: 120 }}
          >
            <path
              d="M6 4 C 180 46, 900 46, 1074 4"
              stroke="#8a5a2b"
              strokeWidth="5"
              fill="none"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <ol
            aria-label="O colar"
            className="relative m-0 flex list-none justify-between gap-2 p-0"
          >
            {Array.from({ length: grupos }, (_, g) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a ordem é a identidade do bloco
              <li key={g} className="flex flex-1 flex-col items-stretch">
                <ol className="m-0 flex list-none justify-around p-0">
                  {contas.slice(g * n, g * n + n).map((cor, j) => {
                    const i = g * n + j
                    const marcada = i === create.position - 1
                    const queda = Math.round(
                      Math.sin((i / Math.max(1, create.length - 1)) * Math.PI) * 22,
                    )
                    return (
                      <li
                        key={i}
                        aria-label={`Conta ${i + 1}${cor ? `, ${FEMININO[cor]}` : ''}${marcada ? ', com a bandeirinha' : ''}`}
                        className="relative"
                        style={{ width: 82, height: 112, marginTop: queda }}
                      >
                        {marcada ? (
                          <svg
                            aria-hidden="true"
                            width="70"
                            height="110"
                            viewBox="0 0 70 130"
                            style={{ position: 'absolute', left: 34, top: -106 }}
                          >
                            <rect x="8" y="10" width="6" height="120" fill="#46536e" />
                            <path
                              d="M14 12 L 66 28 L 14 46 Z"
                              fill="#cf3f36"
                              stroke="#9e2a22"
                              strokeWidth="3"
                              strokeLinejoin="round"
                            />
                          </svg>
                        ) : null}
                        <span
                          key={`${cor}`}
                          className={cn(cor && 'fg-pop', marcada && acesa && 'fg-wrong')}
                          style={{
                            position: 'absolute',
                            left: 0,
                            top: 0,
                            width: 82,
                            height: 82,
                            borderRadius: '50%',
                            boxSizing: 'border-box',
                            background: cor ? hexDa(cor) : '#fff',
                            border: cor ? 0 : `4px dashed ${COR.cinza}`,
                            boxShadow: marcada
                              ? acesa
                                ? ANEL_ACESO
                                : `0 0 0 5px ${COR.vermelho}`
                              : 'none',
                            zIndex: 2,
                          }}
                        >
                          <Brilho left={18} top={12} w={20} h={12} />
                        </span>
                        <span
                          aria-hidden="true"
                          style={{
                            ...BALOO,
                            position: 'absolute',
                            left: 21,
                            top: 86,
                            width: 40,
                            textAlign: 'center',
                            fontSize: 24,
                            color: marcada ? COR.vermelho : '#46536e',
                          }}
                        >
                          {i + 1}
                        </span>
                      </li>
                    )
                  })}
                </ol>
                <span
                  aria-hidden="true"
                  style={{
                    height: 14,
                    margin: '4px 10px 0',
                    border: `5px ${g === 0 ? 'solid' : 'dashed'} #ffc02e`,
                    borderTop: 0,
                    borderRadius: '0 0 6px 6px',
                  }}
                />
              </li>
            ))}
          </ol>
        </div>
      </Encolhe>
    </Cena>
  )
}
