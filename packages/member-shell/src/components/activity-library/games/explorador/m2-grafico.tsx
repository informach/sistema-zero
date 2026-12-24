'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import type {
  EXPLORADOR_BRINQUEDOS,
  EXPLORADOR_FRUTAS,
} from '@sistemazero/core/activity-games/explorador/m2'
import { type CSSProperties, type ReactNode, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import {
  BALOO,
  Cartas,
  maiuscula,
  NUNITO,
  Pergunta,
  palavra,
  palavraF,
  TINTA,
  useTreme,
  VERDE,
} from './m2-comum'
import type { ExploradorGameProps } from './tipos'

/**
 * E08 · A tabela da turma (protótipo `E08-Tabela`).
 * - Objeto: os 10 cartões de voto (rostinho e fruta) vão para a coluna da fruta (arrastar ou
 *   tocar-e-tocar; o voto na coluna errada treme e volta). Com todos no gráfico, as cartas: “Por
 *   quantos votos a maçã ganhou da banana?”.
 * - Desenho: o gráfico deitado de figurinhas, cada uma vale 2 crianças (a legenda); a criança completa
 *   a linha da banana e aperta Conferir.
 * - Brinquedo do cartão: a tabela meninas/meninos × brinquedos; tocar na coluna junta as duas casas.
 */

type Fruta = (typeof EXPLORADOR_FRUTAS)[number]
type Brinquedo = (typeof EXPLORADOR_BRINQUEDOS)[number]

const NOME_FRUTA: Record<Fruta, string> = {
  maca: 'maçã',
  banana: 'banana',
  uva: 'uva',
  laranja: 'laranja',
}

function FrutaForma({ fruta }: Readonly<{ fruta: Fruta }>) {
  if (fruta === 'maca')
    return (
      <>
        <path
          d="M30 16 C 14 6, 4 24, 8 38 C 12 54, 24 58, 30 54 C 36 58, 48 54, 52 38 C 56 24, 46 6, 30 16z"
          fill="#e23b3b"
          stroke="#8e1f1f"
          strokeWidth="2.5"
        />
        <path
          d="M30 16 q 2 -8 6 -12"
          stroke="#6b3e1f"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
        />
        <ellipse cx="40" cy="8" rx="8" ry="4" fill="#45a85f" transform="rotate(-25 40 8)" />
      </>
    )
  if (fruta === 'banana')
    return (
      <>
        <path
          d="M12 12 Q 12 46 48 52 Q 56 52 54 46 Q 26 40 22 10 Z"
          fill="#ffd23f"
          stroke="#b98100"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M12 12 L 14 5 L 22 10"
          fill="#6b3e1f"
          stroke="#6b3e1f"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </>
    )
  if (fruta === 'uva')
    return (
      <>
        <path d="M30 10 V 3" stroke="#6b3e1f" strokeWidth="4" strokeLinecap="round" />
        {(
          [
            [21, 17],
            [39, 17],
            [12, 30],
            [30, 30],
            [48, 30],
            [21, 43],
            [39, 43],
            [30, 55],
          ] as const
        ).map(([x, y]) => (
          <circle
            key={`${x},${y}`}
            cx={x}
            cy={y}
            r="8.5"
            fill="#7d3cc8"
            stroke="#4b1f85"
            strokeWidth="2"
          />
        ))}
      </>
    )
  return (
    <>
      <circle cx="30" cy="33" r="23" fill="#ff8a1f" stroke="#b45a07" strokeWidth="3" />
      <circle cx="24" cy="27" r="3" fill="#ffc27a" />
      <ellipse cx="38" cy="9" rx="9" ry="4.5" fill="#45a85f" transform="rotate(-20 38 9)" />
    </>
  )
}

export function FrutaSvg({ fruta, className }: Readonly<{ fruta: Fruta; className?: string }>) {
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true" className={className}>
      <FrutaForma fruta={fruta} />
    </svg>
  )
}

