'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import {
  exploradorDoMeio,
  exploradorNivelada,
  exploradorNivelarColunas,
  exploradorNivelarCrescidas,
} from '@sistemazero/core/activity-games/explorador/v2'
import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import { useRetratoI2 } from './i2-comum'
import { PlacaConferir } from './placa-conferir'
import type { ExploradorGameProps } from './tipos'
import {
  AcaoV,
  BALOO,
  CartasV,
  COR_V,
  NUNITO,
  noPalco,
  Palco,
  PorqueNoPalco,
  Rotulo,
  TINTA,
  VERDE,
} from './v2-comum'

/**
 * V08 · Nivelar ou pegar a do meio (protótipos `V08-Nivelar` e `V08-Nivelar-celular`).
 * - Objeto (contraexemplo, 2 etapas): as torres 7, 12 e 5. Etapa 1: nivelar (tocar numa alta e numa
 *   baixa, ou arrastar o cubo de cima; Conferir mostra a mais alta). Niveladas em 8, a de 12 vira
 *   36 e sobe a placa do Dedé; depois, “Nivelar de novo” (a linha da nivelada em 16 e os cubos que
 *   desceriam acesos, sem mexer nas torres) e “Pôr em ordem” (5, 7, 36: a do meio acende). Porquê.
 * - Desenho (vale sempre): o gráfico 4, 6, 9, 11, 15; “+10 na maior” duas vezes; e com 115?
 * - Brinquedo do cartão: as notas nos lugares da fila (tocar ou arrastar); em ordem, o do meio.
 * As torres encolhem quando o porquê sobe.
 */

/** O tempo entre nivelar e a etapa 2. Mutável só para os testes de DOM andarem rápido. */
export const V2_PACE = { etapa: 2600 }

const CUBO = ['#5fbf8f', '#2f7a55'] as const

type Props = ExploradorGameProps<'nivelar'> & { retrato: boolean }

export function NivelarJogo(props: ExploradorGameProps<'nivelar'>) {
  const [ref, retrato] = useRetratoI2()
  const { config } = props
  return (
    <div ref={ref} className="w-full">
      {config.stage === 'objeto' ? (
        <Torres {...props} retrato={retrato} />
      ) : config.stage === 'desenho' ? (
        <Grafico {...props} retrato={retrato} />
      ) : (
        <Fila {...props} retrato={retrato} />
      )}
    </div>
  )
}

/** Uma plaquinha (“Nivelada: 8”, “A do meio: 7”). */
function Plaquinha({
  at,
  rot,
  val,
  on,
  pisca,
  retrato,
}: Readonly<{
  at: CSSProperties
  rot: string
  val: string
  on: boolean
  pisca: boolean
  retrato: boolean
}>) {
  return (
    <span
      role="img"
      aria-label={`${rot}: ${val}`}
      className={cn(pisca && 'animate-pulse')}
      style={{
        ...at,
        boxSizing: 'border-box',
        borderRadius: 16,
        background: on ? '#fff3c4' : '#fff',
        boxShadow: `0 0 0 3px ${pisca ? COR_V.ruim : on ? '#e8a317' : COR_V.verdeMeio}`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: BALOO,
        fontWeight: 800,
        color: VERDE.texto,
        lineHeight: 1,
      }}
    >
      <span style={{ fontSize: retrato ? 14 : 18 }}>{rot}</span>
      <b style={{ fontSize: retrato ? 22 : 30 }}>{val}</b>
    </span>
  )
}

// ── Objeto: as torres ──

