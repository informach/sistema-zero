'use client'

import { useState } from 'react'
import { useFaiscaDrag } from '../faisca-game-kit'
import { useTemporizadores } from './a1-pecas'
import { arrastavel } from './a3-comum'
import {
  ANEL_K4,
  CORES,
  LacunaK4,
  LinhaK4,
  lacunaDesejada,
  pos,
  RotuloK4,
  TINTA,
  TREME_K4,
  useRegistroK4,
} from './k4-comum'
import { QuadroAula, TecladoAula, temaAula } from './kit-aulas'
import { BALOO } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * Aula 17 · O código dos símbolos (protótipo `C17-Codigo`, base E14). Momento 1: a balança do
 * E14, [?][?] + 6 contra 16; tirar um cubinho de cada lado, um de cada vez (tocar, ou arrastar
 * para a bandeja “tirados”); com os dois lados tirados, o registro “16 − 6 = ☐☐”, “10 ÷ 2 = ☐”
 * e “5 + 5 + 6 = ☐☐”. Momento 2: as três pistas com estrela e lua; o número digitado aparece em
 * TODAS as cópias do símbolo; a pista mostra “confere” ou “dá 12”.
 */

const ESTRELA = 'M12 2l3 6.5 7 .9-5.2 4.8 1.4 7L12 17.8 5.8 21.2l1.4-7L2 9.4l7-.9z'
const LUA = 'M78 12 A 50 50 0 1 0 108 84 A 40 40 0 1 1 78 12 Z'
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

export function CodigoConGame(props: ExploradorGameProps<'aula_con_codigo'>) {
  return props.config.pistas ? <Simbolos {...props} /> : <Balanca {...props} />
}

function Cubo({ cor }: Readonly<{ cor: string }>) {
  return (
    <svg
      width="52"
      height="52"
      viewBox="0 0 52 52"
      aria-hidden="true"
      style={{ position: 'absolute', left: 2, top: 2 }}
    >
      <rect x="3" y="3" width="46" height="46" rx="9" fill={cor} stroke={TINTA} strokeWidth="3" />
      <path d="M11 13 H 31" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".6" />
    </svg>
  )
}

function Caixa({ texto }: Readonly<{ texto: string }>) {
  return (
    <>
      <svg
        width="80"
        height="80"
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
          stroke={TINTA}
          strokeWidth="3.5"
        />
        <path d="M4 32 H 92" stroke={TINTA} strokeWidth="3" />
        <rect
          x="40"
          y="4"
          width="16"
          height="30"
          rx="4"
          fill="#ffc02e"
          stroke={TINTA}
          strokeWidth="3"
        />
      </svg>
      <span
        aria-hidden="true"
        className="absolute right-0 left-0 text-center"
        style={{ ...BALOO, top: 28, fontSize: 40, color: '#fff', textShadow: `0 2px 0 ${TINTA}` }}
      >
        {texto}
      </span>
    </>
  )
}

type Lado = 'L' | 'R' | 'foraL' | 'foraR'
type Item = Readonly<{ id: string; x: number; y: number; lado: Lado; cor: string }>

