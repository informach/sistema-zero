'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import {
  quiloChave,
  quiloMedidor,
  quiloPrato,
} from '@sistemazero/core/activity-games/explorador/i4'
import { type ReactNode, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import {
  ANEL4,
  arrastavel,
  BALOO4,
  Botao4,
  FiguraI4,
  I4,
  NUNITO4,
  PALCO,
  Palco4,
  Texto,
  TextoSvg,
} from './i4-comum'
import { em, useRetrato } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * I16 · Um quilo de muitos jeitos (protótipos `I16-Quilo` e `I16-Quilo-celular`). R1: a balança de
 * dois pratos pende de verdade; tocar num peso põe no prato da direita (ou tira), arrastar também;
 * “Conferir” guarda o jeito que faz 1000 g e pede outro (dois jeitos diferentes fecham). R2: o
 * medidor em pé de 0 a 1000 g com a sacola em 650; os pesinhos de 50, 100 e 200 g empilham (tocar
 * ou arrastar), o 700 acende ao chegar (a etapa 1) e “Tirar o de cima” desfaz. Brinquedo do
 * cartão: a garrafa de 1 litro e “Despejar um copo” de 250 mL.
 */

type Config = FaiscaGameConfigOf<'quilo'>

const COR_PESO = (g: number) => (g >= 500 ? '#46536e' : g >= 200 ? '#c2410c' : '#ffc02e')
const COR_PESINHO: Record<number, readonly [string, string]> = {
  50: ['#ffc02e', '#0f1a33'],
  100: ['#f6a35c', '#0f1a33'],
  200: ['#c2410c', '#fff'],
}

function PesoSvg({ cor }: Readonly<{ cor: string }>) {
  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 60 52"
      preserveAspectRatio="none"
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0 }}
    >
      <path
        d="M4 50 L12 17 H48 L56 50 Z"
        fill={cor}
        stroke="#0f1a33"
        strokeWidth="2.5"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d="M22 17 V11 a8 6 0 0 1 16 0 V17"
        fill="none"
        stroke="#0f1a33"
        strokeWidth="3"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

function Pacote() {
  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 104 84"
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0 }}
    >
      <path
        d="M10 18 L52 6 L94 18 V78 H10 Z"
        fill="#f3e4c8"
        stroke="#0f1a33"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M10 18 H94" stroke="#0f1a33" strokeWidth="3" />
      <path d="M30 12 L52 6 L74 12" fill="#e7cfa3" stroke="#0f1a33" strokeWidth="2" />
      <rect
        x="20"
        y="28"
        width="64"
        height="40"
        rx="8"
        fill="#fff"
        stroke="#c2410c"
        strokeWidth="3"
      />
      <text
        x="52"
        y="57"
        textAnchor="middle"
        fontWeight="800"
        fontSize="26"
        style={{ fontFamily: BALOO4.fontFamily, fill: '#7a2806' }}
      >
        1 kg
      </text>
    </svg>
  )
}

function Copo({ w, h }: Readonly<{ w: number; h: number }>) {
  return (
    <svg width={w} height={h} viewBox="0 0 40 48" aria-hidden="true" className="block shrink-0">
      <path
        d="M5 6 H35 L31 44 H9 Z"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M8 18 H32 L30 42 H10 Z" fill="#4fa3f7" />
      <path d="M5 6 H35" stroke="#0f1a33" strokeWidth="2.5" />
    </svg>
  )
}

export function QuiloGame(props: ExploradorGameProps<'quilo'>) {
  if (props.config.stage === 'desenho') return <MedidorGame {...props} />
  if (props.config.stage === 'brinquedo') return <GarrafaGame {...props} />
  return <BalancaGame {...props} />
}

// ── R1: a balança ────────────────────────────────────────────────────────────────────────────

const LAY_R0 = {
  retrato: {
    px: 183,
    py: 348,
    half: 94,
    S: 40,
    ph: 10,
    pw: 164,
    cap: 160,
    gap: 4,
    maxOff: 20,
    bh: 12,
    sz: (g: number) =>
      (g >= 500 ? [80, 72] : g >= 200 ? [70, 70] : [68, 68]) as readonly [number, number],
    mesa: [
      [0, 1, 2, 3],
      [4, 5, 6, 7, 8],
    ],
    mbot: [470, 546],
    mgap: [8, 4],
    pkw: 104,
    pkh: 84,
    ach: [6, 6, 354, 52] as const,
    conferir: [6, 70, 166, 72] as const,
    pilar: 40,
    H: 552,
  },
  largo: {
    px: 576,
    py: 358,
    half: 270,
    S: 44,
    ph: 12,
    pw: 320,
    cap: 312,
    gap: 6,
    maxOff: 24,
    bh: 16,
    sz: (g: number) =>
      (g >= 500 ? [100, 84] : g >= 200 ? [86, 72] : [74, 62]) as readonly [number, number],
    mesa: [[0, 1, 2, 3, 4, 5, 6, 7, 8]],
    mbot: [536],
    mgap: [14],
    pkw: 140,
    pkh: 112,
    ach: [24, 44, 520, 64] as const,
    conferir: [24, 128, 200, 72] as const,
    pilar: 46,
    H: PALCO.largo.H,
  },
} as const