function Torres({ config, play, disabled, marks, onPlay, onDecide, onSay, retrato }: Props) {
  const P = noPalco(retrato)
  const torres = config.torres ?? [7, 12, 5]
  const cresce = config.cresce ?? { torre: 1, para: 36 }
  const e2 = Boolean(play.segunda)
  const alt = e2 ? exploradorNivelarCrescidas(torres, cresce) : (play.alturas ?? torres)
  const ok1 = !e2 && alt.every((a) => a === alt[0])
  const n1 = exploradorNivelada(torres)
  const m1 = exploradorDoMeio(torres)
  const n2 = exploradorNivelada(exploradorNivelarCrescidas(torres, cresce))
  const ordenadas = [...exploradorNivelarCrescidas(torres, cresce)].sort((a, b) => a - b)
  const liberado = e2 && play.veredito != null
  const fim = Boolean(play.nivelou && play.ordem)
  const decide = onDecide ?? onPlay
  const [sel, setSel] = useState<number | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  const L = retrato
    ? { tx: [16, 80, 144], w: 60, chao: fim ? 384 : 652, cubo: fim ? 7 : 13, topo: fim ? 112 : 150 }
    : {
        tx: [90, 260, 430],
        w: 140,
        chao: fim ? 404 : 652,
        cubo: fim ? 7 : 14,
        topo: fim ? 112 : 140,
      }
  const ord = [0, 1, 2].sort((a, b) => (alt[a] ?? 0) - (alt[b] ?? 0))
  const meio = e2 && play.ordem ? (ord[1] ?? -1) : -1
  const posX = (i: number) => L.tx[e2 && play.ordem ? ord.indexOf(i) : i] ?? 0
  const quem = config.placa?.quem === 'debinha' ? 'a Debinha' : 'o Dedé'

  function passar(i: number, j: number) {
    if (i === j || !(alt[i] ?? 0)) return
    const next = alt.map((a, k) => (k === i ? a - 1 : k === j ? a + 1 : a))
    setSel(null)
    onPlay({ ...play, alturas: next })
    if (next.every((a) => a === next[0])) {
      onSay(`Niveladas! A nivelada é ${n1}. A do meio é ${m1}.`)
      timer.current = setTimeout(() => {
        onPlay({ ...play, alturas: next, segunda: true })
        onSay(
          `A planta de ${torres[cresce.torre]} cresceu: agora mede ${cresce.para}. O que ${quem} diz vale sempre?`,
        )
      }, V2_PACE.etapa)
    }
  }
  function tocarTorre(i: number) {
    if (disabled) return
    if (e2) {
      onSay(
        liberado
          ? 'Use os botões: Nivelar de novo e Pôr em ordem.'
          : `Primeiro responda: o que ${quem} diz vale sempre?`,
      )
      return
    }
    if (ok1) return
    if (sel === null) {
      if (!alt[i]) return
      setSel(i)
      onSay(`Torre de ${alt[i]}. Agora toque na torre que recebe o cubo.`)
      return
    }
    if (sel === i) {
      setSel(null)
      return
    }
    passar(sel, i)
  }
  const drag = useFaiscaDrag(
    (item, target) => {
      if (e2 || ok1 || disabled) return
      const i = Number(item.slice(6))
      const j = Number(target.slice(6))
      if (target.startsWith('torre-') && i !== j) passar(i, j)
    },
    { pode: (item, alvo) => alvo !== item },
  )
  function nivelar() {
    if (disabled) return
    if (!liberado) {
      onSay(`Primeiro responda: o que ${quem} diz vale sempre?`)
      return
    }
    if (play.nivelou) {
      onSay(`Já nivelou: ${n2} em cada.`)
      return
    }
    if (play.ordem) {
      decide({ ...play, nivelou: true })
      return
    }
    onPlay({ ...play, nivelou: true })
    onSay(
      `Os ${cresce.para - n2} cubos de cima descem para as outras: ${n2} em cada. A nivelada pulou de ${n1} para ${n2}.`,
    )
  }
  function ordenar() {
    if (disabled) return
    if (!liberado) {
      onSay(`Primeiro responda: o que ${quem} diz vale sempre?`)
      return
    }
    if (play.ordem) {
      onSay(`Já está em ordem: ${ordenadas.join(', ')}.`)
      return
    }
    if (play.nivelou) {
      decide({ ...play, ordem: true })
      return
    }
    onPlay({ ...play, ordem: true })
    onSay(`Em ordem: ${ordenadas.join(', ')}. A do meio continua ${exploradorDoMeio(ordenadas)}.`)
  }

  const x0 = (L.tx[0] ?? 0) - (retrato ? 4 : 10)
  const x1 = (L.tx[2] ?? 0) + L.w + 10
  const plaq = retrato
    ? [P(214, 200, 156, 52), P(214, 260, 156, 52)]
    : [P(620, 220, 250, 80), P(890, 220, 250, 80)]
  const instr = !e2
    ? 'Nivele as torres: deixe todas da mesma altura.'
    : fim
      ? 'A nivelada mudou. A do meio, não.'
      : `A planta de ${torres[cresce.torre]} cresceu: agora mede ${cresce.para}.`
  const ip = retrato ? P(214, 112, 156) : e2 ? P(620, 124, 520) : P(90, 372, 480)
  const botao = (feito: boolean): CSSProperties =>
    feito
      ? { background: COR_V.okClaro, color: '#06472f', boxShadow: `0 0 0 3px ${COR_V.ok}` }
      : { background: VERDE.main, color: '#fff', boxShadow: `0 7px 0 ${VERDE.deep}` }

  return (
    <Palco retrato={retrato}>
      <span
        aria-hidden="true"
        style={{
          ...P(x0, L.chao, x1 - x0, 6),
          borderRadius: 3,
          background: '#7a5a2b',
          transition: 'top .4s ease',
        }}
      />
      {alt.map((n, i) => {
        const x = posX(i)
        const th = n * L.cubo
        let sb = 0
        let sh = 0
        let fb = 0
        let fh = 0
        if (e2 && play.nivelou) {
          if (n > n2) {
            sb = n2 * L.cubo
            sh = (n - n2) * L.cubo
          } else {
            fb = n * L.cubo
            fh = (n2 - n) * L.cubo
          }
        }
        const escolhida = sel === i
        const pisca = marks.has(`torre-${i}`)
        const ehMeio = i === meio
        const alto = Math.max(th, fb + fh)
        const b = drag.bind(`torre-${i}`, disabled || e2 || ok1)
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: as três torres, fixas
            key={i}
            type="button"
            data-fg-drop={`torre-${i}`}
            aria-label={`Torre com ${n} cubos${e2 ? '' : '. Toque numa alta e depois numa baixa.'}`}
            aria-pressed={escolhida}
            disabled={disabled}
            onPointerDown={b.onPointerDown}
            onPointerMove={b.onPointerMove}
            onPointerUp={b.onPointerUp}
            onPointerCancel={b.onPointerCancel}
            onClick={drag.tap(() => tocarTorre(i))}
            className={cn(pisca && 'animate-pulse')}
            style={{
              ...P(x, L.topo, L.w, L.chao - L.topo),
              zIndex: 10,
              border: 0,
              padding: 0,
              borderRadius: 14,
              touchAction: 'none',
              background: ehMeio
                ? 'rgba(255,243,196,.9)'
                : escolhida
                  ? 'rgba(255,243,196,.6)'
                  : 'transparent',
              boxShadow: ehMeio
                ? '0 0 0 4px #e8a317'
                : escolhida
                  ? `0 0 0 4px ${COR_V.amarelo}`
                  : pisca
                    ? `0 0 0 4px ${COR_V.ruim}`
                    : 'none',
              transition: 'left .45s ease, top .4s ease, height .4s ease',
            }}
          >
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: 8,
                right: 8,
                bottom: 0,
                height: th,
                borderRadius: 4,
                background: `repeating-linear-gradient(to top, ${CUBO[0]} 0 ${L.cubo - 2}px, ${CUBO[1]} ${L.cubo - 2}px ${L.cubo}px)`,
                boxShadow: `inset 0 0 0 2px ${CUBO[1]}`,
                transition: 'height .4s ease',
              }}
            />
            {sh ? (
              <span
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: 8,
                  right: 8,
                  bottom: sb,
                  height: sh,
                  borderRadius: 4,
                  background: 'rgba(255,192,46,.55)',
                  boxShadow: 'inset 0 0 0 2px #b98100',
                }}
              />
            ) : null}
            {fh ? (
              <span
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: 8,
                  right: 8,
                  bottom: fb,
                  height: fh,
                  borderRadius: 4,
                  boxShadow: 'inset 0 0 0 2px #b98100',
                  background:
                    'repeating-linear-gradient(45deg, rgba(255,192,46,.25) 0 5px, transparent 5px 10px)',
                }}
              />
            ) : null}
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: alto + 6,
                textAlign: 'center',
                fontFamily: BALOO,
                fontWeight: 800,
                fontSize: retrato ? 20 : 28,
                lineHeight: 1,
                color: VERDE.texto,
              }}
            >
              {n}
            </span>
            {ehMeio ? (
              <span
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: -10,
                  right: -10,
                  bottom: alto + (retrato ? 30 : 42),
                  textAlign: 'center',
                  fontFamily: NUNITO,
                  fontWeight: 900,
                  fontSize: retrato ? 13 : 20,
                  lineHeight: 1,
                  color: '#b98100',
                }}
              >
                a do meio
              </span>
            ) : null}
            {b.style ? (
              <span
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: 8,
                  right: 8,
                  bottom: th - L.cubo,
                  height: L.cubo + 4,
                  borderRadius: 4,
                  background: CUBO[0],
                  boxShadow: `inset 0 0 0 2px ${CUBO[1]}, 0 6px 12px rgba(0,0,0,.25)`,
                  transform: b.style.transform,
                  zIndex: 50,
                  pointerEvents: 'none',
                }}
              />
            ) : null}
          </button>
        )
      })}
      {e2 && play.nivelou ? (
        <>
          <span
            aria-hidden="true"
            style={{
              ...P(x0, L.chao - n2 * L.cubo - 2, x1 - x0, 0),
              borderTop: '4px dashed #cf6d00',
              zIndex: 24,
              transition: 'top .4s ease',
            }}
          />
          <span
            aria-hidden="true"
            style={{
              ...P(retrato ? x0 + 2 : x1 + 4, L.chao - n2 * L.cubo - (retrato ? 26 : 16)),
              padding: '0 6px',
              borderRadius: 8,
              background: '#cf6d00',
              color: '#fff',
              fontFamily: BALOO,
              fontWeight: 800,
              fontSize: retrato ? 16 : 22,
              zIndex: 24,
            }}
          >
            {n2}
          </span>
        </>
      ) : null}
      <span
        aria-live="polite"
        style={{
          ...ip,
          fontFamily: BALOO,
          fontWeight: 800,
          fontSize: retrato ? 17 : 28,
          lineHeight: retrato ? 1.12 : 1.15,
          color: VERDE.texto,
        }}
      >
        {instr}
      </span>
      {ok1 || e2 ? (
        <>
          <Plaquinha
            at={plaq[0] ?? {}}
            rot="Nivelada"
            val={e2 && play.nivelou ? `${n1} → ${n2}` : String(n1)}
            on={Boolean(e2 && play.nivelou)}
            pisca={false}
            retrato={retrato}
          />
          <Plaquinha
            at={plaq[1] ?? {}}
            rot="A do meio"
            val={e2 && play.ordem ? `${m1} → ${exploradorDoMeio(ordenadas)}` : String(m1)}
            on={Boolean(e2 && play.ordem)}
            pisca={false}
            retrato={retrato}
          />
        </>
      ) : null}
      {liberado ? (
        <>
          <button
            type="button"
            aria-label="Nivelar de novo"
            aria-pressed={Boolean(play.nivelou)}
            disabled={disabled}
            onClick={nivelar}
            className="transition active:translate-y-1"
            style={{
              ...(retrato ? P(214, 330, 156, 64) : P(620, 330, 250, 90)),
              zIndex: 20,
              border: 0,
              borderRadius: retrato ? 20 : 26,
              fontFamily: BALOO,
              fontWeight: 800,
              fontSize: retrato ? 19 : 26,
              lineHeight: retrato ? 1 : 1.1,
              ...botao(Boolean(play.nivelou)),
            }}
          >
            {retrato ? (
              <>
                Nivelar
                <br />
                de novo
              </>
            ) : (
              'Nivelar de novo'
            )}
          </button>
          <button
            type="button"
            aria-label="Pôr em ordem"
            aria-pressed={Boolean(play.ordem)}
            disabled={disabled}
            onClick={ordenar}
            className="transition active:translate-y-1"
            style={{
              ...(retrato ? P(214, 404, 156, 64) : P(890, 330, 250, 90)),
              zIndex: 20,
              border: 0,
              borderRadius: retrato ? 20 : 26,
              fontFamily: BALOO,
              fontWeight: 800,
              fontSize: retrato ? 19 : 26,
              ...botao(Boolean(play.ordem)),
            }}
          >
            Pôr em ordem
          </button>
        </>
      ) : null}
      {e2 && !liberado && config.placa ? (
        <div style={{ ...(retrato ? P(16, 106, 358) : P(48, 120, 1104)), zIndex: 35 }}>
          <PlacaConferir
            placa={config.placa}
            disabled={disabled}
            onResponder={(veredito) => {
              if (veredito === 'certo') {
                decide({ ...play, veredito })
                return
              }
              onPlay({ ...play, veredito })
              onSay('Vamos ver. Toque em Nivelar de novo e em Pôr em ordem.')
            }}
          />
        </div>
      ) : null}
      <PorqueNoPalco
        porque={config.porque}
        escolha={play.porque}
        marks={marks}
        disabled={disabled}
        onEscolher={(porque) => decide({ ...play, porque })}
        topo={retrato ? 288 : 300}
        retrato={retrato}
      />
    </Palco>
  )
}

