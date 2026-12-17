'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import {
  EXPLORADOR_TROCAS_CESTA,
  EXPLORADOR_TROCAS_NOMES,
  exploradorTrocasLados,
  exploradorTrocasPeso,
  exploradorTrocasSozinho,
  type TrocasItem,
} from '@sistemazero/core/activity-games/explorador/i3'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { cn } from '../../../../lib/cn'
import {
  em,
  I3_COR,
  I3_NUNITO,
  I3_RETRATO,
  I3Botao,
  I3Cartas,
  I3Cena,
  I3Figura,
  I3FiguraTexto,
  I3Quadro,
  I3Texto,
  useRetrato,
} from './i3-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * I09 · A balança das trocas (protótipo `I09-Trocas`). Objeto: duas balancinhas-dica travadas
 * (1 abacaxi = 2 maçãs; 1 maçã = 3 morangos); tocar numa fruta da esquerda a troca pela dica (o peso
 * não muda), a cesta põe morangos na direita, tocar no prato da direita tira um; Conferir.
 * Desenho: 2 sacos + 5 cubos = 1 saco + 12 cubos; “Tirar um saco dos dois lados” e “Tirar um cubo
 * dos dois lados” (tocar num prato só faz a balança pender); com o saco sozinho, as cartas.
 * Brinquedo do cartão: duas estrelas que se abrem em bola e cubo, bolas em 2 cubos, e a caixa de
 * cubos (equilibrou: volte ao cartão).
 */

type Config = FaiscaGameConfigOf<'trocas'>
type Peca = TrocasItem

// ── Os desenhos das peças (viewBox próprio; escalam para a caixa) ──
const VB: Record<Peca, readonly [number, number]> = {
  abacaxi: [60, 86],
  maca: [56, 56],
  morango: [40, 44],
  estrela: [24, 24],
  bola: [92, 92],
  cubo: [56, 56],
  saco: [100, 120],
}
const STAR = 'M12 2l3 6.5 7 .9-5.2 4.8 1.4 7L12 17.8 5.8 21.2l1.4-7L2 9.4l7-.9z'
const DESENHO: Record<Peca, ReactNode> = {
  abacaxi: (
    <>
      <path
        d="M30 30 L20 4 L28 14 L30 0 L33 14 L41 4 Z"
        fill="#2e9d57"
        stroke="#1d6b3b"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <ellipse cx="30" cy="56" rx="25" ry="28" fill="#ffb21e" stroke="#9a5b00" strokeWidth="3" />
      <path
        d="M12 42 L46 74 M8 56 L36 82 M20 32 L52 62 M48 42 L14 74 M52 56 L24 82 M40 32 L8 62"
        stroke="#c97a00"
        strokeWidth="2.2"
        opacity=".8"
      />
    </>
  ),
  maca: (
    <>
      <path
        d="M28 14 C18 6 4 10 4 26 C4 42 16 54 28 50 C40 54 52 42 52 26 C52 10 38 6 28 14 Z"
        fill="#e23b3b"
        stroke="#8f1d1d"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M28 14 C28 9 30 5 33 2"
        stroke="#6b4421"
        strokeWidth="3.5"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M31 9 C36 2 46 3 48 6 C44 11 36 12 31 9 Z"
        fill="#45a85f"
        stroke="#1d6b3b"
        strokeWidth="1.6"
      />
      <ellipse cx="16" cy="24" rx="5" ry="8" fill="#fff" opacity=".35" />
    </>
  ),
  morango: (
    <>
      <path
        d="M20 42 C7 33 2 21 6 14 C10 8 16 10 20 12 C24 10 30 8 34 14 C38 21 33 33 20 42 Z"
        fill="#e8344f"
        stroke="#8f1d2e"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M8 12 L14 4 L18 10 L20 2 L23 10 L27 4 L32 12 C26 15 14 15 8 12 Z"
        fill="#45a85f"
        stroke="#1d6b3b"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {[
        [14, 21],
        [24, 20],
        [19, 28],
        [27, 27],
        [13, 29],
      ].map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.6" fill="#ffe08a" />
      ))}
    </>
  ),
  estrela: (
    <>
      <path d={STAR} fill="#ffc02e" stroke="#9a6a00" strokeWidth="1.3" strokeLinejoin="round" />
      <path
        d="M9.5 9.5 L11.5 8.6"
        stroke="#fff"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity=".8"
      />
    </>
  ),
  bola: (
    <>
      <circle cx="46" cy="46" r="42" fill="#f368a6" stroke="#0f1a33" strokeWidth="4" />
      <path d="M10 40 Q 46 58 82 40" stroke="#fff" strokeWidth="6" fill="none" opacity=".6" />
    </>
  ),
  cubo: (
    <>
      <rect
        x="3"
        y="3"
        width="50"
        height="50"
        rx="9"
        fill="#5ab0ff"
        stroke="#0f1a33"
        strokeWidth="3.5"
      />
      <path d="M11 14 H 33" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".7" />
    </>
  ),
  saco: (
    <>
      <path
        d="M22 44 Q 4 112 50 116 Q 96 112 78 44 Z"
        fill="#d9a066"
        stroke="#7a4f22"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M34 44 L 28 16 Q 50 26 72 16 L 66 44 Z"
        fill="#c98f55"
        stroke="#7a4f22"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path d="M30 44 H 70" stroke="#6d3bf5" strokeWidth="6" strokeLinecap="round" />
      <text
        x="50"
        y="94"
        textAnchor="middle"
        style={{ fontFamily: "'Baloo 2', sans-serif", fontWeight: 800, fontSize: 40, fill: '#fff' }}
        stroke="#7a4f22"
        strokeWidth="1.5"
      >
        ?
      </text>
    </>
  ),
}

