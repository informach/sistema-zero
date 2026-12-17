'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import {
  exploradorDobrarAbertos,
  exploradorDobrarFolha,
} from '@sistemazero/core/activity-games/explorador/i3'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { cn } from '../../../../lib/cn'
import {
  em,
  I3_COR,
  I3_RETRATO,
  I3Botao,
  I3Cartas,
  I3Cena,
  I3Figura,
  I3FiguraTexto,
  I3Texto,
  useRetrato,
} from './i3-pecas'
import { M3Quadro, m3Extenso, m3Maiuscula } from './m3-pecas'
import { PlacaConferir } from './placa-conferir'
import type { ExploradorGameProps } from './tipos'

/**
 * I11 · Dobrar, cortar e abrir (protótipo `I11-Dobrar`). Objeto: o papel dobrado em 4 (o canto
 * das dobras no alto, à esquerda) com 3 × 3 lugares de furo e o modelo aberto ao lado; tocar fura
 * (de novo tapa); “Abrir” abre as duas dobras e compara (as diferenças piscam no papel aberto).
 * Desenho: o retângulo 8 × 5 com o pedaço 3 × 2 recortado e a placa da Debinha (“sobraram 40”);
 * “Contar o retângulo inteiro”, “Tirar o pedaço” e as cartas. Brinquedo do cartão: a folha dobrada
 * com o triângulo e “Abrir uma dobra” (duas vezes).
 */

type Config = FaiscaGameConfigOf<'dobrar'>
type Marca = NonNullable<Config['corte']>

const PAPEL = '#fffbea'
const FURO = '#4b3a8a'

const circ = (x: number, y: number, r: number) =>
  `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0Z`
/** O triângulo do corte (centro em casas da folha 8 × 5, `u` px por casa). */
function tri(
  cx: number,
  cy: number,
  direita: boolean,
  u: number,
  ox: number,
  oy: number,
  sz = 1.4,
) {
  const h = sz / 2
  const pts = direita
    ? [
        [cx - h, cy - h],
        [cx + h, cy],
        [cx - h, cy + h],
      ]
    : [
        [cx + h, cy - h],
        [cx - h, cy],
        [cx + h, cy + h],
      ]
  return `M${pts.map(([x = 0, y = 0]) => `${(ox + x * u).toFixed(1)} ${(oy + y * u).toFixed(1)}`).join(' L')}Z`
}
const marcaPath = (m: Marca, u: number, ox: number, oy: number) =>
  m.shape === 'bola'
    ? circ(ox + (m.x + 0.5) * u, oy + (m.y + 0.5) * u, u * 0.35)
    : tri(m.x + 0.5, m.y + 0.5, m.shape === 'triangulo_direita', u, ox, oy)

/** O papel do objeto, por formato (o `L()` do protótipo; em pé, 330 de largura). */
type GeoR1 = Readonly<{
  W: number
  H: number
  x: number
  y: number
  st: number
  Q: number
  s: number
  rr: number
  cx: number
  cy: number
  k: number
  mx: number
  my: number
  M: number
}>
const R1_LARGO: GeoR1 = {
  W: 1152,
  H: 520,
  x: 72,
  y: 114,
  st: 100,
  Q: 270,
  s: 76,
  rr: 22,
  cx: 891,
  cy: 292,
  k: 0.8,
  mx: 416,
  my: 94,
  M: 190,
}
const R1_RETRATO: GeoR1 = {
  W: I3_RETRATO,
  H: 430,
  x: 34,
  y: 44,
  st: 64,
  Q: 150,
  s: 60,
  rr: 15,
  cx: 165,
  cy: 324,
  k: 0.667,
  mx: 214,
  my: 26,
  M: 104,
}

export function DobrarGame(props: ExploradorGameProps<'dobrar'>) {
  const [medida, emPe] = useRetrato()
  const { config } = props
  return (
    <div ref={medida} className="w-full">
      <I3Cena retrato={emPe}>
        {config.stage === 'objeto' ? (
          <Furar {...props} emPe={emPe} />
        ) : config.stage === 'desenho' ? (
          <Recorte {...props} emPe={emPe} />
        ) : (
          <AbrirDobras {...props} emPe={emPe} />
        )}
      </I3Cena>
    </div>
  )
}

type Props = ExploradorGameProps<'dobrar'> & Readonly<{ emPe: boolean }>

