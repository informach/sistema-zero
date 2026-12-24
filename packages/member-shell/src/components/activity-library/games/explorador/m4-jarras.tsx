'use client'

import type { FaiscaGameConfig } from '@sistemazero/core/activity-games'
import { useState } from 'react'
import { cn } from '../../../../lib/cn'
import { BALOO_M4, CartasM4, FiguraM4, M4, NUNITO_M4, PalcoM4 } from './m4-comum'
import type { ExploradorGameProps } from './tipos'

/**
 * E16 · A unidade importa (protótipo `E16-Unidade`). R1: a jarra alta e fina e a baixa e larga;
 * “Mais um copo” enche cada uma (até transbordar) e tocar na jarra escolhe. R2: a mesa de 6
 * palitos coberta de borrachas (“Pôr borracha”) e as cartas. O brinquedo do cartão: a fita de
 * palitos; tocar num palito troca por 2 clipes.
 */

type Config = Extract<FaiscaGameConfig, { mechanic: 'jarras' }>

function Copo({ size }: Readonly<{ size: number }>) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <path
        d="M8 6h24l-3 30H11z"
        fill="#ffe2b0"
        stroke={M4.tinta}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path d="M10 16h20l-2 18H12z" fill="#f59e0b" />
    </svg>
  )
}