function PecaSvg({ t, w, h }: Readonly<{ t: Peca; w: number; h: number }>) {
  const [vw, vh] = VB[t]
  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${vw} ${vh}`}
      aria-hidden="true"
      style={{ display: 'block', overflow: 'visible' }}
    >
      {DESENHO[t]}
    </svg>
  )
}
/** A peça dentro de um `<svg>` maior (as balancinhas-dica e o cartão). */
function pecaG(t: Peca, x: number, y: number, w: number, key: string) {
  const [vw] = VB[t]
  return (
    <g
      key={key}
      transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(w / vw).toFixed(3)})`}
    >
      {DESENHO[t]}
    </g>
  )
}
const altura = (t: Peca, w: number) => (w * VB[t][1]) / VB[t][0]

/** Balancinha parada (a dica travada, e as do cartão): `esq` e `dir` = [peça, largura]. */
function Mini({
  w,
  h,
  esq,
  dir,
  lock = true,
  q = false,
}: Readonly<{
  w: number
  h: number
  esq: readonly (readonly [Peca, number])[]
  dir: readonly (readonly [Peca, number])[]
  lock?: boolean
  q?: boolean
}>) {
  const by = h * 0.3
  const cx = w / 2
  const x1 = w * 0.25
  const x2 = w * 0.75
  const panY = h * 0.8
  const pw = w * 0.4
  const pecas: ReactNode[] = []
  for (const [px, lista, lado] of [
    [x1, esq, 'e'],
    [x2, dir, 'd'],
  ] as const) {
    const tot = lista.reduce((a, [, wd]) => a + wd, 0) + 3 * (lista.length - 1)
    let x = px - tot / 2
    lista.forEach(([t, wd], k) => {
      pecas.push(pecaG(t, x, panY - 2 - altura(t, wd), wd, `${lado}${k}`))
      x += wd + 3
    })
  }
  const s = Math.max(14, w / 14)
  return (
    <>
      <rect x="0" y="0" width={w} height={h} rx={Math.min(18, h / 6)} fill="#fff" />
      <path
        d={`M${cx} ${by} V ${h - 14}`}
        stroke="#4b22c9"
        strokeWidth={Math.max(4, w / 40)}
        strokeLinecap="round"
      />
      <path
        d={`M${cx - w * 0.09} ${h - 6} H ${cx + w * 0.09} L ${cx + w * 0.06} ${h - 16} H ${cx - w * 0.06} Z`}
        fill="#4b22c9"
      />
      <rect x={w * 0.12} y={by - 3} width={w * 0.76} height="6" rx="3" fill="#8b6cc4" />
      {[x1, x2].map((px) => (
        <g key={px}>
          <path
            d={`M${px} ${by} L ${px - pw / 2 + 4} ${panY} M${px} ${by} L ${px + pw / 2 - 4} ${panY}`}
            stroke="#8b6cc4"
            strokeWidth="1.6"
          />
          <path
            d={`M${px - pw / 2} ${panY} Q ${px} ${panY + 14} ${px + pw / 2} ${panY} Z`}
            fill="#d4caf3"
            stroke="#4b22c9"
            strokeWidth="2"
          />
        </g>
      ))}
      <circle
        cx={cx}
        cy={by}
        r={Math.max(4, w / 45)}
        fill="#ffc02e"
        stroke="#b98100"
        strokeWidth="2"
      />
      {pecas}
      {q ? (
        <text
          x={x2}
          y={panY - 8}
          textAnchor="middle"
          style={{
            fontFamily: "'Baloo 2', sans-serif",
            fontWeight: 800,
            fontSize: h * 0.36,
            fill: '#6d3bf5',
          }}
        >
          ?
        </text>
      ) : null}
      {lock ? (
        <g transform={`translate(${w - s - 8} 7) scale(${s / 24})`}>
          <rect
            x="3"
            y="10"
            width="18"
            height="13"
            rx="3"
            fill="#ffc02e"
            stroke="#b98100"
            strokeWidth="2.4"
          />
          <path d="M7 10 V7 a5 5 0 0 1 10 0 V10" stroke="#b98100" strokeWidth="2.6" fill="none" />
        </g>
      ) : null}
    </>
  )
}