// ── Desenho: o gráfico e “+10 na maior” ──

function Grafico({ config, play, disabled, marks, onPlay, onDecide, onSay, retrato }: Props) {
  const P = noPalco(retrato)
  const plantas = config.plantas ?? [4, 6, 9, 11, 15]
  const mais = config.mais ?? 10
  const toquesPedidos = config.toques ?? 2
  const maior = config.maior ?? 115
  const toques = play.toques ?? 0
  const decide = onDecide ?? onPlay
  const ultima = plantas.length - 1
  const fechou = toques >= toquesPedidos
  const pergunta = plantas.map((v, i) => (i === ultima ? maior : v))
  const certo = exploradorDoMeio(pergunta)
  const mostraMaior = play.answer === certo
  const vals = mostraMaior ? pergunta : exploradorNivelarColunas(plantas, mais, toques)
  const meioV = exploradorDoMeio(vals)
  const L = retrato
    ? { x0: 30, gx: 66, w: 50, chao: 430, k: 3, max: 300 }
    : { x0: 180, gx: 104, w: 64, chao: 640, k: 12, max: 440 }
  const plaq = retrato
    ? [P(16, 440, 168, 52), P(190, 440, 168, 52)]
    : [P(760, 196, 185, 80), P(965, 196, 185, 80)]

  function maisDez() {
    if (disabled || fechou) return
    const agora = toques + 1
    onPlay({ ...play, toques: agora })
    const cols = exploradorNivelarColunas(plantas, mais, agora)
    const m = cols[ultima] ?? 0
    const nv = exploradorNivelada(cols)
    if (agora === toquesPedidos)
      onSay(
        `A maior mede ${m}. A nivelada é ${nv} e a do meio continua ${exploradorDoMeio(cols)}. Se a maior medir ${maior}, quanto fica a do meio?`,
      )
    else onSay(`A maior mede ${m}. A nivelada subiu para ${nv}. E a do meio?`)
  }

  return (
    <Palco retrato={retrato}>
      <Rotulo at={retrato ? P(24, 110) : P(180, 124)} tamanho={retrato ? 17 : 28}>
        {retrato ? 'Cinco plantas (cm)' : 'Cinco plantas, em centímetros.'}
      </Rotulo>
      <span
        aria-hidden="true"
        style={{
          ...P(L.x0 - 16, L.chao, 4 * L.gx + L.w + 32, 4),
          background: TINTA,
        }}
      />
      {vals.map((v, i) => {
        const quebra = v * L.k > L.max
        const hh = quebra ? L.max : v * L.k
        const x = L.x0 + i * L.gx
        const y = L.chao - hh
        const pisca = marks.has(`coluna-${i}`)
        const doMeio = v === meioV && i === 2
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: as cinco colunas, fixas
          <span key={i} role="img" aria-label={`Planta de ${v} centímetros`}>
            <span
              aria-hidden="true"
              className={cn(pisca && 'animate-pulse')}
              style={{
                ...P(x, y, L.w, hh),
                boxSizing: 'border-box',
                borderRadius: '8px 8px 0 0',
                background: doMeio ? '#ffd666' : '#5fbf8f',
                boxShadow: pisca
                  ? `0 0 0 4px ${COR_V.ruim}`
                  : doMeio
                    ? 'inset 0 0 0 3px #b98100'
                    : 'inset 0 0 0 3px #2f7a55',
                transition: 'top .4s ease, height .4s ease',
              }}
            />
            {quebra ? (
              <span
                aria-hidden="true"
                style={{ ...P(x, y + 40, L.w, 0), borderTop: '8px double #f2f8f4' }}
              />
            ) : null}
            <span
              aria-hidden="true"
              style={{
                ...P(x - 20, y - (retrato ? 24 : 34), L.w + 40),
                textAlign: 'center',
                fontFamily: BALOO,
                fontWeight: 800,
                fontSize: retrato ? 17 : 26,
                color: VERDE.texto,
                transition: 'top .4s ease',
              }}
            >
              {quebra ? `≈ ${v}` : v}
            </span>
          </span>
        )
      })}
      <Plaquinha
        at={plaq[0] ?? {}}
        rot="Nivelada"
        val={String(exploradorNivelada(vals))}
        on={false}
        pisca={marks.has('nivelada')}
        retrato={retrato}
      />
      <Plaquinha
        at={plaq[1] ?? {}}
        rot="A do meio"
        val={String(meioV)}
        on
        pisca={false}
        retrato={retrato}
      />
      {fechou ? (
        <>
          <Rotulo
            at={retrato ? P(24, 500) : P(760, 296)}
            largura={retrato ? 342 : 390}
            tamanho={retrato ? 17 : 26}
          >
            Se a maior medir {maior}, quanto fica a do meio?
          </Rotulo>
          <CartasV
            options={config.options ?? []}
            disabled={disabled}
            onPick={(answer) => decide({ ...play, answer })}
            tom={(carta) =>
              carta !== play.answer ? 'nada' : marks.has(`carta-${carta}`) ? 'ruim' : 'escolhida'
            }
            {...(retrato
              ? { at: P(23, 552), w: 80, h: 70, fs: 36, gap: 8 }
              : { at: P(760, 380), w: 90, h: 96, fs: 44, gap: 10 })}
          />
        </>
      ) : (
        <AcaoV
          label={`+${mais} na maior`}
          primario
          disabled={disabled}
          onClick={maisDez}
          tamanho={retrato ? 26 : 30}
          at={retrato ? P(24, 500, 342, 64) : P(760, 300, 390, 84)}
        />
      )}
    </Palco>
  )
}

