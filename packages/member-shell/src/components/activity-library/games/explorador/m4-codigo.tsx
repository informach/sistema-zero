'use client'

import type { FaiscaGameConfig } from '@sistemazero/core/activity-games'
import {
  CODIGO_MAX,
  type CodigoSimbolo,
  codigoPistas,
  codigoPrimeira,
  codigoSoma,
} from '@sistemazero/core/activity-games/explorador/m4'
import { useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import { BALOO_M4, FiguraM4, M4, NUNITO_M4, PalcoM4 } from './m4-comum'
import type { ExploradorGameProps } from './tipos'

/**
 * E14 · O código dos símbolos (protótipo `E14-Codigo`). R1: dois saquinhos de estrela e os cubos
 * da mesa (arrastar ou tocar; tocar no saquinho escolhe para onde vão); quando a pista 1 fecha, a
 * estrela fica pronta e o segundo saquinho vira a lua. R2 e o brinquedo do cartão: o cofre, as
 * pistas e um controle de − e + por símbolo; cada pista acende verde quando fecha.
 */

type Config = Extract<FaiscaGameConfig, { mechanic: 'codigo' }>

const STAR = 'M12 2l3 6.5 7 .9-5.2 4.8 1.4 7L12 17.8 5.8 21.2l1.4-7L2 9.4l7-.9z'
export const SIMBOLO: Record<CodigoSimbolo, Readonly<{ d: string; cor: string; nome: string }>> = {
  estrela: { d: STAR, cor: '#ffc02e', nome: 'estrela' },
  lua: { d: 'M15 2.5a9.5 9.5 0 1 0 6.5 15.8A7.8 7.8 0 1 1 15 2.5z', cor: '#8b6cf0', nome: 'lua' },
  quadrado: { d: 'M4 4h16v16H4z', cor: '#1b5cf3', nome: 'quadrado' },
  triangulo: { d: 'M12 3l10 18H2z', cor: '#0f9a55', nome: 'triângulo' },
  bola: { d: 'M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18z', cor: '#f368a6', nome: 'bolinha' },
  coracao: {
    d: 'M12 21s-8.5-5.4-8.5-11.3a4.6 4.6 0 0 1 8.5-2.5a4.6 4.6 0 0 1 8.5 2.5C20.5 15.6 12 21 12 21z',
    cor: '#e23b54',
    nome: 'coração',
  },
}

function Simbolo({
  s,
  size,
  stroke = 1.5,
}: Readonly<{ s: CodigoSimbolo; size: number; stroke?: number }>) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d={SIMBOLO[s].d}
        fill={SIMBOLO[s].cor}
        stroke={M4.tinta}
        strokeWidth={stroke}
        strokeLinejoin="round"
      />
    </svg>
  )
}

type Estado = 'ok' | 'ruim' | ''

