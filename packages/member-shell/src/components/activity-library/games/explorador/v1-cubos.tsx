'use client'

import {
  menoscubosFrente,
  menoscubosLado,
  menoscubosSoma,
} from '@sistemazero/core/activity-games/explorador/v1'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { QuadroI } from './i1-pecas'
import { BALOO, COR, em, useRetrato } from './m1-pecas'
import { PlacaConferir } from './placa-conferir'
import { porqueAberto } from './porque'
import type { ExploradorGameProps } from './tipos'
import { PorqueNoPalco, RotuloV, TextoV } from './v1-pecas'

/**
 * V03 · Menos cubos, mesma vista (protótipo `V03-MenosCubos`, largo e celular). R1: a planta 2 × 2
 * (cada toque põe um cubo até 2; o seguinte zera), a construção em perspectiva e as vistas-alvo
 * de frente e de lado; o Dedé diz que precisa de 8 (“Vale sempre” / “Não vale”); Conferir; com 4
 * em cantos opostos, o porquê. R2: a planta 3 × 2 (até 3) e a vista de frente 1, 3, 2 com o menor
 * número de cubos; os escondidos piscam; com 6, o porquê. As vistas mostram o alvo tracejado e,
 * por cima, o que a construção mostra (vermelho quando passa). Brinquedo do cartão: as duas
 * camadas da caixa 2 × 2; tocar numa peça e numa camada encaixa.
 */
export function CubosView(props: ExploradorGameProps<'menoscubos'>) {
  if (props.config.stage === 'brinquedo') return <Camadas {...props} />
  return <Planta {...props} />
}

const W_LARGO = 1152
const W_CEL = 366
const H = 552
const AMARELO_SEL = `0 0 0 4px ${COR.amarelo}, 0 6px 0 4px ${COR.amareloEscuro}`
const CORES = {
  verde: ['#18b26a', '#8fe0b6', '#0a6e3c'],
  azul: ['#4f82f7', '#a9c0f0', '#1343b8'],
  laranja: ['#ff8a3d', '#ffc59a', '#c2410c'],
  amarelo: ['#ffc02e', '#ffe08a', '#b98100'],
} as const

type Face = { d: string; cor: string; borda: string; w: number }
const arred = (v: number) => Math.round(v * 10) / 10
const caminho = (pts: readonly (readonly [number, number])[]) =>
  `${pts.map(([x, y], i) => `${i ? 'L' : 'M'}${arred(x)} ${arred(y)}`).join(' ')} Z`

/** Um cubo em perspectiva oblíqua (lado, topo e frente), como no protótipo. */
function cubo(x: number, y: number, s: number, cores: readonly string[]): Face[] {
  const d = s / 2
  return [
    {
      d: caminho([
        [x + s, y],
        [x + s + d, y - d],
        [x + s + d, y - s - d],
        [x + s, y - s],
      ]),
      cor: cores[2] ?? COR.tinta,
      borda: COR.tinta,
      w: 2,
    },
    {
      d: caminho([
        [x, y - s],
        [x + d, y - s - d],
        [x + s + d, y - s - d],
        [x + s, y - s],
      ]),
      cor: cores[1] ?? COR.tinta,
      borda: COR.tinta,
      w: 2,
    },
    {
      d: caminho([
        [x, y],
        [x + s, y],
        [x + s, y - s],
        [x, y - s],
      ]),
      cor: cores[0] ?? COR.tinta,
      borda: COR.tinta,
      w: 2,
    },
  ]
}

/** A construção da planta 2 × 2 em perspectiva: o chão e as torres (trás verde, frente azul). */
function construcao(h: readonly number[], s: number, ox: number, oy: number): Face[] {
  const d = s / 2
  const out: Face[] = []
  for (const fila of [1, 0])
    for (let c = 0; c < 2; c++) {
      const x = ox + c * s + fila * d
      const y = oy - fila * d
      out.push({
        d: `M${x} ${y} L${x + s} ${y} L${x + s + d} ${y - d} L${x + d} ${y - d} Z`,
        cor: '#eef2f7',
        borda: '#c9d3e3',
        w: 2,
      })
    }
  for (const fila of [1, 0])
    for (let c = 0; c < 2; c++) {
      const n = h[c + (fila ? 0 : 2)] ?? 0
      const x = ox + c * s + fila * d
      const y0 = oy - fila * d
      for (let k = 0; k < n; k++)
        out.push(...cubo(x, y0 - k * s, s, fila ? CORES.verde : CORES.azul))
    }
  return out
}

