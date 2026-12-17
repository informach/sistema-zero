'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import {
  type TunelShape,
  tunelFigura,
  tunelSapo,
} from '@sistemazero/core/activity-games/explorador/i1'
import { type ReactNode, useEffect, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { AcaoI, CartasI, QuadroI } from './i1-pecas'
import { BALOO, COR, em, NUNITO, useRetrato } from './m1-pecas'
import { PlacaConferir } from './placa-conferir'
import type { ExploradorGameProps } from './tipos'

/**
 * I02 · O trem que entra no túnel (protótipo `I02-Tunel`, largo e celular). R1: o trem com o
 * bloco que se repete; só os primeiros vagões ficam à vista, o resto entra no túnel; “Engatar um
 * bloco” (+3), “Engatar um vagão” (+1) e tocar no último vagão desengata. Com o trem na bandeira
 * aparecem as cartas. R2: a reta do sapo (pula e escorrega em cada jogada) e a placa do Dedé.
 * Brinquedo do cartão: o trilho mais longo; tocar num vagão do túnel mostra a figura.
 */
export function TunelView(props: ExploradorGameProps<'tunel'>) {
  return props.config.stage === 'desenho' ? <Sapo {...props} /> : <Trem {...props} />
}

type Config = FaiscaGameConfigOf<'tunel'>

/** As figuras dos vagões (as do protótipo; o triângulo e o coração completam a lista). */
const FIGURA: Record<TunelShape, { nome: string; plural: string; cor: string; d: string }> = {
  estrela: {
    nome: 'estrela',
    plural: 'estrelas',
    cor: COR.amarelo,
    d: 'M30 5l7.4 15 16.6 2.3-12 11.6 2.9 16.4L30 42.5l-14.9 7.8 2.9-16.4-12-11.6 16.6-2.3z',
  },
  bola: { nome: 'bola', plural: 'bolas', cor: COR.rosa, d: 'M30 8a22 22 0 1 0 0.01 0z' },
  quadrado: { nome: 'quadrado', plural: 'quadrados', cor: COR.verde, d: 'M10 10h40v40H10z' },
  triangulo: { nome: 'triângulo', plural: 'triângulos', cor: COR.laranja, d: 'M30 6l24 42H6z' },
  coracao: {
    nome: 'coração',
    plural: 'corações',
    cor: '#cf3f36',
    d: 'M30 50C12 36 6 28 6 19a12 12 0 0 1 24-3 12 12 0 0 1 24 3c0 9-6 17-24 31z',
  },
}

function Locomotiva({ w, h }: Readonly<{ w: number; h: number }>) {
  return (
    <svg aria-hidden="true" width={w} height={h} viewBox="0 0 112 96" style={{ display: 'block' }}>
      <rect
        x="6"
        y="34"
        width="96"
        height="44"
        rx="10"
        fill={COR.azul}
        stroke={COR.tinta}
        strokeWidth="4"
      />
      <rect
        x="56"
        y="6"
        width="44"
        height="40"
        rx="8"
        fill={COR.azulEscuro}
        stroke={COR.tinta}
        strokeWidth="4"
      />
      <rect
        x="64"
        y="14"
        width="28"
        height="20"
        rx="4"
        fill={COR.fundo2}
        stroke={COR.tinta}
        strokeWidth="3"
      />
      <rect x="16" y="14" width="16" height="22" rx="3" fill={COR.tinta} />
      <circle cx="30" cy="84" r="11" fill={COR.tinta} />
      <circle cx="80" cy="84" r="11" fill={COR.tinta} />
    </svg>
  )
}

/** O vagão (60 × 56, esticado na caixa): com figura à vista ou escuro, no túnel. */
function Vagao({
  figura,
  corpo,
  janela,
}: Readonly<{ figura: TunelShape | null; corpo: string; janela: string }>) {
  const f = figura ? FIGURA[figura] : null
  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 60 56"
      preserveAspectRatio="none"
      aria-hidden="true"
      style={{ display: 'block' }}
    >
      <rect
        x="2"
        y="2"
        width="56"
        height="42"
        rx="8"
        fill={corpo}
        stroke={COR.tinta}
        strokeWidth="3"
      />
      <rect x="8" y="7" width="44" height="32" rx="6" fill={janela} />
      {f ? (
        <g transform="translate(16.5 9) scale(0.45)">
          <path d={f.d} fill={f.cor} stroke={COR.tinta} strokeWidth="4" strokeLinejoin="round" />
        </g>
      ) : null}
      <circle cx="16" cy="49" r="6" fill={COR.tinta} />
      <circle cx="44" cy="49" r="6" fill={COR.tinta} />
    </svg>
  )
}