function BrinquedoForma({ item }: Readonly<{ item: Brinquedo }>) {
  if (item === 'bola')
    return (
      <>
        <circle cx="30" cy="30" r="22" fill="#fff" stroke={TINTA} strokeWidth="3" />
        <path d="M30 19 L40 26 L36 38 L24 38 L20 26 Z" fill={TINTA} />
        <path
          d="M30 19 V 8 M40 26 L51 22 M36 38 L43 48 M24 38 L17 48 M20 26 L9 22"
          stroke={TINTA}
          strokeWidth="2.5"
        />
      </>
    )
  if (item === 'pipa')
    return (
      <>
        <path
          d="M30 4 L50 26 L30 48 L10 26 Z"
          fill="#f368a6"
          stroke={TINTA}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M30 4 V 48 M10 26 H 50" stroke={TINTA} strokeWidth="2" />
        <path d="M30 48 q 6 4 0 8 q -6 4 0 4" stroke={TINTA} strokeWidth="2.5" fill="none" />
      </>
    )
  return (
    <>
      <rect
        x="8"
        y="8"
        width="44"
        height="44"
        rx="10"
        fill="#1b5cf3"
        stroke={TINTA}
        strokeWidth="3"
      />
      {(
        [
          [19, 19],
          [41, 19],
          [30, 30],
          [19, 41],
          [41, 41],
        ] as const
      ).map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r="4.5" fill="#fff" />
      ))}
    </>
  )
}

function BrinquedoSvg({ item, className }: Readonly<{ item: Brinquedo; className?: string }>) {
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true" className={className}>
      <BrinquedoForma item={item} />
    </svg>
  )
}

/** Menina (cabelo comprido, laço) ou menino (cabelo curto), para a tabela. */
function PessoaForma({ menina }: Readonly<{ menina: boolean }>) {
  return menina ? (
    <>
      <path d="M12 34 C 10 14, 50 14, 48 34 L 50 54 L 10 54 Z" fill="#6b3e1f" />
      <circle cx="30" cy="32" r="16" fill="#f1c39a" stroke={TINTA} strokeWidth="2.5" />
      <path d="M14 30 C 16 14, 44 14, 46 30 Q 30 22 14 30 Z" fill="#6b3e1f" />
      <path
        d="M40 14 l8 -6 l2 10 z M40 14 l-2 -10 l10 4 z"
        fill="#f368a6"
        stroke={TINTA}
        strokeWidth="1.5"
      />
      <circle cx="24" cy="34" r="2.2" fill={TINTA} />
      <circle cx="36" cy="34" r="2.2" fill={TINTA} />
      <path
        d="M24 40 Q30 45 36 40"
        stroke={TINTA}
        strokeWidth="2.2"
        fill="none"
        strokeLinecap="round"
      />
    </>
  ) : (
    <>
      <circle cx="30" cy="32" r="16" fill="#c98a5a" stroke={TINTA} strokeWidth="2.5" />
      <path d="M14 30 C 14 12, 46 12, 46 30 Q 36 22 30 24 Q 22 22 14 30 Z" fill={TINTA} />
      <circle cx="24" cy="34" r="2.2" fill={TINTA} />
      <circle cx="36" cy="34" r="2.2" fill={TINTA} />
      <path
        d="M24 40 Q30 45 36 40"
        stroke={TINTA}
        strokeWidth="2.2"
        fill="none"
        strokeLinecap="round"
      />
    </>
  )
}

const PELE = [
  '#f6c89a',
  '#c98a5a',
  '#8a5a3a',
  '#f1d2b0',
  '#e0a878',
  '#6b4423',
  '#f6c89a',
  '#d9a06e',
  '#a06a42',
  '#f1d2b0',
]
const CABELO = [
  '#2b1a0f',
  '#f2c14e',
  '#0f1a33',
  '#b5501f',
  '#6b3e1f',
  '#0f1a33',
  '#d9342b',
  '#2b1a0f',
  '#0f1a33',
  '#8a5a2b',
]

/** O cartão de voto: o rostinho da criança e a fruta que ela escolheu. */
function VotoSvg({
  index,
  fruta,
  className,
}: Readonly<{ index: number; fruta: Fruta; className?: string }>) {
  const cx = 36
  const cy = 38
  const r = 25
  return (
    <svg
      viewBox="0 0 140 72"
      aria-hidden="true"
      className={className}
      preserveAspectRatio="xMidYMid meet"
    >
      <circle cx={cx} cy={cy} r={r} fill={PELE[index % 10]} stroke={TINTA} strokeWidth="2.5" />
      <path
        d={`M${cx - r} ${cy - 2} A${r} ${r} 0 0 1 ${cx + r} ${cy - 2} Q${cx} ${cy - r * 0.45} ${cx - r} ${cy - 2} Z`}
        fill={CABELO[index % 10]}
        stroke={TINTA}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx={cx - r * 0.35} cy={cy + r * 0.12} r={r * 0.11} fill={TINTA} />
      <circle cx={cx + r * 0.35} cy={cy + r * 0.12} r={r * 0.11} fill={TINTA} />
      <path
        d={`M${cx - r * 0.35} ${cy + r * 0.45} Q${cx} ${cy + r * 0.75} ${cx + r * 0.35} ${cy + r * 0.45}`}
        stroke={TINTA}
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />
      <svg x="76" y="8" width="56" height="56" viewBox="0 0 60 60">
        <FrutaForma fruta={fruta} />
      </svg>
    </svg>
  )
}