// ── Objeto: furar o papel dobrado em 4 e abrir ──
function Furar({
  config,
  play,
  disabled: travado,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
  emPe,
}: Props) {
  const g = emPe ? R1_RETRATO : R1_LARGO
  const disabled = travado || mode === 'still'
  const [etapa, setEtapa] = useState(0)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  const furado = (i: number, j: number) => play.furos.some(([a, b]) => a === i && b === j)
  const furar = (i: number, j: number) => {
    const tem = furado(i, j)
    const furos = tem
      ? play.furos.filter(([a, b]) => a !== i || b !== j)
      : [...play.furos, [i, j] as const]
    const aberto = etapa > 0
    setEtapa(0)
    onPlay({ ...play, furos })
    if (aberto)
      onSay(`O papel dobrou de novo. ${tem ? 'Tapou o furo.' : 'Furou as quatro camadas.'}`)
  }
  const abrir = () => {
    if (etapa > 0) {
      setEtapa(0)
      onSay('Dobrou de novo. Fure e abra outra vez.')
      return
    }
    if (!play.furos.length) {
      onSay('Fure o papel primeiro: toque num lugar.')
      return
    }
    setEtapa(1)
    onSay('Abrindo a primeira dobra…')
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      setEtapa(2)
      ;(onDecide ?? onPlay)({ ...play, abriu: play.abriu + 1 })
    }, 800)
  }

  const { x, y, st, Q, rr } = g
  let lugares = ''
  let furos = ''
  const botoes: ReactNode[] = []
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 3; i++) {
      const px = x + i * st
      const py = y + j * st
      const tem = furado(i, j)
      if (tem) furos += circ(px, py, rr)
      else lugares += circ(px, py, rr)
      botoes.push(
        <button
          key={`${i},${j}`}
          type="button"
          aria-label={`${tem ? 'Furo: toque para tapar' : 'Lugar de furo'}${i === 0 && j === 0 ? ', no canto das dobras' : ''}`}
          data-lugar={`${i},${j}`}
          disabled={disabled}
          onClick={() => furar(i, j)}
          className="border-0 bg-transparent p-0"
          style={{
            ...em(px - g.s / 2, py - g.s / 2, g.s, g.s),
            borderRadius: '50%',
            boxShadow: tem ? '0 0 0 3px rgba(75,58,138,.35)' : 'none',
            cursor: disabled ? 'default' : 'pointer',
            zIndex: 8,
          }}
        />,
      )
    }
  // O modelo aberto, pequeno.
  const ks = g.M / (2 * Q)
  const mc = { x: g.mx + g.M / 2, y: g.my + g.M / 2 }
  const modelo = (config.modelo ?? [])
    .map(([a, b]) => circ(mc.x + a * st * ks, mc.y + b * st * ks, rr * ks * 1.1))
    .join(' ')
  // O papel aberto: a etapa 1 abre a dobra de pé; a 2, a deitada.
  const Qk = Q * g.k
  const r = rr * g.k
  const ab = {
    x: g.cx - (etapa >= 1 ? Qk : 0),
    y: g.cy - (etapa >= 2 ? Qk : 0),
    w: etapa >= 1 ? 2 * Qk : Qk,
    h: etapa >= 2 ? 2 * Qk : Qk,
  }
  let dobras = ''
  if (etapa >= 1) dobras += `M${g.cx} ${ab.y} V ${ab.y + ab.h} `
  if (etapa >= 2) dobras += `M${ab.x} ${g.cy} H ${ab.x + ab.w}`
  const pt = (a: number, b: number) => [g.cx + a * st * g.k, g.cy + b * st * g.k] as const
  const visiveis = exploradorDobrarAbertos(play.furos).filter(
    ([a, b]) => (a >= 0 || etapa >= 1) && (b >= 0 || etapa >= 2),
  )
  const abertos = visiveis.map(([a, b]) => circ(...pt(a, b), r)).join(' ')
  const deMarca = (prefixo: string, raio: number) =>
    etapa < 2
      ? ''
      : [...marks]
          .filter((m) => m.startsWith(prefixo))
          .map((m) => {
            const [a = 0, b = 0] = m.slice(prefixo.length).split(',').map(Number)
            return circ(...pt(a, b), raio)
          })
          .join(' ')
  const extra = deMarca('extra-', r + 6)
  const falta = deMarca('falta-', r + 2)
  const fs = emPe ? 17 : 22
  const rotulo = (lx: number, ly: number, txt: string) => (
    <text
      x={lx}
      y={ly}
      style={{
        fontFamily: 'var(--font-nunito, Nunito), sans-serif',
        fontWeight: 900,
        fontSize: fs,
        fill: I3_COR.funda,
      }}
    >
      {txt}
    </text>
  )
  return (
    <M3Quadro largura={g.W} altura={g.H}>
      <svg
        aria-hidden="true"
        width={g.W}
        height={g.H}
        viewBox={`0 0 ${g.W} ${g.H}`}
        style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', zIndex: 3 }}
      >
        <defs>
          <clipPath id="i3-dobrar-q">
            <rect x={x} y={y} width={Q} height={Q} />
          </clipPath>
          <clipPath id="i3-dobrar-a">
            <rect x={ab.x} y={ab.y} width={ab.w} height={ab.h} />
          </clipPath>
        </defs>
        {emPe ? (
          <>
            {rotulo(2, 18, 'Dobrado em 4')}
            {rotulo(g.mx, 18, 'Modelo')}
            {rotulo(2, g.cy - Qk - 10, 'Aberto')}
          </>
        ) : (
          <>
            {rotulo(32, 38, 'Papel dobrado em 4')}
            {rotulo(g.mx, 74, 'Modelo aberto')}
            {rotulo(g.cx - Qk, 56, 'Papel aberto')}
            <text
              x={x + Q / 2 + 40}
              y={y - 42}
              textAnchor="middle"
              style={{
                fontFamily: 'var(--font-nunito, Nunito), sans-serif',
                fontWeight: 800,
                fontSize: 16,
                fill: '#8b6cc4',
              }}
            >
              dobra
            </text>
            <text
              x={x - 46}
              y={y + Q / 2 + 40}
              textAnchor="middle"
              transform={`rotate(-90 ${x - 46} ${y + Q / 2 + 40})`}
              style={{
                fontFamily: 'var(--font-nunito, Nunito), sans-serif',
                fontWeight: 800,
                fontSize: 16,
                fill: '#8b6cc4',
              }}
            >
              dobra
            </text>
          </>
        )}
        {[12, 8, 4].map((d) => (
          <rect
            key={d}
            x={x + d}
            y={y + d}
            width={Q}
            height={Q}
            rx="4"
            fill="#f1e9c8"
            stroke="#d8c98f"
            strokeWidth="2"
          />
        ))}
        <rect x={x} y={y} width={Q} height={Q} fill={PAPEL} stroke="#d8c98f" strokeWidth="2" />
        <path
          d={`M${x} ${y + Q} V ${y} H ${x + Q}`}
          stroke="#8b6cc4"
          strokeWidth={emPe ? 5 : 6}
          fill="none"
          strokeLinecap="round"
        />
        <g clipPath="url(#i3-dobrar-q)">
          <path
            d={lugares || 'M0 0'}
            fill="none"
            stroke="#b9a7ee"
            strokeWidth="2.5"
            strokeDasharray="5 4"
          />
          <path d={furos || 'M0 0'} fill={FURO} />
        </g>
        <rect
          x={g.mx}
          y={g.my}
          width={g.M}
          height={g.M}
          rx="6"
          fill={PAPEL}
          stroke="#d8c98f"
          strokeWidth="2.5"
        />
        <path
          d={`M${mc.x} ${g.my} V ${g.my + g.M} M${g.mx} ${mc.y} H ${g.mx + g.M}`}
          stroke="#c0b2ee"
          strokeWidth="2"
          strokeDasharray="6 5"
        />
        <path d={modelo || 'M0 0'} fill={FURO} />
        <rect
          x={g.cx - Qk}
          y={g.cy - Qk}
          width={2 * Qk}
          height={2 * Qk}
          rx="6"
          fill="none"
          stroke="#c0b2ee"
          strokeWidth="2.5"
          strokeDasharray="8 7"
        />
        <rect
          x={ab.x}
          y={ab.y}
          width={ab.w}
          height={ab.h}
          fill={PAPEL}
          stroke="#d8c98f"
          strokeWidth="2.5"
          style={{ transition: 'all .45s ease' }}
        />
        <path
          d={dobras.trim() || 'M0 0'}
          stroke="#b9a7ee"
          strokeWidth="2.5"
          strokeDasharray="7 6"
          fill="none"
        />
        <g clipPath="url(#i3-dobrar-a)">
          <path d={abertos || 'M0 0'} fill={FURO} />
        </g>
        <g className={cn((extra || falta) && 'fg-m3-pisca')}>
          <path d={extra || 'M0 0'} fill="none" stroke="#cf3f36" strokeWidth="5" />
          <path
            d={falta || 'M0 0'}
            fill="none"
            stroke="#0f9a55"
            strokeWidth="5"
            strokeDasharray="7 5"
          />
        </g>
      </svg>
      {botoes}
      <I3Botao
        label={etapa > 0 ? 'Dobrar de novo' : 'Abrir'}
        onClick={abrir}
        disabled={disabled}
        fonte={emPe ? 19 : 26}
        style={emPe ? { ...em(196, 150, 134, 62), padding: '0 6px' } : em(416, 316, 240, 84)}
      >
        {etapa > 0 ? 'Dobrar de novo' : 'Abrir'}
      </I3Botao>
    </M3Quadro>
  )
}