// ── R1 e brinquedo: o trem e o túnel ─────────────────────────────────────────────────────

const TREM = {
  largo: {
    W: 1152,
    t: { w: 72, h: 64, g: 6, bg: 18, py: 92, nfs: 20, ny: 66, x0: 146 },
    objeto: {
      H: 470,
      y0: 84,
      lx: 28,
      ly: 80,
      qx: 28,
      qy: 8,
      qw: 1090,
      ix: 676,
      iy: 88,
      iw: 440,
      bx: 676,
      by: 178,
      bw: 430,
      cx: 680,
      cy: 378,
    },
    brinquedo: {
      H: 540,
      y0: 72,
      lx: 28,
      ly: 68,
      qx: 28,
      qy: 4,
      qw: 1090,
      ix: 676,
      iy: 108,
      iw: 440,
      bx: 676,
      by: 218,
      bw: 430,
      cx: 0,
      cy: 0,
    },
    loco: { w: 100, h: 86 },
    fq: 30,
    fi: 26,
    botao: { h: 76, fs: 26 },
    cartas: { w: 100, h: 90, fs: 46, gap: 14 },
    tunel: { tp: 8, raio: 24, borda: 7, rot: 17, dy: 14, dx: 27 },
    band: { w: 24, h: 20, dx: 1, dy: 0 },
  },
  celular: {
    W: 366,
    t: { w: 56, h: 56, g: 2, bg: 8, py: 76, nfs: 15, ny: 57, x0: 7 },
    objeto: {
      H: 548,
      y0: 62,
      lx: 6,
      ly: 6,
      qx: 68,
      qy: 6,
      qw: 290,
      ix: 8,
      iy: 370,
      iw: 350,
      bx: 6,
      by: 398,
      bw: 354,
      cx: 8,
      cy: 476,
    },
    brinquedo: {
      H: 540,
      y0: 56,
      lx: 6,
      ly: 4,
      qx: 68,
      qy: 2,
      qw: 290,
      ix: 8,
      iy: 444,
      iw: 350,
      bx: 6,
      by: 476,
      bw: 354,
      cx: 0,
      cy: 0,
    },
    loco: { w: 54, h: 46 },
    fq: 18,
    fi: 18,
    botao: { h: 60, fs: 19 },
    cartas: { w: 80, h: 66, fs: 36, gap: 10 },
    tunel: { tp: 3, raio: 16, borda: 3, rot: 13, dy: 11, dx: 21 },
    band: { w: 18, h: 16, dx: -1, dy: 1 },
  },
} as const