/** A figurinha do gráfico (o rostinho no quadrado amarelo); com `dois`, o selo “2”. */
function Figurinha({ dois, valor = 2 }: Readonly<{ dois?: boolean; valor?: number }>) {
  return (
    <span className="relative block h-full w-full">
      <svg viewBox="0 0 66 66" aria-hidden="true" className="h-full w-full">
        <rect
          x="3"
          y="3"
          width="60"
          height="60"
          rx="14"
          fill="#ffe08a"
          stroke={TINTA}
          strokeWidth="3"
        />
        <circle cx="33" cy="35" r="17" fill="#f6c89a" stroke={TINTA} strokeWidth="2.5" />
        <path d="M16 33 A17 17 0 0 1 50 33 Q33 26 16 33 Z" fill="#6b3e1f" />
        <circle cx="27" cy="37" r="2.2" fill={TINTA} />
        <circle cx="39" cy="37" r="2.2" fill={TINTA} />
        <path
          d="M27 43 Q33 48 39 43"
          stroke={TINTA}
          strokeWidth="2.2"
          fill="none"
          strokeLinecap="round"
        />
      </svg>
      {dois ? (
        <span
          className="sz-display absolute -top-2 -right-2 grid size-[28px] place-items-center rounded-full text-[18px] font-extrabold text-white"
          style={{ background: '#cf3f36', boxShadow: '0 0 0 2px #fff' }}
        >
          {valor}
        </span>
      ) : null}
    </span>
  )
}

export function GraficoJogo(props: ExploradorGameProps<'grafico'>) {
  if (props.config.stage === 'desenho') return <Pictograma {...props} />
  if (props.config.stage === 'brinquedo') return <Tabela {...props} />
  return <Colunas {...props} />
}

// ── Objeto: o gráfico de colunas com os votos ──

