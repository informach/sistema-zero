'use client'

import type { FaiscaGameConfig } from '@sistemazero/core/activity-games'
import {
  type SemolharCor,
  semolharAzar,
  semolharCumpre,
} from '@sistemazero/core/activity-games/explorador/m4'
import { useEffect, useRef, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { BALOO_M4, FiguraM4, M4, MaisMenos, PalcoM4 } from './m4-comum'
import type { ExploradorGameProps } from './tipos'

/**
 * E13 · Tirar sem olhar (protótipo `E13-SemOlhar`): o saco (R1), a gaveta escura das meias (R2)
 * e a caixa do cartão. A criança escolhe quantas tirar (− e +) e toca em “Tirar com azar”: o
 * Zappy tira o pior primeiro, uma de cada vez, e só então a rodada confere.
 */

type Config = Extract<FaiscaGameConfig, { mechanic: 'semolhar' }>

/** O ritmo do azar (o teste acelera). */
export const SEMOLHAR_PACE = { tirada: 600 }

const COR: Record<SemolharCor, readonly [string, string]> = {
  vermelha: ['#e8443a', '#9e2a22'],
  azul: ['#1b5cf3', '#0a2a7a'],
  verde: ['#0f9a55', '#0a6e3c'],
  amarela: ['#ffc02e', '#b98100'],
}
const ORDEM = ['Uma', 'Duas', 'Três', 'Quatro', 'Cinco', 'Seis', 'Sete', 'Oito', 'Nove']

function Peca({
  thing,
  cor,
  size,
}: Readonly<{ thing: 'bola' | 'meia'; cor: SemolharCor; size: number | '100%' }>) {
  const [fill, stroke] = COR[cor]
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <path
        d={
          thing === 'bola'
            ? 'M50 8a42 42 0 1 0 .1 0z'
            : 'M34 6H66V56L86 68C96 74 92 94 78 94H46C34 94 30 82 34 72Z'
        }
        fill={fill}
        stroke={stroke}
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <path
        d={thing === 'bola' ? 'M30 30q10-12 24-12' : 'M40 22H60'}
        stroke="#fff"
        strokeWidth="7"
        fill="none"
        strokeLinecap="round"
        opacity=".6"
      />
    </svg>
  )
}

function Saco() {
  return (
    <svg width="100%" height="100%" viewBox="0 0 340 300" aria-hidden="true">
      <path
        d="M120 70C80 90 40 150 44 210C48 268 100 290 170 290C240 290 292 268 296 210C300 150 260 90 220 70Z"
        fill="#c98d4a"
        stroke="#7a5428"
        strokeWidth="7"
        strokeLinejoin="round"
      />
      <path d="M112 72C130 54 210 54 228 72" stroke="#7a5428" strokeWidth="7" fill="none" />
      <path
        d="M120 46C140 66 200 66 220 46L228 72H112Z"
        fill="#b9793a"
        stroke="#7a5428"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <path
        d="M150 60C160 40 180 40 190 60"
        stroke="#cf3f36"
        strokeWidth="8"
        fill="none"
        strokeLinecap="round"
      />
      <text
        x="170"
        y="220"
        textAnchor="middle"
        style={{ fontFamily: "var(--font-baloo, 'Baloo 2'), sans-serif" }}
        fontWeight="800"
        fontSize="110"
        fill="#7a5428"
        opacity=".55"
      >
        ?
      </text>
    </svg>
  )
}

function Gaveta() {
  return (
    <svg width="100%" height="100%" viewBox="0 0 420 340" aria-hidden="true">
      <rect
        x="20"
        y="10"
        width="380"
        height="318"
        rx="22"
        fill="#b98a4a"
        stroke="#7a5428"
        strokeWidth="7"
      />
      <rect
        x="40"
        y="28"
        width="340"
        height="96"
        rx="12"
        fill="#d9ac6c"
        stroke="#7a5428"
        strokeWidth="5"
      />
      <rect x="182" y="66" width="56" height="16" rx="8" fill="#7a5428" />
      <path
        d="M10 160H410L396 316H24Z"
        fill="#d9ac6c"
        stroke="#7a5428"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <path d="M34 168H386L376 238H44Z" fill="#1b1430" />
      <rect x="176" y="262" width="68" height="18" rx="9" fill="#7a5428" />
    </svg>
  )
}