function Trem({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
}: ExploradorGameProps<'tunel'>) {
  const [medida, retrato] = useRetrato()
  const F = retrato ? TREM.celular : TREM.largo
  const toy = config.stage === 'brinquedo'
  const L = { ...F.t, ...(toy ? F.brinquedo : F.objeto) }
  const pattern = config.pattern ?? ['estrela', 'bola', 'bola']
  const ask = config.ask ?? pattern[0] ?? 'estrela'
  const shown = config.shown ?? 6
  const track = config.track ?? 24
  const flag = config.flag ?? 0
  const n = play.cars ?? config.cars ?? shown
  const revealed = play.revealed ?? []
  const [luz, setLuz] = useState<number | null>(null)
  const parado = disabled || mode === 'still'
  const opcoes = (config.card?.options ?? []).flatMap((option) =>
    option.kind === 'numero' ? [option.value] : [],
  )

  const fig = (k: number) => tunelFigura(pattern, k)
  const chegou = `Chegou na bandeira! Quantas ${FIGURA[ask].plural} há nos ${flag} vagões?`
  function depois(cars: number) {
    if (toy) return onSay(`${cars} vagões.`)
    if (cars > flag) onSay('Passou da bandeira: tire o último vagão.')
    else if (cars === flag) onSay(chegou)
    else onSay(`${cars} vagões.`)
  }
  function engatar(quantos: number) {
    if (parado) return
    if (n + quantos > track) return onSay('O trilho acabou.')
    setLuz(null)
    onPlay({ ...play, cars: n + quantos, ...(toy ? {} : { answer: null }) })
    depois(n + quantos)
  }
  function tocarVagao(k: number) {
    if (parado || k > n) return
    const nome = FIGURA[fig(k)].nome
    if (!toy) {
      if (k === n && k > shown) {
        onPlay({ ...play, cars: n - 1, answer: null })
        if (n - 1 === flag) onSay(chegou)
        return
      }
      if (k <= shown) return onSay(`O vagão ${k} é ${nome}.`)
      return onSay(`Só sai o último vagão: o ${n}.`)
    }
    const [de, ate] = config.window ?? [shown + 1, track]
    if (k <= shown) return onSay(`O vagão ${k} é ${nome}.`)
    if (k < de)
      return onSay(
        `Esse fica no escuro. Cada bloco termina num ${FIGURA[pattern[pattern.length - 1] ?? ask].nome}: 3, 6, 9…`,
      )
    if (k > ate) return onSay(`Olhe do ${de} ao ${ate}.`)
    setLuz(k)
    if (!revealed.includes(k)) onPlay({ ...play, revealed: [...revealed, k] })
    if (fig(k) === ask && opcoes.includes(k)) onSay(`O ${k} é ${nome}! Volte ao cartão e escolha.`)
    else if (fig(k) === ask) onSay(`O ${k} também é ${nome}, mas ele não está no cartão.`)
    else onSay(`O ${k} é ${nome}.`)
  }

  const slot = (k: number) => {
    const i = k - 1
    const col = i % 6
    return {
      x: L.x0 + col * (L.w + L.g) + (col >= 3 ? L.bg - L.g : 0),
      y: L.y0 + Math.floor(i / 6) * L.py,
    }
  }
  const dentro = (k: number) => k > shown
  const rows = Math.ceil(track / 6)
  const gw = 6 * L.w + 4 * L.g + L.bg
  const y2 = L.y0 + L.py - 8
  const T = F.tunel
  const blocos: ReactNode[] = []
  for (let b = 0; b * 3 + 3 <= n; b++) {
    const p = slot(b * 3 + 1)
    const fora = !dentro(b * 3 + 1)
    blocos.push(
      <span
        key={`b${b}`}
        aria-hidden="true"
        style={{
          ...em(p.x - 4, p.y - 4, 3 * L.w + 2 * L.g + 8, L.h + 8),
          borderRadius: 12,
          background: fora
            ? b % 2
              ? '#d9f2e4'
              : COR.amareloClaro
            : b % 2
              ? 'rgba(156,209,181,.32)'
              : 'rgba(255,192,46,.30)',
        }}
      />,
    )
  }
  const vagas: ReactNode[] = []
  for (let k = 1; k <= track; k++) {
    const p = slot(k)
    const band = !toy && k === flag
    vagas.push(
      <span key={`v${k}`} aria-hidden="true">
        <span
          style={{
            ...em(p.x, p.y, L.w, L.h),
            boxSizing: 'border-box',
            borderRadius: 10,
            border: k > n ? `3px dashed ${dentro(k) ? '#5d6a8f' : COR.azulLinha}` : undefined,
          }}
        />
        <span
          style={{
            ...BALOO,
            ...em(p.x, p.y + L.ny, L.w),
            textAlign: 'center',
            fontSize: band ? L.nfs + 3 : L.nfs,
            color: band ? '#ff6b5e' : dentro(k) ? COR.azulClaro : COR.noite,
          }}
        >
          {k}
        </span>
      </span>,
    )
  }
  const vagoes: ReactNode[] = []
  for (let k = 1; k <= n; k++) {
    const p = slot(k)
    const ve = !dentro(k) || revealed.includes(k) || marks.has(`vagao-${k}`)
    const aceso = luz === k || marks.has(`vagao-${k}`)
    const ultimo = !toy && k === n && k > shown
    vagoes.push(
      <button
        key={`w${k}`}
        type="button"
        aria-label={`Vagão ${k}${ve ? `: ${FIGURA[fig(k)].nome}` : ': no túnel'}${ultimo ? '. Toque para tirar.' : ''}`}
        disabled={parado}
        onClick={() => tocarVagao(k)}
        className={cn(marks.has(`vagao-${k}`) && 'fg-wrong')}
        style={{
          ...em(p.x, p.y, L.w, L.h),
          padding: 0,
          borderRadius: 10,
          background: 'transparent',
          boxShadow: aceso
            ? `0 0 0 4px ${COR.amarelo}, 0 0 14px 4px rgba(255,192,46,.7)`
            : ultimo
              ? '0 0 0 3px #fff'
              : undefined,
        }}
      >
        <Vagao
          figura={ve ? fig(k) : null}
          corpo={dentro(k) ? (ve ? '#7ea0ee' : '#4a5578') : '#7ea0ee'}
          janela={ve ? '#fff' : '#26304a'}
        />
      </button>,
    )
  }
  const b = Math.floor(n / 3)
  const resto = n % 3
  const info = toy
    ? `${n} vagões: ${b} blocos.`
    : `${n} vagões: ${b} blocos${resto ? ` e mais ${resto} ${resto === 1 ? 'vagão' : 'vagões'}` : ''}.`
  const pb = slot(flag)
  const px = pb.x + L.w + F.band.dx
  const C = F.cartas
  return (
    <div ref={medida}>
      <QuadroI largura={F.W} altura={L.H}>
        <span aria-hidden="true" style={em(L.lx, L.ly)}>
          <Locomotiva {...F.loco} />
        </span>
        <span
          aria-hidden="true"
          style={{
            ...BALOO,
            ...em(L.qx, L.qy, L.qw),
            fontSize: F.fq,
            lineHeight: 1.12,
            color: COR.noite,
          }}
        >
          {toy
            ? `Em qual vagão há um ${FIGURA[ask].nome}? Toque do ${config.window?.[0]} ao ${config.window?.[1]}.`
            : `Quantas ${FIGURA[ask].plural} há nos ${flag} primeiros vagões?`}
        </span>
        <div
          aria-hidden="true"
          style={{
            ...em(L.x0 - T.tp, y2, gw + 2 * T.tp, (rows - 1) * L.py + 4),
            borderRadius: `${T.raio}px ${T.raio}px 12px 12px`,
            background: '#2c3550',
            boxShadow: `0 0 0 ${T.borda}px #8b6b4a, inset 0 6px 0 rgba(255,255,255,.08)`,
          }}
        />
        <span
          aria-hidden="true"
          style={{
            ...NUNITO,
            ...em(L.x0 + 3 * L.w + 2 * L.g + L.bg / 2 - T.dx, y2 - T.dy),
            padding: '1px 10px',
            borderRadius: 999,
            background: '#8b6b4a',
            color: '#fff',
            fontSize: T.rot,
          }}
        >
          túnel
        </span>
        {blocos}
        {vagas}
        {vagoes}
        {!toy && flag ? (
          <span aria-hidden="true">
            <span
              style={{
                ...em(px, pb.y - 4, 4, L.ny + L.nfs + 6),
                borderRadius: 2,
                background: COR.vermelho,
                zIndex: 12,
                pointerEvents: 'none',
              }}
            />
            <svg
              width={F.band.w}
              height={F.band.h}
              viewBox="0 0 24 20"
              preserveAspectRatio="none"
              style={{ ...em(px + 3, pb.y + L.ny - F.band.dy), zIndex: 12, pointerEvents: 'none' }}
            >
              <path
                d="M1 1 L23 10 L1 19 Z"
                fill={COR.vermelho}
                stroke={COR.tinta}
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        ) : null}
        <span
          aria-live="polite"
          style={{
            ...BALOO,
            ...em(L.ix, L.iy, L.iw),
            fontSize: F.fi,
            lineHeight: 1.15,
            color: COR.noite,
          }}
        >
          {info}
        </span>
        <div
          style={{
            ...em(L.bx, L.by, L.bw),
            display: 'flex',
            flexDirection: retrato ? 'row' : 'column',
            gap: retrato ? 10 : 16,
          }}
        >
          <AcaoI
            primario
            onClick={() => engatar(3)}
            disabled={parado}
            altura={F.botao.h}
            fonte={F.botao.fs}
            style={{ flex: retrato ? 1 : 'none' }}
          >
            Engatar um bloco
          </AcaoI>
          {toy ? null : (
            <AcaoI
              onClick={() => engatar(1)}
              disabled={parado}
              altura={F.botao.h}
              fonte={F.botao.fs}
              style={{ flex: retrato ? 1 : 'none' }}
            >
              Engatar um vagão
            </AcaoI>
          )}
        </div>
        {!toy && n === flag ? (
          <CartasI
            options={config.options ?? []}
            value={play.answer ?? null}
            disabled={parado}
            marks={marks}
            onPick={(answer) => onPlay({ ...play, answer })}
            label={`Quantas ${FIGURA[ask].plural}?`}
            largura={C.w}
            altura={C.h}
            fonte={C.fs}
            gap={C.gap}
            style={em(L.cx, L.cy)}
          />
        ) : null}
      </QuadroI>
    </div>
  )
}