function Palito({ w, cheio = false }: Readonly<{ w: number; cheio?: boolean }>) {
  return (
    <svg
      width={cheio ? '100%' : w}
      height="26"
      viewBox={`0 0 ${w} 26`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <rect
        x="2"
        y="5"
        width={w - 4}
        height="16"
        rx="8"
        fill="#e8c27a"
        stroke="#8a5a2b"
        strokeWidth="3"
      />
    </svg>
  )
}

function Borracha({ w, cheio = false }: Readonly<{ w: number; cheio?: boolean }>) {
  return (
    <svg
      width={cheio ? '100%' : w}
      height={cheio ? undefined : w / 2}
      viewBox="0 0 80 40"
      className={cheio ? 'block h-auto' : undefined}
      aria-hidden="true"
    >
      <rect
        x="3"
        y="4"
        width="74"
        height="32"
        rx="7"
        fill="#f8a5c2"
        stroke={M4.tinta}
        strokeWidth="3"
      />
      <rect x="40" y="4" width="37" height="32" fill="#1b5cf3" opacity=".85" />
      <rect
        x="3"
        y="4"
        width="74"
        height="32"
        rx="7"
        fill="none"
        stroke={M4.tinta}
        strokeWidth="3"
      />
    </svg>
  )
}

function Clipe({ w, cheio = false }: Readonly<{ w: number; cheio?: boolean }>) {
  return (
    <svg
      width={cheio ? '100%' : w}
      height={cheio ? undefined : 34}
      viewBox={`0 0 ${w} 34`}
      className={cheio ? 'block h-auto' : undefined}
      aria-hidden="true"
    >
      <path
        d={`M10 9h${w - 28}a8 8 0 0 1 0 16H18a5 5 0 0 1 0-10h${w - 40}`}
        fill="none"
        stroke="#6b7a96"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** As medidas das jarras do protótipo (alta e fina, baixa e larga). */
const JARRA = { alta: { w: 112, h: 378 }, baixa: { w: 310, h: 188 } } as const

/** R1: as duas jarras. */
function Jarras({ config, play, disabled, marks, onPlay, onSay }: ExploradorGameProps<'jarras'>) {
  const [transbordou, setTransbordou] = useState<number | null>(null)
  const jars = config.jars ?? []
  function maisCopo(k: number) {
    if (disabled) return
    const cap = jars[k]?.cups ?? 0
    const n = play.cups[k] ?? 0
    if (n >= cap) {
      setTransbordou(k)
      onSay(`Transbordou! Essa jarra já está cheia com ${n} copos.`)
      return
    }
    setTransbordou(null)
    const cups = play.cups.map((c, i) => (i === k ? c + 1 : c))
    onPlay({ ...play, cups, jar: null })
    if (n + 1 === cap) onSay(`Encheu com ${n + 1} copos!`)
  }
  return (
    <PalcoM4 className="@container/jarras">
      {/* Estreito (celular), a pergunta e o copo ficam lado a lado, embaixo das jarras. */}
      <div className="flex flex-wrap items-end justify-center gap-x-12 gap-y-5">
        <div className="flex flex-col">
          <div className="flex items-end gap-x-14 px-6">
            {jars.map((jar, k) => {
              const g = JARRA[jar.shape]
              const passo = g.h / jar.cups
              const n = play.cups[k] ?? 0
              const on = play.jar === k
              const ruim = (on && marks.has(`jarra-${k}`)) || transbordou === k
              return (
                // biome-ignore lint/suspicious/noArrayIndexKey: a jarra é a posição
                <div key={k} className="flex items-end gap-4">
                  <button
                    type="button"
                    aria-label={`Jarra ${jar.shape === 'alta' ? 'alta e fina' : 'baixa e larga'}, ${n} copos`}
                    aria-pressed={on}
                    disabled={disabled}
                    onClick={() => onPlay({ ...play, jar: k })}
                    className={cn('relative overflow-hidden', ruim && 'fg-wrong')}
                    style={{
                      width: g.w,
                      height: g.h,
                      borderRadius: '0 0 26px 26px',
                      background: 'rgba(230,244,255,.85)',
                      boxShadow: ruim
                        ? `0 0 0 6px ${M4.vermelho}`
                        : on
                          ? `0 0 0 6px ${M4.amarelo}`
                          : `0 0 0 5px ${M4.tinta}`,
                    }}
                  >
                    <span
                      className="absolute inset-x-0 bottom-0"
                      style={{
                        height: Math.round(n * passo),
                        backgroundColor: '#f9b233',
                        backgroundImage: `repeating-linear-gradient(to top, transparent 0 ${passo - 3}px, rgba(15,26,51,.18) ${passo - 3}px ${passo}px)`,
                        transition: 'height .3s ease',
                      }}
                    />
                    <span
                      className="absolute inset-y-4 left-3 w-3 rounded-full bg-white/55"
                      aria-hidden="true"
                    />
                  </button>
                  <span className="flex w-[54px] flex-col-reverse gap-0.5" aria-hidden="true">
                    {Array.from({ length: n }, (_, i) => (
                      // biome-ignore lint/suspicious/noArrayIndexKey: copos iguais
                      <span key={i} className="fg-pop relative h-[42px] w-[50px]">
                        <Copo size={42} />
                        <span
                          className="absolute inset-x-0 top-2.5 pr-1 text-center"
                          style={{ ...BALOO_M4, fontSize: 18 }}
                        >
                          {i + 1}
                        </span>
                      </span>
                    ))}
                  </span>
                </div>
              )
            })}
          </div>
          <div
            className="h-[22px] rounded-[11px]"
            style={{ background: M4.madeira, boxShadow: `inset 0 -4px 0 ${M4.madeiraBorda}` }}
          />
          <div className="mt-6 flex justify-around gap-6">
            {jars.map((jar, k) => (
              <button
                // biome-ignore lint/suspicious/noArrayIndexKey: a jarra é a posição
                key={k}
                type="button"
                aria-label={`Mais um copo na jarra ${jar.shape}`}
                disabled={disabled}
                onClick={() => maisCopo(k)}
                className="flex h-[76px] w-[240px] items-center justify-center gap-2 rounded-3xl bg-white active:translate-y-1"
                style={{
                  ...BALOO_M4,
                  fontSize: 26,
                  color: M4.funda,
                  boxShadow: `0 0 0 3px ${M4.borda}, 0 6px 0 3px ${M4.borda}`,
                }}
              >
                <Copo size={40} />
                Mais um copo
              </button>
            ))}
          </div>
        </div>
        <div className="flex w-[220px] flex-col items-center gap-8 pb-24 @max-[933px]/jarras:w-auto @max-[933px]/jarras:flex-row @max-[933px]/jarras:pb-0">
          <span className="w-[220px]" style={{ ...BALOO_M4, fontSize: 32 }}>
            Qual jarra guarda mais suco?
          </span>
          <div
            className="flex h-[170px] w-[180px] flex-col items-center justify-center gap-1.5 rounded-3xl bg-white"
            style={{ boxShadow: `0 0 0 3px ${M4.borda}` }}
          >
            <Copo size={90} />
            <span style={{ ...NUNITO_M4, fontSize: 20, color: M4.funda }}>1 copo</span>
          </div>
        </div>
      </div>
    </PalcoM4>
  )
}

/** R2 e o brinquedo do cartão: medir com a unidade menor. */
function Medida({
  config,
  play,
  disabled,
  marks,
  mode,
  onPlay,
  onSay,
}: ExploradorGameProps<'jarras'>) {
  const length = config.length ?? 0
  const per = config.per ?? 2
  const all = length * per
  const clipes = config.small === 'clipe'
  const palito = clipes ? 180 : 120
  const pequeno = palito / per
  const largura = length * palito

  function porBorracha() {
    if (disabled) return
    if (play.placed >= all) {
      onSay('A mesa já está coberta de borrachas.')
      return
    }
    onPlay({ ...play, placed: play.placed + 1, answer: null })
    if (play.placed + 1 === all) onSay('Cobriu a mesa! Conte as borrachas.')
  }
  function trocar(i: number) {
    if (disabled) return
    if (play.swapped.includes(i)) {
      onSay(`Esse palito já virou ${per} clipes.`)
      return
    }
    const swapped = [...play.swapped, i].sort((a, b) => a - b)
    onPlay({ ...play, swapped, answer: null })
    if (swapped.length === length)
      onSay(
        mode === 'toy'
          ? `Todos trocados! Conte os clipes: ${all}. Volte ao cartão e escolha.`
          : 'Todos trocados! Conte os clipes.',
      )
  }
  const todos = play.swapped.length === length

  return (
    <PalcoM4>
      <div className="flex flex-col items-center gap-6">
        <div className="relative w-full pl-4" style={{ maxWidth: largura + 24 }}>
          <span
            className="absolute top-0 left-0 w-2 rounded"
            style={{ height: clipes ? 170 : 200, background: M4.tinta }}
          />
          {clipes ? (
            <>
              <div className="flex">
                {Array.from({ length }, (_, i) => {
                  const feito = play.swapped.includes(i)
                  return (
                    <button
                      // biome-ignore lint/suspicious/noArrayIndexKey: o palito é a posição
                      key={i}
                      type="button"
                      aria-label={
                        feito
                          ? `Palito ${i + 1}: virou ${per} clipes`
                          : `Palito ${i + 1}: toque para trocar por ${per} clipes`
                      }
                      disabled={disabled}
                      onClick={() => trocar(i)}
                      className="grid h-[76px] min-w-0 flex-1 place-items-center rounded-[18px] px-1.5"
                      style={{
                        background: feito ? '#eef2f8' : '#fff7e6',
                        boxShadow: feito
                          ? 'inset 0 0 0 2px #c9d3e3'
                          : `0 0 0 3px ${M4.borda}, 0 5px 0 3px ${M4.borda}`,
                      }}
                    >
                      {feito ? (
                        <span className="flex w-full">
                          {Array.from({ length: per }, (_, j) => (
                            // biome-ignore lint/suspicious/noArrayIndexKey: clipes iguais
                            <span key={j} className="min-w-0 flex-1">
                              <Clipe w={pequeno} cheio />
                            </span>
                          ))}
                        </span>
                      ) : (
                        <Palito w={palito - 12} cheio />
                      )}
                    </button>
                  )
                })}
              </div>
              <div
                className="mt-2.5 h-10 w-full rounded-md"
                style={{
                  background: '#e23b54',
                  boxShadow: 'inset 0 -6px 0 #a81d36',
                }}
              />
              <div className="flex h-9 w-full">
                {todos
                  ? Array.from({ length: all }, (_, i) => (
                      <span
                        // biome-ignore lint/suspicious/noArrayIndexKey: a posição é o número
                        key={i}
                        className="min-w-0 flex-1 text-center"
                        style={{
                          ...BALOO_M4,
                          fontSize: 28,
                          color: '#46536e',
                          paddingTop: 6,
                        }}
                      >
                        {i + 1}
                      </span>
                    ))
                  : null}
              </div>
            </>
          ) : (
            <>
              <div className="flex">
                {Array.from({ length }, (_, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: o palito é a posição
                  <span key={i} className="flex min-w-0 flex-1 flex-col items-center">
                    <span style={{ ...BALOO_M4, fontSize: 24, color: '#8a5a2b' }}>{i + 1}</span>
                    <Palito w={palito} cheio />
                  </span>
                ))}
              </div>
              <div
                className="mt-2 h-11 w-full rounded-lg"
                style={{
                  background: '#b07a3a',
                  boxShadow: 'inset 0 -8px 0 #8a5a2b',
                }}
              />
              <div
                className="mt-2.5 flex min-h-[66px] w-full"
                role="img"
                aria-label={`${play.placed} borrachas na mesa`}
              >
                {Array.from({ length: play.placed }, (_, i) => (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: a posição é o número
                    key={i}
                    className="fg-pop flex min-w-0 flex-col items-center"
                    style={{ width: `${100 / all}%` }}
                  >
                    <Borracha w={pequeno} cheio />
                    <span style={{ ...BALOO_M4, fontSize: 22, color: '#c2185b' }}>{i + 1}</span>
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-5">
          {clipes ? (
            <div
              className="flex h-[70px] items-center gap-3 rounded-[22px] bg-white px-5"
              style={{
                ...BALOO_M4,
                fontSize: 30,
                color: M4.funda,
                boxShadow: `0 0 0 3px ${M4.borda}`,
              }}
            >
              <Palito w={120} /> =
              <span className="flex">
                {Array.from({ length: per }, (_, j) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: clipes iguais
                  <Clipe key={j} w={120 / per} />
                ))}
              </span>
            </div>
          ) : (
            <div className="flex flex-col items-start gap-5">
              <button
                type="button"
                aria-label="Pôr borracha"
                disabled={disabled}
                onClick={porBorracha}
                className="flex h-[84px] w-[300px] items-center justify-center gap-2.5 rounded-[26px] bg-white active:translate-y-1"
                style={{
                  ...BALOO_M4,
                  fontSize: 28,
                  color: M4.funda,
                  boxShadow: `0 0 0 3px ${M4.borda}, 0 7px 0 3px ${M4.borda}`,
                }}
              >
                <Borracha w={60} />
                Pôr borracha
              </button>
              <div
                className="flex w-[300px] flex-col gap-2 rounded-[22px] bg-white px-[18px] py-3.5"
                style={{ boxShadow: `0 0 0 3px ${M4.borda}` }}
              >
                <span style={{ ...NUNITO_M4, fontSize: 18, color: M4.funda }}>
                  1 palito = {per} borrachas
                </span>
                <Palito w={160} />
                <span className="flex">
                  {Array.from({ length: per }, (_, j) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: borrachas iguais
                    <Borracha key={j} w={160 / per} />
                  ))}
                </span>
              </div>
            </div>
          )}
          {config.options && mode !== 'toy' && (!clipes || todos) ? (
            <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
              <span className="w-[220px]" style={{ ...BALOO_M4, fontSize: 30 }}>
                {clipes ? 'Quantos clipes mede a fita?' : 'Com borrachas, quantas?'}
              </span>
              <CartasM4
                options={config.options}
                value={play.answer}
                marks={marks}
                disabled={disabled}
                onPick={(answer) => onPlay({ ...play, answer })}
              />
            </div>
          ) : null}
        </div>
      </div>
    </PalcoM4>
  )
}

export function JarrasGame(props: ExploradorGameProps<'jarras'>) {
  return props.config.jars ? <Jarras {...props} /> : <Medida {...props} />
}

/** O cartão: a fita com os palitos em cima e a legenda “1 palito = 2 clipes”. */
export function jarrasFigura(config: Config) {
  const length = config.length ?? 4
  const per = config.per ?? 2
  const passo = 600 / length
  return (
    <FiguraM4
      label={`Uma fita do tamanho de ${length} palitos. Cada palito tem o tamanho de ${per} clipes.`}
      pergunta={`A fita mede ${length} palitos. Quantos clipes ela mede?`}
    >
      <g fill="#e8c27a" stroke="#8a5a2b" strokeWidth="3">
        {Array.from({ length }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: palitos iguais
          <rect key={i} x={90 + i * passo} y="82" width={passo - 4} height="18" rx="9" />
        ))}
      </g>
      <rect x="90" y="110" width="600" height="34" rx="5" fill="#e23b54" />
      <g
        style={{ fontFamily: "var(--font-baloo, 'Baloo 2'), sans-serif" }}
        fontWeight="800"
        fontSize="24"
        fill="#8a5a2b"
        textAnchor="middle"
      >
        {Array.from({ length }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a posição é o número
          <text key={i} x={90 + i * passo + passo / 2 - 2} y="74">
            {i + 1}
          </text>
        ))}
      </g>
      <rect
        x="740"
        y="72"
        width="330"
        height="150"
        rx="20"
        fill="#fff"
        stroke={M4.borda}
        strokeWidth="3"
      />
      <rect
        x="790"
        y="100"
        width="230"
        height="20"
        rx="10"
        fill="#e8c27a"
        stroke="#8a5a2b"
        strokeWidth="3"
      />
      <g fill="none" stroke="#6b7a96" strokeWidth="4" strokeLinecap="round">
        <path d="M800 152h90a8 8 0 0 1 0 16H808a5 5 0 0 1 0-10h76" />
        <path d="M915 152h90a8 8 0 0 1 0 16H923a5 5 0 0 1 0-10h76" />
      </g>
      <text
        x="905"
        y="206"
        textAnchor="middle"
        style={{ fontFamily: "var(--font-nunito, 'Nunito'), sans-serif" }}
        fontWeight="900"
        fontSize="22"
        fill={M4.funda}
      >
        1 palito = {per} clipes
      </text>
    </FiguraM4>
  )
}