// ── Palavras ──
const FEMININO: ReadonlySet<Peca> = new Set(['maca', 'estrela', 'bola'])
const umDe = (t: Peca) => (FEMININO.has(t) ? 'uma' : 'um')
/** [peça, quantas], na ordem em que aparecem. */
function agrupar(lista: readonly Peca[]) {
  const out: [Peca, number][] = []
  for (const t of lista) {
    const g = out.find(([p]) => p === t)
    if (g) g[1]++
    else out.push([t, 1])
  }
  return out
}
const nomeDe = (t: Peca, n: number) =>
  n === 1 ? EXPLORADOR_TROCAS_NOMES[t].um : EXPLORADOR_TROCAS_NOMES[t].varios
/** “2 maçãs”, “1 bola e 1 cubo”. */
const listaEmNumeros = (lista: readonly Peca[]) =>
  agrupar(lista)
    .map(([t, n]) => `${n} ${nomeDe(t, n)}`)
    .join(' e ')
/** “2 maçãs”, “uma bola e um cubo” (a fala da troca). */
const listaFalada = (lista: readonly Peca[]) =>
  agrupar(lista)
    .map(([t, n]) => `${n === 1 ? umDe(t) : n} ${nomeDe(t, n)}`)
    .join(' e ')

/** A fala do cartão em linhas curtas (a figura em pé do celular). */
function quebrar(texto: string, max: number) {
  const linhas: string[] = []
  let linha = ''
  for (const palavra of texto.split(' ')) {
    const junto = linha ? `${linha} ${palavra}` : palavra
    if (junto.length > max && linha) {
      linhas.push(linha)
      linha = palavra
    } else linha = junto
  }
  if (linha) linhas.push(linha)
  return linhas
}

// ── Medidas por formato (as de `L()` no protótipo) ──
type Geo = Readonly<{
  W: number
  H: number
  piv: { x: number; y: number }
  half: number
  fio: number
  pw: number
  bh: number
  gap: number
  amax: number
  S: Readonly<Record<Peca, readonly [number, number]>>
  st: { x: number; y: number; w: number }
  rot: { y: number; w: number }
  posteFim: number
  base: number
  poste: number
  viga: number
  pino: number
}>
const S_LARGO = {
  abacaxi: [84, 120],
  maca: [72, 72],
  morango: [40, 44],
  estrela: [90, 90],
  bola: [76, 76],
  cubo: [40, 40],
  saco: [90, 104],
} as const
const S2_LARGO = { ...S_LARGO, saco: [70, 80], cubo: [32, 32] } as const
const S_RETRATO = {
  abacaxi: [60, 86],
  maca: [56, 56],
  morango: [28, 30],
  estrela: [68, 68],
  bola: [56, 56],
  cubo: [26, 26],
  saco: [56, 64],
} as const
const S2_RETRATO = { ...S_RETRATO, saco: [48, 56], cubo: [22, 22] } as const

/** O palco largo do canvas (1152 × 552, as coordenadas do protótipo menos a margem 24, 112). */
function largo(desenho: boolean): Geo {
  return {
    W: 1152,
    H: desenho ? 510 : 540,
    piv: { x: 736, y: 88 },
    half: 250,
    fio: 200,
    pw: 280,
    bh: 196,
    gap: 8,
    amax: 10,
    S: desenho ? S2_LARGO : S_LARGO,
    st: { x: 656, y: 12, w: 160 },
    rot: { y: 358, w: 300 },
    posteFim: 362,
    base: 120,
    poste: 18,
    viga: 18,
    pino: 28,
  }
}
/** Em pé (celular): dicas no alto, balança no meio, cesta embaixo; 330 de largura. */
function retrato(desenho: boolean): Geo {
  return desenho
    ? {
        W: I3_RETRATO,
        H: 382,
        piv: { x: 165, y: 52 },
        half: 88,
        fio: 108,
        pw: 150,
        bh: 116,
        gap: 4,
        amax: 14,
        S: S2_RETRATO,
        st: { x: 85, y: 0, w: 160 },
        rot: { y: 206, w: 160 },
        posteFim: 184,
        base: 60,
        poste: 12,
        viga: 12,
        pino: 18,
      }
    : {
        W: I3_RETRATO,
        H: 408,
        piv: { x: 165, y: 118 },
        half: 88,
        fio: 108,
        pw: 150,
        bh: 116,
        gap: 4,
        amax: 14,
        S: S_RETRATO,
        st: { x: 85, y: 276, w: 160 },
        rot: { y: 0, w: 0 },
        posteFim: 256,
        base: 60,
        poste: 12,
        viga: 12,
        pino: 18,
      }
}