// ── R2: a reta do sapo e o Dedé ──────────────────────────────────────────────────────────

const SAPO = {
  largo: {
    W: 1152,
    H: 500,
    x0: 66,
    u: 25.5,
    y1: 334,
    y2: 334,
    alto: 100,
    baixo: 34,
    sapo: [70, 60],
    q: { x: 28, y: 8, fs: 28 },
    placa: { x: 28, y: 60, w: 1096 },
    b: { x: 36, y: 414, w: 240 },
    c: { x: 536, y: 400, w: 120, h: 90, fs: 48, gap: 16 },
    mfs: 24,
    my: 20,
    risco: [7, 13, 5, 4],
    pino: 50,
  },
  celular: {
    W: 366,
    H: 548,
    x0: 24,
    u: 16,
    y1: 258,
    y2: 370,
    alto: 52,
    baixo: 22,
    sapo: [44, 38],
    q: { x: 8, y: 6, fs: 19 },
    placa: { x: 8, y: 42, w: 350 },
    b: { x: 8, y: 412, w: 170 },
    c: { x: 8, y: 484, w: 80, h: 62, fs: 34, gap: 10 },
    mfs: 17,
    my: 16,
    risco: [7, 13, 4, 3],
    pino: 36,
  },
} as const

function SapoDesenho() {
  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 70 60"
      aria-hidden="true"
      style={{ display: 'block' }}
    >
      <ellipse
        cx="35"
        cy="38"
        rx="28"
        ry="18"
        fill={COR.verde}
        stroke={COR.tinta}
        strokeWidth="3"
      />
      <circle cx="21" cy="18" r="10" fill={COR.verde} stroke={COR.tinta} strokeWidth="3" />
      <circle cx="49" cy="18" r="10" fill={COR.verde} stroke={COR.tinta} strokeWidth="3" />
      <circle cx="21" cy="17" r="5" fill="#fff" />
      <circle cx="22" cy="17" r="2.6" fill={COR.tinta} />
      <circle cx="49" cy="17" r="5" fill="#fff" />
      <circle cx="48" cy="17" r="2.6" fill={COR.tinta} />
      <path
        d="M24 40q11 8 22 0"
        stroke={COR.tinta}
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M6 52q8-6 16 0M48 52q8-6 16 0"
        stroke={COR.verdeEscuro}
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  )
}