type Vista = Readonly<{
  x: number
  y: number
  w: number
  h: number
  q: number
  txt: string
  fs: number
}>

/** Uma vista: o alvo tracejado e, por cima, o que a construção mostra (vermelho quando passa). */
function CaixaVista({
  V,
  alvo,
  atual,
  pisca,
  base,
}: Readonly<{
  V: Vista
  alvo: readonly number[]
  atual: readonly number[]
  pisca: number | null
  base: number
}>) {
  const n = alvo.length
  const bx = V.x + (V.w - n * V.q) / 2
  const by = V.y + V.h - base
  const quadros: ReactNode[] = []
  alvo.forEach((a, i) => {
    const agora = atual[i] ?? 0
    for (let k = 0; k < Math.max(a, agora); k++) {
      const cheio = k < agora
      const dentro = k < a
      const pi = pisca === i
      quadros.push(
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: coluna e andar da vista
          key={`${i}-${k}`}
          aria-hidden="true"
          className={cn(pi && 'fg-agora')}
          style={{
            ...em(bx + i * V.q, by - (k + 1) * V.q, V.q, V.q),
            boxSizing: 'border-box',
            borderRadius: 4,
            background: !cheio
              ? pi
                ? COR.vermelhoClaro
                : 'transparent'
              : dentro
                ? COR.azul
                : '#f4a29b',
            border: !cheio
              ? `3px dashed ${pi ? COR.vermelho : '#7ea0ee'}`
              : `2px solid ${COR.tinta}`,
          }}
        />,
      )
    }
  })
  return (
    <div
      role="img"
      aria-label={`${V.txt}: pede ${alvo.join(', ')}; a construção mostra ${atual.join(', ')}`}
    >
      <span
        aria-hidden="true"
        style={{
          ...em(V.x, V.y, V.w, V.h),
          borderRadius: 16,
          background: '#fff',
          boxShadow: `0 0 0 3px ${pisca !== null ? COR.vermelho : COR.azulClaro}`,
        }}
      />
      <RotuloV tamanho={V.fs} style={{ ...em(V.x, V.y + 6, V.w), textAlign: 'center' }}>
        {V.txt}
      </RotuloV>
      {quadros}
    </div>
  )
}

// ── R1 e R2: a planta, as vistas e (no R1) a perspectiva ─────────────────────────────────

type Layout = Readonly<{
  frase: string
  fs: number
  fw: number
  pers: Readonly<{
    x: number
    y: number
    w: number
    h: number
    s: number
    ox: number
    oy: number
  }> | null
  frente: Readonly<{ x: number; y: number; w: number; fs: number }> | null
  lado: Readonly<{ x: number; y: number }> | null
  cima: Readonly<{ x: number; y: number }> | null
  pl: Readonly<{ x: number; y: number; cs: number; g: number; lx: number; lw: number; lfs: number }>
  nfs: number
  vistas: readonly Vista[]
  conta: Readonly<{ x: number; y: number; w: number; fs: number; big: number; empe: boolean }>
  legenda: Readonly<{ x: number; y: number; w: number; fs: number }> | null
  placa: Readonly<{ x: number; y: number; w: number }> | null
  porque: number
  base: number
}>