/** A ordem no prato: os grandes embaixo (abacaxi, estrela, saco), depois maçã e bola, depois o resto. */
const RANK: Record<Peca, number> = {
  abacaxi: 0,
  estrela: 0,
  saco: 0,
  maca: 1,
  bola: 1,
  morango: 2,
  cubo: 2,
}
type NoPrato = Readonly<{ t: Peca; k: number; o?: number }>
type Posta = NoPrato & Readonly<{ x: number; y: number; w: number; h: number }>
/** As peças em fileiras dentro do prato, de baixo para cima (o `fluxo` do protótipo). */
function fluxo(g: Geo, lista: readonly NoPrato[], cx: number, y0: number): Posta[] {
  const fileiras: { row: Posta[]; soma: number }[] = []
  let row: Posta[] = []
  let soma = 0
  const ord = [...lista].sort((a, b) => RANK[a.t] - RANK[b.t])
  for (const it of ord) {
    const [w, h] = g.S[it.t]
    if (row.length && soma + g.gap + w > g.pw - 6) {
      fileiras.push({ row, soma })
      row = []
      soma = 0
    }
    row.push({ ...it, w, h, x: 0, y: 0 })
    soma = row.length === 1 ? w : soma + g.gap + w
  }
  if (row.length) fileiras.push({ row, soma })
  const out: Posta[] = []
  let y = y0
  for (const f of fileiras) {
    const alto = Math.max(...f.row.map((q) => q.h))
    let x = cx - f.soma / 2
    for (const q of f.row) {
      out.push({ ...q, x: Math.round(x), y: Math.round(y - q.h) })
      x += q.w + g.gap
    }
    y -= alto + g.gap
  }
  return out
}