/** A caixa fechada (o desenho do cartão também usa). */
function CaixaDesenho() {
  return (
    <>
      <path
        d="M30 90L100 30H390L320 90Z"
        fill="#d9ac6c"
        stroke="#b98a4a"
        strokeWidth="7"
        strokeLinejoin="round"
      />
      <path
        d="M320 90L390 30V250L320 318Z"
        fill="#c99a5a"
        stroke="#b98a4a"
        strokeWidth="7"
        strokeLinejoin="round"
      />
      <rect
        x="30"
        y="90"
        width="290"
        height="228"
        rx="10"
        fill="#e8c48f"
        stroke="#b98a4a"
        strokeWidth="7"
      />
      <ellipse cx="236" cy="58" rx="64" ry="20" fill="#1b1430" />
      <text
        x="175"
        y="222"
        textAnchor="middle"
        style={{ fontFamily: "var(--font-baloo, 'Baloo 2'), sans-serif" }}
        fontWeight="800"
        fontSize="110"
        fill="#b98a4a"
      >
        ?
      </text>
    </>
  )
}

const NOME_LUGAR = { saco: 'saco', gaveta: 'gaveta', caixa: 'caixa' } as const
const plural = (cor: SemolharCor, n: number) =>
  n === 1 ? cor : cor === 'azul' ? 'azuis' : cor === 'verde' ? 'verdes' : `${cor}s`

function dentroLabel(config: Config) {
  const partes = config.items.map((item) =>
    item.count === null
      ? `muitas ${config.thing === 'meia' ? 'meias' : 'bolas'} ${plural(item.color, 2)}`
      : `${item.count} ${plural(item.color, item.count)}`,
  )
  return `Dentro ${config.place === 'gaveta' ? 'da' : config.place === 'saco' ? 'do' : 'da'} ${NOME_LUGAR[config.place]}: ${partes.join(' e ')}`
}