// ── Desenho: conferir a Debinha no retângulo com o pedaço recortado ──
function Recorte({
  config,
  play,
  disabled: travado,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
  emPe,
}: Props) {
  const disabled = travado || mode === 'still'
  const decidir = onDecide ?? onPlay
  const [w, h] = config.retangulo ?? [8, 5]
  const [pw, ph] = config.pedaco ?? [3, 2]
  const [contando, setContando] = useState<number | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  const fileiras = play.contou ? h : (contando ?? 0)
  const responder = (veredito: 'certo' | 'errado') => {
    if (veredito === 'certo') decidir({ ...play, veredito })
    else {
      onPlay({ ...play, veredito })
      onSay('Vamos conferir. Conte o retângulo inteiro.')
    }
  }
  const contar = () => {
    const passo = (n: number) => {
      setContando(n)
      if (n < h) timer.current = setTimeout(() => passo(n + 1), 450)
      else {
        setContando(null)
        onPlay({ ...play, contou: true })
        onSay(`${m3Maiuscula(m3Extenso(n))} fileiras de ${w}: ${w * h}. Agora tire o pedaço.`)
      }
    }
    passo(1)
  }
  const tirarPeca = () => {
    onPlay({ ...play, tirou: true })
    onSay(`Saíram ${pw * ph} casas. Quantas sobraram?`)
  }
  const c = emPe ? 36 : 56
  const gx = emPe ? 4 : 46
  const gy = emPe ? 50 : 88
  const ehPeca = (i: number, j: number) => i >= w - pw && j < ph
  const casas: ReactNode[] = []
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const acesa = j < fileiras
      const p = ehPeca(i, j)
      let bg = acesa ? '#d4caf3' : '#fff'
      let borda = '2px solid #b9a7ee'
      let op = 1
      if (p) {
        bg = play.tirou
          ? 'transparent'
          : `repeating-linear-gradient(45deg, ${acesa ? '#d4caf3' : '#fff'} 0 6px, #f6c9c5 6px 9px)`
        if (play.tirou) {
          borda = '2px dashed #e2a5a0'
          op = 0.6
        }
      }
      casas.push(
        <span
          key={`${i},${j}`}
          aria-hidden="true"
          style={{
            ...em(gx + i * c, gy + j * c, c, c),
            boxSizing: 'border-box',
            background: bg,
            border: borda,
            opacity: op,
            transition: 'background .3s ease, opacity .3s ease',
          }}
        />,
      )
    }
  const pisca = marks.has('pedaco')
  const placaAberta = play.veredito === null
  const cartas = (cw: number, ch: number, fonte: number, gap: number) => (
    <I3Cartas
      options={config.options ?? []}
      value={play.answer}
      marks={marks}
      disabled={disabled}
      label="Quantas casas sobraram?"
      onPick={(answer) => decidir({ ...play, answer })}
      w={cw}
      h={ch}
      fonte={fonte}
      gap={gap}
    />
  )
  const bx = emPe ? 0 : 616
  const by = emPe ? 240 : 100
  const bw = emPe ? I3_RETRATO : 420
  let acao: ReactNode = null
  if (placaAberta && config.placa)
    acao = (
      <div style={{ ...em(bx, by - (emPe ? 0 : 6), emPe ? I3_RETRATO : 510), zIndex: 30 }}>
        <PlacaConferir placa={config.placa} disabled={disabled} onResponder={responder} />
      </div>
    )
  else if (!play.contou)
    acao =
      contando === null ? (
        <I3Botao
          label="Contar o retângulo inteiro"
          onClick={contar}
          disabled={disabled}
          fonte={emPe ? 20 : 24}
          style={{ ...em(bx, by, bw, emPe ? 64 : 76), zIndex: 30 }}
        >
          Contar o retângulo inteiro
        </I3Botao>
      ) : null
  else if (!play.tirou)
    acao = (
      <I3Botao
        label="Tirar o pedaço"
        onClick={tirarPeca}
        disabled={disabled}
        fonte={emPe ? 20 : 24}
        style={{ ...em(bx, by, bw, emPe ? 64 : 76), zIndex: 30 }}
      >
        Tirar o pedaço
      </I3Botao>
    )
  else
    acao = (
      <>
        <I3Texto
          nunito
          tamanho={emPe ? 19 : 26}
          style={{ ...em(bx, by, emPe ? I3_RETRATO : 510), textAlign: emPe ? 'center' : 'left' }}
        >
          Quantas casas sobraram?
        </I3Texto>
        <div style={{ ...em(emPe ? 1 : bx, by + (emPe ? 32 : 56)), zIndex: 30 }}>
          {emPe ? cartas(76, 76, 36, 8) : cartas(114, 100, 48, 16)}
        </div>
      </>
    )
  return (
    <M3Quadro largura={emPe ? I3_RETRATO : 1152} altura={emPe ? 400 : 400}>
      <I3Texto
        nunito={emPe}
        tamanho={emPe ? 17 : 28}
        style={emPe ? { ...em(0, 0, I3_RETRATO), lineHeight: 1.2 } : em(46, 20)}
      >
        {emPe
          ? `Retângulo de ${w} por ${h}. Cortei um pedaço de ${pw} por ${ph}.`
          : `Retângulo de ${w} por ${h} · cortei um pedaço de ${pw} por ${ph}`}
      </I3Texto>
      {casas}
      <span
        aria-hidden="true"
        className={cn(pisca && 'fg-m3-pisca')}
        style={{
          ...em(gx + (w - pw) * c, gy, pw * c, ph * c),
          boxSizing: 'border-box',
          border: `${emPe ? 3 : 4}px dashed #cf3f36`,
          borderRadius: 4,
          pointerEvents: 'none',
        }}
      />
      {Array.from({ length: fileiras }, (_, j) => (
        <I3Texto
          // biome-ignore lint/suspicious/noArrayIndexKey: a fileira é a posição
          key={j}
          tamanho={emPe ? 18 : 26}
          cor={I3_COR.ilha}
          style={{ ...em(gx + w * c + (emPe ? 4 : 8), gy + j * c), lineHeight: `${c}px` }}
        >
          {w * (j + 1)}
        </I3Texto>
      ))}
      {acao}
    </M3Quadro>
  )
}