export function TrocasGame({
  config,
  play,
  disabled: travado,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'trocas'>) {
  const [medida, emPe] = useRetrato()
  const [torto, setTorto] = useState<'L' | 'R' | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  const disabled = travado || mode === 'still'
  const toy = mode === 'toy'
  const desenho = config.stage === 'desenho'
  const cesta = config.cesta ?? 'cubo'
  const pesoEsq = desenho
    ? 0
    : play.esquerda.reduce((a, [t]) => a + (exploradorTrocasPeso(config, t) ?? 0), 0)
  const dif = desenho ? (torto === 'L' ? 4 : torto === 'R' ? -4 : 0) : pesoEsq - play.direita
  const lados = exploradorTrocasLados(config, play)
  const sozinho = desenho && exploradorTrocasSozinho(config, play)
  const decidir = onDecide ?? onPlay

  // ── Objeto e brinquedo: trocar pela dica, pôr e tirar da direita ──
  const trocar = (k: number) => {
    const atual = play.esquerda[k]
    if (!atual) return
    const [t, o] = atual
    const dica = config.dicas?.find((d) => d.de === t)
    if (!dica) return
    const esquerda = [
      ...play.esquerda.slice(0, k),
      ...dica.para.map((p) => [p, o] as const),
      ...play.esquerda.slice(k + 1),
    ]
    onPlay({ ...play, esquerda })
    onSay(
      `Trocou ${EXPLORADOR_TROCAS_NOMES[t].o} por ${listaFalada(dica.para)}. O peso da esquerda não mudou.`,
    )
  }
  const pegar = () => {
    if (play.direita >= EXPLORADOR_TROCAS_CESTA) {
      onSay('O prato já está cheio. Toque no prato para tirar.')
      return
    }
    const direita = play.direita + 1
    onPlay({ ...play, direita })
    if (toy && direita === pesoEsq) onSay('Equilibrou! Volte ao cartão e escolha.')
  }
  const tirarDir = () => {
    if (!play.direita) {
      onSay(
        `Não há ${EXPLORADOR_TROCAS_NOMES[cesta].varios} no prato. Toque na ${cesta === 'cubo' ? 'caixa' : 'cesta'}.`,
      )
      return
    }
    onPlay({ ...play, direita: play.direita - 1 })
  }

  // ── Desenho: tirar o mesmo dos dois lados ──
  const tirar = (qual: 0 | 1) => {
    if (sozinho) {
      onSay('Escolha nas cartas quanto pesa um saco.')
      return
    }
    if (qual === 0 && lados.direita.sacos <= 0) {
      onSay('Do lado direito não há mais saco para tirar.')
      return
    }
    if (qual === 1 && lados.esquerda.cubos <= 0) {
      onSay('Do lado esquerdo não há mais cubos. Tire um saco.')
      return
    }
    const tirados: [number, number] =
      qual === 0 ? [play.tirados[0] + 1, play.tirados[1]] : [play.tirados[0], play.tirados[1] + 1]
    const next = { ...play, tirados }
    setTorto(null)
    onPlay(next)
    if (exploradorTrocasSozinho(config, next))
      onSay(
        `Sobrou um saco sozinho. Do outro lado, ${lados.direita.cubos - (qual === 1 ? 1 : 0)} cubos. Quanto pesa um saco?`,
      )
    else
      onSay(
        qual === 0
          ? 'Tirou um saco de cada lado: continua igual!'
          : 'Tirou um cubo de cada lado: continua igual!',
      )
  }
  const umLado = (lado: 'L' | 'R') => {
    if (sozinho) {
      onSay('Escolha nas cartas quanto pesa um saco.')
      return
    }
    setTorto(lado)
    onSay('Agora não está igual! Tire dos dois lados.')
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setTorto(null), 1400)
  }

  // ── O desenho ──
  const pinta = (o?: number) => o !== undefined && marks.has(`origem-${o}`)
  const balanca = (g: Geo) => {
    const a = dif === 0 ? 0 : -Math.sign(dif) * Math.min(g.amax, 3 + Math.abs(dif) * 1.5)
    const sn = Math.sin((a * Math.PI) / 180)
    const eL = { x: g.piv.x - g.half, y: g.piv.y - g.half * sn }
    const eR = { x: g.piv.x + g.half, y: g.piv.y + g.half * sn }
    const yL = eL.y + g.fio
    const yR = eR.y + g.fio
    const noEsq: NoPrato[] = desenho
      ? [
          ...Array.from({ length: lados.esquerda.sacos }, (_, k) => ({ t: 'saco' as const, k })),
          ...Array.from({ length: lados.esquerda.cubos }, (_, k) => ({
            t: 'cubo' as const,
            k: 100 + k,
          })),
        ]
      : play.esquerda.map(([t, o], k) => ({ t, o, k }))
    const noDir: NoPrato[] = desenho
      ? [
          ...Array.from({ length: lados.direita.sacos }, (_, k) => ({ t: 'saco' as const, k })),
          ...Array.from({ length: lados.direita.cubos }, (_, k) => ({
            t: 'cubo' as const,
            k: 100 + k,
          })),
        ]
      : Array.from({ length: play.direita }, (_, k) => ({ t: cesta, k }))
    const esq = fluxo(g, noEsq, eL.x, yL - 3)
    const dir = fluxo(g, noDir, eR.x, yR - 3)
    const podeTrocar = !desenho && (config.stage === 'objeto' || toy)
    const pratoSvg = (
      <svg
        width={g.pw}
        height={g.fio + 30}
        viewBox={`0 0 ${g.pw} ${g.fio + 30}`}
        aria-hidden="true"
        style={{ display: 'block', overflow: 'visible' }}
      >
        <path
          d={`M${g.pw / 2} 0 L 10 ${g.fio} M${g.pw / 2} 0 L ${g.pw - 10} ${g.fio}`}
          stroke="#8b6cc4"
          strokeWidth={emPe ? 2.5 : 3.5}
        />
        <path
          d={`M0 ${g.fio} Q ${g.pw / 2} ${g.fio + (emPe ? 30 : 44)} ${g.pw} ${g.fio} Z`}
          fill="#d4caf3"
        />
        <path
          d={`M0 ${g.fio} H ${g.pw}`}
          stroke="#4b22c9"
          strokeWidth={emPe ? 5 : 7}
          strokeLinecap="round"
        />
      </svg>
    )
    const igual = dif === 0
    const pan = (e: { x: number }, y: number, lado: 'L' | 'R', label: string, acao: () => void) => (
      <button
        key={`pan-${lado}`}
        type="button"
        aria-label={label}
        disabled={disabled}
        onClick={acao}
        className={cn('border-0 p-0', torto === lado && 'fg-wrong')}
        style={{
          ...em(Math.round(e.x - g.pw / 2), Math.round(y - g.bh), g.pw, g.bh),
          borderRadius: 18,
          background: 'rgba(255,255,255,.01)',
          boxShadow: 'inset 0 0 0 3px rgba(109,59,245,.25)',
          cursor: disabled ? 'default' : 'pointer',
          zIndex: 8,
          transition: 'left .45s ease, top .45s ease',
        }}
      />
    )
    return (
      <>
        <svg
          aria-hidden="true"
          width={g.W}
          height={g.H}
          viewBox={`0 0 ${g.W} ${g.H}`}
          style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}
        >
          <path
            d={`M${g.piv.x} ${g.piv.y} V ${g.posteFim}`}
            stroke="#4b22c9"
            strokeWidth={g.poste}
            strokeLinecap="round"
          />
          <path
            d={`M${g.piv.x - g.base / 2} ${g.posteFim + 18} H ${g.piv.x + g.base / 2} L ${g.piv.x + g.base / 2 - 12} ${g.posteFim - 4} H ${g.piv.x - g.base / 2 + 12} Z`}
            fill="#4b22c9"
          />
        </svg>
        {[eL, eR].map((e, i) => (
          <div
            key={i === 0 ? 'pL' : 'pR'}
            aria-hidden="true"
            style={{
              ...em(Math.round(e.x - g.pw / 2), Math.round(e.y), g.pw, g.fio + 30),
              zIndex: 5,
              pointerEvents: 'none',
              transition: 'left .45s ease, top .45s ease',
            }}
          >
            {pratoSvg}
          </div>
        ))}
        <div
          aria-hidden="true"
          style={{
            ...em(g.piv.x - g.half - 16, g.piv.y - g.viga / 2, 2 * g.half + 32, g.viga),
            borderRadius: g.viga / 2,
            background: '#8b6cc4',
            boxShadow: `inset 0 -${Math.round(g.viga / 4)}px 0 #6b4f9e`,
            transform: `rotate(${a.toFixed(1)}deg)`,
            transition: 'transform .45s ease',
            zIndex: 6,
          }}
        />
        <span
          aria-hidden="true"
          style={{
            ...em(g.piv.x - g.pino / 2, g.piv.y - g.pino / 2, g.pino, g.pino),
            borderRadius: '50%',
            background: '#ffc02e',
            border: `${emPe ? 3 : 4}px solid #b98100`,
            boxSizing: 'border-box',
            zIndex: 7,
          }}
        />
        <span
          role="status"
          style={{
            ...em(g.st.x, g.st.y, g.st.w),
            textAlign: 'center',
            fontFamily: "var(--font-baloo, 'Baloo 2'), var(--font-display, sans-serif)",
            fontWeight: 800,
            fontSize: emPe ? 22 : 26,
            lineHeight: 1.1,
            color: igual ? '#0a6e3c' : '#cf3f36',
            zIndex: 7,
          }}
        >
          {igual ? 'igual' : 'pende'}
        </span>
        {desenho
          ? [
              pan(eL, yL, 'L', 'Tirar só do lado esquerdo', () => umLado('L')),
              pan(eR, yR, 'R', 'Tirar só do lado direito', () => umLado('R')),
            ]
          : podeTrocar
            ? pan(eR, yR, 'R', 'Prato da direita: toque para tirar um', tirarDir)
            : null}
        {[
          ...esq.map((q) => ({ ...q, lado: 'e' as const })),
          ...dir.map((q) => ({ ...q, lado: 'd' as const })),
        ].map((q) => {
          const estilo = {
            ...em(q.x, q.y, q.w, q.h),
            transition: 'left .4s ease, top .4s ease',
          }
          const troca = q.lado === 'e' && podeTrocar && config.dicas?.some((d) => d.de === q.t)
          const classe = cn(pinta(q.o) && 'fg-m3-pisca')
          if (troca)
            return (
              <button
                key={`${q.lado}${q.k}`}
                type="button"
                aria-label={`Trocar ${EXPLORADOR_TROCAS_NOMES[q.t].um} pela dica`}
                disabled={disabled}
                onClick={() => trocar(q.k)}
                className={cn('border-0 bg-transparent p-0', classe)}
                style={{ ...estilo, zIndex: 22, borderRadius: 14, cursor: 'pointer' }}
              >
                <PecaSvg t={q.t} w={q.w} h={q.h} />
              </button>
            )
          return (
            <span
              key={`${q.lado}${q.k}`}
              aria-hidden="true"
              className={classe}
              style={{ ...estilo, zIndex: 20, pointerEvents: 'none' }}
            >
              <PecaSvg t={q.t} w={q.w} h={q.h} />
            </span>
          )
        })}
        {desenho
          ? (
              [
                [eL, lados.esquerda],
                [eR, lados.direita],
              ] as const
            ).map(([e, lado], i) => {
              const partes: string[] = []
              if (lado.sacos) partes.push(`${lado.sacos} ${lado.sacos === 1 ? 'saco' : 'sacos'}`)
              if (lado.cubos) partes.push(`${lado.cubos} ${lado.cubos === 1 ? 'cubo' : 'cubos'}`)
              return (
                <I3Texto
                  key={i === 0 ? 'rL' : 'rR'}
                  tamanho={emPe ? 17 : 24}
                  style={{
                    ...em(Math.round(e.x - g.rot.w / 2), g.rot.y, g.rot.w),
                    textAlign: 'center',
                    lineHeight: 1.1,
                  }}
                >
                  {partes.join(' + ') || 'nada'}
                </I3Texto>
              )
            })
          : null}
      </>
    )
  }

  // ── As dicas travadas ──
  const LARGURA_DICA: Record<Peca, [number, number]> = {
    abacaxi: [40, 22],
    maca: [36, 20],
    morango: [25, 14],
    estrela: [52, 28],
    bola: [42, 22],
    cubo: [31, 16],
    saco: [40, 22],
  }
  const dica = (k: number, x: number, y: number, w: number, h: number) => {
    const d = config.dicas?.[k]
    if (!d) return null
    const lado = emPe ? 1 : 0
    const rotulo = `1 ${EXPLORADOR_TROCAS_NOMES[d.de].um} = ${listaEmNumeros(d.para)}`
    const largo = rotulo.length > 18 && emPe
    return (
      <div
        key={`dica-${k}`}
        role="img"
        aria-label={`Dica travada: ${umDe(d.de)} ${EXPLORADOR_TROCAS_NOMES[d.de].um} pesa o mesmo que ${listaFalada(d.para)}`}
        style={{
          ...em(x, y, w, h),
          borderRadius: 18,
          background: '#fff',
          boxShadow: '0 0 0 3px #ffc02e, 0 5px 0 3px #b98100',
          overflow: 'hidden',
        }}
      >
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
          <Mini
            w={w}
            h={h - 4}
            esq={[[d.de, LARGURA_DICA[d.de][lado]]]}
            dir={d.para.map(
              (p) => [p, LARGURA_DICA[p][lado] * (d.para.length > 2 ? 0.9 : 1)] as const,
            )}
            lock={!emPe}
          />
        </svg>
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: emPe ? 6 : 8,
            top: 4,
            whiteSpace: 'nowrap',
            letterSpacing: emPe ? '-0.3px' : 0,
            fontFamily: I3_NUNITO,
            fontWeight: 900,
            fontSize: emPe ? (largo ? 11 : 13) : 16,
            color: '#8a6200',
          }}
        >
          {rotulo}
        </span>
      </div>
    )
  }

  // ── A cesta (ou a caixa de cubos) ──
  const cestaBox = (x: number, y: number, w: number, h: number) => {
    const passo = emPe ? 34 : 38
    const [pw, ph] = cesta === 'cubo' ? (emPe ? [26, 26] : [30, 30]) : emPe ? [26, 28] : [32, 35]
    return (
      <button
        type="button"
        aria-label={
          cesta === 'cubo'
            ? 'Caixa de cubos: toque para pôr um na direita'
            : `Cesta de ${EXPLORADOR_TROCAS_NOMES[cesta].varios}: toque para pôr um na direita`
        }
        disabled={disabled}
        onClick={pegar}
        className="border-0 p-0 text-left transition active:translate-y-1"
        style={{
          ...em(x, y, w, h),
          borderRadius: 24,
          background: '#fbe6c8',
          boxShadow: '0 0 0 3px #e0b77a, 0 7px 0 3px #c99a55',
          cursor: disabled ? 'default' : 'pointer',
          zIndex: 9,
        }}
      >
        <I3Texto nunito tamanho={emPe ? 17 : 19} cor="#7a5a2b" style={em(14, 8)}>
          {cesta === 'cubo'
            ? 'Caixa de cubos'
            : `Cesta de ${EXPLORADOR_TROCAS_NOMES[cesta].varios}`}
        </I3Texto>
        {Array.from({ length: 12 }, (_, k) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: peças iguais da cesta
            key={k}
            aria-hidden="true"
            style={em(
              14 + (k % 6) * passo,
              (emPe ? 36 : 52) + Math.floor(k / 6) * (emPe ? 30 : 34),
              pw,
              ph,
            )}
          >
            <PecaSvg t={cesta} w={pw} h={ph} />
          </span>
        ))}
        {emPe ? (
          <I3Texto
            nunito
            tamanho={14}
            cor="#7a5a2b"
            style={{
              position: 'absolute',
              right: 12,
              bottom: 10,
              width: 96,
              textAlign: 'right',
              lineHeight: 1.15,
            }}
          >
            Toque para pôr um na direita
          </I3Texto>
        ) : null}
      </button>
    )
  }

  // ── Desenho: os botões de tirar e as cartas ──
  const cartas = (w: number, h: number, fonte: number, gap: number, colunas?: number) => (
    <I3Cartas
      options={config.options ?? []}
      value={play.answer}
      marks={marks}
      disabled={disabled}
      label="Quanto pesa um saco?"
      onPick={(answer) => decidir({ ...play, answer })}
      w={w}
      h={h}
      fonte={fonte}
      gap={gap}
      colunas={colunas}
    />
  )

  let conteudo: ReactNode
  if (emPe) {
    const g = retrato(desenho)
    conteudo = (
      <I3Quadro largura={g.W} altura={g.H}>
        {desenho ? null : (
          <>
            {dica(0, 0, 0, 160, 80)}
            {dica(1, 170, 0, 160, 80)}
          </>
        )}
        {balanca(g)}
        {desenho ? (
          sozinho ? (
            <>
              <I3Texto nunito tamanho={19} style={{ ...em(0, 236, g.W), textAlign: 'center' }}>
                Quanto pesa um saco?
              </I3Texto>
              <div style={em(0, 268)}>{cartas(76, 76, 36, 8)}</div>
            </>
          ) : (
            <div style={{ ...em(0, 240, g.W), display: 'flex', flexDirection: 'column', gap: 10 }}>
              <I3Botao
                label="Tirar um saco dos dois lados"
                onClick={() => tirar(0)}
                disabled={disabled}
                fonte={20}
                style={{ height: 60 }}
              >
                Tirar um saco dos dois lados
              </I3Botao>
              <I3Botao
                label="Tirar um cubo dos dois lados"
                onClick={() => tirar(1)}
                disabled={disabled}
                fonte={20}
                style={{ height: 60 }}
              >
                Tirar um cubo dos dois lados
              </I3Botao>
            </div>
          )
        ) : (
          cestaBox(0, 306, g.W, 96)
        )}
      </I3Quadro>
    )
  } else {
    const g = largo(desenho)
    conteudo = (
      <I3Quadro largura={g.W} altura={g.H}>
        {desenho ? null : (
          <>
            {dica(0, 24, 24, 300, 150)}
            {dica(1, 24, 194, 300, 150)}
            <I3Texto
              nunito
              tamanho={18}
              cor={I3_COR.cinza}
              style={{ ...em(28, 358, 300), fontWeight: 800, lineHeight: 1.25 }}
            >
              Toque numa peça da esquerda para trocar pela dica.
            </I3Texto>
          </>
        )}
        {balanca(g)}
        {desenho ? (
          sozinho ? (
            <>
              <I3Texto nunito tamanho={22} style={em(24, 238, 300)}>
                Quanto pesa um saco?
              </I3Texto>
              <div style={em(24, 280)}>{cartas(142, 100, 50, 16, 2)}</div>
            </>
          ) : (
            <div style={{ ...em(24, 38, 300), display: 'flex', flexDirection: 'column', gap: 18 }}>
              <I3Botao
                label="Tirar um saco dos dois lados"
                onClick={() => tirar(0)}
                disabled={disabled}
                fonte={22}
                style={{ height: 84 }}
              >
                Tirar um saco dos dois lados
              </I3Botao>
              <I3Botao
                label="Tirar um cubo dos dois lados"
                onClick={() => tirar(1)}
                disabled={disabled}
                fonte={22}
                style={{ height: 84 }}
              >
                Tirar um cubo dos dois lados
              </I3Botao>
            </div>
          )
        ) : (
          cestaBox(856, 388, 270, 146)
        )}
      </I3Quadro>
    )
  }
  return (
    <div ref={medida} className="w-full">
      <I3Cena retrato={emPe}>{conteudo}</I3Cena>
    </div>
  )
}