const PLANTA: Readonly<Record<'objeto' | 'desenho', Readonly<{ largo: Layout; celular: Layout }>>> =
  {
    objeto: {
      largo: {
        frase: 'Monte na planta uma construção com estas vistas.',
        fs: 26,
        fw: 1000,
        pers: { x: 28, y: 58, w: 340, h: 300, s: 70, ox: 110, oy: 318 },
        frente: { x: 28, y: 326, w: 250, fs: 18 },
        lado: { x: 306, y: 188 },
        cima: { x: 496, y: 44 },
        pl: { x: 496, y: 78, cs: 110, g: 12, lx: 396, lw: 90, lfs: 19 },
        nfs: 50,
        vistas: [
          { x: 776, y: 58, w: 160, h: 190, q: 52, txt: 'De frente', fs: 19 },
          { x: 966, y: 58, w: 160, h: 190, q: 52, txt: 'De lado', fs: 19 },
        ],
        conta: { x: 776, y: 268, w: 360, fs: 30, big: 44, empe: false },
        legenda: null,
        placa: { x: 24, y: 436, w: 1104 },
        porque: 372,
        base: 16,
      },
      celular: {
        frase: 'Monte com estas vistas.',
        fs: 18,
        fw: 342,
        pers: { x: 8, y: 28, w: 350, h: 190, s: 46, ox: 28, oy: 196 },
        frente: { x: 18, y: 198, w: 140, fs: 13 },
        lado: null,
        cima: null,
        pl: { x: 80, y: 234, cs: 88, g: 8, lx: 4, lw: 66, lfs: 15 },
        nfs: 40,
        vistas: [
          { x: 168, y: 36, w: 88, h: 120, q: 28, txt: 'De frente', fs: 13 },
          { x: 264, y: 36, w: 88, h: 120, q: 28, txt: 'De lado', fs: 13 },
        ],
        conta: { x: 278, y: 252, w: 80, fs: 18, big: 52, empe: true },
        legenda: null,
        placa: { x: 8, y: 232, w: 350 },
        porque: 216,
        base: 10,
      },
    },
    desenho: {
      largo: {
        frase: 'Invente uma construção com essa vista de frente, usando o menor número de cubos.',
        fs: 24,
        fw: 1090,
        pers: null,
        frente: null,
        lado: null,
        cima: { x: 176, y: 54 },
        pl: { x: 176, y: 88, cs: 120, g: 12, lx: 66, lw: 96, lfs: 19 },
        nfs: 54,
        vistas: [{ x: 616, y: 68, w: 300, h: 270, q: 60, txt: 'Vista de frente', fs: 19 }],
        conta: { x: 940, y: 272, w: 200, fs: 30, big: 44, empe: false },
        legenda: { x: 940, y: 84, w: 190, fs: 19 },
        placa: null,
        porque: 372,
        base: 16,
      },
      celular: {
        frase: 'Invente uma construção com essa vista de frente, com o menor número de cubos.',
        fs: 18,
        fw: 342,
        pers: null,
        frente: null,
        lado: null,
        cima: null,
        pl: { x: 74, y: 238, cs: 88, g: 8, lx: 4, lw: 64, lfs: 15 },
        nfs: 40,
        vistas: [{ x: 12, y: 76, w: 342, h: 150, q: 36, txt: 'Vista de frente', fs: 15 }],
        conta: { x: 12, y: 436, w: 342, fs: 22, big: 30, empe: false },
        legenda: null,
        placa: null,
        porque: 236,
        base: 10,
      },
    },
  }

const COLUNA_2 = ['da esquerda', 'da direita'] as const
const COLUNA_3 = ['da esquerda', 'do meio', 'da direita'] as const