/** Uma pista: os símbolos com o valor embaixo, o total e o sinal de certo ou errado. */
function Pista({
  n,
  termos,
  total,
  estado,
  da,
  apagada,
  largura,
}: Readonly<{
  n: number
  termos: readonly { s: CodigoSimbolo; val: string }[]
  total: number
  estado: Estado
  da?: number
  apagada?: boolean
  largura: number
}>) {
  const verde = estado === 'ok'
  const verm = estado === 'ruim'
  return (
    <div
      role="img"
      aria-label={`Pista ${n}: ${termos.map((t) => SIMBOLO[t.s].nome).join(' mais ')} igual a ${total}${verde ? ', fechou' : verm ? ', não fecha' : ''}`}
      className={cn(
        'flex h-[108px] items-center gap-1.5 rounded-3xl pr-3 pl-3.5',
        verm && 'fg-wrong',
      )}
      style={{
        width: largura,
        maxWidth: '100%',
        opacity: apagada ? 0.45 : 1,
        background: verde ? '#e3f6ea' : verm ? M4.vermelhoClaro : '#fff',
        boxShadow: verde
          ? `0 0 0 4px ${M4.verde}, 0 6px 0 4px ${M4.verdeEscuro}`
          : verm
            ? `0 0 0 4px ${M4.vermelho}, 0 6px 0 4px ${M4.vermelhoEscuro}`
            : `0 0 0 3px ${M4.borda}, 0 6px 0 3px ${M4.borda}`,
      }}
    >
      <span style={{ ...NUNITO_M4, fontSize: 16, color: M4.funda, width: 40, lineHeight: 1.05 }}>
        Pista {n}
      </span>
      {termos.map((termo, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a posição na pista é a identidade
        <span key={index} className="flex items-center gap-2">
          {index ? <span style={{ ...BALOO_M4, fontSize: 40, marginBottom: 20 }}>+</span> : null}
          <span className="flex w-[58px] flex-col items-center">
            <Simbolo s={termo.s} size={50} />
            <span style={{ ...BALOO_M4, fontSize: 24, height: 24, color: M4.funda }}>
              {termo.val}
            </span>
          </span>
        </span>
      ))}
      <span style={{ ...BALOO_M4, fontSize: 40, marginBottom: 20 }}>=</span>
      <span style={{ ...BALOO_M4, fontSize: 48, marginBottom: 20 }}>{total}</span>
      <span className="flex-1" />
      {verm && da !== undefined ? (
        <span style={{ ...BALOO_M4, fontSize: 22, color: M4.vermelho }}>dá {da}</span>
      ) : null}
      <span
        className="grid size-[52px] shrink-0 place-items-center rounded-full"
        style={{
          background: verde ? M4.verde : verm ? M4.vermelho : '#fff',
          boxShadow: verde || verm ? 'none' : 'inset 0 0 0 3px #d6deea',
        }}
      >
        <svg width="32" height="32" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d={verde ? 'M5 12.5l4.5 4.5L19 7.5' : verm ? 'M7 7l10 10M17 7L7 17' : ''}
            stroke="#fff"
            strokeWidth="3.6"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </div>
  )
}

function Cubo({ size = 56 }: Readonly<{ size?: number | '100%' }>) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden="true">
      <rect
        x="3"
        y="3"
        width="50"
        height="50"
        rx="8"
        fill="#ff8a3d"
        stroke={M4.tinta}
        strokeWidth="3"
      />
      <path d="M12 14h20" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".6" />
    </svg>
  )
}