// ── Brinquedo do cartão: a fila das notas ──

function Fila({ config, play, disabled, onPlay, onSay, retrato }: Props) {
  const P = noPalco(retrato)
  const notas = config.notas ?? [12, 39, 6, 10, 8]
  const lugar = play.lugar ?? notas.map(() => null)
  const meioK = Math.floor(notas.length / 2)
  const [sel, setSel] = useState<number | null>(null)
  const [flash, setFlash] = useState<number | null>(null)
  const L = retrato
    ? {
        fw: 60,
        fh: 60,
        bx: (i: number) => 22 + i * 70,
        by: 190,
        lx: (k: number) => 20 + k * 70,
        ly: 380,
        lw: 62,
        lh: 64,
      }
    : {
        fw: 110,
        fh: 90,
        bx: (i: number) => 210 + i * 150,
        by: 170,
        lx: (k: number) => 200 + k * 150,
        ly: 360,
        lw: 130,
        lh: 110,
      }
  const emOrdem = (fila: readonly (number | null)[]) =>
    fila.every((v) => v !== null) &&
    fila.every((v, k) => k === 0 || (notas[fila[k - 1] ?? 0] ?? 0) < (notas[v ?? 0] ?? 0))
  const pronto = emOrdem(lugar)
  const ordenadas = [...notas].sort((a, b) => a - b)

  function porFicha(i: number, k: number) {
    const next = [...lugar]
    const de = next.indexOf(i)
    const ali = next[k] ?? null
    if (de >= 0) next[de] = ali
    next[k] = i
    setSel(null)
    setFlash(null)
    onPlay({ ...play, lugar: next, meio: false })
    if (next.every((v) => v !== null))
      onSay(
        emOrdem(next)
          ? 'Em ordem! Agora toque no lugar do meio.'
          : 'Ainda não está em ordem: da menor para a maior.',
      )
  }
  function tocarFicha(i: number) {
    if (disabled) return
    if (sel === i) {
      setSel(null)
      return
    }
    setSel(i)
    onSay(`Nota ${notas[i]}. Agora toque no lugar.`)
  }
  function tocarLugar(k: number) {
    if (disabled) return
    if (sel !== null) {
      porFicha(sel, k)
      return
    }
    if (pronto) {
      if (k === meioK) {
        onPlay({ ...play, meio: true })
        onSay(
          `${ordenadas.join(', ')}: a do meio é ${exploradorDoMeio(notas)}. Volte ao cartão e escolha.`,
        )
        return
      }
      setFlash(k)
      onSay('Esse não é o do meio. Conte: são cinco notas.')
      return
    }
    const ali = lugar[k] ?? null
    if (ali !== null) {
      setSel(ali)
      return
    }
    onSay('Toque numa nota e depois no lugar.')
  }
  const drag = useFaiscaDrag((item, target) => {
    if (!target.startsWith('lugar-')) return
    porFicha(Number(item.slice(5)), Number(target.slice(6)))
  })

  return (
    <Palco retrato={retrato}>
      <Rotulo
        at={retrato ? P(24, 112) : P(200, 124)}
        largura={retrato ? 342 : undefined}
        tamanho={retrato ? 18 : 26}
      >
        Ponha as notas em ordem. Depois toque no lugar do meio.
      </Rotulo>
      <Rotulo
        at={retrato ? P(20, 452) : P(200, 482)}
        tamanho={retrato ? 15 : 20}
        nunito
        cor={COR_V.cinza}
      >
        menor
      </Rotulo>
      <Rotulo
        at={retrato ? P(310, 452) : P(870, 482)}
        tamanho={retrato ? 15 : 20}
        nunito
        cor={COR_V.cinza}
      >
        maior
      </Rotulo>
      {notas.map((_, k) => {
        const meio = k === meioK
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: os lugares fixos da fila
            key={k}
            type="button"
            data-fg-drop={`lugar-${k}`}
            aria-label={`Lugar ${k + 1}${meio ? ', o do meio' : ''}`}
            disabled={disabled}
            onClick={() => tocarLugar(k)}
            className={cn(flash === k && 'fg-wrong')}
            style={{
              ...P(L.lx(k), L.ly, L.lw, L.lh),
              zIndex: 10,
              border: 0,
              padding: 0,
              borderRadius: 16,
              background: pronto && meio ? '#fff3c4' : '#fff',
              boxShadow:
                flash === k
                  ? `0 0 0 4px ${COR_V.ruim}`
                  : sel !== null
                    ? `0 0 0 4px ${COR_V.amarelo}, 0 6px 0 4px ${COR_V.amareloEscuro}`
                    : `inset 0 0 0 3px ${COR_V.verdeMeio}`,
            }}
          />
        )
      })}
      {notas.map((n, i) => {
        const k = lugar.indexOf(i)
        const x = k >= 0 ? L.lx(k) + (L.lw - L.fw) / 2 : L.bx(i)
        const y = k >= 0 ? L.ly + (L.lh - L.fh) / 2 : L.by
        const b = drag.bind(`nota-${i}`, disabled)
        return (
          <button
            key={n}
            type="button"
            aria-label={`Nota ${n}`}
            aria-pressed={sel === i}
            disabled={disabled}
            onPointerDown={b.onPointerDown}
            onPointerMove={b.onPointerMove}
            onPointerUp={b.onPointerUp}
            onPointerCancel={b.onPointerCancel}
            onClick={drag.tap(() => tocarFicha(i))}
            style={{
              ...P(x, y, L.fw, L.fh),
              zIndex: b.style ? 50 : 20,
              transform: b.style?.transform,
              touchAction: 'none',
              border: 0,
              padding: 0,
              borderRadius: 14,
              background: '#fffdf0',
              boxShadow:
                sel === i
                  ? `0 0 0 5px ${COR_V.amarelo}, 0 6px 0 5px ${COR_V.amareloEscuro}`
                  : `0 0 0 3px ${TINTA}, 0 5px 0 3px ${TINTA}`,
              fontFamily: BALOO,
              fontWeight: 800,
              fontSize: retrato ? 30 : 52,
              color: VERDE.texto,
            }}
          >
            {n}
          </button>
        )
      })}
    </Palco>
  )
}