function Sapo({ config, play, disabled, marks, onPlay, onSay }: ExploradorGameProps<'tunel'>) {
  const [medida, retrato] = useRetrato()
  const L = retrato ? SAPO.celular : SAPO.largo
  const jump = config.jump ?? 10
  const slip = config.slip ?? 2
  const plays = config.plays ?? 4
  const end = config.end ?? 40
  const jogadas = play.jogadas ?? 0
  const pos = tunelSapo(config as Config, jogadas)
  const [pulo, setPulo] = useState(false)
  useEffect(() => {
    if (!pulo) return
    const timer = setTimeout(() => setPulo(false), 600)
    return () => clearTimeout(timer)
  }, [pulo])
  const metade = end / 2

  function responder(veredito: 'certo' | 'errado') {
    if (disabled) return
    onPlay({ ...play, veredito })
    if (veredito === 'errado') onSay('Vamos conferir. Toque em Uma jogada.')
  }
  function umaJogada() {
    if (disabled) return
    if (jogadas >= plays) return onSay(`Já foram as ${plays} jogadas. Onde o sapo parou?`)
    const a = pos + jump
    const c = a - slip
    onPlay({ ...play, jogadas: jogadas + 1 })
    setPulo(true)
    onSay(
      jogadas + 1 === plays
        ? `${['', 'Uma', 'Duas', 'Três', 'Quatro', 'Cinco', 'Seis'][plays]} jogadas! Onde o sapo parou?`
        : `Pulou até o ${a} e escorregou até o ${c}.`,
    )
  }
  const ponto = (v: number) => {
    if (!retrato) return { x: L.x0 + v * L.u, y: L.y1 }
    return v <= metade ? { x: L.x0 + v * L.u, y: L.y1 } : { x: L.x0 + (v - metade) * L.u, y: L.y2 }
  }
  const arco = (a: number, b: number, alt: number) => {
    const p = ponto(a)
    const q = ponto(b)
    const sy = alt > 0 ? -4 : 4
    return `M${p.x} ${p.y + sy} Q${(p.x + q.x) / 2} ${p.y - alt} ${q.x} ${q.y + sy}`
  }
  const trechos: [number, number, number][] = retrato
    ? [
        [0, metade, L.y1],
        [metade, end, L.y2],
      ]
    : [[0, end, L.y1]]
  const linha = trechos
    .map(([a, b, y]) => `M${L.x0 - 10} ${y} L${L.x0 + (b - a) * L.u + 10} ${y}`)
    .join(' ')
  const riscos: string[] = []
  const riscos5: string[] = []
  const numeros: ReactNode[] = []
  for (const [a, b, y] of trechos)
    for (let v = a; v <= b; v++) {
      const x = L.x0 + (v - a) * L.u
      if (v % 5) riscos.push(`M${x} ${y - L.risco[0]} L${x} ${y + L.risco[0]}`)
      else {
        riscos5.push(`M${x} ${y - L.risco[1]} L${x} ${y + L.risco[1]}`)
        numeros.push(
          <span
            key={`${a}-${v}`}
            aria-hidden="true"
            style={{
              ...BALOO,
              ...em(x - 20, y + L.my, 40),
              textAlign: 'center',
              fontSize: L.mfs,
              color: v === end ? '#a3195b' : COR.noite,
            }}
          >
            {v}
          </span>,
        )
      }
    }
  // Os arcos das jogadas feitas: o pulo (verde, por cima) e o escorregão (vermelho, por baixo).
  const arcos: { d: string; cor: string; w: number }[] = []
  const feitas = pulo ? jogadas - 1 : jogadas
  const pedaco = (a: number, b: number, alt: number, cor: string, w: number) => {
    if (retrato && a < metade && b > metade) {
      arcos.push({ d: arco(a, metade, alt), cor, w })
      const x1 = L.x0
      const x2 = L.x0 + (b - metade) * L.u
      arcos.push({
        d: `M${x1} ${L.y2 - 4} Q${(x1 + x2) / 2} ${L.y2 - alt} ${x2} ${L.y2 - 4}`,
        cor,
        w,
      })
    } else arcos.push({ d: arco(a, b, alt), cor, w })
  }
  for (let j = 0; j < jogadas; j++) {
    const a = j * (jump - slip)
    pedaco(a, a + jump, L.alto, COR.verde, L.risco[2])
    if (j < feitas) pedaco(a + jump, a + jump - slip, -L.baixo, COR.vermelho, L.risco[3])
  }
  const onde = pulo ? pos + slip : pos
  const fp = ponto(onde)
  const [fw, fh] = L.sapo
  const d40 = ponto(end)
  const chegou = play.veredito != null
  const C = L.c
  return (
    <div ref={medida}>
      <QuadroI largura={L.W} altura={L.H} corte={retrato ? 38 : 0}>
        <span
          aria-hidden="true"
          style={{
            ...BALOO,
            ...em(L.q.x, L.q.y, L.W - 2 * L.q.x),
            fontSize: L.q.fs,
            lineHeight: 1.12,
            color: COR.noite,
          }}
        >
          {retrato
            ? `Cada jogada: pula ${jump} e escorrega ${slip}.`
            : `Cada jogada: o sapo pula ${jump} para a frente e escorrega ${slip}.`}
        </span>
        <svg
          aria-hidden="true"
          width={L.W}
          height={L.H}
          viewBox={`0 0 ${L.W} ${L.H}`}
          style={{ ...em(0, 0), pointerEvents: 'none' }}
        >
          <path
            d={linha}
            stroke={COR.tinta}
            strokeWidth={retrato ? 4 : 5}
            strokeLinecap="round"
            fill="none"
          />
          <path d={riscos.join(' ')} stroke={COR.tinta} strokeWidth="2" strokeLinecap="round" />
          <path
            d={riscos5.join(' ')}
            stroke={COR.tinta}
            strokeWidth={retrato ? 3 : 4}
            strokeLinecap="round"
          />
          {arcos.map((a, i) => (
            <path
              // biome-ignore lint/suspicious/noArrayIndexKey: os arcos na ordem das jogadas
              key={i}
              d={a.d}
              stroke={a.cor}
              strokeWidth={a.w}
              fill="none"
              strokeLinecap="round"
            />
          ))}
        </svg>
        {numeros}
        <span
          aria-hidden="true"
          style={{
            ...NUNITO,
            ...em(d40.x - L.pino / 1.6, d40.y + L.pino, (L.pino / 1.6) * 2),
            textAlign: 'center',
            padding: '2px 0',
            borderRadius: 10,
            background: COR.amareloClaro,
            boxShadow: '0 0 0 2px #e8a317',
            fontSize: retrato ? 12 : 15,
            color: '#7a5200',
          }}
        >
          Dedé
        </span>
        <span
          aria-label={`Sapo no ${onde}`}
          role="img"
          className={cn(marks.has('sapo') && 'fg-wrong')}
          style={{
            ...em(fp.x - fw / 2, fp.y - fh - 2, fw, fh),
            zIndex: 8,
            transition: 'left .3s ease, top .3s ease',
            filter: marks.has('sapo') ? 'drop-shadow(0 0 8px #f36a2b)' : undefined,
          }}
        >
          <SapoDesenho />
        </span>
        {chegou ? (
          <div
            style={{
              ...em(L.b.x, L.b.y),
              display: 'flex',
              alignItems: 'center',
              gap: retrato ? 12 : 20,
            }}
          >
            <AcaoI
              primario
              onClick={umaJogada}
              disabled={disabled}
              largura={L.b.w}
              altura={retrato ? 60 : 68}
              fonte={retrato ? 20 : 22}
            >
              Uma jogada
            </AcaoI>
            <span
              aria-live="polite"
              style={{ ...BALOO, fontSize: retrato ? 20 : 28, color: COR.noite }}
            >
              Jogadas: {jogadas} de {plays}
            </span>
          </div>
        ) : (
          <div style={em(L.placa.x, L.placa.y, L.placa.w)}>
            <PlacaConferir
              className="[&_button]:whitespace-nowrap [&_button]:!min-h-[68px]"
              placa={config.placa ?? { quem: 'dede', texto: '' }}
              disabled={disabled}
              onResponder={responder}
            />
          </div>
        )}
        {chegou ? (
          <CartasI
            options={config.options ?? []}
            value={play.answer ?? null}
            disabled={disabled}
            marks={marks}
            onPick={(answer) => onPlay({ ...play, answer })}
            label="Onde o sapo parou?"
            largura={C.w}
            altura={C.h}
            fonte={C.fs}
            gap={C.gap}
            style={em(C.x, C.y)}
          />
        ) : null}
      </QuadroI>
    </div>
  )
}