export function SemOlharGame({
  config,
  play,
  disabled,
  marks,
  mode,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'semolhar'>) {
  const azar = semolharAzar(config)
  /** Quantas já caíram na animação (`null` = parado). */
  const [andando, setAndando] = useState<number | null>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const n = play.count
  const vistas = andando ?? (play.drawn ? n : 0)
  const saiu = azar.slice(0, vistas)
  const k = semolharCumpre(config, saiu)
  const terminou = play.drawn && andando === null
  const resultado = !terminou ? null : !k ? 'nao' : n > k ? 'demais' : 'ok'
  const ruim = marks.has('nao') || resultado === 'nao'
  const travado = disabled || andando !== null
  const alvo =
    config.want === 'par' ? 'um par' : `uma ${config.want === 'azul' ? 'azul' : config.want}`

  function mudar(delta: number) {
    const next = Math.min(config.max, Math.max(1, n + delta))
    if (next === n) {
      onSay(delta > 0 ? `Não dá para tirar mais que ${config.max}.` : 'Tire pelo menos uma.')
      return
    }
    onPlay({ ...play, count: next, drawn: false })
  }

  function tirar() {
    if (travado) return
    timers.current.forEach(clearTimeout)
    setAndando(0)
    onPlay({ ...play, drawn: false })
    onSay('Com azar, sai o pior primeiro. Veja!')
    const seq = azar.slice(0, n)
    seq.forEach((cor, index) => {
      timers.current.push(
        setTimeout(
          () => {
            setAndando(index + 1)
            onSay(`${ORDEM[index] ?? index + 1}: ${cor}.`)
          },
          SEMOLHAR_PACE.tirada * (index + 1),
        ),
      )
    })
    timers.current.push(
      setTimeout(
        () => {
          setAndando(null)
          const next = { ...play, drawn: true }
          if (mode === 'toy') {
            onPlay(next)
            const kk = semolharCumpre(config, seq)
            onSay(
              !kk
                ? `Com azar, não veio ${alvo}. Tire mais!`
                : n > kk
                  ? `Deu certo, mas já era certeza com ${kk}.`
                  : `Mesmo com azar, com ${n} é certeza! Volte ao cartão e escolha.`,
            )
          } else (onDecide ?? onPlay)(next)
        },
        SEMOLHAR_PACE.tirada * (seq.length + 1),
      ),
    )
  }

  const azarTxt =
    andando !== null
      ? 'Tirando com azar...'
      : resultado === 'ok'
        ? `Com ${n}, é certeza!`
        : resultado === 'nao'
          ? `Com azar, não veio ${alvo}.`
          : resultado === 'demais'
            ? `Já era certeza com ${k}.`
            : 'Azar: sai o pior primeiro.'

  // Dentro: as que saíram ficam apagadas (as “muitas” da gaveta não acabam).
  const usados = new Map<SemolharCor, number>()
  for (const cor of saiu) usados.set(cor, (usados.get(cor) ?? 0) + 1)
  const vistos = new Map<SemolharCor, number>()
  const muitas = config.items.some((item) => item.count === null)
  // As “muitas” da gaveta: quatro desenhadas, alternando as cores (e não acabam).
  const dentro: { cor: SemolharCor; fora: boolean }[] = muitas
    ? Array.from({ length: 4 }, (_, index) => ({
        cor: config.items[index % config.items.length]?.color ?? 'azul',
        fora: false,
      }))
    : config.items.flatMap((item) =>
        Array.from({ length: item.count ?? 0 }, () => {
          const v = (vistos.get(item.color) ?? 0) + 1
          vistos.set(item.color, v)
          return { cor: item.color, fora: v <= (usados.get(item.color) ?? 0) }
        }),
      )

  return (
    <PalcoM4 className="@container/semolhar">
      {/* Empilhado (estreito, no celular), o saco fica menor e ao lado do “Dentro”. */}
      <div className="flex flex-wrap items-start justify-center gap-x-10 gap-y-5">
        <div className="flex w-[360px] max-w-full flex-col items-center gap-4 @max-[1079px]/semolhar:w-[680px] @max-[1079px]/semolhar:flex-row @max-[1079px]/semolhar:flex-wrap @max-[1079px]/semolhar:justify-center">
          <div
            key={vistas}
            className={cn(
              'h-[300px] w-[340px] shrink-0 @max-[1079px]/semolhar:h-[160px] @max-[1079px]/semolhar:w-[180px]',
              vistas > 0 && andando !== null && 'fg-wrong',
            )}
          >
            {config.place === 'saco' ? (
              <Saco />
            ) : config.place === 'gaveta' ? (
              <Gaveta />
            ) : (
              <svg width="100%" height="100%" viewBox="0 0 420 340" aria-hidden="true">
                <CaixaDesenho />
              </svg>
            )}
          </div>
          <div
            role="img"
            aria-label={dentroLabel(config)}
            className="flex min-h-[76px] items-center gap-1 whitespace-nowrap rounded-[38px] bg-white px-4 py-2 @max-[1079px]/semolhar:max-w-full @max-[1079px]/semolhar:flex-wrap"
            style={{ boxShadow: `0 0 0 3px ${M4.linha}` }}
          >
            <span style={{ ...BALOO_M4, fontSize: 24, color: M4.funda, marginRight: 6 }}>
              Dentro:
            </span>
            {dentro.map((item, index) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: peças iguais, sem identidade própria
                key={index}
                style={{ opacity: item.fora ? 0.2 : 1, width: 38, height: 38 }}
              >
                <Peca thing={config.thing} cor={item.cor} size={38} />
              </span>
            ))}
            {muitas ? (
              <span style={{ ...BALOO_M4, fontSize: 26, color: M4.funda }}>muitas!</span>
            ) : null}
          </div>
        </div>

        <div className="flex w-[680px] max-w-full flex-col gap-4">
          <div
            className="flex h-[124px] items-center gap-4 rounded-[28px] bg-white px-6"
            style={{ boxShadow: `0 0 0 3px ${M4.linha}` }}
          >
            <span className="flex-1" style={{ ...BALOO_M4, fontSize: 34, color: M4.funda }}>
              Quantas tirar?
            </span>
            <MaisMenos
              sinal="-"
              label="Tirar uma a menos"
              disabled={travado}
              onClick={() => mudar(-1)}
            />
            <span
              aria-live="polite"
              role="status"
              aria-label={`Tirar ${n}`}
              className="grid place-items-center"
              style={{
                ...BALOO_M4,
                width: 120,
                height: 92,
                borderRadius: 24,
                background: M4.claro,
                fontSize: 64,
                color: M4.ilha,
              }}
            >
              {n}
            </span>
            <MaisMenos
              sinal="+"
              label="Tirar uma a mais"
              disabled={travado}
              onClick={() => mudar(1)}
            />
          </div>

          <div
            role="group"
            aria-label="O que saiu"
            className={cn(
              'relative min-h-[224px] rounded-[28px] px-5 pt-14 pb-4 @max-[1079px]/semolhar:min-h-[168px] @max-[1079px]/semolhar:pt-11 @max-[1079px]/semolhar:pb-3',
              marks.has('nao') && 'fg-wrong',
            )}
            style={{
              background: 'rgba(255,255,255,.75)',
              boxShadow: `inset 0 0 0 3px ${M4.linha}`,
            }}
          >
            <span
              className="absolute top-3 left-6 @max-[1079px]/semolhar:top-2"
              style={{ ...BALOO_M4, fontSize: 26, color: M4.funda }}
            >
              Saíram:
            </span>
            <div className="flex flex-wrap gap-2">
              {saiu.map((cor, index) => {
                const alvoAqui = k > 0 && index === k - 1
                const par = config.want === 'par' && k > 0 && index < k && cor === saiu[k - 1]
                const ok = alvoAqui || par
                const depois = k > 0 && index >= k && resultado === 'demais'
                return (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: a ordem é a identidade
                    key={index}
                    aria-label={`${index + 1}: ${cor}`}
                    role="img"
                    className="fg-pop relative h-[140px] w-[86px] shrink-0 @max-[1079px]/semolhar:h-[110px] @max-[1079px]/semolhar:w-[70px]"
                    style={{
                      borderRadius: 22,
                      opacity: depois ? 0.35 : 1,
                      background: ok ? M4.verdeClaro : ruim && terminou ? M4.vermelhoClaro : '#fff',
                      boxShadow: ok
                        ? `0 0 0 4px ${M4.verde}`
                        : ruim && terminou
                          ? `0 0 0 4px ${M4.vermelho}`
                          : `0 0 0 2px ${M4.linha}`,
                    }}
                  >
                    <span className="absolute inset-x-[5px] top-1.5 aspect-square">
                      <Peca thing={config.thing} cor={cor} size="100%" />
                    </span>
                    <span
                      className="absolute bottom-2 left-1/2 grid size-10 -translate-x-1/2 place-items-center rounded-full text-white @max-[1079px]/semolhar:bottom-1.5 @max-[1079px]/semolhar:size-8"
                      style={{ ...BALOO_M4, background: M4.tinta, fontSize: 22 }}
                    >
                      {index + 1}
                    </span>
                  </span>
                )
              })}
            </div>
          </div>

          <div
            className={cn(
              'flex min-h-[100px] flex-wrap items-center gap-4 rounded-[28px] px-5 py-3',
              (marks.has('demais') || resultado === 'demais') && 'fg-wrong',
            )}
            style={{ background: M4.claro }}
          >
            <span className="min-w-0 flex-1" style={{ ...BALOO_M4, fontSize: 26, color: M4.funda }}>
              {azarTxt}
            </span>
            <button
              type="button"
              aria-label="Tirar com azar"
              disabled={travado}
              onClick={tirar}
              className="flex h-[84px] items-center gap-3 rounded-[28px] pr-7 pl-4 text-white transition active:translate-y-1 disabled:opacity-60"
              style={{
                ...BALOO_M4,
                fontSize: 30,
                background: M4.ilha,
                boxShadow: `0 8px 0 ${M4.ilhaEscura}`,
              }}
            >
              <span className="grid size-[54px] place-items-center rounded-[17px] bg-white">
                <Peca thing={config.thing} cor={azar[0] ?? 'vermelha'} size={36} />
              </span>
              Tirar com azar
            </button>
          </div>
        </div>
      </div>
    </PalcoM4>
  )
}