function Planta({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'menoscubos'>) {
  const [medida, retrato] = useRetrato()
  const contra = config.stage === 'objeto'
  const L = (contra ? PLANTA.objeto : PLANTA.desenho)[retrato ? 'celular' : 'largo']
  const W = retrato ? W_CEL : W_LARGO
  const colunas = config.colunas ?? (contra ? 2 : 3)
  const max = config.max ?? 2
  const heights = play.heights ?? Array.from({ length: 2 * colunas }, () => 0)
  const placa = config.placa
  const decidiu = !contra || play.veredito != null
  const verPorque = Boolean(config.porque) && porqueAberto(marks, play.porque)
  // No celular, a planta some enquanto a placa do Dedé está à vista (o protótipo).
  const verPlanta = !(retrato && !decidiu)
  const nomes = colunas === 2 ? COLUNA_2 : COLUNA_3
  const todos = 2 * colunas * max

  function responder(veredito: 'certo' | 'errado') {
    if (disabled) return
    onPlay({ ...play, veredito })
    if (veredito === 'errado')
      onSay(`Então monte na planta com menos de ${todos} cubos. Toque nas casas.`)
  }
  function tocar(i: number) {
    if (disabled || verPorque) return
    if (!decidiu) return onSay('Primeiro decida: vale sempre ou não vale?')
    onPlay({ ...play, heights: heights.map((v, k) => (k === i ? (v + 1) % (max + 1) : v)) })
  }

  const pisca = (vista: string) => {
    for (let i = 0; i < colunas; i++) if (marks.has(`${vista}-${i}`)) return i
    return null
  }
  const P = L.pl
  const filas = [
    { t: 'trás', y: P.y + P.cs / 2 - (retrato ? 10 : 13) },
    { t: 'frente', y: P.y + P.cs + P.g + P.cs / 2 - (retrato ? 10 : 13) },
  ]
  const faces = L.pers ? construcao(heights, L.pers.s, L.pers.ox, L.pers.oy) : []
  const soma = menoscubosSoma(heights)
  const [vFrente, vLado] = L.vistas
  return (
    <div ref={medida}>
      <QuadroI largura={W} altura={H}>
        <TextoV tamanho={L.fs} style={em(retrato ? 12 : 36, retrato ? 0 : 6, L.fw)}>
          {L.frase}
        </TextoV>
        {L.pers ? (
          <span
            aria-hidden="true"
            style={{
              ...em(L.pers.x, L.pers.y, L.pers.w, L.pers.h),
              borderRadius: retrato ? 16 : 24,
              background: '#fff',
              boxShadow: `0 0 0 2px ${COR.azulClaro}`,
            }}
          />
        ) : null}
        {L.frente ? (
          <RotuloV
            tamanho={L.frente.fs}
            cor={COR.cinzaTexto}
            style={{ ...em(L.frente.x, L.frente.y, L.frente.w), textAlign: 'center' }}
          >
            frente
          </RotuloV>
        ) : null}
        {L.lado ? (
          <RotuloV tamanho={18} cor={COR.cinzaTexto} style={em(L.lado.x, L.lado.y)}>
            lado
          </RotuloV>
        ) : null}
        {faces.length ? (
          <svg
            role="img"
            aria-label={`A construção em perspectiva: ${soma} ${soma === 1 ? 'cubo' : 'cubos'}`}
            width={W}
            height={H}
            viewBox={`0 0 ${W} ${H}`}
            style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}
          >
            {faces.map((f, i) => (
              <path
                // biome-ignore lint/suspicious/noArrayIndexKey: as faces na ordem do desenho
                key={i}
                d={f.d}
                fill={f.cor}
                stroke={f.borda}
                strokeWidth={f.w}
                strokeLinejoin="round"
              />
            ))}
          </svg>
        ) : null}
        {vFrente ? (
          <CaixaVista
            V={vFrente}
            alvo={config.frente ?? []}
            atual={menoscubosFrente(heights, colunas)}
            pisca={pisca('frente')}
            base={L.base}
          />
        ) : null}
        {vLado && config.lado ? (
          <CaixaVista
            V={vLado}
            alvo={config.lado}
            atual={menoscubosLado(heights)}
            pisca={pisca('lado')}
            base={L.base}
          />
        ) : null}
        {L.legenda ? (
          <RotuloV
            tamanho={L.legenda.fs}
            cor={COR.cinzaTexto}
            style={{ ...em(L.legenda.x, L.legenda.y, L.legenda.w), lineHeight: 1.2 }}
          >
            Tracejado: tem que aparecer.
            <br />
            <br />
            Azul: o que a sua construção mostra.
          </RotuloV>
        ) : null}
        {verPlanta ? (
          <>
            {L.cima ? (
              <RotuloV tamanho={19} style={em(L.cima.x, L.cima.y)}>
                Vista de cima
              </RotuloV>
            ) : null}
            {filas.map((f) => (
              <RotuloV
                key={f.t}
                tamanho={P.lfs}
                cor={COR.cinzaTexto}
                style={{ ...em(P.lx, f.y, P.lw), textAlign: 'right' }}
              >
                {f.t}
              </RotuloV>
            ))}
            {heights.map((n, i) => {
              const tras = i < colunas
              const col = i % colunas
              const luz = marks.has(`casa-${i}`)
              return (
                <button
                  // biome-ignore lint/suspicious/noArrayIndexKey: as casas fixas da planta
                  key={i}
                  type="button"
                  aria-label={`Casa ${tras ? 'de trás' : 'da frente'} ${nomes[col]}: ${n} ${n === 1 ? 'cubo' : 'cubos'}. Toque para mudar.`}
                  disabled={disabled}
                  onClick={() => tocar(i)}
                  className={cn('active:translate-y-1', luz && 'fg-agora')}
                  style={{
                    ...BALOO,
                    ...em(P.x + col * (P.cs + P.g), P.y + (tras ? 0 : P.cs + P.g), P.cs, P.cs),
                    borderRadius: 18,
                    fontSize: L.nfs,
                    color: n ? COR.noite : COR.bordaFundo,
                    background: luz
                      ? COR.amareloClaro
                      : n
                        ? tras
                          ? '#e3f6ec'
                          : '#e8efff'
                        : '#fff',
                    boxShadow: luz
                      ? AMARELO_SEL
                      : tras
                        ? '0 0 0 3px #9cd1b5, 0 6px 0 3px #6fbf98'
                        : `0 0 0 3px ${COR.azulLinha}, 0 6px 0 3px #7ea0ee`,
                  }}
                >
                  {n}
                </button>
              )
            })}
            {L.conta.empe ? (
              <>
                <RotuloV
                  tamanho={L.conta.fs}
                  style={{ ...em(L.conta.x, L.conta.y, L.conta.w), textAlign: 'center' }}
                >
                  Cubos
                </RotuloV>
                <TextoV
                  tamanho={L.conta.big}
                  style={{ ...em(L.conta.x, L.conta.y + 24, L.conta.w), textAlign: 'center' }}
                >
                  {soma}
                </TextoV>
              </>
            ) : (
              <TextoV
                tamanho={L.conta.fs}
                style={{
                  ...em(L.conta.x, L.conta.y, L.conta.w),
                  textAlign: retrato ? 'center' : 'left',
                }}
              >
                Cubos: <b style={{ fontSize: L.conta.big }}>{soma}</b>
              </TextoV>
            )}
          </>
        ) : null}
        {placa && !decidiu && L.placa ? (
          <div style={{ ...em(L.placa.x, L.placa.y, L.placa.w), zIndex: 35 }}>
            <PlacaConferir
              placa={placa}
              disabled={disabled}
              onResponder={responder}
              className="[&_button]:whitespace-nowrap"
            />
          </div>
        ) : null}
        {verPorque && config.porque ? (
          <PorqueNoPalco
            topo={L.porque}
            largura={W}
            altura={H}
            porque={config.porque}
            escolha={play.porque}
            marks={marks}
            disabled={disabled}
            onEscolher={(i) => (onDecide ?? onPlay)({ ...play, porque: i })}
          />
        ) : null}
      </QuadroI>
    </div>
  )
}

