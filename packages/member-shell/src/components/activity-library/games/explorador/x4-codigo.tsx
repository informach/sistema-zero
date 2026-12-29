'use client'

import { useState } from 'react'
import { useFaiscaDrag } from '../faisca-game-kit'
import { useTemporizadores } from './a1-pecas'
import { arrastavel, pos } from './a3-comum'
import { BALOO, NUNITO, useRetrato } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'
import { AreaX4, CartasX4, LARANJA, Rotulo, TREME_X4, X4_COR } from './x4-pecas'

/**
 * Aula 14 · O código dos símbolos (protótipo `E14-Codigo`). Momento 1: a balança com as duas peças
 * escondidas e os cubinhos soltos de um lado, o total do outro. Tirar um cubinho de cada lado, um
 * de cada vez (tocar, ou arrastar para a bandeja “tirados”); a balança inclina no meio. Com os dois
 * lados tirados (marca `etapa-2`), as cartas “quanto vale cada peça?”. Momento 2: as duas pistas
 * com estrela e lua; um cartão na estrela vale para TODAS as estrelas; depois a lua.
 */

const T = LARANJA
const ESTRELA = 'M12 2l3 6.5 7 .9-5.2 4.8 1.4 7L12 17.8 5.8 21.2l1.4-7L2 9.4l7-.9z'
const LUA = 'M78 12 A 50 50 0 1 0 108 84 A 40 40 0 1 1 78 12 Z'
/** O quadrinho roxo da peça escondida na conta de cima. */
const PECA_Q = {
  width: 40,
  height: 40,
  borderRadius: 10,
  background: '#8f5cf0',
  color: '#fff',
  display: 'grid',
  placeItems: 'center',
  fontSize: 28,
} as const

function Cubo({ cor }: Readonly<{ cor: string }>) {
  return (
    <svg
      width="52"
      height="52"
      viewBox="0 0 52 52"
      aria-hidden="true"
      style={{ position: 'absolute', left: 2, top: 2 }}
    >
      <rect x="3" y="3" width="46" height="46" rx="9" fill={cor} stroke="#0f1a33" strokeWidth="3" />
      <path d="M11 13 H 31" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".6" />
    </svg>
  )
}

function Caixa({ texto }: Readonly<{ texto: string }>) {
  return (
    <>
      <svg
        width="96"
        height="96"
        viewBox="0 0 96 96"
        aria-hidden="true"
        className="absolute inset-0"
      >
        <rect
          x="4"
          y="10"
          width="88"
          height="82"
          rx="14"
          fill="#8f5cf0"
          stroke="#0f1a33"
          strokeWidth="3.5"
        />
        <path d="M4 32 H 92" stroke="#0f1a33" strokeWidth="3" />
        <rect
          x="40"
          y="4"
          width="16"
          height="30"
          rx="4"
          fill="#ffc02e"
          stroke="#0f1a33"
          strokeWidth="3"
        />
      </svg>
      <span
        aria-hidden="true"
        className="absolute right-0 left-0 text-center"
        style={{ ...BALOO, top: 36, fontSize: 46, color: '#fff', textShadow: '0 2px 0 #0f1a33' }}
      >
        {texto}
      </span>
    </>
  )
}

export function CodigoGame(props: ExploradorGameProps<'aula_exp_codigo'>) {
  return props.config.momento === 1 ? <Balanca {...props} /> : <Simbolos {...props} />
}

type Item = Readonly<{
  id: string
  x: number
  y: number
  lado: 'L' | 'R' | 'foraL' | 'foraR'
  cor: string
}>