/** R1: os saquinhos e os cubos da mesa. */
function Saquinhos({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
}: ExploradorGameProps<'codigo'>) {
  const [alvo, setAlvo] = useState<0 | 1>(0)
  const [a, b] = play.split
  const pronta = codigoPrimeira(config, play)
  const fase2 = pronta !== null
  const [cubos1, cubos2] = config.cubes ?? [0, 0]
  const lua = play.values[1] ?? 0
  const naMesa = fase2 ? cubos2 - lua : cubos1 - a - b
  const [simA, simB] = [config.symbols[0] ?? 'estrela', config.symbols[1] ?? 'lua']
  const one = config.clues[0]
  const two = config.clues[1]
  const resolvida = codigoPistas(config, play)

  function por(k: 0 | 1) {
    if (disabled || naMesa <= 0) return
    if (fase2) {
      if (k === 0) {
        onSay(`A ${SIMBOLO[simA].nome} já vale ${pronta}. Ponha os cubos na ${SIMBOLO[simB].nome}.`)
        return
      }
      onPlay({ ...play, values: play.values.map((v, i) => (i === 1 ? v + 1 : v)) })
      return
    }
    const split: [number, number] = k === 0 ? [a + 1, b] : [a, b + 1]
    const next = { ...play, split }
    onPlay(next)
    const fecha = codigoPrimeira(config, next)
    if (fecha !== null)
      onSay(
        `${fecha} em cada! A ${SIMBOLO[simA].nome} vale ${fecha}. Agora a pista 2: encha a ${SIMBOLO[simB].nome} até dar ${two?.total}.`,
      )
  }
  function tirar(k: 0 | 1) {
    if (disabled) return
    if (fase2) {
      if (k === 1 && lua > 0)
        onPlay({ ...play, values: play.values.map((v, i) => (i === 1 ? v - 1 : v)) })
      return
    }
    if ((k === 0 ? a : b) === 0) return
    onPlay({ ...play, split: k === 0 ? [a - 1, b] : [a, b - 1] })
  }
  function escolher(k: 0 | 1) {
    if (fase2) {
      if (k === 0)
        onSay(
          `A ${SIMBOLO[simA].nome} já vale ${pronta}. Os cubos vão para a ${SIMBOLO[simB].nome}.`,
        )
      else por(1)
      return
    }
    setAlvo(k)
  }
  const drag = useFaiscaDrag((_item, target) => por(target === 'saco-1' ? 1 : 0))

  const sacos = ([0, 1] as const).map((k) => {
    const trava = fase2 && k === 0
    const sim = fase2 && k === 1 ? simB : simA
    const n = trava ? (pronta ?? 0) : fase2 ? lua : k === 0 ? a : b
    const escolhido = !trava && (fase2 ? k === 1 : alvo === k)
    const ruim = fase2 ? k === 1 && marks.has('saco-2') : marks.has(`saco-${k}`)
    return { k, trava, sim, n, escolhido, ruim }
  })

  return (
    <PalcoM4 className="@container/saq">
      {/* Estreito (celular): saquinhos menores, cubos maiores, pistas embaixo. */}
      <div className="flex flex-wrap items-start justify-center gap-x-8 gap-y-5">
        <div className="flex w-[720px] max-w-full flex-col items-center gap-3">
          <div className="flex flex-wrap justify-center gap-x-10 gap-y-3">
            {sacos.map((saco) => (
              <div
                key={saco.k}
                className="relative h-[290px] w-[320px] @max-[1121px]/saq:h-[236px] @max-[1121px]/saq:w-[260px]"
              >
                <button
                  type="button"
                  data-fg-drop={`saco-${saco.k}`}
                  aria-label={`Saquinho ${saco.k + 1}: ${SIMBOLO[saco.sim].nome}, ${saco.n} cubos${saco.trava ? ', pronto' : ''}`}
                  aria-pressed={saco.escolhido}
                  disabled={disabled}
                  onClick={() => escolher(saco.k)}
                  className={cn('absolute inset-0', saco.ruim && 'fg-wrong')}
                >
                  <span className="absolute top-0 left-0 h-[290px] w-[320px] origin-top-left @max-[1121px]/saq:scale-[.8125]">
                    <svg
                      width="320"
                      height="290"
                      viewBox="0 0 320 290"
                      aria-hidden="true"
                      className="absolute inset-0"
                    >
                      <path
                        d="M118 56 L202 56 L216 26 L104 26 Z"
                        fill={saco.trava ? M4.linha : '#fff3e6'}
                        stroke={M4.tinta}
                        strokeWidth="4"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M110 58 C 40 92 20 190 40 262 Q 160 286 280 262 C 300 190 280 92 210 58 Z"
                        fill={saco.trava ? M4.linha : '#fff3e6'}
                        stroke={saco.ruim ? M4.vermelho : saco.escolhido ? M4.amarelo : M4.tinta}
                        strokeWidth={saco.ruim || saco.escolhido ? 9 : 4}
                        strokeLinejoin="round"
                      />
                      <path
                        d="M108 58 Q160 74 212 58"
                        stroke={M4.tinta}
                        strokeWidth="5"
                        fill="none"
                        strokeLinecap="round"
                      />
                      {Array.from({ length: Math.min(saco.n, 15) }, (_, i) => (
                        <rect
                          // biome-ignore lint/suspicious/noArrayIndexKey: cubos iguais
                          key={i}
                          x={64 + (i % 6) * 32}
                          y={104 + Math.floor(i / 6) * 34}
                          width="30"
                          height="30"
                          rx="5"
                          fill="#ff8a3d"
                          stroke={M4.tinta}
                          strokeWidth="2.5"
                        />
                      ))}
                    </svg>
                    <span
                      className="absolute top-0 left-2.5 grid size-[66px] place-items-center rounded-full bg-white"
                      style={{ boxShadow: `0 0 0 3px ${M4.tinta}` }}
                    >
                      <Simbolo s={saco.sim} size={46} />
                    </span>
                    <span
                      className="absolute inset-x-0 top-[214px] text-center"
                      style={{ ...BALOO_M4, fontSize: 50 }}
                    >
                      {saco.n}
                    </span>
                  </span>
                </button>
                {!saco.trava && saco.n > 0 ? (
                  <button
                    type="button"
                    aria-label={`Tirar um cubo do saquinho ${saco.k + 1}`}
                    disabled={disabled}
                    onClick={() => tirar(saco.k)}
                    className="absolute top-0 right-0 grid size-[62px] place-items-center rounded-[20px] bg-white active:translate-y-1 @max-[1121px]/saq:size-[88px]"
                    style={{
                      ...BALOO_M4,
                      fontSize: 40,
                      color: M4.funda,
                      boxShadow: `0 0 0 3px ${M4.borda}, 0 5px 0 3px ${M4.borda}`,
                    }}
                  >
                    −
                  </button>
                ) : null}
              </div>
            ))}
          </div>
          <div
            role="group"
            aria-label={`Mesa com ${naMesa} cubos`}
            className={cn('w-full rounded-3xl px-5 pt-3 pb-4', marks.has('mesa') && 'fg-wrong')}
            style={{
              background: M4.madeira,
              boxShadow: `inset 0 0 0 4px ${M4.madeiraBorda}`,
              minHeight: 200,
            }}
          >
            <span style={{ ...NUNITO_M4, fontSize: 20, color: M4.madeiraTexto }}>
              Mesa &nbsp; {naMesa} cubos
            </span>
            <div className="mt-2 flex flex-wrap gap-x-[22px] gap-y-3 @max-[1121px]/saq:gap-x-3">
              {Array.from({ length: naMesa }, (_, i) => {
                const id = `cubo-${i}`
                const ligar = drag.bind(id, disabled)
                return (
                  <button
                    // biome-ignore lint/suspicious/noArrayIndexKey: cubos iguais
                    key={i}
                    type="button"
                    aria-label="Cubo da mesa"
                    disabled={disabled}
                    onClick={drag.tap(() => por(fase2 ? 1 : alvo))}
                    onPointerDown={ligar.onPointerDown}
                    onPointerMove={ligar.onPointerMove}
                    onPointerUp={ligar.onPointerUp}
                    onPointerCancel={ligar.onPointerCancel}
                    className="grid size-[62px] cursor-grab touch-none place-items-center @max-[1121px]/saq:size-[92px]"
                    style={ligar.style}
                  >
                    <Cubo size="100%" />
                  </button>
                )
              })}
            </div>
          </div>
        </div>
        <div className="flex w-[370px] max-w-full flex-col gap-5 pt-2">
          <Pista
            n={1}
            termos={(one?.terms ?? []).map(() => ({ s: simA, val: fase2 ? String(pronta) : '?' }))}
            total={one?.total ?? 0}
            estado={resolvida[0] ? 'ok' : marks.has('pista-0') ? 'ruim' : ''}
            largura={370}
          />
          <Pista
            n={2}
            termos={[
              { s: simA, val: fase2 ? String(pronta) : '?' },
              { s: simB, val: '?' },
            ]}
            total={two?.total ?? 0}
            estado={resolvida[1] ? 'ok' : marks.has('pista-1') ? 'ruim' : ''}
            apagada={!fase2}
            largura={370}
          />
        </div>
      </div>
    </PalcoM4>
  )
}