// ── Brinquedo do cartão: as camadas da caixa ─────────────────────────────────────────────

type Peca = Readonly<{
  tam: number
  cor: string
  nome: string
  forma: readonly (readonly [number, number])[]
}>

const COR_PECA = ['#ff8a3d', '#4f82f7', '#18b26a', '#ffc02e'] as const
const NOME_BARRA = ['laranja', 'azul', 'verde', 'amarela'] as const
const FORMA: Readonly<Record<number, readonly (readonly [number, number])[]>> = {
  3: [
    [0, 0],
    [0, 1],
    [1, 1],
  ],
  2: [
    [0, 0],
    [1, 0],
  ],
  1: [[0, 0]],
}

/** As peças do brinquedo pelos tamanhos: o L de 3, as barrinhas de 2 e o cubinho. */
function pecasDe(tamanhos: readonly number[]): Peca[] {
  return tamanhos.map((tam, i) => ({
    tam,
    cor: COR_PECA[i] ?? COR.azul,
    nome:
      tam === 3
        ? 'a peça em L de 3'
        : tam === 2
          ? `a barrinha ${NOME_BARRA[i] ?? 'azul'} de 2`
          : 'o cubinho',
    forma: FORMA[tam] ?? FORMA[1] ?? [],
  }))
}

const CAMADAS = {
  largo: {
    frase: {
      x: 36,
      y: 10,
      fs: 26,
      texto: 'A caixa tem duas camadas. Toque numa peça e depois numa camada.',
    },
    nomes: { y: 56, fs: 20 },
    cam: [
      { x: 136, y: 88 },
      { x: 436, y: 88 },
    ],
    cs: 110,
    cg: 6,
    pad: 14,
    pecas: { x: [756, 942], y: [88, 224], w: 170, h: 120, q: 40, fs: 24 },
    conta: { x: 136, y: 366, w: 554, fs: 28, big: 40 },
  },
  celular: {
    frase: { x: 12, y: 0, fs: 18, texto: 'Toque numa peça e numa camada.' },
    nomes: { y: 30, fs: 14 },
    cam: [
      { x: 8, y: 56 },
      { x: 190, y: 56 },
    ],
    cs: 72,
    cg: 4,
    pad: 10,
    pecas: { x: [12, 189], y: [248, 354], w: 165, h: 96, q: 30, fs: 20 },
    conta: { x: 12, y: 462, w: 342, fs: 20, big: 28 },
  },
} as const

