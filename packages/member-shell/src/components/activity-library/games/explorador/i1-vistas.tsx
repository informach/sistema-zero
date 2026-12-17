'use client'

import {
  VISTAS_COLUNA,
  vistasErro,
  vistasFrente,
  vistasJeito,
} from '@sistemazero/core/activity-games/explorador/i1'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { FAISCA_PACE } from '../faisca-game-kit'
import { AcaoI, CartasI, QuadroI, RotuloI } from './i1-pecas'
import { BALOO, COR, em, NUNITO, useRetrato } from './m1-pecas'
import { PlacaConferir } from './placa-conferir'
import type { ExploradorGameProps } from './tipos'

/**
 * I03 · Olhe de frente, olhe de cima (protótipo `I03-Vistas`, largo e celular). R1: a construção
 * em perspectiva, a vista de frente pedida e a planta 3 × 2 (cada toque põe um cubo; o seguinte
 * ao máximo zera); “Conferir” guarda o jeito na fileira de achados (dois jeitos diferentes com a
 * mesma vista). R2: três torres em fila vistas de um canto, a placa da Debinha, “Separar as
 * torres” e as cartas. Brinquedo do cartão: a construção da planta e “Olhar de frente”.
 */
export function VistasView(props: ExploradorGameProps<'vistas'>) {
  return props.config.stage === 'desenho' ? <Torres {...props} /> : <Planta {...props} />
}

type Cores = readonly [string, string, string]
const CORES: Record<'azul' | 'verde' | 'laranja' | 'amarelo', Cores> = {
  azul: ['#4f82f7', '#a9c0f0', '#1343b8'],
  verde: ['#18b26a', '#8fe0b6', '#0a6e3c'],
  laranja: ['#ff8a3d', '#ffc59a', '#c2410c'],
  amarelo: ['#ffc02e', '#ffe08a', '#b98100'],
}
type Face = { d: string; cor: string; borda: string; w: number }

const pt = (x: number, y: number) => `${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`
const poli = (p: readonly (readonly [number, number])[]) =>
  `${p.map(([x, y], i) => `${i ? 'L' : 'M'}${pt(x, y)}`).join(' ')} Z`

/** Um cubo em perspectiva de canto (frente, topo e lado), com a base em (x, y). */
function cubo(x: number, y: number, s: number, cores: Cores, w = 2): Face[] {
  const d = s / 2
  return [
    {
      d: poli([
        [x + s, y],
        [x + s + d, y - d],
        [x + s + d, y - s - d],
        [x + s, y - s],
      ]),
      cor: cores[2],
      borda: COR.tinta,
      w,
    },
    {
      d: poli([
        [x, y - s],
        [x + d, y - s - d],
        [x + s + d, y - s - d],
        [x + s, y - s],
      ]),
      cor: cores[1],
      borda: COR.tinta,
      w,
    },
    {
      d: poli([
        [x, y],
        [x + s, y],
        [x + s, y - s],
        [x, y - s],
      ]),
      cor: cores[0],
      borda: COR.tinta,
      w,
    },
  ]
}

/** A construção da planta (trás primeiro; frente 0–2, trás 3–5). `luz`: a coluna olhada. */
function construcao(h: readonly number[], ox: number, oy: number, s: number, luz: number | null) {
  const d = s / 2
  const out: Face[] = []
  for (const fila of [1, 0])
    for (let c = 0; c < 3; c++) {
      const x = ox + c * s + fila * d
      const y = oy - fila * d
      out.push({
        d: poli([
          [x, y],
          [x + s, y],
          [x + s + d, y - d],
          [x + d, y - d],
        ]),
        cor: '#eef2f7',
        borda: '#c9d3e3',
        w: 2,
      })
    }
  for (const fila of [1, 0])
    for (let c = 0; c < 3; c++) {
      const n = h[c + fila * 3] ?? 0
      const x = ox + c * s + fila * d
      const y0 = oy - fila * d
      const cores = luz === c ? CORES.amarelo : fila ? CORES.verde : CORES.azul
      for (let k = 0; k < n; k++) out.push(...cubo(x, y0 - k * s, s, cores))
    }
  return out
}

