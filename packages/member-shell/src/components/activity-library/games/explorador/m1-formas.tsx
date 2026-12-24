'use client'

import type { FaiscaCardOption } from '@sistemazero/core/activity-games'
import {
  FORMAS_SOLID_NAMES,
  type FormasCell,
  type FormasPoint,
  type FormasSolid,
  formasFits,
  formasKey,
  formasMirror,
  formasPrint,
  formasRightCorner,
  formasSideClasses,
  formasStampName,
  formasTurned,
  formasTurnsTo,
} from '@sistemazero/core/activity-games/explorador/m1'
import { useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import {
  BALOO,
  BotaoDaCena,
  COR,
  em,
  Frase,
  NUNITO,
  Quadro,
  SOMBRA_BOTAO,
  SOMBRA_CERTO,
  SOMBRA_ERRADO,
  useRetrato,
} from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * E03 · Gira, olha e reconhece (protótipo `E03-GiraOlha`). O varal (R1): formas giradas
 * penduradas; tocar mostra os lados (risquinhos iguais, cantos retos) e a caixa guarda os
 * quadrados. Os carimbos (R2): cada sólido vai para a marca que ele deixa. O giro (brinquedo do
 * cartão): o modelo gira um quarto de volta por toque e as peças do cartão ficam ao lado.
 */
export function FormasView(props: ExploradorGameProps<'formas'>) {
  if (props.config.stage === 'desenho') return <Carimbos {...props} />
  if (props.config.stage === 'brinquedo') return <Giro {...props} />
  return <Varal {...props} />
}

const COR_DA_FORMA = {
  amarelo: { hex: '#ffc02e', nome: 'forma amarela' },
  azul: { hex: '#1b5cf3', nome: 'forma azul' },
  verde: { hex: '#0f9a55', nome: 'forma verde' },
  rosa: { hex: '#f368a6', nome: 'forma rosa' },
  roxo: { hex: '#6d3bf5', nome: 'forma roxa' },
  vermelho: { hex: '#e0413a', nome: 'forma vermelha' },
  laranja: { hex: '#ff8a3d', nome: 'forma laranja' },
} as const

const f1 = (v: number) => v.toFixed(1)

/** O desenho da forma e, se pedido, os risquinhos dos lados e os cantos retos. */
function desenho(points: readonly FormasPoint[], ver: boolean) {
  const d = `M${points.map((p) => `${p[0]} ${p[1]}`).join(' L')} Z`
  if (!ver) return { d, riscos: '', cantos: '' }
  const n = points.length
  const classes = formasSideClasses(points)
  let riscos = ''
  points.forEach((p, i) => {
    const q = points[(i + 1) % n] ?? p
    const len = Math.hypot(q[0] - p[0], q[1] - p[1])
    const ux = (q[0] - p[0]) / len
    const uy = (q[1] - p[1]) / len
    const nx = -uy
    const ny = ux
    const mx = (p[0] + q[0]) / 2
    const my = (p[1] + q[1]) / 2
    const c = (classes[i] ?? 0) + 1
    for (let j = 0; j < c; j++) {
      const o = (j - (c - 1) / 2) * 9
      const cx = mx + ux * o
      const cy = my + uy * o
      riscos += `M${f1(cx - nx * 10)} ${f1(cy - ny * 10)} L${f1(cx + nx * 10)} ${f1(cy + ny * 10)} `
    }
  })
  let cantos = ''
  points.forEach((v, i) => {
    if (!formasRightCorner(points, i)) return
    const a = points[(i + n - 1) % n] ?? v
    const b = points[(i + 1) % n] ?? v
    const la = Math.hypot(a[0] - v[0], a[1] - v[1])
    const lb = Math.hypot(b[0] - v[0], b[1] - v[1])
    const k = 14
    const p1 = [v[0] + ((a[0] - v[0]) / la) * k, v[1] + ((a[1] - v[1]) / la) * k] as const
    const p3 = [v[0] + ((b[0] - v[0]) / lb) * k, v[1] + ((b[1] - v[1]) / lb) * k] as const
    const p2 = [p1[0] + ((b[0] - v[0]) / lb) * k, p1[1] + ((b[1] - v[1]) / lb) * k] as const
    cantos += `M${f1(p1[0])} ${f1(p1[1])} L${f1(p2[0])} ${f1(p2[1])} L${f1(p3[0])} ${f1(p3[1])} `
  })
  return { d, riscos: riscos.trim(), cantos: cantos.trim() }
}

// ── O varal ──────────────────────────────────────────────────────────────────────────────

function Varal({ config, play, disabled, marks, onPlay, onSay }: ExploradorGameProps<'formas'>) {
  const shapes = config.shapes ?? []
  const inBox = play.inBox ?? []
  const [sel, setSel] = useState<string | null>(null)

  function pegar(id: string) {
    if (disabled) return
    if (inBox.includes(id)) {
      onPlay({ ...play, inBox: inBox.filter((item) => item !== id) })
      setSel(id)
      return
    }
    setSel(id)
    onSay(
      'Veja os risquinhos: lados com o mesmo risquinho são iguais. Toque na caixa para guardar.',
    )
  }
  function guardar(id: string | null) {
    if (disabled) return
    if (!id || inBox.includes(id)) {
      onSay('Primeiro toque numa forma do varal.')
      return
    }
    onPlay({ ...play, inBox: [...inBox, id] })
    setSel(null)
  }
  const drag = useFaiscaDrag(
    (item, target) => {
      if (target === 'caixa' && !inBox.includes(item)) guardar(item)
      if (target === 'varal' && inBox.includes(item)) pegar(item)
    },
    { pode: (item, alvo) => alvo === (inBox.includes(item) ? 'varal' : 'caixa') },
  )
  const [medida, retrato] = useRetrato()
  // Em pé (celular): o varal em duas cordas de 4 formas e a caixa embaixo, com duas fileiras.
  const W = retrato ? 500 : 1152
  const porCorda = retrato ? 4 : shapes.length
  const cordas = Math.ceil(shapes.length / porCorda)
  const naCorda = (k: number) =>
    retrato
      ? { x: 14 + (k % porCorda) * 120, y: 40 + Math.floor(k / porCorda) * 160 }
      : { x: 28 + k * 158, y: 46 }
  const naCaixa = (k: number) =>
    retrato
      ? { x: 30 + (k % 5) * 90, y: 410 + Math.floor(k / 5) * 94 }
      : { x: 162 + k * 120, y: 358 }
  const tamanho = (dentro: boolean) => 150 * (retrato ? (dentro ? 0.576 : 0.72) : dentro ? 0.8 : 1)

  return (
    <div ref={medida}>
      <Quadro largura={W} altura={retrato ? 612 : 552}>
        <div data-fg-drop="varal" aria-hidden="true" style={em(0, 0, W, retrato ? 330 : 290)} />
        <svg
          aria-hidden="true"
          width={W}
          height={retrato ? 330 : 120}
          style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}
        >
          {Array.from({ length: cordas }, (_, r) => {
            const y = retrato ? naCorda(r * porCorda).y - 10 : 36
            return (
              <path
                // biome-ignore lint/suspicious/noArrayIndexKey: a corda é a posição
                key={r}
                d={`M12 ${y} Q${W / 2} ${y + (retrato ? 14 : 22)} ${W - 12} ${y}`}
                stroke="#8a5a2b"
                strokeWidth="4"
                fill="none"
              />
            )
          })}
          {shapes.map((shape, k) => {
            const p = naCorda(k)
            const lado = tamanho(false)
            return (
              <rect
                key={shape.id}
                x={p.x + lado / 2 - 7}
                y={p.y - 18}
                width="14"
                height={retrato ? 24 : 30}
                rx="4"
                fill={COR.madeiraBorda}
                stroke={COR.madeiraTexto}
                strokeWidth="2"
              />
            )
          })}
        </svg>
        <Frase
          tamanho={retrato ? 26 : 30}
          style={{ ...(retrato ? em(14, 330, 472) : em(28, 238, 1096)), textAlign: 'center' }}
        >
          Leve todos os quadrados para a caixa.
        </Frase>
        <button
          type="button"
          data-fg-drop="caixa"
          aria-label="Caixa dos quadrados. Toque para guardar a forma escolhida."
          disabled={disabled}
          onClick={() => guardar(sel)}
          style={{
            ...(retrato ? em(14, 374, 472, 226) : em(146, 312, 860, 226)),
            borderRadius: 26,
            background: sel && !inBox.includes(sel) ? '#f6e2bd' : COR.madeira,
            boxShadow: `inset 0 0 0 4px ${COR.madeiraBorda}, 0 6px 0 ${COR.madeiraBorda}`,
          }}
        >
          <span
            style={{
              ...em(22, 10),
              ...NUNITO,
              fontSize: 22,
              color: COR.madeiraTexto,
            }}
          >
            Caixa dos quadrados
          </span>
        </button>
        {shapes.map((shape, k) => {
          const dentro = inBox.indexOf(shape.id)
          const errada = marks.has(shape.id)
          const ver = sel === shape.id || errada
          const D = desenho(shape.points, ver)
          const topo = Math.min(...shape.points.map((p) => p[1]))
          const pos = dentro >= 0 ? naCaixa(dentro) : naCorda(k)
          const lado = tamanho(dentro >= 0)
          const b = drag.bind(shape.id, disabled)
          const arrastando = drag.dragging === shape.id
          const cor = COR_DA_FORMA[shape.color]
          return (
            <button
              key={shape.id}
              type="button"
              aria-label={`${cor.nome}${dentro >= 0 ? ', na caixa. Toque para tirar.' : '. Toque para ver os lados.'}`}
              aria-pressed={sel === shape.id}
              disabled={disabled}
              onPointerDown={b.onPointerDown}
              onPointerMove={b.onPointerMove}
              onPointerUp={b.onPointerUp}
              onPointerCancel={b.onPointerCancel}
              onClick={drag.tap(() => pegar(shape.id))}
              className={cn(errada && 'fg-wrong')}
              style={{
                ...em(pos.x, pos.y, lado, lado),
                borderRadius: 20,
                background: sel === shape.id ? 'rgba(255,192,46,.35)' : 'transparent',
                touchAction: 'none',
                cursor: 'grab',
                zIndex: arrastando ? 30 : 5,
                transform: arrastando ? b.style?.transform : undefined,
                transition: arrastando
                  ? 'none'
                  : 'left .25s ease, top .25s ease, width .25s ease, height .25s ease',
              }}
            >
              <svg width={lado} height={lado} viewBox="0 0 150 150" aria-hidden="true">
                {dentro < 0 ? (
                  <path d={`M75 0 L75 ${f1(topo)}`} stroke="#8a5a2b" strokeWidth="3" />
                ) : null}
                <path
                  d={D.d}
                  fill={cor.hex}
                  stroke={errada ? COR.vermelho : COR.tinta}
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
                <path d={D.cantos} stroke="#fff" strokeWidth="3.5" fill="none" />
                <path d={D.riscos} stroke={COR.tinta} strokeWidth="4.5" strokeLinecap="round" />
              </svg>
            </button>
          )
        })}
      </Quadro>
    </div>
  )
}