function Balanca({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_con_codigo'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const soltas = config.soltas ?? 0
  const total = config.total ?? 0
  const resto = total - soltas
  const cada = resto / 2
  const [e, d] = play.tirados
  const L = soltas - e
  const R = total - d
  const tirou = e === soltas && d === soltas
  const lacunas = config.lacunas
  const registro = useRegistroK4({
    lacunas,
    play,
    marks,
    disabled: parado,
    desejada: tirou ? lacunaDesejada(lacunas, play.registro, marks) : null,
    decide,
    onSay,
  })
  const reparte = registro.feita(1)
  const passo = !tirou || !registro.feita(0) ? 0 : reparte ? 2 : 1
  const [treme, setTreme] = useState<'L' | 'R' | null>(null)
  const timers = useTemporizadores()

  // A balança inclina para o lado mais pesado (o que perdeu menos).
  const dif = d - e
  const ang = dif === 0 ? 0 : -Math.sign(dif) * 6
  const dy = 210 * Math.sin((ang * Math.PI) / 180)
  const Y = { L: 432 - dy, R: 432 + dy }

  const itens: Item[] = []
  for (let k = 0; k < L; k++)
    itens.push({
      id: `e${k}`,
      x: 230 + (k % 3) * 56,
      y: Y.L - 60 - Math.floor(k / 3) * 56,
      lado: 'L',
      cor: CORES.amarelo,
    })
  for (let k = 0; k < R; k++) {
    if (reparte) {
      const g = k < cada ? 0 : 1
      const j = k % cada
      itens.push({
        id: `d${k}`,
        x: 474 + g * 178 + (j % 3) * 56,
        y: Y.R - 60 - Math.floor(j / 3) * 56,
        lado: 'R',
        cor: g ? '#ff8a3d' : CORES.amarelo,
      })
    } else
      itens.push({
        id: `d${k}`,
        x: 478 + (k % 6) * 56,
        y: Y.R - 60 - Math.floor(k / 6) * 56,
        lado: 'R',
        cor: CORES.amarelo,
      })
  }
  if (!tirou) {
    for (let k = 0; k < e; k++)
      itens.push({
        id: `tl${k}`,
        x: 140 + (k % 3) * 58,
        y: 516 + Math.floor(k / 3) * 58,
        lado: 'foraL',
        cor: CORES.amarelo,
      })
    for (let k = 0; k < d; k++)
      itens.push({
        id: `tr${k}`,
        x: 560 + (k % 3) * 58,
        y: 516 + Math.floor(k / 3) * 58,
        lado: 'foraR',
        cor: CORES.amarelo,
      })
  }

  function tremer(lado: 'L' | 'R') {
    setTreme(lado)
    timers.depois(() => setTreme(null), 600)
  }
  function tirar(lado: 'L' | 'R') {
    if (parado || tirou) return
    const meu = lado === 'L' ? e : d
    const outro = lado === 'L' ? d : e
    if (meu > outro) {
      onSay('A balança inclinou. Agora tire do outro lado.')
      tremer(lado)
      return
    }
    if (meu >= soltas) return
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
    if (parado || tirou) return
    const [meu, outro] = lado === 'foraL' ? [e, d] : [d, e]
    if (meu <= outro) {
      onSay('Esse cubinho já saiu dos dois lados. Tire outros.')
      return
    }
    onPlay({ ...play, tirados: lado === 'foraL' ? [e - 1, d] : [e, d - 1] })
    onSay('Devolveu. A balança ficou reta de novo.')
  }
  function tocar(item: Item) {
    if (parado) return
    if (tirou) return onSay('Agora complete o registro com o teclado.')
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
  const mexe = !parado && !tirou
  const q = reparte ? String(cada) : '?'

  return (
    <QuadroAula
      config={config}
      play={play}
      marks={marks}
      disabled={parado}
      passo={passo}
      onPlay={onPlay}
      onDecide={decide}
    >
      <svg
        width="1152"
        height="552"
        viewBox="0 0 1152 552"
        aria-hidden="true"
        className="absolute inset-0"
      >
        <path d="M411 104 V 356" stroke={tema.step} strokeWidth="18" strokeLinecap="round" />
        <path d="M365 384 H 457 L 431 352 H 391 Z" fill={tema.step} />
      </svg>
      <div data-fg-drop="balanca" aria-hidden="true" style={pos(50, 190, 770, 260)} />
      {tirou
        ? null
        : [132, 552].map((x, i) => (
            <div key={x}>
              <div
                data-fg-drop={i ? 'foraR' : 'foraL'}
                aria-hidden="true"
                style={{
                  ...pos(x, 508, 186, 130),
                  borderRadius: 22,
                  background: '#fff',
                  boxShadow: `inset 0 0 0 3px ${tema.edge}`,
                }}
              />
              <RotuloK4
                cor={tema.deep}
                style={{ ...pos(x, 480, 186), textAlign: 'center', fontSize: 18 }}
              >
                tirados
              </RotuloK4>
            </div>
          ))}
      {[
        { x: 50, y: Y.L - 210 },
        { x: 470, y: Y.R - 210 },
      ].map((p, i) => (
        <div
          key={p.x}
          aria-hidden="true"
          className={marks.has(`prato-${i}`) ? 'fg-wrong' : undefined}
          style={{
            ...pos(p.x, p.y, 350, 232),
            zIndex: 5,
            pointerEvents: 'none',
            transition: 'top .35s ease',
          }}
        >
          <svg width="350" height="232" viewBox="0 0 350 232" aria-hidden="true">
            <path d="M175 0 L 8 210 M175 0 L 342 210" stroke="#d9946b" strokeWidth="4" />
            <path d="M0 210 Q 175 244 350 210 Z" fill={tema.light} />
            <path d="M0 210 L 350 210" stroke={tema.step} strokeWidth="7" strokeLinecap="round" />
          </svg>
        </div>
      ))}
      <div
        aria-hidden="true"
        style={{
          ...pos(210, 213, 450, 18),
          borderRadius: 9,
          background: tema.main,
          boxShadow: `inset 0 -5px 0 ${tema.step}`,
          transform: `rotate(${ang}deg)`,
          transition: 'transform .35s ease',
          zIndex: 6,
        }}
      />
      <span
        aria-hidden="true"
        style={{
          ...pos(421, 208, 28, 28),
          borderRadius: '50%',
          background: CORES.amarelo,
          border: '4px solid #b98100',
          boxSizing: 'border-box',
          zIndex: 7,
        }}
      />
      <div
        role="img"
        aria-label={`Peça mais peça ${L ? `mais ${L} ` : ''}${dif === 0 ? 'igual a' : 'diferente de'} ${R}`}
        style={{
          ...pos(872, 190, 288, 58),
          ...BALOO,
          borderRadius: 18,
          background: '#fff',
          boxShadow: `0 0 0 3px ${tema.edge}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          zIndex: 7,
          fontSize: 32,
          color: tema.deep,
        }}
      >
        <span style={PECA_Q}>{q}</span>
        <span>+</span>
        <span style={PECA_Q}>{q}</span>
        <span>
          {L ? `+ ${L} ` : ''}
          {dif === 0 ? '=' : '≠'} {R}
        </span>
      </div>
      {[0, 1].map((k) => (
        <button
          key={`c${k}`}
          type="button"
          aria-label={reparte ? `Peça, vale ${cada}` : 'Peça escondida'}
          disabled={parado}
          onClick={() =>
            onSay(
              tirou
                ? 'Agora complete o registro com o teclado.'
                : 'As peças ficam na balança. Tire só os cubinhos.',
            )
          }
          className="border-0 bg-transparent p-0"
          style={{
            ...pos(58 + k * 84, Y.L - 90, 80, 80),
            zIndex: 20,
            borderRadius: 14,
            transition: 'top .35s ease',
          }}
        >
          <Caixa texto={q} />
        </button>
      ))}
      {itens.map((item) => {
        const fora = item.lado === 'foraL' || item.lado === 'foraR'
        const ladoTreme = treme !== null && item.lado === treme
        const props = arrastavel(drag.bind(item.id, !mexe), {
          ...pos(item.x, item.y, 56, 56),
          zIndex: 20,
          border: 0,
          padding: 0,
          background: 'transparent',
          borderRadius: 14,
          cursor: mexe ? 'grab' : 'default',
          transition: 'left .35s ease, top .35s ease',
          animation: ladoTreme ? TREME_K4 : undefined,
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
      {tirou ? (
        <LinhaK4 x={70} y={500}>
          <span style={{ marginRight: 6 }}>
            {total} − {soltas} =
          </span>
          <LacunaK4
            registro={registro}
            i={0}
            digitos={lacunas[0] ?? 2}
            tema={tema}
            inline
            rotulo="Tirar"
          />
        </LinhaK4>
      ) : null}
      {tirou && registro.feita(0) ? (
        <LinhaK4 x={70} y={584}>
          <span style={{ marginRight: 6 }}>{registro.valor(0)} ÷ 2 =</span>
          <LacunaK4
            registro={registro}
            i={1}
            digitos={lacunas[1] ?? 1}
            tema={tema}
            inline
            rotulo="Repartir"
          />
        </LinhaK4>
      ) : null}
      {tirou && reparte ? (
        <LinhaK4 x={476} y={500}>
          <span style={{ marginRight: 6 }}>
            {cada} + {cada} + {soltas} =
          </span>
          <LacunaK4
            registro={registro}
            i={2}
            digitos={lacunas[2] ?? 2}
            tema={tema}
            inline
            rotulo="Conferir"
          />
        </LinhaK4>
      ) : null}
      <TecladoAula teclado={registro.teclado} tema={tema} disabled={parado} />
    </QuadroAula>
  )
}

function Simbolo({
  estrela,
  fill,
  borda,
}: Readonly<{ estrela: boolean; fill: string; borda: string }>) {
  return estrela ? (
    <svg
      width="104"
      height="104"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="absolute inset-0"
    >
      <path d={ESTRELA} fill={fill} stroke={borda} strokeWidth="1.1" strokeLinejoin="round" />
    </svg>
  ) : (
    <svg
      width="104"
      height="104"
      viewBox="0 0 120 120"
      aria-hidden="true"
      className="absolute inset-0"
    >
      <path d={LUA} fill={fill} stroke={borda} strokeWidth="5" strokeLinejoin="round" />
    </svg>
  )
}

const SLOTS = [
  { sim: 'E', x: 150, y: 202 },
  { sim: 'E', x: 304, y: 202 },
  { sim: 'E', x: 150, y: 352 },
  { sim: 'L', x: 304, y: 352 },
  { sim: 'L', x: 150, y: 502 },
  { sim: 'L', x: 304, y: 502 },
  { sim: 'E', x: 458, y: 502 },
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
}: ExploradorGameProps<'aula_con_codigo'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const [p1, p2] = config.pistas ?? [0, 0]
  const lacunas = config.lacunas
  const registro = useRegistroK4({
    lacunas,
    play,
    marks,
    disabled: parado,
    desejada: lacunaDesejada(lacunas, play.registro, marks),
    decide,
    onSay,
  })
  const { teclado } = registro
  const passo = registro.feita(0) ? (registro.feita(1) ? 2 : 1) : 0
  const estrela = registro.valor(0)
  const lua = registro.valor(1)

  /** O que o símbolo mostra: o que está sendo tocado, ou o número da jogada. */
  function mostra(i: number) {
    const tocando = teclado.alvo === `r${i}` && teclado.digitos !== ''
    const v = registro.valor(i)
    return {
      texto: tocando ? teclado.digitos : v === null ? '' : String(v),
      ruim: !tocando && registro.errada(i),
      ativo: teclado.alvo === `r${i}` && !parado,
    }
  }
  function tocaSimbolo(sim: 'E' | 'L') {
    if (parado) return
    if (!registro.feita(0)) {
      onSay(
        sim === 'L'
          ? 'Comece pela estrela: a pista 1 só tem estrelas.'
          : 'Estrela. Digite quanto ela vale.',
      )
      return
    }
    if (sim === 'E') return onSay(`A estrela vale ${estrela} em todas as pistas.`)
    if (!registro.feita(1)) return onSay('Lua. Olhe a pista 2 e digite quanto ela vale.')
    onSay(`A lua vale ${lua} em todas as pistas.`)
  }

  const soma1 = estrela === null ? null : 2 * estrela
  const soma2 = registro.feita(0) && lua !== null ? (estrela ?? 0) + lua : null
  const pistas = [
    { y: 186, total: p1, soma: soma1, ops: ['+', '='] },
    { y: 336, total: p2, soma: soma2, ops: ['+', '='] },
    { y: 486, total: null, soma: null, ops: ['+', '+', '='] },
  ] as const
  const p3ok = registro.feita(2)
  const p3ruim = registro.errada(2)
  const alvoTxt = { r0: 'a estrela?', r1: 'a lua?', r2: 'a pista 3?' }[teclado.alvo ?? ''] ?? ''

  return (
    <QuadroAula
      config={config}
      play={play}
      marks={marks}
      disabled={parado}
      passo={passo}
      onPlay={onPlay}
      onDecide={decide}
    >
      {pistas.map((p, i) => {
        const ok = p.soma !== null && p.soma === p.total
        const ruim = (p.soma !== null && !ok) || (i === 2 && p3ruim)
        const certo = ok || (i === 2 && p3ok)
        return (
          <div key={p.y}>
            <div
              aria-hidden="true"
              className={ruim && marks.has(`pista-${i}`) ? 'fg-wrong' : undefined}
              style={{
                ...pos(44, p.y, 800, 136),
                borderRadius: 28,
                background: '#fff',
                boxShadow: certo
                  ? ANEL_K4.certo
                  : ruim
                    ? ANEL_K4.errado
                    : `0 0 0 3px ${tema.edge}, 0 6px 0 3px ${tema.edge}`,
              }}
            />
            <RotuloK4
              cor={tema.deep}
              style={{ ...pos(60, p.y + 56, 80), textAlign: 'center', lineHeight: 1.05 }}
            >
              pista {i + 1}
            </RotuloK4>
            {p.ops.map((s, k) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: os sinais da pista são fixos
                key={k}
                aria-hidden="true"
                style={{
                  ...pos(254 + k * 154, p.y + 40, 50),
                  ...BALOO,
                  textAlign: 'center',
                  fontSize: 56,
                  color: tema.deep,
                }}
              >
                {s}
              </span>
            ))}
            {p.total !== null ? (
              <span
                role="img"
                aria-label={`Pista ${i + 1}: ${i ? 'estrela mais lua' : 'estrela mais estrela'} é ${p.total}`}
                style={{
                  ...pos(466, p.y + 36, 96),
                  ...BALOO,
                  textAlign: 'center',
                  fontSize: 64,
                  color: TINTA,
                }}
              >
                {p.total}
              </span>
            ) : null}
            {p.soma !== null ? (
              <span
                role="status"
                style={{
                  ...pos(590, p.y + 33, 176, 70),
                  ...BALOO,
                  borderRadius: 22,
                  background: ok ? CORES.verdeClaro : CORES.vermelhoClaro,
                  color: ok ? CORES.verdeEscuro : CORES.vermelhoEscuro,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  fontSize: 28,
                  animation: ruim ? TREME_K4 : undefined,
                }}
              >
                {ok ? (
                  <svg width="32" height="32" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M5 12.5l4.5 4.5L19 7.5"
                      stroke={CORES.verde}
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
      {SLOTS.map((k, n) => {
        const i = k.sim === 'E' ? 0 : 1
        const m = mostra(i)
        const estrelaSim = k.sim === 'E'
        const v = registro.feita(i) ? registro.valor(i) : null
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: as cópias dos símbolos são fixas
            key={n}
            type="button"
            aria-label={`${estrelaSim ? 'Estrela' : 'Lua'}${v !== null ? `, vale ${v}` : ''}`}
            disabled={parado}
            onClick={() => tocaSimbolo(k.sim)}
            className="border-0 p-0"
            style={{
              ...pos(k.x, k.y, 104, 104),
              borderRadius: 22,
              cursor: 'pointer',
              zIndex: 6,
              background: m.ativo ? '#fff3c4' : '#fff',
              boxShadow: m.ativo ? `0 0 0 4px ${CORES.amarelo}` : `0 0 0 3px ${tema.light}`,
              animation: m.ruim ? TREME_K4 : undefined,
            }}
          >
            <Simbolo
              estrela={estrelaSim}
              fill={estrelaSim ? '#ffc02e' : '#a9c0f0'}
              borda={estrelaSim ? '#b98100' : '#1343b8'}
            />
            <span
              aria-hidden="true"
              className="absolute right-0"
              style={{
                ...BALOO,
                left: estrelaSim ? 0 : 44,
                top: estrelaSim ? 38 : 33,
                textAlign: 'center',
                fontSize: 40,
                color: m.ruim ? CORES.vermelho : TINTA,
              }}
            >
              {m.texto}
            </span>
          </button>
        )
      })}
      <LacunaK4
        registro={registro}
        i={2}
        digitos={lacunas[2] ?? 2}
        tema={tema}
        x={616}
        y={519}
        rotulo="Pista 3"
      />
      {teclado.alvo && !parado ? (
        <div
          aria-hidden="true"
          className="flex flex-col justify-center"
          style={{ ...pos(872, 184, 288, 70), zIndex: 7 }}
        >
          <RotuloK4 cor={tema.deep} style={{ fontSize: 18 }}>
            quanto vale
          </RotuloK4>
          <span style={{ ...BALOO, fontSize: 32, lineHeight: 1.05, color: TINTA }}>{alvoTxt}</span>
        </div>
      ) : null}
      <TecladoAula teclado={teclado} tema={tema} disabled={parado} />
    </QuadroAula>
  )
}