function Faces({
  faces,
  largura,
  altura,
}: Readonly<{ faces: Face[]; largura: number; altura: number }>) {
  return (
    <svg
      aria-hidden="true"
      width={largura}
      height={altura}
      viewBox={`0 0 ${largura} ${altura}`}
      style={{ ...em(0, 0), pointerEvents: 'none' }}
    >
      {faces.map((f, i) => (
        <path
          // biome-ignore lint/suspicious/noArrayIndexKey: as faces na ordem de pintar
          key={i}
          d={f.d}
          fill={f.cor}
          stroke={f.borda}
          strokeWidth={f.w}
          strokeLinejoin="round"
        />
      ))}
    </svg>
  )
}

// ── R1 e brinquedo: a planta ─────────────────────────────────────────────────────────────

const PLANTA = {
  largo: {
    W: 1152,
    H: 532,
    q: { x: 28, y: 8, w: 1090, fs: 30 },
    persp: { x: 28, y: 68, w: 380, h: 380 },
    o: { x: 78, y: 408, s: 80 },
    frente: { x: 46, y: 414, w: 280, fs: 18 },
    sil: { x: 876, y: 68, w: 250, h: 300, s: 60, ty: 82, fs: 19 },
    cima: { x: 536, y: 74, fs: 19 },
    pl: { x: 536, y: 108, cs: 100, g: 12, lx: 428, lw: 96, fs: 52, lfs: 19 },
    conf: { x: 876, y: 404, w: 250, h: 76 },
    ach: { x: 428, y: 404, w: 150, h: 112, gap: 18, ms: 36, ty: 374 },
    olhar: { x: 428, y: 408, w: 330 },
  },
  celular: {
    W: 366,
    H: 556,
    q: { x: 8, y: 4, w: 350, fs: 18 },
    persp: { x: 6, y: 54, w: 206, h: 186 },
    o: { x: 34, y: 214, s: 40 },
    frente: { x: 6, y: 218, w: 160, fs: 14 },
    sil: { x: 220, y: 54, w: 140, h: 186, s: 34, ty: 62, fs: 14 },
    cima: { x: 10, y: 248, fs: 15 },
    pl: { x: 74, y: 272, cs: 88, g: 6, lx: 4, lw: 62, fs: 44, lfs: 15 },
    conf: { x: 6, y: 466, w: 130, h: 86 },
    ach: { x: 148, y: 466, w: 100, h: 86, gap: 10, ms: 26, ty: 0 },
    olhar: { x: 8, y: 472, w: 350 },
  },
} as const