// ── Cartão (rodada 3) ────────────────────────────────────────────────────────────────────

function vagaoSvg(
  x: number,
  y: number,
  figura: TunelShape | null,
  n: number,
  w: number,
  numfs: number,
) {
  const s = w / 60
  const f = figura ? FIGURA[figura] : null
  return (
    <g key={`${x}-${n}`}>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <rect
          x="2"
          y="2"
          width="56"
          height="42"
          rx="8"
          fill={f ? '#7ea0ee' : '#3b4766'}
          stroke={COR.tinta}
          strokeWidth="3"
        />
        {f ? (
          <>
            <rect x="8" y="7" width="44" height="32" rx="6" fill="#fff" />
            <g transform="translate(16.5 9) scale(0.45)">
              <path
                d={f.d}
                fill={f.cor}
                stroke={COR.tinta}
                strokeWidth="4"
                strokeLinejoin="round"
              />
            </g>
          </>
        ) : (
          <>
            <rect x="8" y="7" width="44" height="32" rx="6" fill="#2c3550" />
            <text
              x="30"
              y="32"
              textAnchor="middle"
              fontFamily="'Baloo 2', sans-serif"
              fontWeight="800"
              fontSize="24"
              fill={COR.amarelo}
            >
              ?
            </text>
          </>
        )}
        <circle cx="16" cy="49" r="6" fill={COR.tinta} />
        <circle cx="44" cy="49" r="6" fill={COR.tinta} />
      </g>
      <text
        x={x + w / 2}
        y={y + 56 * s + numfs + 2}
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize={numfs}
        fill={f ? COR.noite : '#a3195b'}
      >
        {n}
      </text>
    </g>
  )
}