function Balanca({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_exp_codigo'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const [ref, retrato] = useRetrato(740)
  const soltas = config.soltas ?? 0
  const total = config.total ?? 0
  const cada = (total - soltas) / 2
  const [e, d] = play.tirados
  const L = soltas - e
  const R = total - d
  const tirou = e === soltas && d === soltas
  const fase = tirou || marks.has('etapa-2') ? 'cartas' : 'tirar'
  const reparte = disabled && play.resposta === cada
  const [treme, setTreme] = useState<'L' | 'R' | null>(null)
  const timers = useTemporizadores()

  // A balança inclina para o lado mais pesado (o lado que perdeu menos).
  const ang = d === e ? 0 : d > e ? -6 : 6
  const dy = 270 * Math.sin((ang * Math.PI) / 180)
  const Y = { L: 436 - dy, R: 436 + dy }

  const itens: Item[] = []
  for (let k = 0; k < L; k++)
    itens.push({
      id: `e${k}`,
      x: 350 + (k % 3) * 56,
      y: Y.L - 60 - Math.floor(k / 3) * 56,
      lado: 'L',
      cor: X4_COR.amarelo,
    })
  for (let k = 0; k < R; k++) {
    if (reparte) {
      const g = k < cada ? 0 : 1
      const j = k % cada
      itens.push({
        id: `d${k}`,
        x: 696 + g * 200 + (j % 3) * 56,
        y: Y.R - 60 - Math.floor(j / 3) * 56,
        lado: 'R',
        cor: g ? X4_COR.laranjaPeca : X4_COR.amarelo,
      })
    } else
      itens.push({
        id: `d${k}`,
        x: 682 + (k % 6) * 56,
        y: Y.R - 60 - Math.floor(k / 6) * 56,
        lado: 'R',
        cor: X4_COR.amarelo,
      })
  }
  for (let k = 0; k < e; k++)
    itens.push({
      id: `tl${k}`,
      x: 150 + (k % 3) * 60,
      y: 526 + Math.floor(k / 3) * 58,
      lado: 'foraL',
      cor: X4_COR.amarelo,
    })
  for (let k = 0; k < d; k++)
    itens.push({
      id: `tr${k}`,
      x: 862 + (k % 3) * 60,
      y: 526 + Math.floor(k / 3) * 58,
      lado: 'foraR',
      cor: X4_COR.amarelo,
    })

  function tremer(lado: 'L' | 'R') {
    setTreme(lado)
    timers.depois(() => setTreme(null), 600)
  }
  function tirar(lado: 'L' | 'R') {
    if (parado || fase !== 'tirar') return
    const meu = lado === 'L' ? e : d
    const outro = lado === 'L' ? d : e
    if (meu > outro) {
      onSay('A balança inclinou. Agora tire do outro lado.')
      tremer(lado)
      return
    }
    if ((lado === 'L' && L === 0) || meu >= soltas) return
    const tirados: [number, number] = lado === 'L' ? [e + 1, d] : [e, d + 1]
    const next = { ...play, tirados }
    if (tirados[0] === soltas && tirados[1] === soltas) return decide(next)
    onPlay(next)
    onSay(
      tirados[0] === tirados[1]
        ? `Reta de novo! Tirou ${tirados[0]} de cada lado.`
        : 'A balança inclinou. Tire o mesmo do outro lado.',
    )
  }
  function devolver(lado: 'foraL' | 'foraR') {
    if (parado || fase !== 'tirar') return
    const de = lado === 'foraL' ? 0 : 1
    const [meu, outro] = de === 0 ? [e, d] : [d, e]
    if (meu <= outro) {
      onSay('Esse cubinho já saiu dos dois lados. Tire outros.')
      return
    }
    const tirados: [number, number] = de === 0 ? [e - 1, d] : [e, d - 1]
    onPlay({ ...play, tirados })
    onSay('Devolveu. A balança ficou reta de novo.')
  }
  function tocar(item: Item) {
    if (parado) return
    if (item.lado === 'L' || item.lado === 'R') return tirar(item.lado)
    return devolver(item.lado)
  }
  const drag = useFaiscaDrag(
    (id, alvo) => {
      const item = itens.find((q) => q.id === id)
      if (!item) return
      if ((item.lado === 'L' || item.lado === 'R') && alvo.startsWith('fora')) tirar(item.lado)
      if ((item.lado === 'foraL' || item.lado === 'foraR') && alvo === 'balanca')
        devolver(item.lado)
    },
    {
      pode: (id, alvo) => {
        const lado = itens.find((q) => q.id === id)?.lado
        if (lado === 'L' || lado === 'R') return alvo.startsWith('fora')
        return alvo === 'balanca'
      },
    },
  )
  const mexe = !parado && fase === 'tirar'
  const resto = L ? `+ ${L} ` : ''

  return (
    <div ref={ref} className="w-full min-w-0">
      <AreaX4 tema={T} label="A balança das peças">
        <svg
          width="1152"
          height="552"
          viewBox="0 0 1152 552"
          aria-hidden="true"
          className="absolute inset-0"
        >
          <path d="M576 88 V 362" stroke={T.stepCru} strokeWidth="20" strokeLinecap="round" />
          <path d="M524 388 H 628 L 600 356 H 552 Z" fill={T.stepCru} />
        </svg>
        <div data-fg-drop="balanca" aria-hidden="true" style={pos(110, 150, 960, 340)} />
        {[140, 852].map((x, i) => (
          <div key={x}>
            <div
              data-fg-drop={i ? 'foraR' : 'foraL'}
              aria-hidden="true"
              style={{
                ...pos(x, 516, 196, 132),
                borderRadius: 22,
                background: '#fff',
                boxShadow: `inset 0 0 0 3px ${T.edge}`,
              }}
            />
            <Rotulo cor={T.deep} style={{ ...pos(x, 490, 196), textAlign: 'center', fontSize: 18 }}>
              tirados
            </Rotulo>
          </div>
        ))}
        {[
          { x: 120, y: Y.L - 228, lado: 'L' as const },
          { x: 660, y: Y.R - 228, lado: 'R' as const },
        ].map((p, i) => (
          <div
            key={p.x}
            aria-hidden="true"
            className={marks.has(`prato-${i}`) ? 'fg-wrong' : undefined}
            style={{
              ...pos(p.x, p.y, 420, 250),
              zIndex: 5,
              pointerEvents: 'none',
              transition: 'top .35s ease',
            }}
          >
            <svg width="420" height="250" viewBox="0 0 420 250" aria-hidden="true">
              <path d="M210 0 L 10 228 M210 0 L 410 228" stroke="#d9946b" strokeWidth="4" />
              <path d="M0 228 Q 210 262 420 228 Z" fill="#f6cdb3" />
              <path d="M0 228 L 420 228" stroke={T.stepCru} strokeWidth="7" strokeLinecap="round" />
            </svg>
          </div>
        ))}
        <div
          aria-hidden="true"
          style={{
            ...pos(320, 191, 560, 18),
            borderRadius: 9,
            background: T.main,
            boxShadow: `inset 0 -5px 0 ${T.stepCru}`,
            transform: `rotate(${ang}deg)`,
            transition: 'transform .35s ease',
            zIndex: 6,
          }}
        />
        <span
          aria-hidden="true"
          style={{
            ...pos(586, 186, 28, 28),
            borderRadius: '50%',
            background: X4_COR.amarelo,
            border: '4px solid #b98100',
            boxSizing: 'border-box',
            zIndex: 7,
          }}
        />
        <div
          role="img"
          aria-label={`Peça mais peça ${resto}${d === e ? 'igual a' : 'diferente de'} ${R}`}
          style={{
            ...pos(430, 122, 340, 52),
            ...BALOO,
            borderRadius: 18,
            background: '#fff',
            boxShadow: `0 0 0 3px ${T.edge}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            zIndex: 7,
            fontSize: 34,
            color: T.deep,
          }}
        >
          <span style={PECA_Q}>{reparte ? cada : '?'}</span>
          <span>+</span>
          <span style={PECA_Q}>{reparte ? cada : '?'}</span>
          <span>
            {resto}
            {d === e ? '=' : '≠'} {R}
          </span>
        </div>

        {[0, 1].map((k) => (
          <button
            key={`c${k}`}
            type="button"
            aria-label="Peça escondida"
            disabled={parado}
            onClick={() =>
              onSay(
                fase === 'tirar'
                  ? 'As peças ficam na balança. Tire só os cubinhos.'
                  : 'Quanto vale cada peça? Escolha um cartão.',
              )
            }
            className="border-0 bg-transparent p-0"
            style={{
              ...pos(140 + k * 104, Y.L - 100, 96, 96),
              zIndex: 20,
              borderRadius: 14,
              transition: 'top .35s ease',
            }}
          >
            <Caixa texto={reparte ? String(cada) : '?'} />
          </button>
        ))}
        {itens.map((item) => {
          const bound = drag.bind(item.id, !mexe)
          const fora = item.lado === 'foraL' || item.lado === 'foraR'
          const ladoTreme =
            (treme === 'L' && item.lado === 'L') || (treme === 'R' && item.lado === 'R')
          const props = arrastavel(bound, {
            ...pos(item.x, item.y, 56, 56),
            zIndex: 20,
            border: 0,
            padding: 0,
            background: 'transparent',
            borderRadius: 14,
            cursor: mexe ? 'grab' : 'default',
            transition: 'left .35s ease, top .35s ease',
            animation: ladoTreme ? TREME_X4 : undefined,
          })
          return (
            <button
              key={item.id}
              type="button"
              aria-label={
                fora
                  ? 'Cubinho tirado, toque para devolver'
                  : item.lado === 'L'
                    ? 'Cubinho do lado das peças'
                    : `Cubinho do lado do ${total}`
              }
              disabled={parado}
              onClick={drag.tap(() => tocar(item))}
              onPointerDown={props.onPointerDown}
              onPointerMove={props.onPointerMove}
              onPointerUp={props.onPointerUp}
              onPointerCancel={props.onPointerCancel}
              style={props.style}
            >
              <Cubo cor={item.cor} />
            </button>
          )
        })}
        {fase === 'cartas' ? (
          <CartasX4
            opcoes={config.cartas ?? []}
            escolha={play.resposta}
            marks={marks}
            certa={reparte}
            disabled={parado}
            tema={T}
            largura={120}
            altura={106}
            gap={16}
            onPick={(resposta) => decide({ ...play, resposta })}
            style={pos(404, 524)}
          />
        ) : null}
      </AreaX4>
      {retrato && !parado && fase === 'tirar' ? (
        <div className="mt-2 grid grid-cols-2 gap-3">
          {(['L', 'R'] as const).map((lado) => (
            <button
              type="button"
              key={lado}
              aria-label={
                lado === 'L' ? 'Tirar um cubinho da esquerda' : 'Tirar um cubinho da direita'
              }
              onClick={() => tirar(lado)}
              className="flex min-h-14 items-center justify-center gap-1 rounded-2xl border-0"
              style={{
                ...BALOO,
                background: T.light,
                color: T.deep,
                fontSize: 22,
                boxShadow: '0 4px 0 ' + T.edge,
              }}
            >
              Tirar 1{' '}
              <span
                aria-hidden="true"
                style={{
                  display: 'inline-block',
                  width: 25,
                  height: 25,
                  background: X4_COR.amarelo,
                  border: '2px solid ' + T.deep,
                  borderRadius: 6,
                }}
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function Estrela({ fill, borda }: Readonly<{ fill: string; borda: string }>) {
  return (
    <svg
      width="120"
      height="120"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="absolute inset-0"
    >
      <path d={ESTRELA} fill={fill} stroke={borda} strokeWidth="1.1" strokeLinejoin="round" />
    </svg>
  )
}
function Lua({ fill, borda }: Readonly<{ fill: string; borda: string }>) {
  return (
    <svg
      width="120"
      height="120"
      viewBox="0 0 120 120"
      aria-hidden="true"
      className="absolute inset-0"
    >
      <path d={LUA} fill={fill} stroke={borda} strokeWidth="5" strokeLinejoin="round" />
    </svg>
  )
}

const FICHA_X = [360, 496, 632, 768] as const
const SLOTS = [
  { id: 'E1', sim: 'estrela', x: 320, y: 151 },
  { id: 'E2', sim: 'estrela', x: 518, y: 151 },
  { id: 'E3', sim: 'estrela', x: 320, y: 331 },
  { id: 'L1', sim: 'lua', x: 518, y: 331 },
] as const

function Simbolos({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_exp_codigo'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const [p1, p2] = config.pistas ?? [0, 0]
  const fichas = config.fichas ?? []
  const v = play.estrela
  const l = play.lua
  const estrelaOk = v !== null && 2 * v === p1
  const luaOk = estrelaOk && l !== null && v + l === p2
  const alvo: 'estrela' | 'lua' = estrelaOk || marks.has('etapa-2') ? 'lua' : 'estrela'

  function poe(sim: 'estrela' | 'lua', n: number) {
    if (parado) return
    if (sim === 'lua' && !estrelaOk) {
      onSay('Comece pela estrela: a pista 1 só tem estrelas.')
      return
    }
    if (sim === 'estrela' && estrelaOk) {
      onSay(`A estrela já vale ${v}. Agora a lua.`)
      return
    }
    decide({ ...play, [sim]: n })
  }
  function tocaSimbolo(sim: 'estrela' | 'lua') {
    if (parado) return
    if (sim === 'lua' && !estrelaOk)
      return onSay('Comece pela estrela. Toque num cartão para levar.')
    if (sim === 'estrela' && estrelaOk) return onSay(`A estrela vale ${v}.`)
    onSay(
      sim === 'estrela'
        ? 'Estrela. Toque num cartão para levar.'
        : 'Lua. Toque num cartão para levar.',
    )
  }
  const drag = useFaiscaDrag((id, destino) => {
    const n = Number(id.replace('ficha-', ''))
    if (destino === 'estrela' || destino === 'lua') poe(destino, n)
  })

  const soma1 = v === null ? null : 2 * v
  const soma2 = estrelaOk && l !== null ? (v ?? 0) + l : null
  const pistas = [
    { y: 136, total: p1, soma: soma1, sinal: 'pista-0' },
    { y: 316, total: p2, soma: soma2, sinal: 'pista-1' },
  ]

  return (
    <AreaX4 tema={T} label="As pistas dos símbolos">
      {pistas.map((p, i) => {
        const ok = p.soma === p.total
        const ruim = p.soma !== null && !ok
        return (
          <div key={p.sinal}>
            <div
              aria-hidden="true"
              style={{
                ...pos(150, p.y, 900, 150),
                borderRadius: 28,
                background: '#fff',
                boxShadow: ok
                  ? `0 0 0 4px ${X4_COR.verde}, 0 6px 0 4px ${X4_COR.verdeEscuro}`
                  : ruim
                    ? `0 0 0 4px ${X4_COR.vermelho}, 0 6px 0 4px ${X4_COR.vermelhoEscuro}`
                    : `0 0 0 3px ${T.edge}, 0 6px 0 3px ${T.edge}`,
              }}
            />
            <Rotulo cor={T.deep} style={pos(172, p.y + 8)}>
              pista {i + 1}
            </Rotulo>
            {['+', '='].map((s, k) => (
              <span
                key={s}
                aria-hidden="true"
                style={{
                  ...pos(k ? 646 : 448, p.y + 46, 60),
                  ...BALOO,
                  textAlign: 'center',
                  fontSize: 60,
                  color: T.deep,
                }}
              >
                {s}
              </span>
            ))}
            <span
              role="img"
              aria-label={`Pista ${i + 1}: ${i ? 'estrela mais lua' : 'estrela mais estrela'} é ${p.total}`}
              style={{
                ...pos(712, p.y + 40, 110),
                ...BALOO,
                textAlign: 'center',
                fontSize: 72,
                color: X4_COR.tinta,
              }}
            >
              {p.total}
            </span>
            {p.soma !== null ? (
              <span
                role="status"
                className={ruim && marks.has(p.sinal) ? 'fg-wrong' : undefined}
                style={{
                  ...pos(836, p.y + 38, 196, 76),
                  ...BALOO,
                  borderRadius: 22,
                  background: ok ? X4_COR.verdeClaro : X4_COR.vermelhoClaro,
                  color: ok ? X4_COR.verdeEscuro : X4_COR.vermelhoEscuro,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  fontSize: 30,
                }}
              >
                {ok ? (
                  <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M5 12.5l4.5 4.5L19 7.5"
                      stroke={X4_COR.verde}
                      strokeWidth="3.6"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : null}
                {ok ? 'confere' : `dá ${p.soma}`}
              </span>
            ) : null}
          </div>
        )
      })}
      {SLOTS.map((k) => {
        const valor = k.sim === 'estrela' ? v : estrelaOk ? l : null
        const errado = valor !== null && (k.sim === 'estrela' ? !estrelaOk : !luaOk)
        const quer = k.sim === alvo && !parado
        return (
          <button
            key={k.id}
            type="button"
            data-fg-drop={k.sim}
            aria-label={`${k.sim === 'estrela' ? 'Estrela' : 'Lua'}${valor !== null ? `, vale ${valor}` : ''}`}
            disabled={parado}
            onClick={() => tocaSimbolo(k.sim)}
            className={
              errado && marks.has(`simbolo-${k.sim}`) ? 'fg-wrong border-0 p-0' : 'border-0 p-0'
            }
            style={{
              ...pos(k.x, k.y, 120, 120),
              borderRadius: 24,
              background: quer ? X4_COR.amareloClaro : '#fff',
              boxShadow: quer ? `0 0 0 4px ${X4_COR.amarelo}` : `0 0 0 3px ${T.light}`,
              cursor: 'pointer',
              zIndex: 6,
            }}
          >
            {k.sim === 'estrela' ? (
              <Estrela fill="#ffc02e" borda="#b98100" />
            ) : (
              <Lua fill="#a9c0f0" borda="#1343b8" />
            )}
            <span
              aria-hidden="true"
              className="absolute right-0"
              style={{
                ...BALOO,
                left: k.sim === 'estrela' ? 0 : 52,
                top: k.sim === 'estrela' ? 44 : 38,
                textAlign: 'center',
                fontSize: 46,
                color: errado ? X4_COR.vermelho : X4_COR.tinta,
              }}
            >
              {valor ?? ''}
            </span>
          </button>
        )
      })}
      <span
        aria-hidden="true"
        style={{
          ...pos(150, 556, 180),
          ...NUNITO,
          fontSize: 20,
          lineHeight: 1.15,
          color: T.deep,
          textAlign: 'right',
        }}
      >
        para {alvo === 'estrela' ? 'a estrela:' : 'a lua:'}
      </span>
      {fichas.slice(0, FICHA_X.length).map((n, i) => {
        const bound = drag.bind(`ficha-${n}`, parado)
        const props = arrastavel(bound, {
          ...pos(FICHA_X[i] ?? 360, 540, 116, 104),
          ...BALOO,
          border: 0,
          padding: 0,
          borderRadius: 26,
          background: '#fff',
          boxShadow: `0 0 0 3px ${T.edge}, 0 7px 0 3px #d9946b`,
          cursor: parado ? 'default' : 'grab',
          zIndex: 20,
          fontSize: 60,
          color: T.deep,
        })
        return (
          <button
            key={n}
            type="button"
            aria-label={`Cartão ${n}`}
            disabled={parado}
            onClick={drag.tap(() => poe(alvo, n))}
            onPointerDown={props.onPointerDown}
            onPointerMove={props.onPointerMove}
            onPointerUp={props.onPointerUp}
            onPointerCancel={props.onPointerCancel}
            style={props.style}
          >
            {n}
          </button>
        )
      })}
    </AreaX4>
  )
}