const PARES = [
  [0, 1],
  [2, 3],
  [0, 2],
  [1, 3],
] as const

function Camadas({
  config,
  play,
  disabled,
  mode = 'play',
  onPlay,
  onSay,
}: ExploradorGameProps<'menoscubos'>) {
  const [medida, retrato] = useRetrato()
  const L = retrato ? CAMADAS.celular : CAMADAS.largo
  const W = retrato ? W_CEL : W_LARGO
  const pecas = pecasDe(config.pecas ?? [3, 2, 2, 1])
  const lugares = (config.caixa?.h ?? 2) * 4
  const caixa = play.caixa ?? Array.from({ length: lugares }, () => -1)
  const camadas = Array.from({ length: Math.floor(caixa.length / 4) }, (_, l) =>
    caixa.slice(l * 4, l * 4 + 4),
  )
  const [sel, setSel] = useState<number | null>(null)
  const [treme, setTreme] = useState<number | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  const parado = disabled || mode === 'still'
  const naCaixa = (p: number) => caixa.includes(p)

  function tocarPeca(p: number) {
    if (parado) return
    if (naCaixa(p)) {
      setSel(null)
      onPlay({ ...play, caixa: caixa.map((q) => (q === p ? -1 : q)) })
      return onSay('A peça saiu da caixa.')
    }
    if (sel === p) return setSel(null)
    setSel(p)
    const nome = pecas[p]?.nome ?? 'a peça'
    onSay(`${nome.charAt(0).toUpperCase()}${nome.slice(1)}. Agora toque numa camada.`)
  }
  function tocarCamada(l: number) {
    if (parado) return
    if (sel === null) return onSay('Toque numa peça primeiro.')
    const camada = camadas[l] ?? []
    const livres = [0, 1, 2, 3].filter((k) => (camada[k] ?? -1) < 0)
    const tam = pecas[sel]?.tam ?? 1
    let cels: number[] | undefined
    if (livres.length >= tam) {
      if (tam === 3) cels = livres.length === 4 ? [0, 2, 3] : livres
      else if (tam === 2) {
        const par = PARES.find(([a, b]) => (camada[a] ?? -1) < 0 && (camada[b] ?? -1) < 0)
        cels = par ? [...par] : undefined
      } else cels = livres.slice(0, 1)
    }
    if (!cels) {
      setTreme(l)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setTreme(null), 700)
      return onSay(
        `Não cabe: essa camada tem só ${livres.length} ${livres.length === 1 ? 'lugar' : 'lugares'}.`,
      )
    }
    const escolhidas = cels
    const peca = sel
    const next = caixa.map((q, k) =>
      Math.floor(k / 4) === l && escolhidas.includes(k % 4) ? peca : q,
    )
    setSel(null)
    onPlay({ ...play, caixa: next })
    const cheios = next.filter((q) => q >= 0).length
    if (cheios === next.length) return onSay('Encheu a caixa! Volte ao cartão e escolha.')
    const resto = pecas.filter((_, q) => !next.includes(q))
    const maxLivre = Math.max(
      ...Array.from(
        { length: Math.floor(next.length / 4) },
        (_, c) => next.slice(c * 4, c * 4 + 4).filter((q) => q < 0).length,
      ),
    )
    if (resto.some((p) => p.tam > maxLivre))
      return onSay('Assim não cabe tudo. Toque numa peça da caixa para tirar e tente outro jeito.')
    onSay(`${cheios} cubinhos.`)
  }

  const tw = 2 * L.cs + L.cg + 2 * L.pad
  const Q = L.pecas
  const cheios = caixa.filter((q) => q >= 0).length
  return (
    <div ref={medida}>
      <QuadroI largura={W} altura={H}>
        <TextoV tamanho={L.frase.fs} style={em(L.frase.x, L.frase.y)}>
          {L.frase.texto}
        </TextoV>
        {camadas.map((camada, l) => {
          const pos = L.cam[l] ?? L.cam[0]
          const nome = l === 0 ? 'Camada de baixo' : 'Camada de cima'
          return (
            <div key={nome}>
              <RotuloV
                tamanho={L.nomes.fs}
                style={{ ...em(pos.x, L.nomes.y, tw), textAlign: 'center' }}
              >
                {nome}
              </RotuloV>
              <button
                type="button"
                aria-label={`${nome}: ${camada.filter((q) => q >= 0).length} de 4 lugares cheios`}
                disabled={parado}
                onClick={() => tocarCamada(l)}
                className={cn('active:translate-y-1', treme === l && 'fg-wrong')}
                style={{
                  ...em(pos.x, pos.y, tw, tw),
                  borderRadius: 22,
                  background: '#f3e4c8',
                  boxShadow: sel !== null ? AMARELO_SEL : '0 0 0 3px #c9a978, 0 6px 0 3px #a88a5b',
                }}
              >
                {camada.map((p, k) => (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: os quatro lugares fixos
                    key={k}
                    aria-hidden="true"
                    style={{
                      ...em(
                        L.pad + (k % 2) * (L.cs + L.cg),
                        L.pad + Math.floor(k / 2) * (L.cs + L.cg),
                        L.cs,
                        L.cs,
                      ),
                      boxSizing: 'border-box',
                      borderRadius: 10,
                      background: p >= 0 ? (pecas[p]?.cor ?? COR.azul) : 'rgba(255,255,255,.55)',
                      border: p >= 0 ? `3px solid ${COR.tinta}` : '3px dashed #c9a978',
                    }}
                  />
                ))}
              </button>
            </div>
          )
        })}
        {pecas.map((p, i) => {
          const cw = (Math.max(...p.forma.map((f) => f[0])) + 1) * Q.q
          const ch = (Math.max(...p.forma.map((f) => f[1])) + 1) * Q.q
          const na = naCaixa(i)
          const on = sel === i
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: as peças fixas do brinquedo
              key={i}
              type="button"
              aria-label={`${p.nome}${na ? ', na caixa: toque para tirar' : ''}`}
              aria-pressed={on}
              disabled={parado}
              onClick={() => tocarPeca(i)}
              className="active:translate-y-1"
              style={{
                ...em(Q.x[i % 2] ?? 0, Q.y[Math.floor(i / 2)] ?? 0, Q.w, Q.h),
                borderRadius: 22,
                background: on ? COR.amareloClaro : '#fff',
                boxShadow: on
                  ? `0 0 0 5px ${COR.amarelo}, 0 7px 0 5px ${COR.amareloEscuro}`
                  : `0 0 0 3px ${COR.borda}, 0 7px 0 3px ${COR.bordaFundo}`,
                opacity: na ? 0.45 : 1,
              }}
            >
              {p.forma.map(([x, y]) => (
                <span
                  key={`${x}-${y}`}
                  aria-hidden="true"
                  style={{
                    ...em((Q.w - cw) / 2 + x * Q.q, (Q.h - ch) / 2 + y * Q.q, Q.q, Q.q),
                    boxSizing: 'border-box',
                    borderRadius: 6,
                    background: p.cor,
                    border: `2px solid ${COR.tinta}`,
                  }}
                />
              ))}
              <span
                aria-hidden="true"
                style={{
                  ...BALOO,
                  position: 'absolute',
                  right: 10,
                  bottom: 6,
                  fontSize: Q.fs,
                  color: COR.noite,
                }}
              >
                {p.tam}
              </span>
            </button>
          )
        })}
        <TextoV
          tamanho={L.conta.fs}
          style={{ ...em(L.conta.x, L.conta.y, L.conta.w), textAlign: 'center' }}
        >
          Cubinhos na caixa: <b style={{ fontSize: L.conta.big }}>{cheios}</b> de {caixa.length}
        </TextoV>
      </QuadroI>
    </div>
  )
}