function BalancaGame({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'quilo'>) {
  const [medida, retrato] = useRetrato()
  const [alerta, setAlerta] = useState<'falta' | 'passou' | null>(null)
  const [repetido, setRepetido] = useState<number | null>(null)
  const L = retrato ? LAY_R0.retrato : LAY_R0.largo
  const pesos = config.pesos ?? []
  const alvo = config.alvo ?? 1000
  const jeitos = config.jeitos ?? 2
  const v = quiloPrato(config, play).reduce((a, b) => a + b, 0)
  const d = v - alvo
  const off = d === 0 ? 0 : Math.min(L.maxOff, 6 + Math.abs(d) / 40)
  const dy = d < 0 ? off : d > 0 ? -off : 0
  const pratos = [L.py + dy, L.py - dy].map((end, k) => {
    const cx = L.px + (k ? L.half : -L.half)
    return { cx, x: cx - L.pw / 2, y: end - L.S - L.ph }
  })
  const direita = pratos[1] ?? { cx: 0, x: 0, y: 0 }
  const esquerda = pratos[0] ?? { cx: 0, x: 0, y: 0 }
  const ang = (-Math.atan2(dy, L.half) * 180) / Math.PI
  const falta = alerta === 'falta' || marks.has('falta')
  const passou = alerta === 'passou' || marks.has('passou')

  // As posições dos pesos: na mesa (fileiras centradas) ou empilhados no prato da direita.
  const pos: Record<number, { x: number; y: number; w: number; h: number }> = {}
  L.mesa.forEach((row, ri) => {
    const fila: number[] = row.filter((i) => i < pesos.length)
    const tw =
      fila.reduce<number>((a, i) => a + L.sz(pesos[i] ?? 100)[0], 0) +
      (fila.length - 1) * (L.mgap[ri] ?? 10)
    let x = L.px - tw / 2
    for (const i of fila) {
      const [w, h] = L.sz(pesos[i] ?? 100)
      pos[i] = { x, y: (L.mbot[ri] ?? 0) - h, w, h }
      x += w + (L.mgap[ri] ?? 10)
    }
  })
  const linhas: number[][] = [[]]
  let rw = 0
  for (const i of play.prato) {
    const w = L.sz(pesos[i] ?? 100)[0]
    const cur = linhas[linhas.length - 1] ?? []
    if (cur.length && rw + L.gap + w > L.cap) {
      linhas.push([i])
      rw = w
      continue
    }
    rw += (cur.length ? L.gap : 0) + w
    cur.push(i)
  }
  let fundo = direita.y
  for (const row of linhas) {
    if (!row.length) continue
    const tw = row.reduce((a, i) => a + L.sz(pesos[i] ?? 100)[0], 0) + (row.length - 1) * L.gap
    let x = direita.cx - tw / 2
    const rh = Math.max(...row.map((i) => L.sz(pesos[i] ?? 100)[1]))
    for (const i of row) {
      const [w, h] = L.sz(pesos[i] ?? 100)
      pos[i] = { x, y: fundo - h, w, h }
      x += w + L.gap
    }
    fundo -= rh + L.gap
  }

  function porTirar(i: number) {
    setRepetido(null)
    if (play.prato.includes(i)) {
      setAlerta(null)
      onPlay({ ...play, prato: play.prato.filter((k) => k !== i) })
      return
    }
    if (v > alvo) {
      setAlerta('passou')
      onSay(`Passou de ${alvo} gramas. Tire um peso antes.`)
      return
    }
    setAlerta(null)
    onPlay({ ...play, prato: [...play.prato, i] })
  }
  function conferir() {
    if (!play.prato.length) {
      onSay('Toque nos pesos para pôr no prato da direita.')
      return
    }
    if (v < alvo) {
      setAlerta('falta')
      onSay('Falta peso: o quilo ainda desce.')
      return
    }
    if (v > alvo) {
      setAlerta('passou')
      onSay(`Passou de ${alvo} gramas.`)
      return
    }
    const key = quiloChave(quiloPrato(config, play))
    const ja = play.achados.indexOf(key)
    if (ja >= 0) {
      setRepetido(ja)
      onSay('Esse jeito você já achou. Ache outro jeito.')
      return
    }
    const achados = [...play.achados, key]
    setAlerta(null)
    if (achados.length >= jeitos) {
      ;(onDecide ?? onPlay)({ ...play, achados })
      return
    }
    onPlay({ ...play, achados, prato: [] })
    onSay(`${key} faz ${alvo} gramas! Ache outro jeito.`)
  }
  const drag = useFaiscaDrag(
    (item, target) => {
      const i = Number(item.slice(5))
      const noPrato = play.prato.includes(i)
      if ((target === 'prato' && !noPrato) || (target === 'mesa' && noPrato)) porTirar(i)
    },
    {
      pode: (item, alvo) =>
        alvo === (play.prato.includes(Number(item.slice(5))) ? 'mesa' : 'prato'),
    },
  )
  const W = retrato ? PALCO.retrato.W : PALCO.largo.W
  const bw = 2 * L.half + 30
  const [ax, ay, aw, ah] = L.ach

  return (
    <Palco4 medida={medida} largura={W} altura={L.H}>
      {retrato ? null : (
        <>
          <span
            style={{
              ...BALOO4,
              ...em(616, 38, 500),
              textAlign: 'right',
              fontSize: 30,
              lineHeight: 1.15,
              color: I4.tinta,
            }}
          >
            Equilibre o <b style={{ color: I4.ilha }}>1 kg</b> com os pesos.
            <br />
            Depois, ache <b style={{ color: I4.ilha }}>outro jeito</b>.
          </span>
          <span style={{ ...NUNITO4, ...em(24, 14), fontSize: 20, color: I4.funda }}>
            Jeitos achados
          </span>
        </>
      )}
      <ol
        aria-label="Jeitos achados"
        className="m-0 flex list-none p-0"
        style={{ ...em(ax, ay, aw), gap: retrato ? 8 : 14 }}
      >
        {Array.from({ length: jeitos }, (_, k) => {
          const txt = play.achados[k]
          return (
            <li
              // biome-ignore lint/suspicious/noArrayIndexKey: a ordem em que achou
              key={k}
              className={cn(
                'flex min-w-0 flex-1 flex-col justify-center',
                (repetido === k || marks.has(`achado-${k}`)) && 'fg-wrong',
              )}
              style={{
                height: ah,
                borderRadius: 16,
                padding: '4px 10px',
                background: txt ? I4.verdeClaro : '#fff',
                boxShadow: txt ? `0 0 0 3px ${I4.verde}` : `inset 0 0 0 2px ${I4.borda}`,
              }}
            >
              <span
                style={{
                  ...NUNITO4,
                  fontSize: retrato ? 12 : 15,
                  color: I4.cinza,
                  lineHeight: 1.1,
                }}
              >
                {`${k + 1}º jeito`}
              </span>
              <span
                style={{ ...BALOO4, fontSize: retrato ? 15 : 20, color: I4.funda, lineHeight: 1.1 }}
              >
                {txt ?? '?'}
              </span>
            </li>
          )
        })}
      </ol>
      <Botao4
        label="Conferir a balança"
        primario
        disabled={disabled}
        onClick={conferir}
        x={L.conferir[0]}
        y={L.conferir[1]}
        w={L.conferir[2]}
        h={L.conferir[3]}
        size={retrato ? 22 : 26}
      >
        Conferir
      </Botao4>
      <div
        data-fg-drop="prato"
        aria-hidden="true"
        style={em(direita.x - 20, 0, L.pw + 40, direita.y + 40)}
      />
      <div
        data-fg-drop="mesa"
        aria-hidden="true"
        style={em(0, L.py + L.pilar, W, L.H - L.py - L.pilar)}
      />
      <span
        style={{ ...em(L.px - 8, L.py, 16, L.pilar), background: '#6b4f2a', borderRadius: 4 }}
      />
      <span
        style={{
          ...em(L.px - 60, L.py + L.pilar - 4, 120, 14),
          background: '#6b4f2a',
          borderRadius: 7,
        }}
      />
      <div
        style={{
          ...em(L.px - bw / 2, L.py - L.bh / 2, bw, L.bh),
          borderRadius: 8,
          background: '#8f6a3c',
          boxShadow: 'inset 0 -4px 0 #6b4f2a',
          transform: `rotate(${ang.toFixed(2)}deg)`,
          transition: 'transform .35s ease',
          zIndex: 3,
        }}
      />
      <span
        style={{
          ...em(L.px - 12, L.py - 12, 24, 24),
          borderRadius: '50%',
          background: '#ffc02e',
          border: '4px solid #b98100',
          zIndex: 4,
        }}
      />
      {pratos.map((p, k) => {
        const ok = k === 1 && v === alvo
        const mais = k === 1 && v > alvo
        const pisca = (falta && k === 0) || (passou && k === 1)
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: esquerda e direita
          <span key={k}>
            <span
              style={{ ...em(p.cx - 5, p.y + L.ph, 10, L.S), background: '#6b4f2a', zIndex: 2 }}
            />
            <span
              style={{
                ...em(p.x, p.y, L.pw, L.ph),
                borderRadius: 6,
                background: '#b98a4e',
                boxShadow: '0 0 0 2px #6b4f2a',
                zIndex: 5,
              }}
            />
            <span
              className="flex justify-center"
              style={{ ...em(p.x, p.y + L.ph + 4, L.pw), zIndex: 6 }}
            >
              <span
                aria-live={k === 1 ? 'polite' : undefined}
                className={cn(pisca && 'fg-wrong')}
                style={{
                  ...BALOO4,
                  padding: '1px 12px',
                  borderRadius: 999,
                  background: ok ? I4.verdeClaro : mais ? I4.vermelhoClaro : '#fff',
                  boxShadow: `0 0 0 2px ${ok ? I4.verde : mais ? I4.vermelho : '#b9c6d9'}`,
                  fontSize: retrato ? 15 : 20,
                  lineHeight: 1.3,
                  color: I4.tinta,
                }}
              >
                {k ? `${v} g` : retrato ? `${alvo} g` : `1 kg = ${alvo} g`}
              </span>
            </span>
          </span>
        )
      })}
      <button
        type="button"
        aria-label="Pacote de 1 quilo"
        disabled={disabled}
        onClick={() => onSay(`Esse é o pacote de 1 quilo: ${alvo} gramas.`)}
        className={cn(falta && 'fg-wrong')}
        style={{
          ...em(esquerda.cx - L.pkw / 2, esquerda.y - L.pkh + 2, L.pkw, L.pkh),
          padding: 0,
          background: 'transparent',
          zIndex: 8,
        }}
      >
        <Pacote />
      </button>
      {pesos.map((g, i) => {
        const p = pos[i] ?? { x: 0, y: 0, w: 0, h: 0 }
        const no = play.prato.includes(i)
        const bound = arrastavel(drag.bind(`peso-${i}`, disabled), {
          ...em(p.x, p.y, p.w, p.h),
          padding: 0,
          background: 'transparent',
          borderRadius: 12,
          zIndex: no ? 20 : 10,
        })
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: os pesos são a posição na mesa
            key={i}
            type="button"
            aria-label={`${g} gramas ${no ? 'no prato: toque para tirar' : 'na mesa: toque para pôr no prato'}`}
            disabled={disabled}
            {...bound}
            onClick={drag.tap(() => porTirar(i))}
          >
            <PesoSvg cor={COR_PESO(g)} />
            <span
              style={{
                ...BALOO4,
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: '8%',
                textAlign: 'center',
                fontSize: Math.round(p.h * (g < 200 ? 0.3 : 0.32)),
                lineHeight: 1,
                color: g < 200 ? I4.tinta : '#fff',
              }}
            >
              {`${g} g`}
            </span>
          </button>
        )
      })}
    </Palco4>
  )
}