// ── Brinquedo do cartão: abrir as dobras ──
function AbrirDobras({
  config,
  play,
  disabled: travado,
  mode = 'play',
  onPlay,
  onSay,
  emPe,
}: Props) {
  const disabled = travado || mode === 'still'
  const corte = config.corte ?? { shape: 'triangulo_direita', x: 6, y: 3 }
  const d = 2 - play.abertas
  const u = emPe ? 38 : 60
  const ox = emPe ? 13 : 336
  const oy = emPe ? 70 : 88
  const W = emPe ? I3_RETRATO : 1152
  const H = emPe ? 350 : 490
  const fo = {
    x: ox + (d === 2 ? 4 * u : 0),
    y: oy + (d >= 1 ? 2.5 * u : 0),
    w: d === 2 ? 4 * u : 8 * u,
    h: d >= 1 ? 2.5 * u : 5 * u,
  }
  const todas = exploradorDobrarFolha(corte)
  const vistas = todas.filter((m) => (m.x >= 4 || d <= 1) && (m.y > 2 || d === 0))
  let dob = ''
  if (d === 2) dob = `M${ox + 4 * u} ${oy + 5 * u} V ${oy + 2.5 * u} H ${ox + 8 * u}`
  if (d === 1)
    dob = `M${ox + 4 * u} ${oy + 2.5 * u} V ${oy + 5 * u} M${ox} ${oy + 2.5 * u} H ${ox + 8 * u}`
  if (d === 0) dob = `M${ox + 4 * u} ${oy} V ${oy + 5 * u} M${ox} ${oy + 2.5 * u} H ${ox + 8 * u}`
  const texto =
    d === 2
      ? 'Papel dobrado em 4, com o triângulo cortado.'
      : d === 1
        ? 'Uma dobra aberta. Falta uma!'
        : 'Tudo aberto: quatro triângulos.'
  const abrirDobra = () => {
    if (play.abertas >= 2) return
    const abertas = play.abertas + 1
    onPlay({ ...play, abertas })
    onSay(
      abertas === 1
        ? 'Abriu uma dobra: dois triângulos, um espelho do outro.'
        : 'Quatro triângulos espelhados! Volte ao cartão e escolha.',
    )
  }
  return (
    <M3Quadro largura={W} altura={H}>
      <I3Texto
        nunito={emPe}
        tamanho={emPe ? 18 : 28}
        style={{ ...em(emPe ? 0 : 46, emPe ? 12 : 22, emPe ? W : 1060), textAlign: 'center' }}
      >
        {texto}
      </I3Texto>
      <svg
        aria-hidden="true"
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', zIndex: 3 }}
      >
        <rect
          x={ox}
          y={oy}
          width={8 * u}
          height={5 * u}
          rx="6"
          fill="none"
          stroke="#c0b2ee"
          strokeWidth="2.5"
          strokeDasharray="8 7"
        />
        <rect
          x={fo.x}
          y={fo.y}
          width={fo.w}
          height={fo.h}
          fill={PAPEL}
          stroke="#d8c98f"
          strokeWidth="2.5"
        />
        <path d={dob} stroke="#8b6cc4" strokeWidth="3" strokeDasharray="8 6" fill="none" />
        <path
          d={vistas.map((m) => marcaPath(m, u, ox, oy)).join(' ')}
          fill={FURO}
          className="fg-pop"
        />
      </svg>
      {play.abertas < 2 ? (
        <I3Botao
          label="Abrir uma dobra"
          onClick={abrirDobra}
          disabled={disabled}
          fonte={emPe ? 22 : 28}
          style={emPe ? em(45, 280, 240, 64) : em(446, 404, 260, 80)}
        >
          Abrir uma dobra
        </I3Botao>
      ) : null}
    </M3Quadro>
  )
}