/** O cofre: fechado com o segredo; aberto, com as moedas. */
function Cofre({ aberto }: Readonly<{ aberto: boolean }>) {
  return (
    <svg
      viewBox="0 0 320 330"
      role="img"
      aria-label={aberto ? 'O cofre abriu' : 'O cofre fechado'}
      className="h-[330px] w-[320px] shrink-0 @max-[1099px]/cofre:h-[134px] @max-[1099px]/cofre:w-[130px]"
    >
      <rect
        x="10"
        y="10"
        width="300"
        height="290"
        rx="22"
        fill="#8a96ad"
        stroke={M4.tinta}
        strokeWidth="5"
      />
      <rect x="40" y="300" width="40" height="22" rx="6" fill={M4.tinta} />
      <rect x="240" y="300" width="40" height="22" rx="6" fill={M4.tinta} />
      <rect
        x="34"
        y="34"
        width="252"
        height="242"
        rx="14"
        fill="#2a3550"
        stroke={M4.tinta}
        strokeWidth="4"
      />
      {aberto ? (
        <>
          <g stroke={M4.tinta} strokeWidth="3">
            <circle cx="110" cy="200" r="30" fill="#ffc02e" />
            <circle cx="170" cy="214" r="30" fill="#ffd84a" />
            <circle cx="226" cy="196" r="30" fill="#ffc02e" />
            <circle cx="140" cy="150" r="30" fill="#ffd84a" />
            <circle cx="200" cy="146" r="30" fill="#ffc02e" />
          </g>
          <path
            d="M34 34 L0 60 L0 250 L34 276 Z"
            fill="#b6bfd0"
            stroke={M4.tinta}
            strokeWidth="4"
            strokeLinejoin="round"
          />
        </>
      ) : (
        <>
          <rect
            x="34"
            y="34"
            width="252"
            height="242"
            rx="14"
            fill="#b6bfd0"
            stroke={M4.tinta}
            strokeWidth="4"
          />
          <circle cx="160" cy="155" r="62" fill="#e6eaf2" stroke={M4.tinta} strokeWidth="5" />
          <circle cx="160" cy="155" r="14" fill={M4.tinta} />
          <path
            d="M160 101v16M160 193v16M106 155h16M198 155h16"
            stroke={M4.tinta}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <rect x="250" y="120" width="18" height="70" rx="8" fill={M4.tinta} />
        </>
      )}
    </svg>
  )
}