function Planta({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'vistas'>) {
  const [medida, retrato] = useRetrato()
  const L = retrato ? PLANTA.celular : PLANTA.largo
  const toy = config.stage === 'brinquedo'
  const parado = disabled || mode === 'still'
  const max = config.max ?? 3
  const target = config.target ?? [0, 0, 0]
  const h = toy ? (config.plan ?? [0, 0, 0, 0, 0, 0]) : (play.heights ?? [0, 0, 0, 0, 0, 0])
  const achados = play.achados ?? []
  const [pisca, setPisca] = useState<number | null>(null)
  const [repetido, setRepetido] = useState<number | null>(null)
  const [olhar, setOlhar] = useState(play.olhou ? 3 : 0)
  const [olhando, setOlhando] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  const marcada = [0, 1, 2].find((c) => marks.has(`coluna-${c}`)) ?? null
  const ruim = pisca ?? marcada
  const front = vistasFrente(h)

  function tocarCasa(i: number) {
    if (parado) return
    if (toy) return onSay('Essa construção já está pronta. Toque em Olhar de frente.')
    const next = h.map((v, k) => (k === i ? (v + 1) % (max + 1) : v))
    setPisca(null)
    setRepetido(null)
    onPlay({ ...play, heights: next })
  }
  function conferir() {
    if (parado) return
    if (h.every((v) => v === 0)) return onSay('Toque nas casas da planta para pôr cubos.')
    const erro = vistasErro(target, h)
    if (erro) {
      setPisca(erro.coluna)
      return onSay(erro.texto)
    }
    const key = vistasJeito(h)
    const ja = achados.indexOf(key)
    if (ja >= 0) {
      setRepetido(ja)
      return onSay('Esse jeito você já fez.')
    }
    const next = { ...play, achados: [...achados, key] }
    setPisca(null)
    if (next.achados.length >= 2) return (onDecide ?? onPlay)(next)
    onPlay(next)
    onSay('Achou um jeito! Agora monte de outro jeito, com a mesma vista de frente.')
  }
  function olharDeFrente() {
    if (parado || olhando) return
    setOlhando(true)
    const passo = (k: number) => {
      setOlhar(k + 1)
      onSay(`Coluna ${VISTAS_COLUNA[k]}: a mais alta tem ${front[k]}.`)
      timer.current = setTimeout(() => {
        if (k < 2) return passo(k + 1)
        timer.current = null
        setOlhando(false)
        onPlay({ ...play, olhou: true })
        onSay(
          `De frente: ${front.slice(0, 2).join(', ')} e ${front[2]}! Volte ao cartão e escolha.`,
        )
      }, FAISCA_PACE.count)
    }
    passo(0)
  }

  const luz = toy && olhando && olhar > 0 ? olhar - 1 : null
  const S = L.sil
  const qs = S.s
  const bx = S.x + (S.w - 3 * qs) / 2
  const by = S.y + S.h - 14
  const silQ: ReactNode[] = []
  if (!toy) {
    target.forEach((n, i) => {
      const errada = i === ruim
      for (let k = 0; k < Math.max(n, errada ? (front[i] ?? 0) : 0); k++) {
        const dentro = k < n
        silQ.push(
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: a coluna e o andar da silhueta
            key={`${i}-${k}`}
            aria-hidden="true"
            className={cn(errada && 'fg-wrong')}
            style={{
              ...em(bx + i * qs, by - (k + 1) * qs, qs, qs),
              boxSizing: 'border-box',
              borderRadius: 4,
              background: errada ? (k < (front[i] ?? 0) ? '#f8b4ae' : '#fff') : COR.azul,
              border: errada
                ? `3px ${dentro ? 'dashed' : 'solid'} ${COR.vermelho}`
                : `2px solid ${COR.tinta}`,
            }}
          />,
        )
      }
    })
  } else {
    for (let i = 0; i < Math.min(olhar, 3); i++)
      for (let k = 0; k < (front[i] ?? 0); k++)
        silQ.push(
          <span
            key={`${i}-${k}`}
            aria-hidden="true"
            style={{
              ...em(bx + i * qs, by - (k + 1) * qs, qs, qs),
              boxSizing: 'border-box',
              borderRadius: 4,
              background: i === olhar - 1 && olhando ? COR.amarelo : COR.azul,
              border: `2px solid ${COR.tinta}`,
            }}
          />,
        )
  }
  const P = L.pl
  const casas = [0, 1, 2, 3, 4, 5].map((i) => {
    const frente = i < 3
    const col = i % 3
    const n = h[i] ?? 0
    const olhada = luz === col
    return (
      <button
        key={i}
        type="button"
        aria-label={`Casa ${frente ? 'da frente' : 'de trás'} ${VISTAS_COLUNA[col]}: ${n} cubos${toy ? '' : '. Toque para pôr mais um.'}`}
        disabled={parado}
        onClick={() => tocarCasa(i)}
        className="active:translate-y-1"
        style={{
          ...BALOO,
          ...em(P.x + col * (P.cs + P.g), P.y + (frente ? P.cs + P.g : 0), P.cs, P.cs),
          borderRadius: retrato ? 16 : 20,
          fontSize: P.fs,
          color: n ? COR.noite : COR.bordaFundo,
          background: olhada ? COR.amareloClaro : n ? (frente ? '#e8efff' : '#e3f6ec') : '#fff',
          boxShadow: olhada
            ? `0 0 0 4px ${COR.amarelo}, 0 6px 0 4px ${COR.amareloEscuro}`
            : frente
              ? `0 0 0 3px ${COR.azulLinha}, 0 6px 0 3px #7ea0ee`
              : '0 0 0 3px #9cd1b5, 0 6px 0 3px #6fbf98',
        }}
      >
        {n}
      </button>
    )
  })
  const A = L.ach
  const achadosV = [0, 1].map((j) => {
    const key = achados[j]
    const x = A.x + j * (A.w + A.gap)
    const tremendo = repetido === j || marks.has(`achado-${j}`)
    const alturas = key ? key.split(',') : []
    return (
      <div
        key={j}
        data-fg-achado={key ? j : undefined}
        className={cn(tremendo && 'fg-wrong')}
        style={{
          ...em(x, A.y, A.w, A.h),
          boxSizing: 'border-box',
          borderRadius: 14,
          background: key ? '#d9f2e4' : 'transparent',
          border: key ? `3px solid ${COR.verde}` : `3px dashed ${COR.azulClaro}`,
        }}
      >
        {key ? (
          <span className="sr-only">{`Jeito ${j + 1}: frente ${alturas.slice(0, 3).join(', ')}; trás ${alturas.slice(3).join(', ')}`}</span>
        ) : (
          <span className="sr-only">Vaga</span>
        )}
        {alturas.map((v, i) => {
          const fila = i >= 3 ? 0 : 1
          const col = i % 3
          return (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: as seis casas fixas da planta
              key={i}
              aria-hidden="true"
              style={{
                ...BALOO,
                ...em(
                  (A.w - 6 - 3 * A.ms - 8) / 2 + col * (A.ms + 4),
                  (A.h - 6 - 2 * A.ms - 4) / 2 + fila * (A.ms + 4),
                  A.ms,
                  A.ms,
                ),
                borderRadius: 6,
                background: '#fff',
                boxShadow: 'inset 0 0 0 2px #9cd1b5',
                display: 'grid',
                placeItems: 'center',
                fontSize: Math.round(A.ms * 0.7),
                color: COR.verdeEscuro,
              }}
            >
              {v}
            </span>
          )
        })}
      </div>
    )
  })
  return (
    <div ref={medida}>
      <QuadroI largura={L.W} altura={L.H} corte={retrato ? 50 : 0}>
        <span
          aria-hidden="true"
          style={{
            ...BALOO,
            ...em(L.q.x, L.q.y, L.q.w),
            fontSize: L.q.fs,
            lineHeight: 1.12,
            color: COR.noite,
          }}
        >
          {toy
            ? 'A construção da planta. Como ela fica de frente?'
            : 'Monte uma construção que, de frente, fique assim:'}
        </span>
        <span
          aria-hidden="true"
          style={{
            ...em(L.persp.x, L.persp.y, L.persp.w, L.persp.h),
            borderRadius: retrato ? 16 : 24,
            background: '#fff',
            boxShadow: `0 0 0 2px ${COR.azulClaro}`,
          }}
        />
        <Faces faces={construcao(h, L.o.x, L.o.y, L.o.s, luz)} largura={L.W} altura={L.H} />
        <RotuloI
          tamanho={L.frente.fs}
          cor={COR.cinzaTexto}
          style={{ ...em(L.frente.x, L.frente.y, L.frente.w), textAlign: 'center' }}
        >
          frente
        </RotuloI>
        <span
          aria-hidden="true"
          style={{
            ...em(S.x, S.y, S.w, S.h),
            borderRadius: retrato ? 16 : 24,
            background: '#fff',
            boxShadow: `0 0 0 3px ${ruim !== null && !toy ? COR.vermelho : COR.azulClaro}`,
          }}
        />
        <span
          role="img"
          aria-label={
            toy
              ? `De frente: ${front.slice(0, olhar).join(', ')}`
              : `De frente tem que ficar: colunas ${target.join(', ')}`
          }
          style={{
            ...NUNITO,
            ...em(S.x + 6, S.ty, S.w - 12),
            textAlign: 'center',
            fontSize: S.fs,
            lineHeight: 1.15,
            color: COR.noite,
          }}
        >
          {toy
            ? 'De frente:'
            : retrato
              ? 'De frente tem que ficar:'
              : 'De frente tem que ficar assim:'}
        </span>
        {silQ}
        <RotuloI tamanho={L.cima.fs} style={em(L.cima.x, L.cima.y)}>
          Vista de cima
        </RotuloI>
        {(['trás', 'frente'] as const).map((t, r) => (
          <RotuloI
            key={t}
            tamanho={P.lfs}
            cor={COR.cinzaTexto}
            style={{
              ...em(P.lx, P.y + r * (P.cs + P.g) + P.cs / 2 - P.lfs * 0.65, P.lw),
              textAlign: 'right',
            }}
          >
            {t}
          </RotuloI>
        ))}
        {casas}
        {toy ? (
          olhar < 3 || olhando ? (
            olhando ? null : (
              <AcaoI
                primario
                onClick={olharDeFrente}
                disabled={parado}
                largura={L.olhar.w}
                altura={retrato ? 72 : 68}
                fonte={retrato ? 20 : 22}
                style={em(L.olhar.x, L.olhar.y)}
              >
                Olhar de frente
              </AcaoI>
            )
          ) : null
        ) : (
          <>
            {retrato ? null : <RotuloI style={em(A.x, A.ty, 400)}>Jeitos achados:</RotuloI>}
            <div role="list" aria-label="Jeitos achados">
              {achadosV}
            </div>
            <AcaoI
              primario
              onClick={conferir}
              disabled={parado}
              largura={L.conf.w}
              altura={L.conf.h}
              fonte={retrato ? 22 : 26}
              style={em(L.conf.x, L.conf.y)}
            >
              Conferir
            </AcaoI>
          </>
        )}
      </QuadroI>
    </div>
  )
}

// ── R2: as torres da Debinha ─────────────────────────────────────────────────────────────

const TORRES = {
  largo: {
    W: 1152,
    H: 552,
    q: { x: 28, y: 8, w: 1090, fs: 28 },
    placa: { x: 28, y: 60, w: 1096 },
    s: 24,
    ox: 356,
    oy: 540,
    ss: 44,
    sx: [96, 256, 416],
    soy: 508,
    sep: { x: 656, y: 218, w: 380 },
    cartas: { x: 636, y: 328, w: 120, h: 96, fs: 50, gap: 16 },
    nfs: 20,
    tfs: 32,
  },
  celular: {
    W: 366,
    H: 552,
    q: { x: 8, y: 6, w: 350, fs: 19 },
    placa: { x: 8, y: 402, w: 350 },
    s: 24,
    ox: 138,
    oy: 390,
    ss: 40,
    sx: [32, 148, 264],
    soy: 366,
    sep: { x: 8, y: 412, w: 350 },
    cartas: { x: 8, y: 482, w: 80, h: 64, fs: 34, gap: 10 },
    nfs: 18,
    tfs: 26,
  },
} as const

function Torres({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
}: ExploradorGameProps<'vistas'>) {
  const [medida, retrato] = useRetrato()
  const L = retrato ? TORRES.celular : TORRES.largo
  const parado = disabled || mode === 'still'
  const alt = config.towers ?? [5, 6, 7]
  const placa = config.placa ?? { quem: 'debinha' as const, texto: '' }
  const aberta = play.veredito == null
  const separadas = Boolean(play.separou)
  const cores = [CORES.azul, CORES.verde, CORES.laranja]

  function responder(veredito: 'certo' | 'errado') {
    if (parado) return
    onPlay({ ...play, veredito })
    if (veredito === 'errado') onSay('Vamos conferir. Toque em Separar as torres.')
  }
  function separar() {
    if (parado) return
    onPlay({ ...play, separou: true })
    onSay('Cada cubo ganhou um número. Os amarelos estavam escondidos. Quantos são ao todo?')
  }
  const faces: Face[] = []
  const numeros: ReactNode[] = []
  if (!separadas) {
    // De um canto, uma atrás da outra: a de trás aparece 3 cubos e meio acima.
    for (let t = alt.length - 1; t >= 0; t--)
      for (let k = 0; k < (alt[t] ?? 0); k++)
        faces.push(
          ...cubo(
            L.ox + t * L.s * 0.5,
            L.oy - (t * 3.5 + k) * L.s,
            L.s,
            cores[t % 3] ?? CORES.azul,
            1.5,
          ),
        )
  } else {
    for (let t = 0; t < alt.length; t++) {
      for (let k = 0; k < (alt[t] ?? 0); k++) {
        const x = L.sx[t] ?? 0
        const y = L.soy - k * L.ss
        const escondido = k < t
        faces.push(...cubo(x, y, L.ss, escondido ? CORES.amarelo : (cores[t % 3] ?? CORES.azul)))
        numeros.push(
          <span
            key={`${t}-${k}`}
            aria-hidden="true"
            style={{
              ...BALOO,
              ...em(x, y - L.ss / 2 - (retrato ? 9 : 10), L.ss),
              textAlign: 'center',
              fontSize: L.nfs,
              color: COR.tinta,
            }}
          >
            {k + 1}
          </span>,
        )
      }
      numeros.push(
        <span
          key={`t${t}`}
          aria-hidden="true"
          style={{
            ...BALOO,
            ...em((L.sx[t] ?? 0) - 10, L.soy + 8, L.ss + 30),
            textAlign: 'center',
            fontSize: L.tfs,
            color: COR.noite,
          }}
        >
          {alt[t]}
        </span>,
      )
    }
  }
  const aceso = marks.has('torres')
  return (
    <div ref={medida}>
      <QuadroI largura={L.W} altura={L.H} corte={retrato ? 36 : 0}>
        <span
          aria-hidden="true"
          style={{
            ...BALOO,
            ...em(L.q.x, L.q.y, L.q.w),
            fontSize: L.q.fs,
            lineHeight: 1.12,
            color: COR.noite,
          }}
        >
          {retrato
            ? 'Três torres em fila, vistas de um canto.'
            : 'Três torres em fila, vistas de um canto. Quantos cubos há?'}
        </span>
        <div
          role="img"
          aria-label={
            separadas
              ? `Torres separadas: ${alt.join(', ')} cubos`
              : `${alt.length} torres em fila, vistas de um canto`
          }
          className={cn(aceso && 'fg-wrong')}
          style={{
            ...em(0, 0, L.W, L.H),
            filter: aceso ? 'drop-shadow(0 0 8px #f36a2b)' : undefined,
          }}
        >
          <Faces faces={faces} largura={L.W} altura={L.H} />
          {numeros}
        </div>
        {aberta ? (
          <div style={{ ...em(L.placa.x, L.placa.y, L.placa.w), zIndex: 35 }}>
            <PlacaConferir
              className="[&_button]:whitespace-nowrap [&_button]:!min-h-[68px]"
              placa={placa}
              disabled={parado}
              onResponder={responder}
            />
          </div>
        ) : separadas ? (
          <CartasI
            options={config.options ?? []}
            value={play.answer ?? null}
            disabled={parado}
            marks={marks}
            onPick={(answer) => onPlay({ ...play, answer })}
            label="Quantos cubos há?"
            largura={L.cartas.w}
            altura={L.cartas.h}
            fonte={L.cartas.fs}
            gap={L.cartas.gap}
            style={em(L.cartas.x, L.cartas.y)}
          />
        ) : (
          <AcaoI
            primario
            onClick={separar}
            disabled={parado}
            largura={L.sep.w}
            altura={retrato ? 60 : 68}
            fonte={retrato ? 20 : 22}
            style={em(L.sep.x, L.sep.y)}
          >
            Separar as torres
          </AcaoI>
        )}
      </QuadroI>
    </div>
  )
}

// ── Cartão (rodada 3) ────────────────────────────────────────────────────────────────────

/** A figura do cartão: a planta 3 × 2 com o número de cubos em cada casa e o olho na frente. */
export function VistasCartao({ plan }: Readonly<{ plan: readonly number[] }>) {
  const [medida, retrato] = useRetrato()
  const tras = plan.slice(3, 6)
  const frente = plan.slice(0, 3)
  const q1 = 'Na vista de cima, cada número diz quantos cubos há ali.'
  const q2 = 'Qual é a vista de frente?'
  const aria = `${q1} ${q2} Planta com duas fileiras. Fileira de trás: ${tras.join(', ')}. Fileira da frente: ${frente.join(', ')}.`
  const planta = (x0: number, y0: number, cs: number, g: number, fs: number, lfs: number) =>
    (
      [
        ['trás', tras],
        ['frente', frente],
      ] as const
    ).map(([nome, vals], row) => {
      const y = y0 + row * (cs + g)
      return (
        <g key={nome}>
          <text
            x={x0 - 10}
            y={y + cs / 2 + lfs / 3}
            textAnchor="end"
            fontFamily="Nunito, sans-serif"
            fontWeight="900"
            fontSize={lfs}
            fill={COR.cinzaTexto}
          >
            {nome}
          </text>
          {vals.map((n, c) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: as três casas fixas da fileira
            <g key={c}>
              <rect
                x={x0 + c * (cs + g)}
                y={y}
                width={cs}
                height={cs}
                rx={Math.floor(cs / 6)}
                fill="#fff"
                stroke={COR.azul}
                strokeWidth="3"
              />
              <text
                x={x0 + c * (cs + g) + cs / 2}
                y={y + cs / 2 + fs / 3}
                textAnchor="middle"
                fontFamily="'Baloo 2', sans-serif"
                fontWeight="800"
                fontSize={fs}
                fill={COR.noite}
              >
                {n}
              </text>
            </g>
          ))}
        </g>
      )
    })
  const olho = (cx: number, y: number, s: number) => (
    <g transform={`translate(${cx} ${y}) scale(${s})`}>
      <path d="M-22 0 Q0 -16 22 0 Q0 16 -22 0 Z" fill="#fff" stroke={COR.tinta} strokeWidth="3" />
      <circle cx="0" cy="0" r="7" fill={COR.azul} />
      <circle cx="0" cy="0" r="3" fill={COR.tinta} />
      <path
        d="M0 -20 L0 -34 M-7 -28 L0 -36 L7 -28"
        stroke={COR.tinta}
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  )
  const texto = {
    textAnchor: 'middle' as const,
    fontFamily: 'Nunito, sans-serif',
    fontWeight: 900,
    fill: COR.tinta,
  }
  if (retrato)
    return (
      <div ref={medida}>
        <svg role="img" aria-label={aria} viewBox="0 0 342 236" className="h-auto w-full">
          <rect width="342" height="236" rx="18" fill={COR.fundo} />
          <text x="171" y="24" {...texto} fontSize="16">
            Na vista de cima, cada número diz
          </text>
          <text x="171" y="45" {...texto} fontSize="16">
            quantos cubos há ali.
          </text>
          <text x="171" y="68" {...texto} fontSize="16">
            {q2}
          </text>
          {planta(110, 80, 50, 6, 30, 15)}
          {olho(193, 214, 0.62)}
          <text
            x="222"
            y="219"
            fontFamily="Nunito, sans-serif"
            fontWeight="900"
            fontSize="14"
            fill={COR.cinzaTexto}
          >
            olhe daqui
          </text>
        </svg>
      </div>
    )
  return (
    <div ref={medida}>
      <svg role="img" aria-label={aria} viewBox="0 0 1104 262" className="h-auto w-full">
        <rect width="1104" height="262" rx="22" fill={COR.fundo} />
        <text x="552" y="40" {...texto} fontSize="26">{`${q1} ${q2}`}</text>
        {planta(440, 62, 74, 8, 44, 22)}
        {olho(601, 238, 0.7)}
        <text
          x="636"
          y="245"
          fontFamily="Nunito, sans-serif"
          fontWeight="900"
          fontSize="20"
          fill={COR.cinzaTexto}
        >
          olhe daqui
        </text>
      </svg>
    </div>
  )
}