// ── Os carimbos ──────────────────────────────────────────────────────────────────────────

const TINTA = '#f368a6'

/** Os sólidos do protótipo (viewBox 170 × 150): faces e a borda de baixo, que carimba. */
const SOLIDO: Record<FormasSolid, { faces: [string, string, string]; tinta: string }> = {
  cubo: {
    faces: [
      'M20 46 L118 46 L118 140 L20 140 Z',
      'M118 46 L150 16 L150 110 L118 140 Z',
      'M20 46 L52 16 L150 16 L118 46 Z',
    ],
    tinta: 'M22 140 L116 140',
  },
  cilindro: {
    faces: [
      'M30 30 L30 124 A55 14 0 0 0 140 124 L140 30 Z',
      '',
      'M30 30 A55 14 0 1 0 140 30 A55 14 0 1 0 30 30 Z',
    ],
    tinta: 'M32 126 A55 14 0 0 0 138 126',
  },
  cone: {
    faces: ['M85 16 L50 128 A35 9 0 0 0 120 128 Z', '', ''],
    tinta: 'M52 130 A35 9 0 0 0 118 130',
  },
}

function DesenhoSolido({ kind }: Readonly<{ kind: FormasSolid }>) {
  const s = SOLIDO[kind]
  const [a, b, c] = s.faces
  return (
    <svg
      width="170"
      height="124"
      viewBox="0 0 170 150"
      aria-hidden="true"
      style={{ position: 'absolute', left: 0, top: 4 }}
    >
      {a ? (
        <path
          d={a}
          fill={COR.azulClaro}
          stroke={COR.tinta}
          strokeWidth="4"
          strokeLinejoin="round"
        />
      ) : null}
      {b ? (
        <path d={b} fill="#7ea0ee" stroke={COR.tinta} strokeWidth="4" strokeLinejoin="round" />
      ) : null}
      {c ? (
        <path d={c} fill="#e6eefc" stroke={COR.tinta} strokeWidth="4" strokeLinejoin="round" />
      ) : null}
      <path d={s.tinta} stroke={TINTA} strokeWidth="7" fill="none" strokeLinecap="round" />
    </svg>
  )
}