function Colunas({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'grafico'>) {
  const fruits = config.fruits ?? []
  const votes = config.votes ?? []
  const [sel, setSel] = useState<number | null>(null)
  const [treme, tremer] = useTreme<number>()
  const drag = useFaiscaDrag((item, target) => {
    if (target.startsWith('coluna-')) levar(Number(item), Number(target.slice(7)))
  })
  const contagem = fruits.map((_, j) => play.placed.filter((column) => column === j).length)
  const altura = Math.max(4, ...contagem)
  const prontos = play.placed.every((column) => column !== null)
  const diferenca = marks.has('diferenca') && prontos
  const versus = config.versus ?? 1
  const ganhou = contagem.indexOf(Math.max(...contagem))

  function levar(voto: number, coluna: number) {
    if (disabled || play.placed[voto] !== null) return
    const fruta = fruits[votes[voto] ?? 0] ?? 'maca'
    setSel(null)
    if (votes[voto] !== coluna) {
      tremer(voto)
      onSay(`Esse voto é de ${NOME_FRUTA[fruta]}. Leve para a coluna da ${NOME_FRUTA[fruta]}.`)
      return
    }
    const placed = play.placed.map((column, index) => (index === voto ? coluna : column))
    const falta = placed.filter((column) => column === null).length
    onPlay({ ...play, placed })
    onSay(
      falta
        ? `Isso! ${falta === 1 ? 'Falta um voto' : `Faltam ${palavra(falta)} votos`}.`
        : `Pronto! Qual fruta ganhou? Por quantos votos a mais que a ${NOME_FRUTA[fruits[versus] ?? 'banana']}?`,
    )
  }
  function tocaColuna(coluna: number) {
    if (sel === null) {
      onSay('Toque primeiro num cartão de voto.')
      return
    }
    levar(sel, coluna)
  }

  const H = 'var(--h)'
  return (
    <div className="@container w-full py-1">
      <div className="flex flex-col gap-4 @min-[48rem]:flex-row @min-[48rem]:items-start">
        <div className="flex min-w-0 flex-1 gap-2 [--h:52px] @min-[40rem]:[--h:72px]">
          <div
            className="relative w-7 shrink-0"
            style={{ height: `calc(${altura} * ${H} + 16px)` }}
          >
            {Array.from({ length: altura }, (_, k) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: posições fixas do desenho
                key={k}
                aria-hidden="true"
                className="sz-display absolute right-0 text-[22px] font-extrabold"
                style={{ bottom: `calc(${k + 1} * ${H} - 14px)`, color: VERDE.main }}
              >
                {k + 1}
              </span>
            ))}
          </div>
          <div
            className="relative grid min-w-0 flex-1 gap-2"
            style={{ gridTemplateColumns: `repeat(${fruits.length}, 1fr)` }}
          >
            {Array.from({ length: altura }, (_, k) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: posições fixas do desenho
                key={k}
                aria-hidden="true"
                className="pointer-events-none absolute right-0 left-0 border-t-2 border-dashed"
                style={{ top: `calc(${altura - k - 1} * ${H} + 8px)`, borderColor: '#bfe3cf' }}
              />
            ))}
            {diferenca ? (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-0 z-20 border-t-[5px] border-dashed"
                style={{
                  top: `calc(${altura - (contagem[versus] ?? 0)} * ${H} + 6px)`,
                  width: `${((Math.max(ganhou, versus) + 1) / fruits.length) * 100}%`,
                  borderColor: '#cf3f36',
                }}
              />
            ) : null}
            {fruits.map((fruta, j) => {
              const pilha = play.placed
                .map((column, index) => (column === j ? index : -1))
                .filter((index) => index >= 0)
              return (
                <div key={fruta} className="flex min-w-0 flex-col gap-2">
                  <button
                    type="button"
                    data-fg-drop={`coluna-${j}`}
                    aria-label={`Coluna da ${NOME_FRUTA[fruta]}`}
                    disabled={disabled}
                    onClick={() => tocaColuna(j)}
                    className="relative flex flex-col-reverse items-stretch rounded-[18px] px-[6%] pb-2"
                    style={{
                      height: `calc(${altura} * ${H} + 16px)`,
                      background: sel !== null ? 'rgba(11,122,84,.1)' : 'transparent',
                      boxShadow:
                        sel !== null ? `inset 0 0 0 3px ${VERDE.main}` : 'inset 0 0 0 2px #d5ecdf',
                    }}
                  >
                    {pilha.map((voto, k) => (
                      <span
                        key={voto}
                        role="img"
                        aria-label={`Na coluna: voto de ${NOME_FRUTA[fruta]}`}
                        className="fg-pop flex shrink-0 items-center justify-center"
                        style={{ height: H }}
                      >
                        <span
                          className="block h-[88%] w-full rounded-xl bg-white"
                          style={{
                            boxShadow:
                              diferenca && j === ganhou && k === (contagem[versus] ?? 0)
                                ? '0 0 0 4px #cf3f36'
                                : `0 0 0 2.5px ${TINTA}`,
                          }}
                        >
                          <VotoSvg index={voto} fruta={fruta} className="h-full w-full" />
                        </span>
                      </span>
                    ))}
                  </button>
                  <div
                    className="sz-display flex h-[64px] flex-col items-center justify-center rounded-[18px] bg-white text-[16px] font-extrabold @min-[40rem]:flex-row @min-[40rem]:gap-1 @min-[40rem]:text-[18px]"
                    style={{ boxShadow: `0 0 0 3px ${VERDE.linha}`, color: VERDE.texto }}
                  >
                    <FrutaSvg
                      fruta={fruta}
                      className="size-[34px] shrink-0 @min-[40rem]:size-[34px]"
                    />
                    {NOME_FRUTA[fruta]}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
        <div className="flex flex-col items-center gap-3 @min-[48rem]:w-[330px]">
          {prontos ? (
            <>
              <Pergunta className="text-center">
                Qual fruta ganhou? Ela tem quantos votos a mais que a{' '}
                {NOME_FRUTA[fruits[versus] ?? 'banana']}?
              </Pergunta>
              <Cartas
                options={config.options ?? []}
                value={play.answer}
                disabled={disabled}
                marks={marks}
                onPick={(answer) => onDecide?.({ ...play, answer })}
                className="@min-[48rem]:max-w-[300px]"
              />
            </>
          ) : (
            <div className="grid w-full grid-cols-3 gap-3 @min-[48rem]:grid-cols-2">
              {votes.map((vote, voto) => {
                if (play.placed[voto] !== null) return null
                const fruta = fruits[vote] ?? 'maca'
                const on = sel === voto
                const bound = drag.bind(String(voto), disabled)
                return (
                  <button
                    // biome-ignore lint/suspicious/noArrayIndexKey: posições fixas do desenho
                    key={`${voto}-${fruta}`}
                    type="button"
                    aria-label={`Voto: ${NOME_FRUTA[fruta]}`}
                    aria-pressed={on}
                    disabled={disabled}
                    {...bound}
                    onClick={drag.tap(() => {
                      setSel(voto)
                      onSay('Agora toque na coluna da fruta.')
                    })}
                    className={cn(
                      'h-[64px] touch-none rounded-2xl bg-white transition @min-[48rem]:h-[72px]',
                      treme === voto && 'fg-wrong',
                    )}
                    style={{
                      boxShadow: on
                        ? '0 0 0 5px #ffc02e, 0 5px 0 5px #b98100'
                        : `0 0 0 3px ${TINTA}`,
                      transform: on ? 'scale(1.05)' : undefined,
                      ...bound.style,
                    }}
                  >
                    <VotoSvg index={voto} fruta={fruta} className="h-full w-full" />
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Desenho: o gráfico deitado de figurinhas ──

function Pictograma({ config, play, disabled, marks, onPlay }: ExploradorGameProps<'grafico'>) {
  const picto = config.pictogram ?? { scale: 2, rows: [], fill: 0, children: 0, bank: 0 }
  const fruta = picto.rows[picto.fill]?.fruit ?? 'banana'
  const dois = marks.has('vale')
  const drag = useFaiscaDrag(
    (item, target) => {
      if (item === 'banco' && target === 'linha') dar()
      if (item.startsWith('na-') && target === 'banco') tirar()
    },
    { pode: (item, alvo) => alvo === (item === 'banco' ? 'linha' : 'banco') },
  )
  const soltas = picto.bank - play.stickers

  function dar() {
    if (disabled || soltas <= 0) return
    onPlay({ ...play, stickers: play.stickers + 1 })
  }
  function tirar() {
    if (disabled || play.stickers <= 0) return
    onPlay({ ...play, stickers: play.stickers - 1 })
  }

  const tamanho = 'size-[56px] @min-[40rem]:size-[62px]'
  const linha = (index: number, n: number): ReactNode =>
    Array.from({ length: n }, (_, k) => (
      <span
        // biome-ignore lint/suspicious/noArrayIndexKey: figurinhas iguais, em fila
        key={k}
        role="img"
        aria-label={`Figurinha da ${NOME_FRUTA[picto.rows[index]?.fruit ?? 'maca']}`}
        className={cn('shrink-0', tamanho)}
      >
        <Figurinha dois={dois} valor={picto.scale} />
      </span>
    ))

  return (
    <div className="@container w-full py-1">
      <div className="flex flex-col gap-3 @min-[40rem]:gap-4">
        <div className="flex items-center justify-between gap-3 @min-[40rem]:flex-wrap @min-[40rem]:items-start">
          <div className="flex min-w-0 flex-col gap-1">
            <span
              className="sz-display hidden text-[26px] font-extrabold @min-[40rem]:inline"
              style={{ color: VERDE.texto }}
            >
              Frutas da turma
            </span>
            <span
              className="text-[18px] leading-[1.15] font-black @min-[40rem]:text-[22px] @min-[40rem]:leading-normal"
              style={{ color: TINTA }}
            >
              Na turma, {picto.children} crianças escolheram {NOME_FRUTA[fruta]}.
            </span>
          </div>
          <div
            role="img"
            aria-label={`Legenda: cada figurinha vale ${palavraF(picto.scale)} crianças`}
            className={cn(
              'flex shrink-0 items-center gap-2 rounded-[20px] bg-white px-2.5 py-2 @min-[40rem]:gap-3 @min-[40rem]:rounded-[24px] @min-[40rem]:px-4 @min-[40rem]:py-2.5',
              marks.has('legenda') && 'animate-pulse',
            )}
            style={{ boxShadow: '0 0 0 4px #ffc02e, 0 6px 0 4px #b98100' }}
          >
            <span className="size-[44px] shrink-0 @min-[40rem]:size-[58px]">
              <Figurinha />
            </span>
            <span
              className="sz-display text-[22px] leading-[1.05] font-extrabold @min-[40rem]:text-[30px]"
              style={{ color: TINTA }}
            >
              = {picto.scale} crianças
            </span>
          </div>
        </div>
        <div className="flex flex-col gap-3 @min-[48rem]:flex-row @min-[48rem]:items-start @min-[48rem]:gap-4">
          <div className="flex min-w-0 flex-1 flex-col gap-2 @min-[40rem]:gap-3">
            {picto.rows.map((row, index) => {
              const vazia = index === picto.fill
              return (
                <div key={row.fruit} className="flex items-center gap-2 @min-[40rem]:gap-2.5">
                  <div
                    className="sz-display flex h-[68px] w-[76px] shrink-0 flex-col items-center justify-center rounded-[16px] bg-white text-[15px] leading-none font-extrabold @min-[40rem]:h-[84px] @min-[40rem]:w-[160px] @min-[40rem]:flex-row @min-[40rem]:gap-2 @min-[40rem]:rounded-[18px] @min-[40rem]:text-[22px] @min-[40rem]:leading-normal"
                    style={{ boxShadow: `0 0 0 3px ${VERDE.linha}`, color: VERDE.texto }}
                  >
                    <FrutaSvg
                      fruta={row.fruit}
                      className="size-[34px] shrink-0 @min-[40rem]:size-[48px]"
                    />
                    {NOME_FRUTA[row.fruit]}
                  </div>
                  {vazia ? (
                    <div
                      data-fg-drop="linha"
                      aria-label={`Fileira da ${NOME_FRUTA[row.fruit]}`}
                      role="group"
                      className="flex min-h-[68px] min-w-0 flex-1 flex-wrap items-center gap-1.5 rounded-[16px] p-1.5 @min-[40rem]:min-h-[84px] @min-[40rem]:gap-2 @min-[40rem]:rounded-[18px] @min-[40rem]:p-2.5"
                      style={{ background: '#fff8dc', boxShadow: 'inset 0 0 0 3px #ffc02e' }}
                    >
                      {Array.from({ length: play.stickers }, (_, k) => {
                        const bound = drag.bind(`na-${k}`, disabled)
                        return (
                          <button
                            // biome-ignore lint/suspicious/noArrayIndexKey: figurinhas iguais, em fila
                            key={k}
                            type="button"
                            aria-label={`Figurinha na ${NOME_FRUTA[row.fruit]}, toque para tirar`}
                            disabled={disabled}
                            {...bound}
                            onClick={drag.tap(tirar)}
                            className={cn('fg-pop shrink-0 touch-none', tamanho)}
                            style={bound.style}
                          >
                            <Figurinha dois={dois} valor={picto.scale} />
                          </button>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 px-1.5 @min-[40rem]:gap-2 @min-[40rem]:px-2.5">
                      {linha(index, row.stickers)}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          <div
            data-fg-drop="banco"
            className="flex flex-col items-center gap-1.5 @min-[48rem]:w-[230px] @min-[48rem]:gap-2"
          >
            <span
              className="text-[16px] font-black @min-[40rem]:text-[18px]"
              style={{ color: '#46536e' }}
            >
              Figurinhas
            </span>
            <div className="flex flex-wrap justify-center gap-2 @min-[48rem]:grid @min-[48rem]:grid-cols-3 @min-[48rem]:gap-2.5">
              {Array.from({ length: soltas }, (_, k) => {
                const bound = drag.bind('banco', disabled)
                return (
                  <button
                    // biome-ignore lint/suspicious/noArrayIndexKey: figurinhas iguais, no monte
                    key={k}
                    type="button"
                    aria-label={`Figurinha, toque para pôr na ${NOME_FRUTA[fruta]}`}
                    disabled={disabled}
                    {...bound}
                    onClick={drag.tap(dar)}
                    className={cn('shrink-0 touch-none', tamanho)}
                    style={k === soltas - 1 ? bound.style : undefined}
                  >
                    <Figurinha />
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Brinquedo do cartão: a tabela de dupla entrada ──

function Tabela({
  config,
  play,
  disabled,
  mode = 'play',
  marks,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'grafico'>) {
  const table = config.table ?? { columns: [], girls: [], boys: [], ask: 0 }
  const toy = mode === 'toy'
  const [marca, setMarca] = useState<string | null>(null)
  const [juntou, setJuntou] = useState(false)
  const [errada, setErrada] = useState<number | null>(null)
  const linhas = [
    ['meninas', table.girls],
    ['meninos', table.boys],
  ] as const
  const total = (table.girls[table.ask] ?? 0) + (table.boys[table.ask] ?? 0)

  function tocar(chave: string, coluna: number | null) {
    setMarca(chave)
    if (coluna !== null) {
      const g = table.girls[coluna] ?? 0
      const b = table.boys[coluna] ?? 0
      const nome = maiuscula(table.columns[coluna] ?? '')
      if (coluna === table.ask) {
        setJuntou(true)
        onSay(`${nome}: ${g} meninas e ${b} meninos. Juntei as bolinhas: conte!`)
      } else {
        setJuntou(false)
        onSay(`${nome}: ${g} meninas e ${b} meninos.`)
      }
      return
    }
    setJuntou(false)
    const valores = (chave === 'meninas' ? table.girls : table.boys)
      .join(', ')
      .replace(/, (\d+)$/, ' e $1')
    onSay(`${maiuscula(chave)}: ${valores}.`)
  }
  function escolher(n: number) {
    if (!toy) {
      onDecide?.({ ...play, answer: n })
      return
    }
    onPlay({ ...play, answer: n })
    if (n === total) {
      setErrada(null)
      onSay('Juntou as duas casas! Volte ao cartão e escolha.')
      return
    }
    setErrada(n)
    onSay(
      n === (table.girls[table.ask] ?? -1)
        ? `${maiuscula(palavra(n))} são só as meninas. E os meninos?`
        : n === (table.boys[table.ask] ?? -1)
          ? `${maiuscula(palavra(n))} são só os meninos. E as meninas?`
          : 'Toque na coluna e junte as duas casas.',
    )
  }

  const anel = (on: boolean): CSSProperties => ({
    background: on ? '#fff3c4' : VERDE.casa,
    boxShadow: on
      ? '0 0 0 5px #ffc02e, 0 6px 0 5px #b98100'
      : `0 0 0 3px ${VERDE.linha}, 0 6px 0 3px #7cbf9d`,
    color: VERDE.texto,
  })
  return (
    <div className="@container w-full py-1">
      <div className="flex flex-col gap-3 @min-[48rem]:flex-row @min-[48rem]:items-start @min-[48rem]:gap-5">
        <div className="flex min-w-0 flex-1 flex-col gap-3 @min-[40rem]:gap-4">
          <div
            className="grid gap-2 @min-[40rem]:gap-2.5"
            style={{
              gridTemplateColumns: `minmax(96px, 1.3fr) repeat(${table.columns.length}, 1fr)`,
            }}
          >
            <span />
            {table.columns.map((item, coluna) => (
              <button
                key={item}
                type="button"
                aria-label={`Coluna ${item}`}
                disabled={disabled}
                onClick={() => tocar(item, coluna)}
                className="sz-display flex h-[72px] flex-col items-center justify-center rounded-[20px] text-[17px] leading-none font-extrabold transition active:translate-y-1 @min-[40rem]:h-[88px] @min-[40rem]:flex-row @min-[40rem]:gap-2 @min-[40rem]:text-[22px] @min-[40rem]:leading-normal"
                style={anel(marca === item)}
              >
                <BrinquedoSvg
                  item={item}
                  className="size-[34px] shrink-0 @min-[40rem]:size-[48px]"
                />
                {item}
              </button>
            ))}
            {linhas.map(([chave, valores]) => (
              <div key={chave} className="contents">
                <button
                  type="button"
                  aria-label={`Linha ${chave}`}
                  disabled={disabled}
                  onClick={() => tocar(chave, null)}
                  className="sz-display flex h-[72px] items-center justify-center gap-1.5 rounded-[20px] text-[17px] font-extrabold transition active:translate-y-1 @min-[40rem]:h-[96px] @min-[40rem]:text-[22px]"
                  style={anel(marca === chave)}
                >
                  <svg
                    viewBox="0 0 60 60"
                    aria-hidden="true"
                    className="size-[34px] shrink-0 @min-[40rem]:size-[44px]"
                  >
                    <PessoaForma menina={chave === 'meninas'} />
                  </svg>
                  {chave}
                </button>
                {valores.map((valor, coluna) => {
                  const on = marca === chave || marca === table.columns[coluna]
                  return (
                    <span
                      key={table.columns[coluna]}
                      className="sz-display grid h-[72px] place-items-center rounded-[18px] text-[40px] font-extrabold transition-colors @min-[40rem]:h-[96px] @min-[40rem]:text-[48px]"
                      style={{
                        color: TINTA,
                        background: on ? '#fff3c4' : '#fff',
                        boxShadow: on ? '0 0 0 4px #ffc02e' : '0 0 0 3px #d6deea',
                      }}
                    >
                      {valor}
                    </span>
                  )
                })}
              </div>
            ))}
          </div>
          {juntou ? (
            <div
              className="flex items-center gap-2 rounded-[22px] bg-white px-3 py-2 @min-[40rem]:gap-3 @min-[40rem]:px-4 @min-[40rem]:py-3"
              style={{ boxShadow: `inset 0 0 0 3px ${VERDE.linha}` }}
            >
              <BrinquedoSvg
                item={table.columns[table.ask] ?? 'bola'}
                className="size-[40px] shrink-0 @min-[40rem]:size-[52px]"
              />
              <div
                role="img"
                aria-label={`${table.girls[table.ask] ?? 0} meninas e ${table.boys[table.ask] ?? 0} meninos juntos`}
                className="flex flex-wrap gap-1.5 @min-[40rem]:gap-2"
              >
                {Array.from({ length: total }, (_, i) => (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: bolinhas iguais, em fila
                    key={i}
                    className="fg-pop size-[22px] rounded-full @min-[40rem]:size-[30px]"
                    style={{
                      background: i < (table.girls[table.ask] ?? 0) ? '#f368a6' : '#1b5cf3',
                      boxShadow: `0 0 0 2px ${TINTA}`,
                      animationDelay: `${i * 0.06}s`,
                    }}
                  />
                ))}
              </div>
            </div>
          ) : null}
        </div>
        <div className="flex flex-col items-center gap-3 @min-[48rem]:w-[300px] @min-[48rem]:gap-4">
          <Pergunta className="text-center text-[22px] @min-[48rem]:text-[26px]">
            Quantas escolheram {table.columns[table.ask] ?? 'bola'}?
          </Pergunta>
          <Cartas
            options={config.options ?? []}
            value={play.answer}
            disabled={disabled}
            marks={marks}
            passou={toy && play.answer === total}
            errada={errada}
            onPick={escolher}
            className="@min-[48rem]:max-w-[300px]"
          />
        </div>
      </div>
    </div>
  )
}

/** A figura do cartão (R3): a tabela de dupla entrada, com a pergunta. */
export function GraficoCartao({ config }: Readonly<{ config: FaiscaGameConfigOf<'grafico'> }>) {
  const table = config.table
  if (!table) return null
  const n = table.columns.length
  const x0 = 552 - (n * 150 - 10 + 220) / 2 + 220
  const descricao = table.columns
    .map((item, j) => `${maiuscula(item)}: ${table.girls[j]} meninas e ${table.boys[j]} meninos.`)
    .join(' ')
  const pergunta = `Quantas crianças escolheram ${table.columns[table.ask] ?? 'bola'}?`
  return (
    <svg
      role="img"
      aria-label={`Tabela. ${descricao}`}
      viewBox="0 0 1104 262"
      className="h-auto w-full"
    >
      <rect x="0" y="0" width="1104" height="262" rx="22" fill="#f3faf6" />
      <text
        x="552"
        y="40"
        textAnchor="middle"
        fontFamily={NUNITO}
        fontWeight="900"
        fontSize="28"
        fill={TINTA}
      >
        {pergunta}
      </text>
      {table.columns.map((item, j) => (
        <g key={item}>
          <rect x={x0 + j * 150} y="62" width="140" height="66" rx="12" fill="#e4f4ea" />
          <svg x={x0 + 8 + j * 150} y="67" width="56" height="56" viewBox="0 0 60 60">
            <BrinquedoForma item={item} />
          </svg>
          <text
            x={x0 + 104 + j * 150}
            y="104"
            textAnchor="middle"
            fontFamily={BALOO}
            fontWeight="800"
            fontSize="24"
            fill="#06472f"
          >
            {item}
          </text>
        </g>
      ))}
      {(
        [
          ['meninas', table.girls],
          ['meninos', table.boys],
        ] as const
      ).map(([chave, valores], i) => (
        <g key={chave}>
          <rect x={x0 - 220} y={136 + i * 62} width="210" height="54" rx="12" fill="#e4f4ea" />
          <svg x={x0 - 214} y={138 + i * 62} width="50" height="50" viewBox="0 0 60 60">
            <PessoaForma menina={chave === 'meninas'} />
          </svg>
          <text
            x={x0 - 90}
            y={172 + i * 62}
            textAnchor="middle"
            fontFamily={BALOO}
            fontWeight="800"
            fontSize="26"
            fill="#06472f"
          >
            {chave}
          </text>
          {valores.map((valor, j) => (
            <g key={table.columns[j]}>
              <rect
                x={x0 + j * 150}
                y={136 + i * 62}
                width="140"
                height="54"
                rx="12"
                fill="#fff"
                stroke="#9cd1b5"
                strokeWidth="3"
              />
              <text
                x={x0 + 70 + j * 150}
                y={178 + i * 62}
                textAnchor="middle"
                fontFamily={BALOO}
                fontWeight="800"
                fontSize="40"
                fill={TINTA}
              >
                {valor}
              </text>
            </g>
          ))}
        </g>
      ))}
    </svg>
  )
}