// ── R2: o medidor ────────────────────────────────────────────────────────────────────────────

function MedidorGame({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'quilo'>) {
  const [medida, retrato] = useRetrato()
  const alvo = config.alvo ?? 1000
  const tem = config.tem ?? 0
  const marca = config.marca ?? alvo
  const pesinhos = config.pesinhos ?? []
  const t = quiloMedidor(config, play)
  const L = retrato
    ? {
        lx: 2,
        tx: 52,
        tw: 84,
        y1000: 158,
        y0: 518,
        k: 0.36,
        src: (i: number) => [172, 166 + i * 86, 182, 78] as const,
        gw: 40,
        gh: 32,
        tuboTopo: 118,
        cont: [172, 68, 182, 88] as const,
        tirar: [172, 428, 182, 80] as const,
        fsMarca: [13, 15] as const,
        H: 532,
      }
    : {
        lx: 262,
        tx: 328,
        tw: 112,
        y1000: 120,
        y0: 520,
        k: 0.4,
        src: (i: number) => [524 + i * 200, 260, 180, 110] as const,
        gw: 59,
        gh: 48,
        tuboTopo: 70,
        cont: [524, 128, 300, 104] as const,
        tirar: [524, 408, 300, 68] as const,
        fsMarca: [17, 20] as const,
        H: PALCO.largo.H,
      }
  const yDe = (g: number) => L.y0 - g * L.k
  function pesinho(g: number) {
    if (t > alvo) {
      onSay('Passou de 1 quilo: a sacola rasga! Tire o de cima.')
      return
    }
    const nt = t + g
    const next = { ...play, pilha: [...play.pilha, g] }
    if (nt >= alvo) {
      ;(onDecide ?? onPlay)(next)
      return
    }
    onPlay(next)
    onSay(
      nt === marca
        ? `Chegou no ${marca}! Agora complete até o ${alvo}.`
        : `Agora são ${nt} gramas na sacola.`,
    )
  }
  function tirar() {
    if (!play.pilha.length) {
      onSay('Ainda não há pesinhos no medidor.')
      return
    }
    const pilha = play.pilha.slice(0, -1)
    onPlay({ ...play, pilha })
    onSay(`Tirou o de cima. Agora são ${tem + pilha.reduce((a, b) => a + b, 0)} gramas.`)
  }
  const drag = useFaiscaDrag((item, target) => {
    if (target === 'medidor') pesinho(Number(item.slice(9)))
  })
  const rasga = t > alvo || marks.has('rasga')
  const W = retrato ? PALCO.retrato.W : PALCO.largo.W
  let acc = tem
  const segs = play.pilha.map((g, i) => {
    const y = yDe(acc + g)
    acc += g
    return { g, y, h: g * L.k, fora: acc > alvo, topo: i === play.pilha.length - 1 }
  })
  const marcas: ReactNode[] = []
  for (let g = 0; g <= alvo; g += 100) {
    if (g === marca) continue
    const grande = g === alvo
    marcas.push(
      <span
        key={`t${g}`}
        style={{
          ...em(L.tx - 14, yDe(g) - 1.5, 14 + (grande ? L.tw : 0), grande ? 4 : 3),
          background: grande ? I4.tinta : I4.cinza,
          zIndex: grande ? 6 : 1,
        }}
      />,
      <span
        key={`n${g}`}
        style={{
          ...BALOO4,
          ...em(L.lx, yDe(g) - 11, L.tx - L.lx - 18),
          textAlign: 'right',
          fontSize: grande ? L.fsMarca[1] : L.fsMarca[0],
          lineHeight: '22px',
          color: grande ? I4.tinta : I4.cinza,
        }}
      >
        {g}
      </span>,
    )
  }
  const chegou = t >= marca
  const corMarca = chegou ? I4.verde : I4.cinza

  return (
    <Palco4 medida={medida} largura={W} altura={L.H}>
      <span
        style={{
          ...BALOO4,
          ...(retrato ? em(8, 6, 350) : em(524, 26, 590)),
          fontSize: retrato ? 19 : 32,
          lineHeight: 1.12,
          color: I4.tinta,
        }}
      >
        A sacola aguenta <b style={{ color: I4.ilha }}>1 kg</b> e já tem{' '}
        <b style={{ color: I4.ilha }}>{`${tem} g`}</b>. Quanto ainda cabe?
      </span>
      {retrato ? null : (
        <svg aria-hidden="true" width="190" height="210" viewBox="0 0 190 210" style={em(46, 288)}>
          <path
            d="M60 50 V36 a35 30 0 0 1 70 0 V50"
            fill="none"
            stroke="#7a5a2b"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M22 50 H168 L180 200 H10 Z"
            fill="#e7cfa3"
            stroke="#7a5a2b"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <text
            x="95"
            y="120"
            textAnchor="middle"
            fontWeight="800"
            fontSize="30"
            style={{ fontFamily: BALOO4.fontFamily, fill: '#7a2806' }}
          >
            aguenta
          </text>
          <text
            x="95"
            y="160"
            textAnchor="middle"
            fontWeight="800"
            fontSize="40"
            style={{ fontFamily: BALOO4.fontFamily, fill: '#7a2806' }}
          >
            1 kg
          </text>
        </svg>
      )}
      <div
        data-fg-drop="medidor"
        role="img"
        aria-label={`Medidor: ${t} gramas de ${alvo}`}
        style={{
          ...em(L.tx, L.tuboTopo, L.tw, L.y0 - L.tuboTopo + 6),
          borderRadius: '0 0 18px 18px',
          background: '#fff',
          boxShadow: `0 0 0 3px ${I4.cinza}`,
        }}
      />
      <div
        className={cn(rasga && 'fg-wrong')}
        style={{
          ...em(L.tx, L.tuboTopo, L.tw, L.y1000 - L.tuboTopo),
          background: rasga ? I4.vermelhoClaro : 'transparent',
          borderBottom: `2px dashed ${I4.vermelho}`,
          zIndex: 1,
          pointerEvents: 'none',
        }}
      />
      <span
        style={{
          ...NUNITO4,
          ...em(L.tx, L.tuboTopo + 4, L.tw),
          textAlign: 'center',
          fontSize: retrato ? 13 : 16,
          color: I4.vermelho,
          zIndex: 2,
        }}
      >
        rasga
      </span>
      <div
        className="flex flex-col items-center justify-center"
        style={{
          ...em(L.tx + 6, yDe(tem), L.tw - 12, tem * L.k),
          borderRadius: '4px 4px 12px 12px',
          background: '#e7cfa3',
          boxShadow: 'inset 0 0 0 2px #7a5a2b',
          zIndex: 2,
          pointerEvents: 'none',
        }}
      >
        <span style={{ ...NUNITO4, fontSize: retrato ? 13 : 17, color: I4.funda }}>sacola</span>
        <span
          style={{ ...BALOO4, fontSize: retrato ? 18 : 26, lineHeight: 1, color: I4.funda }}
        >{`${tem} g`}</span>
      </div>
      {segs.map((s, i) => {
        const [cor, tc] = COR_PESINHO[s.g] ?? ['#ffc02e', '#0f1a33']
        return (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: a pilha é a ordem
            key={i}
            className={cn('grid place-items-center', s.topo && s.fora && 'fg-wrong')}
            style={{
              ...BALOO4,
              ...em(L.tx + 6, s.y, L.tw - 12, s.h),
              borderRadius: 4,
              background: s.fora ? '#f7b2ac' : cor,
              boxShadow: 'inset 0 0 0 2px #0f1a33',
              fontSize: retrato ? (s.g === 50 ? 13 : 16) : s.g === 50 ? 16 : 20,
              lineHeight: 1,
              color: s.fora ? I4.vermelhoEscuro : tc,
              zIndex: 3,
              pointerEvents: 'none',
            }}
          >
            {s.g}
          </div>
        )
      })}
      {marcas}
      <span
        style={{
          ...em(L.tx - 14, yDe(marca) - 2, 14 + (chegou ? L.tw : 0), 4),
          background: corMarca,
          zIndex: 6,
        }}
      />
      <span
        style={{
          ...BALOO4,
          ...em(L.lx, yDe(marca) - 11, L.tx - L.lx - 18),
          textAlign: 'right',
          fontSize: L.fsMarca[1],
          lineHeight: '22px',
          color: corMarca,
        }}
      >
        {marca}
      </span>
      <div
        className={cn('flex items-center justify-center', retrato && 'flex-col')}
        style={{
          ...em(L.cont[0], L.cont[1], L.cont[2], L.cont[3]),
          gap: retrato ? 0 : 14,
          borderRadius: retrato ? 20 : 24,
          background: '#fff',
          boxShadow: `0 0 0 3px ${I4.borda}`,
        }}
      >
        <span style={{ ...NUNITO4, fontSize: retrato ? 15 : 22, color: I4.funda }}>Você pôs</span>
        <span
          aria-live="polite"
          style={{ ...BALOO4, fontSize: retrato ? 38 : 54, lineHeight: 1, color: I4.ilha }}
        >
          {`${t - tem} g`}
        </span>
      </div>
      {pesinhos.map((g, i) => {
        const [x, y, w, h] = L.src(i)
        const bound = arrastavel(drag.bind(`pesinho-${g}`, disabled), {
          ...BALOO4,
          ...em(x, y, w, h),
          borderRadius: 20,
          background: '#fff',
          boxShadow: ANEL4.branco,
        })
        return (
          <button
            key={g}
            type="button"
            aria-label={`Pesinho de ${g} gramas: toque ou arraste para o medidor`}
            disabled={disabled}
            className="flex items-center justify-center gap-[10px] transition active:translate-y-1"
            {...bound}
            onClick={drag.tap(() => pesinho(g))}
          >
            <span style={{ position: 'relative', width: L.gw, height: L.gh }}>
              <PesoSvg cor={(COR_PESINHO[g] ?? ['#ffc02e'])[0]} />
            </span>
            <span style={{ fontSize: retrato ? 26 : 34, color: I4.funda }}>{`${g} g`}</span>
          </button>
        )
      })}
      <Botao4
        label="Tirar o de cima"
        disabled={disabled}
        onClick={tirar}
        x={L.tirar[0]}
        y={L.tirar[1]}
        w={L.tirar[2]}
        h={L.tirar[3]}
        size={retrato ? 20 : 22}
      />
    </Palco4>
  )
}

// ── O brinquedo do cartão: a garrafa ─────────────────────────────────────────────────────────

const CORPO =
  'M62 8 H98 V70 Q98 96 130 112 Q148 122 148 144 V460 Q148 474 134 474 H26 Q12 474 12 460 V144 Q12 122 30 112 Q62 96 62 70 Z'

function Garrafa({
  id,
  copos,
  n,
  copo,
  x,
  y,
  w,
  h,
}: Readonly<{
  id: string
  copos: number
  n: number
  copo: number
  x: number
  y: number
  w: number
  h: number
}>) {
  const alto = (320 * copos) / n
  return (
    <svg
      role="img"
      aria-label={`Garrafa com ${copos * copo} mililitros`}
      width={w}
      height={h}
      viewBox="0 0 160 480"
      style={em(x, y)}
    >
      <defs>
        <clipPath id={id}>
          <path d={CORPO} />
        </clipPath>
      </defs>
      <path d={CORPO} fill="#f4fbff" />
      <rect
        clipPath={`url(#${id})`}
        x="0"
        y={460 - alto}
        width="160"
        height={alto + 20}
        fill="#4fa3f7"
        style={{ transition: 'y .5s ease, height .5s ease' }}
      />
      <path d={CORPO} fill="none" stroke="#0f1a33" strokeWidth="4" strokeLinejoin="round" />
      <rect
        x="56"
        y="0"
        width="48"
        height="18"
        rx="5"
        fill="#c2410c"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      {Array.from({ length: n }, (_, i) => {
        const yy = 460 - (320 / n) * (i + 1)
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: as marcas da garrafa
          <g key={i}>
            <path d={`M12 ${yy} H58`} stroke="#0f1a33" strokeWidth="3" />
            <text
              x="62"
              y={yy + 6}
              fontWeight="800"
              fontSize="18"
              stroke="#fff"
              strokeWidth="4"
              paintOrder="stroke"
              style={{ fontFamily: BALOO4.fontFamily, fill: '#0f1a33' }}
            >
              {`${(i + 1) * copo} mL`}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

function GarrafaGame({
  id,
  config,
  play,
  disabled,
  mode,
  onPlay,
  onSay,
}: ExploradorGameProps<'quilo'>) {
  const [medida, retrato] = useRetrato()
  const garrafa = config.garrafa ?? 1000
  const copo = config.copo ?? 250
  const n = Math.round(garrafa / copo)
  const travado = disabled || mode === 'still'
  const EXT = ['Zero', 'Um', 'Dois', 'Três', 'Quatro', 'Cinco', 'Seis', 'Sete', 'Oito']
  function despejar() {
    if (play.copos >= n) {
      onSay('A garrafa já está cheia.')
      return
    }
    const c = play.copos + 1
    onPlay({ ...play, copos: c })
    onSay(
      c === n
        ? `${EXT[c] ?? c} copos encheram a garrafa! Volte ao cartão e escolha.`
        : `${c} ${c > 1 ? 'copos' : 'copo'}: ${c * copo} mililitros.`,
    )
  }
  function esvaziar() {
    onPlay({ ...play, copos: 0 })
    onSay('Garrafa vazia. Despeje de novo.')
  }
  const W = retrato ? PALCO.retrato.W : PALCO.largo.W
  const litro = garrafa === 1000 ? '1 litro' : `${garrafa} mL`
  const titulo = (
    <>
      Garrafa de <b style={{ color: I4.ilha }}>{litro}</b>.{retrato ? ' ' : <br />}
      Copo de <b style={{ color: I4.ilha }}>{`${copo} mL`}</b>.
    </>
  )
  return (
    <Palco4 medida={medida} largura={W} altura={retrato ? 540 : 540}>
      <Texto
        x={retrato ? 8 : 46}
        y={retrato ? 6 : 38}
        w={retrato ? 350 : 300}
        size={retrato ? 19 : 30}
        cor={I4.tinta}
      >
        {titulo}
      </Texto>
      {retrato ? null : (
        <span style={em(46, 158)}>
          <Copo w={110} h={132} />
        </span>
      )}
      <Garrafa
        id={`garrafa-${id}`}
        copos={play.copos}
        n={n}
        copo={copo}
        {...(retrato ? { x: 16, y: 50, w: 160, h: 480 } : { x: 406, y: 10, w: 176, h: 528 })}
      />
      <div
        className={cn('flex items-center justify-center', retrato && 'flex-col')}
        style={{
          ...(retrato ? em(192, 56, 162, 110) : em(656, 38, 300, 120)),
          gap: retrato ? 0 : 16,
          borderRadius: retrato ? 20 : 24,
          background: '#fff',
          boxShadow: `0 0 0 3px ${I4.borda}`,
        }}
      >
        <span style={{ ...NUNITO4, fontSize: retrato ? 16 : 24, color: I4.funda }}>Copos</span>
        <span
          aria-live="polite"
          style={{ ...BALOO4, fontSize: retrato ? 56 : 72, lineHeight: 1, color: I4.ilha }}
        >
          {play.copos}
        </span>
      </div>
      <Botao4
        label="Despejar um copo"
        primario
        disabled={travado}
        onClick={despejar}
        x={retrato ? 192 : 656}
        y={retrato ? 186 : 188}
        w={retrato ? 162 : 300}
        h={retrato ? 150 : 130}
        size={retrato ? 22 : 30}
        className={retrato ? 'flex-col' : undefined}
        style={{
          borderRadius: retrato ? 24 : 28,
          lineHeight: 1.05,
          textAlign: retrato ? 'center' : 'left',
        }}
      >
        <Copo w={retrato ? 52 : 64} h={retrato ? 62 : 76} />
        <span>
          Despejar
          <br />
          um copo
        </span>
      </Botao4>
      <Botao4
        label="Esvaziar"
        disabled={travado}
        onClick={esvaziar}
        x={retrato ? 192 : 656}
        y={retrato ? 352 : 350}
        w={retrato ? 162 : 300}
        h={retrato ? 86 : 68}
        size={retrato ? 20 : 22}
      />
    </Palco4>
  )
}

// ── O cartão ─────────────────────────────────────────────────────────────────────────────────

function QuiloFigura({ config }: Readonly<{ config: Config }>) {
  const [medida, retrato] = useRetrato()
  const copo = config.copo ?? 250
  const q = `Uma garrafa tem 1 litro. Cada copo tem ${copo} mililitros. Quantos copos enchem a garrafa?`
  const gar = (
    <>
      <path d={CORPO} fill="#cfe6fd" stroke="#0f1a33" strokeWidth="6" strokeLinejoin="round" />
      <rect
        x="56"
        y="0"
        width="48"
        height="18"
        rx="5"
        fill="#c2410c"
        stroke="#0f1a33"
        strokeWidth="4"
      />
    </>
  )
  const copoSvg = (
    <>
      <path
        d="M5 6 H35 L31 44 H9 Z"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M8 18 H32 L30 42 H10 Z" fill="#4fa3f7" />
    </>
  )
  return (
    <div ref={medida}>
      <FiguraI4
        retrato={retrato}
        label={`${q} Uma garrafa de 1 litro e um copo de ${copo} mililitros.`}
      >
        {retrato ? (
          <>
            <TextoSvg x={171} y={28} size={17}>
              Uma garrafa tem 1 litro. Cada copo
            </TextoSvg>
            <TextoSvg x={171} y={50} size={17}>
              {`tem ${copo} mililitros. Quantos copos`}
            </TextoSvg>
            <TextoSvg x={171} y={72} size={17}>
              enchem a garrafa?
            </TextoSvg>
            <g transform="translate(60 84) scale(.27)">{gar}</g>
            <TextoSvg x={82} y={228} size={20} baloo cor={I4.funda}>
              1 litro
            </TextoSvg>
            <g transform="translate(206 120) scale(1.6)">{copoSvg}</g>
            <TextoSvg x={238} y={228} size={20} baloo cor={I4.funda}>
              {`${copo} mL`}
            </TextoSvg>
          </>
        ) : (
          <>
            <TextoSvg x={552} y={42} size={27}>
              {`Uma garrafa tem 1 litro. Cada copo tem ${copo} mililitros.`}
            </TextoSvg>
            <TextoSvg x={552} y={78} size={27}>
              Quantos copos enchem a garrafa?
            </TextoSvg>
            <g transform="translate(370 92) scale(.3)">{gar}</g>
            <TextoSvg x={476} y={190} size={34} baloo cor={I4.funda} anchor="start">
              1 litro
            </TextoSvg>
            <g transform="translate(640 112) scale(2.4)">{copoSvg}</g>
            <TextoSvg x={748} y={190} size={34} baloo cor={I4.funda} anchor="start">
              {`${copo} mL`}
            </TextoSvg>
          </>
        )}
      </FiguraI4>
    </div>
  )
}

export function quiloCartao(config: Config) {
  return config.card ? <QuiloFigura config={config} /> : null
}