function Carimbos({ config, play, disabled, marks, onPlay, onSay }: ExploradorGameProps<'formas'>) {
  const solids = config.solids ?? []
  const stamps = config.stamps ?? []
  const stamped = play.stamped ?? []
  const [sel, setSel] = useState<number | null>(null)

  function carimbar(i: number, stampId: string) {
    if (disabled) return
    const solid = solids[i]
    const stamp = stamps.find((item) => item.id === stampId)
    if (!solid || !stamp) return
    // Quem já estava nessa marca volta para o lugar.
    const next = stamped.map((id, k) => (k === i ? stampId : id === stampId ? null : id))
    setSel(null)
    onPlay({ ...play, stamped: next })
    if (formasFits(solid, stamp) && next.some((id) => id === null))
      onSay(`O ${FORMAS_SOLID_NAMES[solid.kind]} deixa um ${formasStampName(stamps, stamp)}.`)
  }
  function tocarSolido(i: number) {
    if (disabled) return
    const solid = solids[i]
    if (!solid) return
    if (stamped[i]) {
      onPlay({ ...play, stamped: stamped.map((id, k) => (k === i ? null : id)) })
      return
    }
    setSel(i)
    onSay(`Agora toque na marca que o ${FORMAS_SOLID_NAMES[solid.kind]} deixa.`)
  }
  const drag = useFaiscaDrag((item, target) => {
    if (target.startsWith('marca-')) carimbar(Number(item.slice(7)), target.slice(6))
  })

  const [medida, retrato] = useRetrato()
  // Em pé (celular): os sólidos numa fila em cima e o papel com as marcas embaixo.
  const marcaX = (j: number) => (retrato ? 30 + j * 172 : 356 + j * 260)
  const marcaY = retrato ? 420 : 318
  const casaSolido = (i: number) =>
    retrato ? { x: 14 + i * 182, y: 12 } : { x: 46, y: 20 + i * 170 }

  return (
    <div ref={medida}>
      <Quadro largura={retrato ? 560 : 1152} altura={retrato ? 616 : 552}>
        <div
          aria-hidden="true"
          style={{
            ...(retrato ? em(14, 186, 532, 420) : em(276, 24, 856, 508)),
            borderRadius: 22,
            background: '#fff',
            boxShadow: `0 0 0 3px ${COR.azulClaro}, 0 6px 0 3px ${COR.azulClaro}`,
          }}
        />
        <span
          style={{
            ...(retrato ? em(30, 198) : em(300, 36)),
            ...NUNITO,
            fontSize: 22,
            color: COR.noite,
          }}
        >
          Papel com as marcas de tinta
        </span>
        {stamps.map((stamp, j) => {
          const dono = stamped.indexOf(stamp.id)
          const donoSolid = solids[dono]
          const certo = donoSolid ? formasFits(donoSolid, stamp) : false
          const ruim = marks.has(`marca-${stamp.id}`)
          const fantasma = ruim && donoSolid ? formasPrint(donoSolid) : null
          const raio = stamp.shape === 'circulo' ? '50%' : 8
          return (
            <button
              key={stamp.id}
              type="button"
              data-fg-drop={`marca-${stamp.id}`}
              aria-label={`Marca: ${formasStampName(stamps, stamp)}`}
              disabled={disabled}
              onClick={() => {
                if (sel !== null) carimbar(sel, stamp.id)
                else onSay('Primeiro toque num sólido.')
              }}
              className={cn(ruim && 'fg-wrong')}
              style={{
                ...em(marcaX(j), marcaY, 170, 170),
                borderRadius: 24,
                background: ruim ? COR.vermelhoClaro : certo ? COR.verdeClaro : '#fff',
                boxShadow: ruim
                  ? `0 0 0 4px ${COR.vermelho}`
                  : certo
                    ? `0 0 0 4px ${COR.verde}`
                    : sel !== null
                      ? `0 0 0 4px ${COR.amarelo}`
                      : `0 0 0 3px ${COR.borda}`,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: 85 - stamp.size / 2,
                  top: 85 - stamp.size / 2,
                  width: stamp.size,
                  height: stamp.size,
                  borderRadius: raio,
                  background: TINTA,
                  opacity: 0.85,
                }}
              />
              {fantasma ? (
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: 85 - (fantasma.size + 12) / 2,
                    top: 85 - (fantasma.size + 12) / 2,
                    width: fantasma.size + 12,
                    height: fantasma.size + 12,
                    boxSizing: 'border-box',
                    borderRadius: fantasma.shape === 'circulo' ? '50%' : 8,
                    border: `6px dashed ${COR.vermelho}`,
                  }}
                />
              ) : null}
            </button>
          )
        })}
        {solids.map((solid, i) => {
          const em_ = stamped[i]
          const j = em_ ? stamps.findIndex((stamp) => stamp.id === em_) : -1
          const pos = j >= 0 ? { x: marcaX(j), y: marcaY - 168 } : casaSolido(i)
          const id = `solido-${i}`
          const b = drag.bind(id, disabled)
          const arrastando = drag.dragging === id
          const ruim = marks.has(`solido-${solid.kind}`)
          const nome = FORMAS_SOLID_NAMES[solid.kind]
          return (
            <button
              key={solid.kind}
              type="button"
              aria-label={j >= 0 ? `${nome}, na marca. Toque para tirar.` : nome}
              aria-pressed={sel === i}
              disabled={disabled}
              onPointerDown={b.onPointerDown}
              onPointerMove={b.onPointerMove}
              onPointerUp={b.onPointerUp}
              onPointerCancel={b.onPointerCancel}
              onClick={drag.tap(() => tocarSolido(i))}
              className={cn(ruim && 'fg-wrong')}
              style={{
                ...em(pos.x, pos.y, 170, 158),
                borderRadius: 22,
                background: sel === i ? COR.amareloClaro : j >= 0 ? 'transparent' : '#fff',
                boxShadow:
                  sel === i
                    ? `0 0 0 4px ${COR.amarelo}`
                    : j >= 0
                      ? 'none'
                      : `0 0 0 3px ${COR.azulClaro}, 0 6px 0 3px ${COR.azulClaro}`,
                touchAction: 'none',
                cursor: 'grab',
                zIndex: arrastando ? 30 : 6,
                transform: arrastando ? b.style?.transform : undefined,
                transition: arrastando ? 'none' : 'left .25s ease, top .25s ease',
              }}
            >
              <DesenhoSolido kind={solid.kind} />
              <span
                aria-hidden="true"
                style={{
                  ...BALOO,
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 4,
                  textAlign: 'center',
                  fontSize: 24,
                  lineHeight: '28px',
                  color: COR.noite,
                }}
              >
                {nome}
              </span>
            </button>
          )
        })}
      </Quadro>
    </div>
  )
}