/** O cartão: a folha, uma dobra, e o papel dobrado em 4 com o corte. */
export function figuraDobrar(config: Config): ReactNode {
  if (!config.card || !config.corte) return null
  const corte = config.corte
  const cx = corte.x - 4 + 0.5
  const cy = corte.y - 2.5 + 0.5
  const direita = corte.shape === 'triangulo_direita'
  const nunito = { fontFamily: 'var(--font-nunito, Nunito), sans-serif', fontWeight: 800 }
  const largo = (() => {
    const u = 14
    const sx = 120
    const sy = 120
    const bu = 56
    const bx = 560
    const by = 86
    const seta = (x: number) => (
      <path
        d={`M${x} ${sy + 35} h 30 M${x + 20} ${sy + 25} l 10 10 -10 10`}
        stroke="#46536e"
        strokeWidth="3.5"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    )
    return (
      <>
        <I3FiguraTexto
          linhas={[
            'Dobro a folha ao meio duas vezes e corto um triângulo assim.',
            'Quando abro, como fica?',
          ]}
          retrato={false}
        />
        <rect
          x={sx}
          y={sy}
          width={8 * u}
          height={5 * u}
          fill={PAPEL}
          stroke="#d8c98f"
          strokeWidth="2.5"
        />
        <path
          d={`M${sx + 4 * u} ${sy - 6} V ${sy + 5 * u + 6}`}
          stroke="#8b6cc4"
          strokeWidth="2.5"
          strokeDasharray="5 4"
        />
        {seta(sx + 8 * u + 14)}
        <rect
          x={sx + 8 * u + 64}
          y={sy}
          width={4 * u}
          height={5 * u}
          fill={PAPEL}
          stroke="#d8c98f"
          strokeWidth="2.5"
        />
        <path d={`M${sx + 8 * u + 64} ${sy} V ${sy + 5 * u}`} stroke="#8b6cc4" strokeWidth="4" />
        <path
          d={`M${sx + 8 * u + 58} ${sy + 2.5 * u} H ${sx + 12 * u + 70}`}
          stroke="#8b6cc4"
          strokeWidth="2.5"
          strokeDasharray="5 4"
        />
        {seta(sx + 12 * u + 84)}
        <text
          x={sx + 4 * u}
          y={sy + 5 * u + 34}
          textAnchor="middle"
          style={{ ...nunito, fontSize: 18, fill: '#46536e' }}
        >
          a folha
        </text>
        <text
          x={sx + 8 * u + 64 + 2 * u}
          y={sy + 5 * u + 34}
          textAnchor="middle"
          style={{ ...nunito, fontSize: 18, fill: '#46536e' }}
        >
          1 dobra
        </text>
        <rect
          x={bx}
          y={by}
          width={4 * bu}
          height={2.5 * bu}
          fill={PAPEL}
          stroke="#d8c98f"
          strokeWidth="3"
        />
        <path
          d={`M${bx} ${by + 2.5 * bu} V ${by} H ${bx + 4 * bu}`}
          stroke="#8b6cc4"
          strokeWidth="7"
          fill="none"
          strokeLinecap="round"
        />
        <path d={tri(cx, cy, direita, bu, bx, by)} fill={FURO} />
        <text x={bx + 4 * bu + 24} y={by + 30} style={{ ...nunito, fontSize: 18, fill: '#8b6cc4' }}>
          dobras: em cima
        </text>
        <text x={bx + 4 * bu + 24} y={by + 54} style={{ ...nunito, fontSize: 18, fill: '#8b6cc4' }}>
          e à esquerda
        </text>
        <text
          x={bx + 2 * bu}
          y={by + 2.5 * bu + 26}
          textAnchor="middle"
          style={{ ...nunito, fontSize: 18, fill: '#46536e' }}
        >
          2 dobras e o corte
        </text>
      </>
    )
  })()
  const retrato = (() => {
    const u = 8.5
    const sx = 14
    const sy = 92
    const bu = 34
    const bx = 186
    const by = 88
    return (
      <>
        <I3FiguraTexto
          linhas={[
            'Dobro a folha ao meio duas vezes',
            'e corto um triângulo assim.',
            'Quando abro, como fica?',
          ]}
          retrato
        />
        <rect
          x={sx}
          y={sy}
          width={8 * u}
          height={5 * u}
          fill={PAPEL}
          stroke="#d8c98f"
          strokeWidth="2"
        />
        <path
          d={`M${sx + 4 * u} ${sy - 4} V ${sy + 5 * u + 4}`}
          stroke="#8b6cc4"
          strokeWidth="2"
          strokeDasharray="4 3"
        />
        <path
          d={`M${sx + 8 * u + 6} ${sy + 20} h 14 M${sx + 8 * u + 14} ${sy + 14} l 6 6 -6 6`}
          stroke="#46536e"
          strokeWidth="2.5"
          fill="none"
          strokeLinecap="round"
        />
        <rect
          x={sx + 8 * u + 28}
          y={sy}
          width={4 * u}
          height={5 * u}
          fill={PAPEL}
          stroke="#d8c98f"
          strokeWidth="2"
        />
        <path d={`M${sx + 8 * u + 28} ${sy} V ${sy + 5 * u}`} stroke="#8b6cc4" strokeWidth="3" />
        <path
          d={`M${sx + 8 * u + 24} ${sy + 2.5 * u} H ${sx + 12 * u + 32}`}
          stroke="#8b6cc4"
          strokeWidth="2"
          strokeDasharray="4 3"
        />
        <rect
          x={bx}
          y={by}
          width={4 * bu}
          height={2.5 * bu}
          fill={PAPEL}
          stroke="#d8c98f"
          strokeWidth="2.5"
        />
        <path
          d={`M${bx} ${by + 2.5 * bu} V ${by} H ${bx + 4 * bu}`}
          stroke="#8b6cc4"
          strokeWidth="5"
          fill="none"
          strokeLinecap="round"
        />
        <path d={tri(cx, cy, direita, bu, bx, by)} fill={FURO} />
        <text
          x={bx + 2 * bu}
          y={by + 2.5 * bu + 30}
          textAnchor="middle"
          style={{ ...nunito, fontSize: 13, fill: '#46536e' }}
        >
          papel dobrado em 4
        </text>
      </>
    )
  })()
  return (
    <I3Figura
      label="Dobro a folha ao meio duas vezes e corto um triângulo apontando para a direita no meio do papel dobrado. Quando abro, como fica?"
      largo={largo}
      retrato={retrato}
    />
  )
}