/** A figura do cartão: os primeiros vagões, reticências e os vagões tampados das alternativas. */
export function TunelCartao({
  pattern,
  shown,
  tampados,
  ask,
}: Readonly<{
  pattern: readonly TunelShape[]
  shown: number
  tampados: readonly number[]
  ask: TunelShape
}>) {
  const [medida, retrato] = useRetrato()
  const nomes = pattern.map((item) => FIGURA[item].nome)
  const q1 = `${nomes
    .join(', ')
    .replace(/^./, (l) => l.toUpperCase())
    .replace(/, ([^,]+)$/, ', $1')} se repetem.`
  const q2 = `Em qual vagão há um ${FIGURA[ask].nome}?`
  const seq = Array.from({ length: shown }, (_, i) => tunelFigura(pattern, i + 1))
  const aria = `${q1} ${q2} Vagões de 1 a ${shown}: ${seq.map((item) => FIGURA[item].nome).join(', ')}; depois reticências e ${tampados.length} vagões tampados: ${tampados.join(', ')}.`
  const texto = {
    fontFamily: 'Nunito, sans-serif',
    fontWeight: 900,
    textAnchor: 'middle' as const,
    fill: COR.tinta,
  }
  if (retrato)
    return (
      <div ref={medida}>
        <svg role="img" aria-label={aria} viewBox="0 0 342 236" className="h-auto w-full">
          <rect width="342" height="236" rx="18" fill={COR.fundo} />
          <text x="171" y="26" {...texto} fontSize="17">
            {q1}
          </text>
          <text x="171" y="49" {...texto} fontSize="17">
            {q2}
          </text>
          {seq.map((item, i) => vagaoSvg(14 + i * 54, 64, item, i + 1, 48, 15))}
          <g fill={COR.noite}>
            <circle cx="24" cy="174" r="5" />
            <circle cx="40" cy="174" r="5" />
            <circle cx="56" cy="174" r="5" />
          </g>
          {tampados.map((n, i) => vagaoSvg(78 + i * 54, 152, null, n, 48, 17))}
        </svg>
      </div>
    )
  return (
    <div ref={medida}>
      <svg role="img" aria-label={aria} viewBox="0 0 1104 262" className="h-auto w-full">
        <rect width="1104" height="262" rx="22" fill={COR.fundo} />
        <text x="552" y="46" {...texto} fontSize="28">{`${q1} ${q2}`}</text>
        <path d="M20 172 L1084 172" stroke="#8a5a2b" strokeWidth="5" />
        <g transform="translate(24 92)">
          <Locomotiva w={96} h={82} />
        </g>
        {seq.map((item, i) => vagaoSvg(130 + i * 84, 96, item, i + 1, 74, 22))}
        <g fill={COR.noite}>
          <circle cx="642" cy="136" r="7" />
          <circle cx="664" cy="136" r="7" />
          <circle cx="686" cy="136" r="7" />
        </g>
        {tampados.map((n, i) => vagaoSvg(700 + i * 82, 96, null, n, 74, 26))}
      </svg>
    </div>
  )
}