// ── O giro (brinquedo do cartão) ─────────────────────────────────────────────────────────

/** As casas da peça centradas numa caixa `W × H`, de lado `U`. */
function celulas(cells: readonly FormasCell[], U: number, W: number, H: number) {
  const minX = Math.min(...cells.map(([x]) => x))
  const minY = Math.min(...cells.map(([, y]) => y))
  const w = Math.max(...cells.map(([x]) => x)) - minX + 1
  const h = Math.max(...cells.map(([, y]) => y)) - minY + 1
  const ox = (W - w * U) / 2
  const oy = (H - h * U) / 2 + 6
  return cells.map(([x, y]) => ({
    key: `${x},${y}`,
    l: Math.round(ox + (x - minX) * U),
    t: Math.round(oy + (y - minY) * U),
  }))
}

const LETRAS = ['A', 'B', 'C', 'D', 'E'] as const

/** Por que a peça não é o modelo girado (o mesmo porquê do protótipo). */
function porque(model: readonly FormasCell[], turns: number, piece: readonly FormasCell[]) {
  if (formasTurnsTo(model, piece) !== null)
    return 'Essa é a peça certa, mas o modelo ainda não está igual. Gire mais!'
  if (piece.length > model.length) return 'Tem um quadradinho a mais.'
  if (piece.length < model.length) return 'Tem um quadradinho a menos.'
  if (formasTurnsTo(formasMirror(formasTurned(model, turns)), piece) !== null)
    return 'Essa foi virada no espelho. Girar não faz isso.'
  return 'Tem outro formato.'
}