function bola(x: number, cor: SemolharCor) {
  const [fill, stroke] = COR[cor]
  return (
    <g key={x} transform={`translate(${x} 125) scale(.62)`}>
      <path d="M50 8a42 42 0 1 0 .1 0z" fill={fill} stroke={stroke} strokeWidth="6" />
      <path
        d="M30 30q10-12 24-12"
        stroke="#fff"
        strokeWidth="7"
        fill="none"
        strokeLinecap="round"
        opacity=".6"
      />
    </g>
  )
}

/** O cartão: a caixa fechada, a seta e o que há dentro dela. */
export function semolharFigura(config: Config) {
  const pecas = config.items.flatMap((item) =>
    Array.from({ length: item.count ?? 0 }, () => item.color),
  )
  const want = config.want === 'par' ? 'um par' : `uma ${config.want}`
  const partes = config.items
    .map((item) => `${item.count} ${plural(item.color, item.count ?? 2)}`)
    .join(' e ')
  return (
    <FiguraM4
      label={`Uma caixa fechada. Dentro dela há ${partes}.`}
      pergunta={`${partes.charAt(0).toUpperCase()}${partes.slice(1)}. Quantas tirar, sem olhar, para ter certeza de ${want}?`}
    >
      <g transform="translate(150 58) scale(.58)">
        <CaixaDesenho />
      </g>
      <path
        d="M420 156h60M464 140l18 16-18 16"
        stroke={M4.ilha}
        strokeWidth="7"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="510"
        y="100"
        width={Math.max(560, pecas.length * 74 + 40)}
        height="112"
        rx="56"
        fill="#fff"
        stroke={M4.linha}
        strokeWidth="4"
        strokeDasharray="12 10"
      />
      {pecas.map((cor, index) => bola(540 + index * 74, cor))}
    </FiguraM4>
  )
}
