'use client'

import {
  exploradorMilhar,
  naofaltaCasaCheia,
  naofaltaGalho,
  naofaltaQuadro,
  naofaltaTodos,
  naofaltaTrocas,
} from '@sistemazero/core/activity-games/explorador/v1'
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import { AcaoI, QuadroI } from './i1-pecas'
import { BALOO, COR, em, useRetrato } from './m1-pecas'
import { PlacaConferir } from './placa-conferir'
import { porqueAberto } from './porque'
import type { ExploradorGameProps } from './tipos'
import { AcheiTodosV, CartasV, PorqueNoPalco, RotuloV, TextoV, XVermelho } from './v1-pecas'

/**
 * V01 · Nenhum número fica de fora (protótipo `V01-NaoFalta`, largo e celular). R1: as três
 * cartas (uma é o zero) nas casas C, D, U; “Guardar” põe o número na árvore (o galho do zero vem
 * riscado) e “Achei todos” confere; com os quatro, o porquê. R2: o quadro M, C, D, U com 1 099 e
 * a frase do Dedé (“Vale sempre” / “Não vale”); “Pôr 1 ponto” e “Trocar 10 por 1” em cascata; as
 * cartas e o porquê. Brinquedo do cartão: tocar na carta da frente faz brotar o galho dela.
 */
export function NaoFaltaView(props: ExploradorGameProps<'naofalta'>) {
  if (props.config.stage === 'desenho') return <QuadroMilhar {...props} />
  if (props.config.stage === 'brinquedo') return <ArvoreQueBrota {...props} />
  return <ArvoreDoAlbum {...props} />
}

const W_LARGO = 1152
const W_CEL = 366
const H = 552
const AMARELO_SEL = `0 0 0 5px ${COR.amarelo}, 0 7px 0 5px ${COR.amareloEscuro}`
const CARTA_SOMBRA = `0 0 0 3px ${COR.tinta}, 0 6px 0 3px ${COR.tinta}`

/** Um efeito que some sozinho (o galho riscado pisca, o número repetido treme). */
function usePiscada<T>(ms: number) {
  const [valor, setValor] = useState<T | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  function acender(next: T) {
    if (timer.current) clearTimeout(timer.current)
    setValor(next)
    timer.current = setTimeout(() => setValor(null), ms)
  }
  return [valor, acender] as const
}

// ── R1: as cartas, as casas e a árvore do álbum ──────────────────────────────────────────

const ALBUM = {
  largo: {
    carta: { x: 136, y: 48, w: 110, h: 120, gap: 24, fs: 64 },
    casa: { x: 76, y: 218, w: 150, h: 150, gap: 24, ly: 186, fs: 19 },
    guardar: { x: 76, y: 388, w: 230, h: 84, fs: 30 },
    achei: { x: 326, y: 388, w: 248, h: 84 },
    zero: { x: 636, y: 58, y2: 128 },
    col: { x: [774, 962], y: 58, hw: 170, hh: 52, hfs: 22, top: 24, lw: 134, lh: 80, lfs: 48 },
    col2: { gap: 16, ind: 36, stem: 16 },
    porque: 320,
  },
  celular: {
    carta: { x: 41, y: 8, w: 84, h: 84, gap: 16, fs: 50 },
    casa: { x: 27, y: 110, w: 96, h: 96, gap: 12, ly: 134, fs: 40 },
    guardar: { x: 8, y: 222, w: 166, h: 60, fs: 24 },
    achei: { x: 188, y: 222, w: 170, h: 60 },
    zero: { x: 12, y: 294, y2: 294 },
    col: { x: [12, 188], y: 340, hw: 166, hh: 36, hfs: 18, top: 10, lw: 136, lh: 56, lfs: 34 },
    col2: { gap: 10, ind: 30, stem: 14 },
    porque: 236,
  },
} as const

const NOME_CASA = ['centenas', 'dezenas', 'unidades'] as const