function Giro({ config, play, disabled, onPlay, onSay }: ExploradorGameProps<'formas'>) {
  const model = config.model ?? []
  const turns = play.turns ?? 0
  const agora = formasTurned(model, turns)
  const pecas = (config.card?.options ?? []).filter(
    (option): option is Extract<FaiscaCardOption, { kind: 'figura' }> => option.kind === 'figura',
  )
  const [ruim, setRuim] = useState<number | null>(null)
  const igual = (cells: readonly FormasCell[]) => formasKey(cells) === formasKey(agora)
  const [medida, retrato] = useRetrato()
  // Em pé (celular): o modelo e o Girar numa faixa em cima e as peças em 3 colunas embaixo.
  const L = retrato
    ? {
        W: 500,
        H: 600,
        painel: em(14, 86, 472, 176),
        rotulo: em(22, 92, 170),
        modelo: { x: 30, y: 112, lado: 150, casa: 40 },
        girar: em(212, 112, 256, 76),
        giros: em(212, 204, 256),
        frase: em(22, 14, 456),
        frasePx: 26,
        peca: (k: number) => ({ x: 14 + (k % 3) * 162, y: k < 3 ? 280 : 442, lado: 148 }),
        casaPeca: 28,
      }
    : {
        W: 1152,
        H: 552,
        painel: em(28, 24, 360, 508),
        rotulo: em(28, 38, 360),
        modelo: { x: 88, y: 84, lado: 240, casa: 58 },
        girar: em(88, 358, 240, 80),
        giros: em(28, 458, 360),
        frase: em(426, 28),
        frasePx: 28,
        peca: (k: number) => ({ x: 428 + (k % 3) * 236, y: k < 3 ? 84 : 320, lado: 210 }),
        casaPeca: 40,
      }
  const m = L.modelo

  return (
    <div ref={medida}>
      <Quadro largura={L.W} altura={L.H}>
        <div
          aria-hidden="true"
          style={{
            ...L.painel,
            borderRadius: 26,
            background: '#fff',
            boxShadow: `0 0 0 3px ${COR.azulClaro}, 0 6px 0 3px ${COR.azulClaro}`,
          }}
        />
        <span
          style={{
            ...L.rotulo,
            ...NUNITO,
            fontSize: retrato ? 20 : 24,
            color: COR.noite,
            textAlign: 'center',
          }}
        >
          Modelo
        </span>
        <div role="img" aria-label="A peça modelo" style={em(m.x, m.y, m.lado, m.lado)}>
          {celulas(agora, m.casa, m.lado, m.lado).map((q) => (
            <span
              key={q.key}
              style={{
                ...em(q.l, q.t - 6, m.casa - 2, m.casa - 2),
                borderRadius: 10,
                background: COR.azul,
                boxShadow: `inset 0 0 0 3px ${COR.tinta}, inset 0 -8px 0 ${COR.azulEscuro}`,
                transition: 'left .25s ease, top .25s ease',
              }}
            />
          ))}
        </div>
        <BotaoDaCena
          label="Girar"
          azul
          disabled={disabled}
          onClick={() => {
            setRuim(null)
            onPlay({ ...play, turns: (turns + 1) % 4 })
          }}
          style={{ ...L.girar, position: 'absolute', fontSize: 30 }}
        >
          <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M20 12a8 8 0 1 1-2.6-5.9"
              stroke="#fff"
              strokeWidth="2.8"
              fill="none"
              strokeLinecap="round"
            />
            <path
              d="M20 3.5v5h-5"
              stroke="#fff"
              strokeWidth="2.8"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Girar
        </BotaoDaCena>
        <span
          aria-live="polite"
          style={{
            ...L.giros,
            ...NUNITO,
            fontSize: 22,
            color: COR.cinzaTexto,
            textAlign: 'center',
          }}
        >
          {turns ? `Girou ${turns} ${turns === 1 ? 'vez' : 'vezes'}` : ''}
        </span>
        <Frase tamanho={L.frasePx} style={L.frase}>
          Qual é a mesma peça, só que girada?
        </Frase>
        {pecas.map((peca, i) => {
          const certa = igual(peca.cells)
          const errada = ruim === i
          const p = L.peca(i)
          const casa = L.casaPeca
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a letra da peça
              key={i}
              type="button"
              aria-label={`Peça ${LETRAS[i]}`}
              disabled={disabled}
              onClick={() => {
                if (certa) {
                  setRuim(null)
                  onSay('O modelo girado ficou igual! Volte ao cartão e escolha.')
                  return
                }
                setRuim(i)
                onSay(porque(model, turns, peca.cells))
              }}
              className={cn('active:translate-y-1', errada && 'fg-wrong')}
              style={{
                ...em(p.x, p.y, p.lado, p.lado),
                borderRadius: 26,
                background: certa ? COR.verdeClaro : errada ? COR.vermelhoClaro : '#fff',
                boxShadow: certa ? SOMBRA_CERTO : errada ? SOMBRA_ERRADO : SOMBRA_BOTAO,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  ...(retrato ? em(8, 8, 32, 32) : em(12, 12, 40, 40)),
                  ...BALOO,
                  borderRadius: '50%',
                  background: COR.tinta,
                  color: '#fff',
                  fontSize: retrato ? 20 : 24,
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                {LETRAS[i]}
              </span>
              {celulas(peca.cells, casa, p.lado, p.lado).map((q) => (
                <span
                  key={q.key}
                  aria-hidden="true"
                  style={{
                    ...em(q.l, q.t, casa - 2, casa - 2),
                    borderRadius: retrato ? 5 : 7,
                    background: COR.amarelo,
                    boxShadow: `inset 0 0 0 3px ${COR.tinta}`,
                  }}
                />
              ))}
            </button>
          )
        })}
      </Quadro>
    </div>
  )
}

// ── Cartão (rodada 3) ────────────────────────────────────────────────────────────────────

/** A figura do cartão: a peça modelo e a seta de girar. */
export function FormasCartao({ model }: Readonly<{ model: readonly FormasCell[] }>) {
  const cells = celulas(model, 52, 184, 186)
  return (
    <svg
      role="img"
      aria-label="Uma peça modelo feita de quadradinhos, e a seta de girar."
      viewBox="0 0 1104 262"
      className="h-auto w-full"
    >
      <rect x="0" y="0" width="1104" height="262" rx="22" fill={COR.fundo} />
      <text
        x="552"
        y="44"
        textAnchor="middle"
        fontFamily="Nunito, sans-serif"
        fontWeight="900"
        fontSize="28"
        fill={COR.tinta}
      >
        Qual destas é a mesma peça, só que girada?
      </text>
      <rect
        x="460"
        y="64"
        width="184"
        height="186"
        rx="18"
        fill="#fff"
        stroke={COR.azulClaro}
        strokeWidth="3"
      />
      {cells.map((q) => (
        <rect
          key={q.key}
          x={460 + q.l}
          y={64 + q.t - 6}
          width="52"
          height="52"
          rx="8"
          fill={COR.azul}
          stroke={COR.tinta}
          strokeWidth="3"
        />
      ))}
      <text
        x="420"
        y="166"
        textAnchor="end"
        fontFamily="Nunito, sans-serif"
        fontWeight="900"
        fontSize="24"
        fill={COR.noite}
      >
        Modelo
      </text>
      <g transform="translate(690 120)">
        <path
          d="M44 22a22 22 0 1 1-7-16"
          stroke={COR.noite}
          strokeWidth="5"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M44 0v12h-12"
          stroke={COR.noite}
          strokeWidth="5"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  )
}