/** R2 e o brinquedo do cartão: o cofre, as pistas e os controles. */
function Cofrinho({
  config,
  play,
  disabled,
  marks,
  mode,
  onPlay,
  onSay,
}: ExploradorGameProps<'codigo'>) {
  const ok = codigoPistas(config, play)
  const aberto = ok.every(Boolean)
  function mudar(index: number, delta: number) {
    const atual = play.values[index] ?? 0
    const value = Math.max(0, Math.min(CODIGO_MAX, atual + delta))
    if (value === atual) return
    const next = { ...play, values: play.values.map((v, i) => (i === index ? value : v)) }
    onPlay(next)
    if (mode === 'toy' && codigoPistas(config, next).every(Boolean))
      onSay(
        `As ${config.clues.length === 2 ? 'duas' : 'três'} pistas fecharam! Veja quanto vale cada símbolo. Volte ao cartão e escolha.`,
      )
  }
  const tres = config.clues.length > 2
  return (
    <PalcoM4 className="@container/cofre">
      {/* Estreito (celular), o cofre fica pequeno ao lado de pistas mais curtas. */}
      <div className="flex flex-col items-center gap-6">
        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4 @max-[1099px]/cofre:gap-x-6">
          <Cofre aberto={aberto} />
          <div
            className={cn(
              'flex w-[748px] max-w-full flex-col @max-[1099px]/cofre:w-[500px]',
              tres ? 'gap-4 @max-[1099px]/cofre:gap-3' : 'gap-10 @max-[1099px]/cofre:gap-6',
            )}
          >
            {config.clues.map((clue, index) => {
              const marcada = marks.has(`pista-${index}`)
              return (
                <Pista
                  // biome-ignore lint/suspicious/noArrayIndexKey: a ordem das pistas é fixa
                  key={index}
                  n={index + 1}
                  termos={clue.terms.map((term) => ({
                    s: config.symbols[term] ?? 'estrela',
                    val: String(play.values[term] ?? 0),
                  }))}
                  total={clue.total}
                  estado={ok[index] ? 'ok' : marcada ? 'ruim' : ''}
                  da={codigoSoma(clue, play.values)}
                  largura={748}
                />
              )
            })}
          </div>
        </div>
        <div className="flex flex-wrap justify-center gap-5 @max-[1099px]/cofre:flex-col @max-[1099px]/cofre:items-center @max-[1099px]/cofre:gap-3">
          {config.symbols.map((s, index) => (
            <div
              key={s}
              className="flex h-[140px] w-[352px] max-w-full items-center gap-3 rounded-[26px] bg-white px-4 @max-[1099px]/cofre:h-[112px] @max-[1099px]/cofre:w-[500px] @max-[1099px]/cofre:justify-between"
              style={{ boxShadow: `0 0 0 3px ${M4.borda}, 0 6px 0 3px ${M4.borda}` }}
            >
              <Simbolo s={s} size={70} stroke={1.4} />
              <button
                type="button"
                aria-label={`Diminuir ${SIMBOLO[s].nome}`}
                disabled={disabled}
                onClick={() => mudar(index, -1)}
                className="grid size-[72px] place-items-center rounded-[22px] active:translate-y-1 disabled:opacity-60 @max-[1099px]/cofre:size-[96px]"
                style={{
                  ...BALOO_M4,
                  fontSize: 46,
                  background: M4.claro,
                  color: M4.funda,
                  boxShadow: `0 5px 0 ${M4.borda}`,
                }}
              >
                −
              </button>
              <span
                role="img"
                aria-label={`${SIMBOLO[s].nome} vale ${play.values[index] ?? 0}`}
                className="w-[60px] text-center"
                style={{ ...BALOO_M4, fontSize: 60 }}
              >
                {play.values[index] ?? 0}
              </span>
              <button
                type="button"
                aria-label={`Aumentar ${SIMBOLO[s].nome}`}
                disabled={disabled}
                onClick={() => mudar(index, 1)}
                className="grid size-[72px] place-items-center rounded-[22px] text-white active:translate-y-1 disabled:opacity-60 @max-[1099px]/cofre:size-[96px]"
                style={{
                  ...BALOO_M4,
                  fontSize: 46,
                  background: M4.ilha,
                  boxShadow: `0 5px 0 ${M4.ilhaEscura}`,
                }}
              >
                +
              </button>
            </div>
          ))}
        </div>
      </div>
    </PalcoM4>
  )
}