function ArvoreDoAlbum({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'naofalta'>) {
  const [medida, retrato] = useRetrato()
  const L = retrato ? ALBUM.celular : ALBUM.largo
  const W = retrato ? W_CEL : W_LARGO
  const digits = config.digits ?? [0, 5, 6]
  const frentes = digits.filter((d) => d !== 0)
  const achados = play.achados ?? []
  const todos = naofaltaTodos(digits).length
  const completo = achados.length >= todos
  const [casas, setCasas] = useState<(number | null)[]>([null, null, null])
  const [sel, setSel] = useState<number | null>(null)
  const [zeroPisca, piscarZero] = usePiscada<true>(2400)
  const [treme, tremer] = usePiscada<number>(700)
  const parado = disabled || completo
  const verPorque = Boolean(config.porque) && (completo || porqueAberto(marks, play.porque))
  // No celular, com o porquê à vista, cartas e casas saem e a árvore sobe (o protótipo).
  const sobe = retrato && verPorque
  const zy = sobe ? 12 : L.zero.y
  const colY = retrato ? zy + 46 : L.col.y

  function porNaCasa(carta: number, casa: number) {
    if (parado) return
    const d = digits[carta] ?? 0
    const next = casas.map((v) => (v === d ? null : v))
    next[casa] = d
    setCasas(next)
    setSel(null)
  }
  function tocarCarta(carta: number) {
    if (parado) return
    const d = digits[carta] ?? 0
    const onde = casas.indexOf(d)
    if (onde >= 0) {
      setCasas(casas.map((v) => (v === d ? null : v)))
      setSel(carta)
      return
    }
    setSel(sel === carta ? null : carta)
  }
  function tocarCasa(casa: number) {
    if (parado) return
    if (sel !== null) return porNaCasa(sel, casa)
    if (casas[casa] != null) {
      setCasas(casas.map((v, k) => (k === casa ? null : v)))
      return
    }
    onSay('Toque numa carta e depois na casa.')
  }
  function guardar() {
    if (parado) return
    if (casas.some((v) => v === null))
      return onSay('Ponha uma carta em cada casa: centenas, dezenas e unidades.')
    if (casas[0] === 0) {
      setCasas([null, null, null])
      piscarZero(true)
      return onSay('Zero na frente não vale: vira número de dois algarismos.')
    }
    const n = (casas[0] ?? 0) * 100 + (casas[1] ?? 0) * 10 + (casas[2] ?? 0)
    const key = String(n)
    if (achados.includes(key)) {
      tremer(n)
      return onSay('Esse você já tem.')
    }
    const next = { ...play, achados: [...achados, key] }
    setCasas([null, null, null])
    if (next.achados.length >= todos) return (onDecide ?? onPlay)(next)
    onPlay(next)
    onSay(`${n} no galho do ${casas[0]}!`)
  }
  function acheiTodos() {
    if (parado) return
    ;(onDecide ?? onPlay)(play)
  }
  const drag = useFaiscaDrag((item, target) => {
    if (item.startsWith('carta-') && target.startsWith('casa-'))
      porNaCasa(Number(item.slice(6)), Number(target.slice(5)))
  })

  const casaX = (k: number) => L.casa.x + k * (L.casa.w + L.casa.gap)
  const posCarta = (i: number) => {
    const k = casas.indexOf(digits[i] ?? -1)
    if (k >= 0)
      return { x: casaX(k) + (L.casa.w - L.carta.w) / 2, y: L.casa.y + (L.casa.h - L.carta.h) / 2 }
    return { x: L.carta.x + i * (L.carta.w + L.carta.gap), y: L.carta.y }
  }

  const C = L.col
  const K = L.col2
  const falta = marks.has('falta')
  const galhos: string[] = []
  const arvore: ReactNode[] = []
  frentes.forEach((d, j) => {
    const x = C.x[j] ?? 0
    const y1 = colY + C.hh + C.top
    const y2 = y1 + C.lh + K.gap
    const sx = x + K.stem
    const lx = x + K.ind
    galhos.push(
      `M${sx} ${colY + C.hh} V${y2 + C.lh / 2} M${sx} ${y1 + C.lh / 2} H${lx} M${sx} ${y2 + C.lh / 2} H${lx}`,
    )
    arvore.push(
      <span
        key={`h${d}`}
        aria-hidden="true"
        style={{
          ...BALOO,
          ...em(x, colY, C.hw, C.hh),
          borderRadius: 14,
          background: COR.ilha,
          color: '#fff',
          display: 'grid',
          placeItems: 'center',
          fontSize: C.hfs,
        }}
      >
        {d} na frente
      </span>,
    )
    const meus = achados
      .map(Number)
      .filter((n) => Math.floor(n / 100) === d)
      .sort((a, b) => a - b)
    ;[y1, y2].forEach((y, k) => {
      const n = meus[k]
      const vazio = n === undefined
      arvore.push(
        <span
          key={`l${d}-${y}`}
          role="listitem"
          aria-label={vazio ? `Lugar vazio no galho do ${d}` : `${n}, no galho do ${d}`}
          className={cn(
            !vazio && treme === n && 'fg-wrong',
            vazio && falta && 'fg-agora',
            !vazio && 'fg-pop',
          )}
          style={{
            ...BALOO,
            ...em(lx, y, C.lw, C.lh),
            boxSizing: 'border-box',
            borderRadius: 16,
            display: 'grid',
            placeItems: 'center',
            fontSize: C.lfs,
            background: vazio ? (falta ? COR.amareloClaro : 'rgba(255,255,255,.6)') : '#fff',
            border: vazio
              ? `3px dashed ${falta ? '#e8a317' : COR.azulLinha}`
              : `3px solid ${COR.azulLinha}`,
            color: vazio ? COR.amareloEscuro : COR.noite,
          }}
        >
          {vazio ? (falta ? `${d} _ _` : '') : n}
        </span>,
      )
    })
  })

  const zeroAnim = zeroPisca ? 'fg-agora' : undefined
  const riscado = (fonte: number) => (
    <s style={{ textDecorationThickness: 3, fontSize: fonte }}>0 na frente</s>
  )
  const zero = retrato ? (
    <span
      aria-hidden="true"
      className={zeroAnim}
      style={{
        ...BALOO,
        ...em(L.zero.x, zy, 342, 36),
        boxSizing: 'border-box',
        borderRadius: 12,
        background: COR.vermelhoClaro,
        boxShadow: 'inset 0 0 0 2px #e8a59f',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        fontSize: 18,
        color: COR.vermelhoEscuro,
      }}
    >
      <XVermelho tamanho={22} />
      {riscado(18)} não vale
    </span>
  ) : (
    <>
      <span
        aria-hidden="true"
        className={zeroAnim}
        style={{
          ...BALOO,
          ...em(L.zero.x, L.zero.y, 120, 52),
          boxSizing: 'border-box',
          borderRadius: 16,
          background: COR.vermelhoClaro,
          boxShadow: 'inset 0 0 0 3px #e8a59f',
          display: 'grid',
          placeItems: 'center',
          color: COR.vermelhoEscuro,
        }}
      >
        {riscado(17)}
      </span>
      <span
        aria-hidden="true"
        className={zeroAnim}
        style={{
          ...BALOO,
          ...em(L.zero.x, L.zero.y2, 120, 120),
          boxSizing: 'border-box',
          borderRadius: 18,
          border: '3px dashed #e8a59f',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 4,
          fontSize: 20,
          color: COR.vermelhoEscuro,
        }}
      >
        <XVermelho tamanho={54} />
        não vale
      </span>
    </>
  )

  return (
    <div ref={medida}>
      <QuadroI largura={W} altura={H}>
        {retrato ? null : (
          <>
            <TextoV tamanho={26} style={em(76, 6)}>
              Forme números com cartas diferentes
            </TextoV>
            <TextoV tamanho={26} style={em(636, 6)}>
              Álbum
            </TextoV>
          </>
        )}
        {sobe ? null : (
          <>
            {[0, 1, 2].map((k) => {
              const d = casas[k]
              return (
                <div key={`casa-${k}`}>
                  <button
                    type="button"
                    data-fg-drop={`casa-${k}`}
                    aria-label={`Casa das ${NOME_CASA[k]}${d != null ? `: ${d}` : ''}`}
                    disabled={parado}
                    onClick={() => tocarCasa(k)}
                    style={{
                      ...em(casaX(k), L.casa.y, L.casa.w, L.casa.h),
                      borderRadius: 22,
                      background: COR.fundo,
                      boxShadow: sel !== null ? AMARELO_SEL : `inset 0 0 0 3px ${COR.ilha}`,
                    }}
                  />
                  <RotuloV
                    tamanho={L.casa.fs}
                    cor={retrato ? COR.azulLinha : COR.noite}
                    style={{
                      ...em(casaX(k), L.casa.ly, L.casa.w),
                      textAlign: 'center',
                      pointerEvents: 'none',
                      zIndex: 2,
                    }}
                  >
                    {retrato ? ['C', 'D', 'U'][k] : NOME_CASA[k]}
                  </RotuloV>
                </div>
              )
            })}
            {digits.map((d, i) => {
              const p = posCarta(i)
              const b = drag.bind(`carta-${i}`, parado)
              const arrastando = drag.dragging === `carta-${i}`
              const onde = casas.indexOf(d)
              return (
                <button
                  // biome-ignore lint/suspicious/noArrayIndexKey: as três cartas fixas
                  key={i}
                  type="button"
                  aria-label={`Carta ${d}${onde >= 0 ? `, nas ${NOME_CASA[onde]}` : ''}`}
                  aria-pressed={sel === i}
                  disabled={parado}
                  onPointerDown={b.onPointerDown}
                  onPointerMove={b.onPointerMove}
                  onPointerUp={b.onPointerUp}
                  onPointerCancel={b.onPointerCancel}
                  onClick={drag.tap(() => tocarCarta(i))}
                  style={{
                    ...BALOO,
                    ...em(p.x, p.y, L.carta.w, L.carta.h),
                    borderRadius: 20,
                    background: '#fff',
                    fontSize: L.carta.fs,
                    color: COR.noite,
                    boxShadow: sel === i ? AMARELO_SEL : CARTA_SOMBRA,
                    touchAction: 'none',
                    cursor: 'grab',
                    zIndex: arrastando ? 50 : 20,
                    transform: arrastando ? b.style?.transform : undefined,
                    transition: arrastando ? 'none' : 'left .25s ease, top .25s ease',
                  }}
                >
                  {d}
                </button>
              )
            })}
            <button
              type="button"
              disabled={parado}
              onClick={guardar}
              className={cn(
                'active:translate-y-1 disabled:opacity-60',
                casas.every((v) => v !== null) && 'fg-float',
              )}
              style={{
                ...BALOO,
                ...em(L.guardar.x, L.guardar.y, L.guardar.w, L.guardar.h),
                borderRadius: 22,
                fontSize: L.guardar.fs,
                color: '#fff',
                background: COR.ilha,
                boxShadow: `0 6px 0 ${COR.ilhaEscura}`,
              }}
            >
              Guardar
            </button>
            <AcheiTodosV
              onClick={acheiTodos}
              disabled={parado}
              fonte={L.guardar.fs}
              style={em(L.achei.x, L.achei.y, L.achei.w, L.achei.h)}
            />
          </>
        )}
        <svg
          aria-hidden="true"
          width={W}
          height={H}
          style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}
        >
          <path
            d={galhos.join(' ')}
            fill="none"
            stroke={COR.ilha}
            strokeWidth={retrato ? 3 : 4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {zero}
        <div role="list" aria-label={`Álbum: ${achados.length} de ${todos}`}>
          {arvore}
        </div>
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

// ── R2: o quadro M, C, D, U ──────────────────────────────────────────────────────────────

const QUADRO = {
  largo: {
    head: { x: 26, y: 4, fs: 30 },
    K: { x: 24, y: 134, w: 160, h: 290, gap: 14 },
    ny: 142,
    nfs: 19,
    dy: 54,
    dfs: 64,
    top: 40,
    cube: 110,
    sq: 90,
    bar: [130, 16, 24],
    dot: [30, 34, 38, 4],
    botao: { x: 746, y: [148, 234], w: 360, h: 68, fs: 22 },
    cartas: { ly: 104, lfs: 28, x: 746, y: 150, w: 176, h: 100, fs: 46, gap: 16 },
    placa: { x: 24, y: 436, w: 1104 },
    porque: 300,
    sombra: 8,
  },
  celular: {
    head: { x: 12, y: 2, fs: 20 },
    K: { x: 6, y: 76, w: 84, h: 230, gap: 6 },
    ny: 82,
    nfs: 13,
    dy: 28,
    dfs: 36,
    top: 26,
    cube: 56,
    sq: 48,
    bar: [64, 9, 19],
    dot: [16, 22, 22, 3],
    botao: { x: 12, y: [316, 386], w: 342, h: 60, fs: 20 },
    cartas: { ly: 314, lfs: 18, x: 12, y: 342, w: 166, h: 70, fs: 34, gap: 10 },
    placa: { x: 8, y: 326, w: 350 },
    porque: 288,
    sombra: 5,
  },
} as const

const NOMES_MCDU = ['Milhares', 'Centenas', 'Dezenas', 'Unidades'] as const
/** O que dez de cada casa viram (a troca) e o nome das peças. */
const PECA = ['cubos', 'quadrados', 'barras', 'pontos'] as const
const VIRA = ['', 'um cubo', 'um quadrado', 'uma barra'] as const

function QuadroMilhar({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'naofalta'>) {
  const [medida, retrato] = useRetrato()
  const L = retrato ? QUADRO.celular : QUADRO.largo
  const W = retrato ? W_CEL : W_LARGO
  const numero = config.numero ?? 1099
  const precisa = naofaltaTrocas(numero)
  const ponto = Boolean(play.ponto)
  const trocas = play.trocas ?? 0
  const vals = naofaltaQuadro(numero, ponto, trocas)
  const placa = config.placa ?? { quem: 'dede' as const, texto: '' }
  const decidiu = play.veredito != null
  const verCartas = decidiu && trocas >= precisa
  const verBotoes = decidiu && !verCartas
  const verPorque =
    Boolean(config.porque) && play.answer != null && porqueAberto(marks, play.porque)

  function responder(veredito: 'certo' | 'errado') {
    if (disabled) return
    onPlay({ ...play, veredito })
    if (veredito === 'errado') onSay('Vamos ver no quadro. Ponha o ponto e faça as trocas.')
  }
  function porPonto() {
    if (disabled) return
    if (ponto) return onSay('O número ganha só 1.')
    onPlay({ ...play, ponto: true })
    onSay('Dez pontos! Não cabem nas unidades.')
  }
  function trocar() {
    if (disabled) return
    if (!ponto) return onSay('Primeiro ponha o ponto.')
    const k = naofaltaCasaCheia(vals)
    if (k <= 0 || trocas >= precisa) return onSay('Nenhuma casa tem 10. Escolha nas cartas.')
    const depois = naofaltaQuadro(numero, true, trocas + 1)
    const outra = naofaltaCasaCheia(depois)
    onPlay({ ...play, trocas: trocas + 1 })
    onSay(
      `Dez ${PECA[k]} viraram ${VIRA[k]}. ${outra > 0 ? `Agora são dez ${PECA[outra]}!` : 'Quanto ficou?'}`,
    )
  }

  const K = L.K
  const cx = (i: number) => K.x + i * (K.w + K.gap)
  const py = K.y + L.top
  const grade =
    'linear-gradient(90deg, rgba(255,255,255,.35) 1px, transparent 1px), linear-gradient(rgba(255,255,255,.35) 1px, transparent 1px)'
  const azul: CSSProperties = { background: COR.azul, boxShadow: `0 0 0 2px ${COR.tinta}` }
  const pisca = (i: number) => ((vals[i] ?? 0) >= 10 ? 'fg-agora' : undefined)
  const pecas: ReactNode[] = []
  const s = L.sombra
  for (let i = 0; i < (vals[0] ?? 0); i++)
    pecas.push(
      <span
        key={`m${i}`}
        aria-hidden="true"
        style={{
          ...em(cx(0) + (K.w - L.cube) / 2 - 4 + i * 6, py + 4, L.cube, L.cube),
          ...azul,
          borderRadius: 8,
          backgroundImage: grade,
          backgroundSize: `${L.cube / 10}px ${L.cube / 10}px`,
          boxShadow: `0 0 0 2px ${COR.tinta}, ${s}px ${-s}px 0 0 #4f82f7, ${s}px ${-s}px 0 2px ${COR.tinta}`,
        }}
      />,
    )
  for (let i = 0; i < (vals[1] ?? 0); i++)
    pecas.push(
      <span
        key={`c${i}`}
        aria-hidden="true"
        className={pisca(1)}
        style={{
          ...em(cx(1) + (K.w - L.sq) / 2, py + i * (L.sq + 10), L.sq, L.sq),
          ...azul,
          borderRadius: 6,
          backgroundImage: grade,
          backgroundSize: `${L.sq / 10}px ${L.sq / 10}px`,
        }}
      />,
    )
  const [bw, bh, bg] = L.bar
  for (let i = 0; i < (vals[2] ?? 0); i++)
    pecas.push(
      <span
        key={`d${i}`}
        aria-hidden="true"
        className={pisca(2)}
        style={{
          ...em(cx(2) + (K.w - bw) / 2, py + i * bg, bw, bh),
          ...azul,
          borderRadius: 4,
          backgroundImage: `repeating-linear-gradient(90deg, transparent 0 ${bw / 10 - 2}px, rgba(255,255,255,.5) ${bw / 10 - 2}px ${bw / 10}px)`,
        }}
      />,
    )
  const [dd, dgx, dgy, dcols] = L.dot
  const ox = cx(3) + (K.w - dcols * dgx) / 2 + (dgx - dd) / 2
  for (let i = 0; i < (vals[3] ?? 0); i++)
    pecas.push(
      <span
        key={`u${i}`}
        aria-hidden="true"
        className={pisca(3)}
        style={{
          ...em(ox + (i % dcols) * dgx, py + Math.floor(i / dcols) * dgy, dd, dd),
          ...azul,
          borderRadius: '50%',
        }}
      />,
    )

  return (
    <div ref={medida}>
      <QuadroI largura={W} altura={H}>
        <TextoV tamanho={L.head.fs} style={em(L.head.x, L.head.y)}>
          O número <b style={{ fontSize: L.head.fs + 4 }}>{exploradorMilhar(numero)}</b> ganha mais
          1.
        </TextoV>
        <div role="list" aria-label="Quadro de milhares, centenas, dezenas e unidades">
          {NOMES_MCDU.map((nome, i) => {
            const v = vals[i] ?? 0
            const dez = v >= 10
            const luz = marks.has(`coluna-${i}`)
            return (
              <div key={nome} role="listitem" aria-label={`${nome}: ${v}`}>
                <span
                  aria-hidden="true"
                  style={{
                    ...BALOO,
                    ...em(cx(i), L.dy, K.w),
                    textAlign: 'center',
                    fontSize: L.dfs,
                    color: dez ? COR.vermelho : COR.noite,
                  }}
                >
                  {v}
                </span>
                <span
                  aria-hidden="true"
                  data-fg-coluna={i}
                  className={cn(luz && 'fg-agora')}
                  style={{
                    ...em(cx(i), K.y, K.w, K.h),
                    borderRadius: retrato ? 14 : 18,
                    background: dez || luz ? COR.amareloClaro : '#fff',
                    boxShadow: `0 0 0 3px ${dez || luz ? '#e8a317' : COR.azulClaro}`,
                  }}
                />
                <RotuloV
                  tamanho={L.nfs}
                  style={{ ...em(cx(i), L.ny, K.w), textAlign: 'center', zIndex: 1 }}
                >
                  {nome}
                </RotuloV>
              </div>
            )
          })}
        </div>
        {pecas}
        {verBotoes ? (
          <>
            <AcaoI
              onClick={porPonto}
              disabled={disabled}
              largura={L.botao.w}
              altura={L.botao.h}
              fonte={L.botao.fs}
              style={em(L.botao.x, L.botao.y[0])}
            >
              Pôr 1 ponto
            </AcaoI>
            <AcaoI
              primario
              onClick={trocar}
              disabled={disabled}
              largura={L.botao.w}
              altura={L.botao.h}
              fonte={L.botao.fs}
              style={em(L.botao.x, L.botao.y[1])}
            >
              Trocar 10 por 1
            </AcaoI>
          </>
        ) : null}
        {verCartas ? (
          <>
            <TextoV tamanho={L.cartas.lfs} style={em(L.cartas.x, L.cartas.ly)}>
              Quanto ficou?
            </TextoV>
            <CartasV
              options={config.options ?? []}
              value={play.answer ?? null}
              disabled={disabled || verPorque}
              marks={marks}
              onPick={(answer) => onPlay({ ...play, answer })}
              label="Quanto ficou?"
              largura={L.cartas.w}
              altura={L.cartas.h}
              fonte={L.cartas.fs}
              colunas={2}
              gap={L.cartas.gap}
              texto={exploradorMilhar}
              style={{ ...em(L.cartas.x, L.cartas.y), zIndex: 30 }}
            />
          </>
        ) : null}
        {decidiu ? null : (
          <div style={{ ...em(L.placa.x, L.placa.y, L.placa.w), zIndex: 35 }}>
            <PlacaConferir
              placa={placa}
              disabled={disabled}
              onResponder={responder}
              className="[&_button]:whitespace-nowrap"
            />
          </div>
        )}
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

// ── Brinquedo do cartão: a árvore que brota ──────────────────────────────────────────────

const BROTA = {
  largo: {
    texto: { x: 36, y: 10, fs: 26 },
    cx: [196, 576, 956],
    cy: 58,
    cw: 140,
    ch: 120,
    fs: 72,
    lw: 150,
    lh: 90,
    lfs: 52,
    ly: [268, 268],
    conta: { x: 300, y: 400, w: 552, fs: 30, big: 48 },
    x: 40,
  },
  celular: {
    texto: { x: 12, y: 6, fs: 18 },
    cx: [52, 174, 294],
    cy: 36,
    cw: 96,
    ch: 96,
    fs: 56,
    lw: 100,
    lh: 56,
    lfs: 34,
    ly: [186, 256],
    conta: { x: 12, y: 352, w: 342, fs: 24, big: 34 },
    x: 30,
  },
} as const

function ArvoreQueBrota({
  config,
  play,
  disabled,
  mode = 'play',
  onPlay,
  onSay,
}: ExploradorGameProps<'naofalta'>) {
  const [medida, retrato] = useRetrato()
  const L = retrato ? BROTA.celular : BROTA.largo
  const W = retrato ? W_CEL : W_LARGO
  const digits = config.digits ?? [0, 3, 4]
  const frente = play.frente ?? []
  const [zeroNao, setZeroNao] = useState(false)
  const [treme, tremer] = usePiscada<number>(700)
  const parado = disabled || mode === 'still'
  const total = digits.filter((d) => d !== 0).length

  function tocar(d: number) {
    if (parado) return
    if (d === 0) {
      setZeroNao(true)
      tremer(0)
      return onSay('Zero na frente não vale.')
    }
    const [a, b] = naofaltaGalho(digits, d)
    if (frente.includes(d)) return onSay(`Com ${d} na frente: ${a} e ${b}.`)
    const next = [...frente, d]
    onPlay({ ...play, frente: next })
    if (next.length >= total) onSay('Quatro números! Volte ao cartão e escolha.')
    else onSay(`Com ${d} na frente: ${a} e ${b}. Dois números.`)
  }

  const galhos: string[] = []
  const folhas: ReactNode[] = []
  let acesas = 0
  digits.forEach((d, i) => {
    const cx = L.cx[i] ?? 0
    const on = frente.includes(d)
    const by = L.cy + L.ch
    const ns = naofaltaGalho(digits, d)
    const xs = retrato ? [cx - 34, cx - 34] : [cx - 160, cx + 10]
    if (retrato) {
      const sx = cx - 46
      const lx = cx - 34
      const y0 = (L.ly[0] ?? 0) + L.lh / 2
      const y1 = (L.ly[1] ?? 0) + L.lh / 2
      galhos.push(`M${cx} ${by} V${by + 20} H${sx} V${y1} M${sx} ${y0} H${lx} M${sx} ${y1} H${lx}`)
    } else
      ns.forEach((_, k) => {
        galhos.push(`M${cx} ${by} L${(xs[k] ?? 0) + L.lw / 2} ${L.ly[k] ?? 0}`)
      })
    ns.forEach((n, k) => {
      if (on && d !== 0) acesas++
      const zero = d === 0
      folhas.push(
        <span
          key={n}
          role="listitem"
          aria-label={zero ? '0 na frente: não vale' : on ? String(n) : `Lugar vazio do ${d}`}
          className={cn(zero && zeroNao && treme === 0 && 'fg-agora', on && !zero && 'fg-pop')}
          style={{
            ...BALOO,
            ...em(xs[k] ?? 0, L.ly[k] ?? 0, L.lw, L.lh),
            boxSizing: 'border-box',
            borderRadius: 16,
            display: 'grid',
            placeItems: 'center',
            fontSize: L.lfs,
            textDecoration: zero ? 'line-through' : 'none',
            textDecorationThickness: 3,
            background: zero ? COR.vermelhoClaro : on ? COR.verdeClaro : 'rgba(255,255,255,.7)',
            border: zero
              ? '3px dashed #e8a59f'
              : on
                ? `3px solid ${COR.verde}`
                : `3px dashed ${COR.azulLinha}`,
            color: zero ? COR.vermelhoEscuro : COR.noite,
          }}
        >
          {zero ? '0 _ _' : on ? n : ''}
        </span>,
      )
    })
  })

  return (
    <div ref={medida}>
      <QuadroI largura={W} altura={H}>
        <TextoV tamanho={L.texto.fs} style={{ ...em(L.texto.x, L.texto.y, W - 2 * L.texto.x) }}>
          {retrato
            ? 'Toque na carta que vai na frente.'
            : 'Toque na carta que vai na frente. Os galhos mostram os números.'}
        </TextoV>
        <svg
          aria-hidden="true"
          width={W}
          height={H}
          style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}
        >
          <path
            d={galhos.join(' ')}
            fill="none"
            stroke={COR.ilha}
            strokeWidth={retrato ? 3 : 4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {digits.map((d, i) => {
          const on = frente.includes(d)
          const nao = d === 0 && zeroNao
          return (
            <button
              key={d}
              type="button"
              aria-label={`Carta ${d}${d === 0 ? '' : ' na frente'}`}
              aria-pressed={on}
              disabled={parado}
              onClick={() => tocar(d)}
              className={cn('active:translate-y-1', treme === d && 'fg-wrong')}
              style={{
                ...BALOO,
                ...em((L.cx[i] ?? 0) - L.cw / 2, L.cy, L.cw, L.ch),
                borderRadius: 22,
                fontSize: L.fs,
                color: COR.noite,
                background: nao ? COR.vermelhoClaro : on ? COR.verdeClaro : '#fff',
                boxShadow: nao
                  ? `0 0 0 4px ${COR.vermelho}, 0 6px 0 4px ${COR.vermelhoEscuro}`
                  : on
                    ? `0 0 0 5px ${COR.verde}, 0 7px 0 5px ${COR.verdeEscuro}`
                    : CARTA_SOMBRA,
              }}
            >
              {d}
              {nao ? (
                <span style={{ position: 'absolute', right: 6, top: 6 }}>
                  <XVermelho tamanho={L.x} />
                </span>
              ) : null}
            </button>
          )
        })}
        <div role="list" aria-label="Galhos da árvore">
          {folhas}
        </div>
        <TextoV
          tamanho={L.conta.fs}
          style={{ ...em(L.conta.x, L.conta.y, L.conta.w), textAlign: 'center' }}
        >
          Números: <b style={{ fontSize: L.conta.big }}>{acesas}</b>
        </TextoV>
      </QuadroI>
    </div>
  )
}

// ── Cartão (rodada 3) ────────────────────────────────────────────────────────────────────

/** A figura do cartão: as três cartas e as casas C, D, U vazias (largo e em pé, do protótipo). */
export function NaoFaltaCartao({ digits }: Readonly<{ digits: readonly number[] }>) {
  const [medida, retrato] = useRetrato()
  const lista = digits.join(', ').replace(/, (\d)$/, ' e $1')
  const q = `Com as cartas ${lista}, quantos números de três algarismos, sem repetir carta, dá para formar?`
  const aria = `${q} As cartas ${lista} e as casas das centenas, dezenas e unidades, vazias.`
  const texto = { fontFamily: 'Nunito, sans-serif', fontWeight: 900 } as const
  const algarismo = {
    fontFamily: "'Baloo 2', sans-serif",
    fontWeight: 800,
  } as const
  if (retrato)
    return (
      <div ref={medida}>
        <svg role="img" aria-label={aria} viewBox="0 0 342 236" className="h-auto w-full">
          <rect width="342" height="236" rx="18" fill={COR.fundo} />
          {[
            `Com as cartas ${lista}, quantos números`,
            'de três algarismos, sem repetir carta,',
            'dá para formar?',
          ].map((linha, i) => (
            <text
              key={linha}
              x="171"
              y={22 + i * 21}
              textAnchor="middle"
              {...texto}
              fontSize="15"
              fill={COR.tinta}
            >
              {linha}
            </text>
          ))}
          {digits.map((d, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: as três cartas fixas
            <g key={i} transform={`translate(${40 + i * 100} 80)`}>
              <rect width="62" height="78" rx="14" fill="#fff" stroke={COR.tinta} strokeWidth="3" />
              <text x="31" y="56" textAnchor="middle" {...algarismo} fontSize="48" fill={COR.noite}>
                {d}
              </text>
            </g>
          ))}
          {['C', 'D', 'U'].map((l, i) => (
            <g key={l} transform={`translate(${30 + i * 100} 174)`}>
              <rect
                width="82"
                height="54"
                rx="12"
                fill={COR.fundo}
                stroke={COR.azul}
                strokeWidth="3"
                strokeDasharray="8 6"
              />
              <text x="41" y="35" textAnchor="middle" {...texto} fontSize="20" fill={COR.noite}>
                {l}
              </text>
            </g>
          ))}
        </svg>
      </div>
    )
  return (
    <div ref={medida}>
      <svg role="img" aria-label={aria} viewBox="0 0 1104 262" className="h-auto w-full">
        <rect width="1104" height="262" rx="22" fill={COR.fundo} />
        <text x="552" y="40" textAnchor="middle" {...texto} fontSize="26" fill={COR.tinta}>
          {`Com as cartas ${lista}, quantos números de três algarismos,`}
        </text>
        <text x="552" y="76" textAnchor="middle" {...texto} fontSize="26" fill={COR.tinta}>
          sem repetir carta, dá para formar?
        </text>
        {digits.map((d, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: as três cartas fixas
          <g key={i} transform={`translate(${140 + i * 140} 100)`}>
            <rect width="110" height="130" rx="20" fill="#fff" stroke={COR.tinta} strokeWidth="3" />
            <text x="55" y="96" textAnchor="middle" {...algarismo} fontSize="80" fill={COR.noite}>
              {d}
            </text>
          </g>
        ))}
        <path d="M580 165 h40" stroke={COR.cinzaTexto} strokeWidth="4" strokeLinecap="round" />
        <path
          d="M610 153 l14 12 -14 12"
          fill="none"
          stroke={COR.cinzaTexto}
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {NOME_CASA.map((n, i) => (
          <g key={n} transform={`translate(${640 + i * 140} 100)`}>
            <rect
              width="120"
              height="112"
              rx="18"
              fill={COR.fundo}
              stroke={COR.azul}
              strokeWidth="3"
              strokeDasharray="10 8"
            />
            <text x="60" y="142" textAnchor="middle" {...texto} fontSize="22" fill={COR.noite}>
              {n}
            </text>
          </g>
        ))}
      </svg>
    </div>
  )
}