// ── A figura do cartão (R3) ──

/** As fichas soltas do cartão (a ordem e a inclinação do protótipo, pela posição na bandeja). */
const SOLTAS = [
  [0, -8],
  [2, 6],
  [1, -4],
  [4, 9],
  [3, -6],
] as const

export function NivelarCartao({ config }: Readonly<{ config: FaiscaGameConfigOf<'nivelar'> }>) {
  const [ref, retrato] = useRetratoI2()
  const notas = config.notas
  if (!notas) return null
  const ordenadas = [...notas].sort((a, b) => a - b)
  const lista = `${ordenadas.slice(0, -1).join(', ')} e ${ordenadas.at(-1) ?? ''}`
  const q = `As notas foram ${lista}. Pondo em ordem, qual é a do meio?`
  const aria = `${q} Desenho: as cinco notas em fichas soltas.`
  const ficha = (
    x: number,
    y: number,
    w: number,
    hh: number,
    n: number,
    rot: number,
    fs: number,
  ) => (
    <g key={`${n}`} transform={`translate(${x + w / 2} ${y + hh / 2}) rotate(${rot})`}>
      <rect
        x={-w / 2}
        y={-hh / 2}
        width={w}
        height={hh}
        rx={12}
        fill="#fffdf0"
        stroke={TINTA}
        strokeWidth={3}
      />
      <text
        x={0}
        y={fs * 0.36}
        textAnchor="middle"
        fontFamily={BALOO}
        fontWeight={800}
        fontSize={fs}
        fill={VERDE.texto}
      >
        {n}
      </text>
    </g>
  )
  const texto = (x: number, y: number, fs: number, txt: string) => (
    <text
      key={`${y}-${txt}`}
      x={x}
      y={y}
      textAnchor="middle"
      fontFamily={NUNITO}
      fontWeight={900}
      fontSize={fs}
      fill={TINTA}
    >
      {txt}
    </text>
  )
  const soltas = SOLTAS.map(([i, rot]) => [notas[i] ?? 0, rot] as const)
  return (
    <div ref={ref} className="w-full">
      {retrato ? (
        <svg
          role="img"
          aria-label={aria}
          viewBox="0 0 342 236"
          className="mx-auto h-auto w-full max-w-[342px]"
        >
          <rect width={342} height={236} rx={18} fill="#f2f8f4" />
          {texto(171, 28, 18, `As notas foram ${lista}.`)}
          {texto(171, 52, 18, 'Pondo em ordem, qual é a do meio?')}
          {(
            [
              [20, 90],
              [130, 120],
              [238, 86],
              [66, 160],
              [190, 162],
            ] as const
          ).map(([x, y], k) => {
            const [n, rot] = soltas[k] ?? ([0, 0] as const)
            return ficha(x, y, 84, 58, n, rot, 36)
          })}
        </svg>
      ) : (
        <svg role="img" aria-label={aria} viewBox="0 0 1104 262" className="h-auto w-full">
          <rect width={1104} height={262} rx={22} fill="#f2f8f4" />
          {texto(552, 48, 28, q)}
          {(
            [
              [250, 96],
              [400, 150],
              [560, 92],
              [710, 150],
              [860, 100],
            ] as const
          ).map(([x, y], k) => {
            const [n, rot] = soltas[k] ?? ([0, 0] as const)
            return ficha(x, y, 120, 84, n, rot, 50)
          })}
        </svg>
      )}
    </div>
  )
}