export function CodigoGame(props: ExploradorGameProps<'codigo'>) {
  return props.config.stage === 'objeto' ? <Saquinhos {...props} /> : <Cofrinho {...props} />
}

function pistaFig(x: number, y: number, config: Config, terms: readonly number[], total: number) {
  let cx = x + 30
  const partes = terms.map((term, index) => {
    const s = config.symbols[term] ?? 'estrela'
    const out = (
      // biome-ignore lint/suspicious/noArrayIndexKey: a posição na pista é a identidade
      <g key={index}>
        {index ? (
          <text
            x={cx + 18}
            y={y + 78}
            textAnchor="middle"
            style={{ fontFamily: "var(--font-baloo, 'Baloo 2'), sans-serif" }}
            fontWeight="800"
            fontSize="52"
          >
            +
          </text>
        ) : null}
        <g transform={`translate(${cx + (index ? 40 : 0)} ${y + 26}) scale(${68 / 24})`}>
          <path
            d={SIMBOLO[s].d}
            fill={SIMBOLO[s].cor}
            stroke={M4.tinta}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        </g>
      </g>
    )
    cx += (index ? 40 : 0) + 76
    return out
  })
  return (
    <g>
      <rect
        x={x}
        y={y}
        width="440"
        height="120"
        rx="22"
        fill="#fff"
        stroke={M4.borda}
        strokeWidth="4"
      />
      {partes}
      <text
        x={cx + 20}
        y={y + 80}
        textAnchor="middle"
        style={{ fontFamily: "var(--font-baloo, 'Baloo 2'), sans-serif" }}
        fontWeight="800"
        fontSize="52"
      >
        =
      </text>
      <text
        x={cx + 52}
        y={y + 82}
        style={{ fontFamily: "var(--font-baloo, 'Baloo 2'), sans-serif" }}
        fontWeight="800"
        fontSize="62"
        fill={M4.tinta}
      >
        {total}
      </text>
    </g>
  )
}

/** O cartão: as pistas desenhadas, lado a lado. */
export function codigoFigura(config: Config) {
  const ask = SIMBOLO[config.symbols[config.ask ?? 0] ?? 'estrela'].nome
  const falas = config.clues.map(
    (clue, index) =>
      `Pista ${index + 1}: ${clue.terms.map((term) => SIMBOLO[config.symbols[term] ?? 'estrela'].nome).join(' mais ')} igual a ${clue.total}.`,
  )
  return (
    <FiguraM4
      label={`${falas.join(' ')} Quanto vale ${ask === 'estrela' || ask === 'lua' || ask === 'bolinha' ? 'a' : 'o'} ${ask}?`}
      pergunta={`Cada símbolo vale sempre o mesmo. Quanto vale ${ask === 'estrela' || ask === 'lua' || ask === 'bolinha' ? 'a' : 'o'} ${ask}?`}
    >
      {config.clues.slice(0, 2).map((clue, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a ordem das pistas é fixa
        <g key={index}>{pistaFig(80 + index * 504, 92, config, clue.terms, clue.total)}</g>
      ))}
    </FiguraM4>
  )
}