/** O cartão: as duas dicas e a balança da pergunta (duas estrelas e “?”). */
export function figuraTrocas(config: Config): ReactNode {
  if (!config.card || !config.dicas) return null
  const [a, b] = config.dicas
  const frase = (d: NonNullable<Config['dicas']>[number]) =>
    `${umDe(d.de) === 'uma' ? 'Uma' : 'Um'} ${EXPLORADOR_TROCAS_NOMES[d.de].um} pesa o mesmo que ${listaEmNumeros(d.para)}.`
  const n = config.esquerda.length
  const alvo = config.esquerda[0] ?? 'estrela'
  const pergunta = `Quantos ${EXPLORADOR_TROCAS_NOMES[config.cesta ?? 'cubo'].varios} pesam ${n} ${nomeDe(alvo, n)}?`
  const dicas = [a, b].filter((d): d is NonNullable<typeof a> => Boolean(d))
  const texto = `${dicas.map(frase).join(' ')} ${pergunta}`
  const mini = (w: number, h: number, escala: number) => [
    ...dicas.map((d) => (
      <Mini
        key={d.de}
        w={w}
        h={h}
        esq={[[d.de, Math.round(LARGO_FIG[d.de] * escala)]]}
        dir={d.para.map((p) => [p, Math.round(LARGO_FIG[p] * escala * 0.8)] as const)}
        lock={false}
      />
    )),
    <Mini
      key="pergunta"
      w={w}
      h={h}
      esq={config.esquerda.map((p) => [p, Math.round(LARGO_FIG[p] * escala * 0.85)] as const)}
      dir={[]}
      lock={false}
      q
    />,
  ]
  const largos = mini(330, 176, 1)
  const empe = mini(108, 128, 0.5)
  return (
    <I3Figura
      label={texto}
      largo={
        <>
          <I3FiguraTexto linhas={[dicas.map(frase).join(' '), pergunta]} retrato={false} />
          {largos.map((m, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: as três balancinhas, na ordem
            <g key={i} transform={`translate(${18 + i * 369} 80)`}>
              {m}
            </g>
          ))}
        </>
      }
      retrato={
        <>
          <I3FiguraTexto linhas={quebrar(texto, 36)} retrato />
          {empe.map((m, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: as três balancinhas, na ordem
            <g key={i} transform={`translate(${3 + i * 114} 100)`}>
              {m}
            </g>
          ))}
        </>
      }
    />
  )
}
const LARGO_FIG: Record<Peca, number> = {
  abacaxi: 50,
  maca: 46,
  morango: 34,
  estrela: 58,
  bola: 50,
  cubo: 42,
  saco: 50,
}