// ── Cartão (rodada 3) ────────────────────────────────────────────────────────────────────

const FIG_PECAS: Readonly<Record<number, readonly (readonly [number, number])[]>> = {
  3: [
    [0, 0],
    [1, 0],
    [0, 1],
  ],
  2: [
    [0, 0],
    [1, 0],
  ],
  1: [[0, 0]],
}
const FIG_CORES = [CORES.laranja, CORES.azul, CORES.verde, CORES.amarelo] as const

/** A figura do cartão: as peças desenhadas em perspectiva (o L de 3, as barrinhas, o cubinho). */
export function CubosCartao({ pecas }: Readonly<{ pecas: readonly number[] }>) {
  const [medida, retrato] = useRetrato()
  const lista = pecas.join(', ').replace(/, (\d)$/, ' e $1')
  const q = `As peças têm ${lista} cubinhos. Qual caixa elas enchem, sem sobrar nem faltar espaço?`
  const aria = `${q} Desenho: uma peça em L de 3 cubinhos, duas barrinhas de 2 e um cubinho sozinho.`
  const texto = { fontFamily: 'Nunito, sans-serif', fontWeight: 900 } as const
  const W = retrato ? 342 : 1104
  const Hc = retrato ? 236 : 262
  const s = retrato ? 26 : 48
  const base = retrato ? 180 : 214
  const xs = retrato ? [14, 112, 196, 280] : [200, 420, 620, 840]
  const lab = retrato ? 214 : 250
  const linhas = retrato
    ? [
        `As peças têm ${lista} cubinhos.`,
        'Qual caixa elas enchem, sem sobrar',
        'nem faltar espaço?',
      ]
    : [`As peças têm ${lista} cubinhos.`, 'Qual caixa elas enchem, sem sobrar nem faltar espaço?']
  return (
    <div ref={medida}>
      <svg role="img" aria-label={aria} viewBox={`0 0 ${W} ${Hc}`} className="h-auto w-full">
        <rect width={W} height={Hc} rx={retrato ? 18 : 22} fill={COR.fundo} />
        {linhas.map((linha, i) => (
          <text
            key={linha}
            x={W / 2}
            y={retrato ? 22 + i * 21 : 40 + i * 36}
            textAnchor="middle"
            {...texto}
            fontSize={retrato ? 15 : 26}
            fill={COR.tinta}
          >
            {linha}
          </text>
        ))}
        {pecas.map((tam, i) => {
          const forma = FIG_PECAS[tam] ?? FIG_PECAS[1] ?? []
          const x0 = xs[i] ?? 0
          const largura = new Set(forma.map(([c]) => c)).size
          const faces = forma.flatMap(([c, k]) =>
            cubo(x0 + c * s, base - k * s, s, FIG_CORES[i] ?? CORES.azul),
          )
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: as peças fixas do cartão
            <g key={i}>
              {faces.map((f, j) => (
                <path
                  // biome-ignore lint/suspicious/noArrayIndexKey: as faces na ordem do desenho
                  key={j}
                  d={f.d}
                  fill={f.cor}
                  stroke={f.borda}
                  strokeWidth={f.w}
                  strokeLinejoin="round"
                />
              ))}
              <text
                x={x0 + (s * largura) / 2 + s / 4}
                y={lab}
                textAnchor="middle"
                fontFamily="'Baloo 2', sans-serif"
                fontWeight="800"
                fontSize={retrato ? 18 : 26}
                fill={COR.noite}
              >
                {tam}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
