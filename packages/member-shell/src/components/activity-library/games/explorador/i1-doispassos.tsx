'use client'

import {
  doispassosAchou,
  doispassosLugares,
  doispassosTeo,
  doispassosTeoErro,
} from '@sistemazero/core/activity-games/explorador/i1'
import { type ReactNode, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import { AcaoI, CartasI, QuadroI, RotuloI } from './i1-pecas'
import { ANEL_ACESO, BALOO, COR, em, NUNITO, useRetrato } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * I04 · Histórias em dois passos (protótipo `I04-DoisPassos`, largo e celular). R1: a fila de
 * crianças (no celular, 3 linhas de 5 ligadas pela trilha) e as etiquetas do Dedé e da
 * Debinha: arrastar (ou tocar e tocar) para os lugares; tocar numa criança conta a partir da ponta
 * mais perto. Com os dois certos, quem está entre acende e as cartas aparecem. R2: a barra da Lia
 * e a do Téo, montada com peças de 10 e de 1 (tocar na barra do Téo devolve a última); com a barra
 * certa, “Juntar as barras” e as cartas. Brinquedo do cartão: caixas iguais com − e +.
 */
export function DoisPassosView(props: ExploradorGameProps<'doispassos'>) {
  if (props.config.stage === 'desenho') return <Barras {...props} />
  if (props.config.stage === 'brinquedo') return <Caixas {...props} />
  return <Fila {...props} />
}

const FOTO = { dede: '/ilustra/dede-flat.webp', debinha: '/ilustra/debinha-flat.webp' } as const
const NOME = { dede: 'Dedé', debinha: 'Debinha' } as const
type Quem = keyof typeof FOTO

function Crianca({ roupa }: Readonly<{ roupa: string }>) {
  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 64 72"
      aria-hidden="true"
      style={{ display: 'block' }}
    >
      <circle cx="32" cy="18" r="13" fill="#f2c9a0" stroke={COR.tinta} strokeWidth="3" />
      <path d="M19 15 Q32 0 45 15" fill="#5a3b22" />
      <path
        d="M12 68 L12 46 Q12 33 32 33 Q52 33 52 46 L52 68 Z"
        fill={roupa}
        stroke={COR.tinta}
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </svg>
  )
}

// ── R1: a fila ───────────────────────────────────────────────────────────────────────────

const FILA = {
  largo: {
    W: 1152,
    H: 480,
    q: { x: 28, y: 12, w: 1090, fs: 28 },
    kw: 66,
    kh: 92,
    tag: 62,
    tagDy: 50,
    esq: { x: 32, y: 318 },
    dir: { x: 1040, y: 318 },
    rot: 18,
    tags: { y: 388, x: [226, 456], w: 210, h: 70, foto: 58, fs: 24 },
    cartas: { x: 676, y: 378, w: 100, h: 90, fs: 46, gap: 14 },
    num: 30,
  },
  celular: {
    W: 366,
    H: 520,
    q: { x: 8, y: 4, w: 350, fs: 17 },
    kw: 64,
    kh: 72,
    tag: 56,
    tagDy: 34,
    esq: { x: 8, y: 72 },
    dir: { x: 288, y: 422 },
    rot: 14,
    tags: { y: 448, x: [10, 192], w: 164, h: 64, foto: 52, fs: 20 },
    cartas: { x: 8, y: 452, w: 80, h: 64, fs: 36, gap: 10 },
    num: 26,
  },
} as const

const ordinal = (n: number, quem: Quem) => `${n}${quem === 'dede' ? 'º' : 'ª'}`

function Fila({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
}: ExploradorGameProps<'doispassos'>) {
  const [medida, retrato] = useRetrato()
  const L = retrato ? FILA.celular : FILA.largo
  const parado = disabled || mode === 'still'
  const line = config.line ?? 15
  const alvo = doispassosLugares(config)
  const tags = play.tags ?? { dede: null, debinha: null }
  const ok2 = doispassosAchou(config, play)
  const [sel, setSel] = useState<Quem | null>(null)
  const [cont, setCont] = useState<number | null>(null)
  const [ruim, setRuim] = useState<Quem | null>(null)
  const meio = Math.floor((line - 1) / 2)

  const kidPos = (i: number) =>
    retrato ? { x: 7 + (i % 5) * 72, y: 118 + Math.floor(i / 5) * 112 } : { x: 36 + i * 72, y: 200 }
  const tagPos = (quem: Quem) => {
    const i = tags[quem]
    if (i === null) {
      const j = quem === 'dede' ? 0 : 1
      return { x: L.tags.x[j] ?? 0, y: L.tags.y, w: L.tags.w, h: L.tags.h, solta: true }
    }
    const p = kidPos(i)
    return { x: p.x + (L.kw - L.tag) / 2, y: p.y - L.tagDy, w: L.tag, h: L.tag, solta: false }
  }

  function porTag(quem: Quem, i: number) {
    if (parado) return
    const outro: Quem = quem === 'dede' ? 'debinha' : 'dede'
    if (tags[outro] === i) return onSay('Esse lugar já tem etiqueta.')
    const next = { ...tags, [quem]: i }
    setSel(null)
    onPlay({ ...play, tags: next, answer: null })
    if (i === alvo[quem]) {
      if (ruim === quem) setRuim(null)
      if (next[outro] === alvo[outro])
        return onSay('Achou os dois! Agora conte só quem está entre eles. Quantas crianças?')
      return onSay(
        quem === 'dede'
          ? `Isso! O Dedé é o ${ordinal(config.dede ?? 1, 'dede')} da esquerda.`
          : `Isso! A Debinha é a ${ordinal(config.debinha ?? 1, 'debinha')} da direita.`,
      )
    }
    setRuim(quem)
    const n = quem === 'dede' ? (config.dede ?? 1) : (config.debinha ?? 1)
    const contagem = Array.from({ length: n }, (_, k) => k + 1).join(', ')
    if (quem === 'debinha')
      onSay(
        i === n - 1
          ? `A Debinha é a ${ordinal(n, quem)} da DIREITA: comece pela outra ponta.`
          : `A Debinha é a ${ordinal(n, quem)} da direita: conte ${contagem} a partir da direita.`,
      )
    else
      onSay(
        i === line - n
          ? `O Dedé é o ${ordinal(n, quem)} da ESQUERDA: comece pela outra ponta.`
          : `O Dedé é o ${ordinal(n, quem)} da esquerda: conte ${contagem} a partir da esquerda.`,
      )
  }
  function tocarKid(i: number) {
    if (parado) return
    if (sel) return porTag(sel, i)
    const esq = i <= meio
    setCont(i)
    onSay(`${esq ? i + 1 : line - i}, da ${esq ? 'esquerda' : 'direita'}.`)
  }
  function tocarTag(quem: Quem) {
    if (parado) return
    if (sel === quem) return setSel(null)
    setSel(quem)
    onSay(`Agora toque na criança onde ${quem === 'dede' ? 'o Dedé' : 'a Debinha'} está.`)
  }
  const drag = useFaiscaDrag(
    (item, target) => {
      if ((item === 'dede' || item === 'debinha') && target.startsWith('kid-'))
        porTag(item, Number(target.slice(4)))
    },
    { pode: (_item, alvo) => alvo.startsWith('kid-') },
  )

  const trilha = (() => {
    if (!retrato) return `M${36 + 33} ${200 + 64} L${36 + (line - 1) * 72 + 33} ${200 + 64}`
    const y = (r: number) => 118 + r * 112 + 44
    const xa = 7 + 32
    const xb = 7 + 4 * 72 + 32
    const linhas = Math.ceil(line / 5)
    // Como no protótipo: cada linha da esquerda para a direita; entre as linhas, a trilha desce
    // pela direita, volta pela esquerda e entra na linha de baixo.
    let d = `M${xa} ${y(0)}`
    for (let r = 0; r < linhas; r++) {
      d += ` L${xb} ${y(r)}`
      if (r < linhas - 1)
        d += ` Q${xb + 22} ${y(r)} ${xb + 22} ${y(r) + 28} L${xb + 22} ${y(r) + 40} Q${xb + 22} ${y(r) + 56} ${xb} ${y(r) + 56} L${xa} ${y(r) + 56} Q${xa - 26} ${y(r) + 56} ${xa - 26} ${y(r) + 84} Q${xa - 26} ${y(r + 1)} ${xa} ${y(r + 1)}`
    }
    return d
  })()
  const acesoEntre = marks.has('entre')
  const kids = Array.from({ length: line }, (_, i) => {
    const p = kidPos(i)
    const lit = ok2 && i > alvo.dede && i < alvo.debinha
    const tem: Quem | null = tags.dede === i ? 'dede' : tags.debinha === i ? 'debinha' : null
    const certo = tem !== null && i === alvo[tem]
    const esq = cont !== null && cont <= meio
    const contado = cont !== null && (esq ? i <= cont : i >= cont)
    const n = esq ? i + 1 : line - i
    return (
      <button
        // biome-ignore lint/suspicious/noArrayIndexKey: a criança na posição da fila
        key={i}
        type="button"
        data-fg-drop={`kid-${i}`}
        aria-label={`Criança ${i + 1} a partir da esquerda${tem ? `, com a etiqueta ${tem === 'dede' ? 'do Dedé' : 'da Debinha'}` : ''}`}
        disabled={parado}
        onClick={() => tocarKid(i)}
        className={cn(lit && acesoEntre && 'fg-wrong')}
        style={{
          ...em(p.x, p.y, L.kw, L.kh),
          padding: 2,
          boxSizing: 'border-box',
          borderRadius: 16,
          background: lit
            ? COR.amareloClaro
            : tem && !certo
              ? COR.vermelhoClaro
              : certo
                ? COR.verdeClaro
                : 'transparent',
          boxShadow: lit
            ? '0 0 0 3px #e8a317, 0 0 14px 2px rgba(255,192,46,.7)'
            : sel
              ? `0 0 0 2px ${COR.amarelo}`
              : 'none',
        }}
      >
        <Crianca roupa={lit ? COR.amarelo : '#7ea0ee'} />
        {contado ? (
          <span
            aria-hidden="true"
            style={{
              ...BALOO,
              position: 'absolute',
              right: -6,
              bottom: -8,
              minWidth: L.num,
              height: L.num,
              padding: '0 4px',
              boxSizing: 'border-box',
              borderRadius: 999,
              background: COR.amareloClaro,
              boxShadow: `0 0 0 2px ${COR.tinta}`,
              display: 'grid',
              placeItems: 'center',
              fontSize: retrato ? 16 : 19,
              color: COR.tinta,
            }}
          >
            {n}
          </span>
        ) : null}
      </button>
    )
  })
  const etiquetas = (['dede', 'debinha'] as const).map((quem) => {
    const P = tagPos(quem)
    const b = drag.bind(quem, parado)
    const arrastando = drag.dragging === quem
    const posto = tags[quem] !== null
    const certo = posto && tags[quem] === alvo[quem]
    return (
      <button
        key={quem}
        type="button"
        aria-label={`Etiqueta ${quem === 'dede' ? 'do Dedé' : 'da Debinha'}${posto ? `: na criança ${(tags[quem] ?? 0) + 1}` : ''}. Arraste ou toque e depois toque na criança.`}
        disabled={parado}
        onPointerDown={b.onPointerDown}
        onPointerMove={b.onPointerMove}
        onPointerUp={b.onPointerUp}
        onPointerCancel={b.onPointerCancel}
        onClick={drag.tap(() => tocarTag(quem))}
        className={cn(ruim === quem && 'fg-wrong')}
        style={{
          ...em(P.x, P.y, P.w, P.h),
          padding: '0 0 0 2px',
          borderRadius: 18,
          background: '#fff',
          boxShadow:
            sel === quem
              ? `0 0 0 5px ${COR.amarelo}, 0 6px 0 5px ${COR.amareloEscuro}`
              : posto && !certo
                ? `0 0 0 4px ${COR.vermelho}, 0 5px 0 4px ${COR.vermelhoEscuro}`
                : certo
                  ? `0 0 0 4px ${COR.verde}, 0 5px 0 4px ${COR.verdeEscuro}`
                  : `0 0 0 3px ${COR.azulLinha}, 0 6px 0 3px #7ea0ee`,
          cursor: 'grab',
          touchAction: 'none',
          zIndex: arrastando ? 50 : 25,
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          transform: arrastando ? b.style?.transform : undefined,
        }}
      >
        <span
          aria-hidden="true"
          style={{
            flex: 'none',
            width: P.solta ? L.tags.foto : L.tag - 6,
            height: P.solta ? L.tags.foto : L.tag - 6,
            borderRadius: 14,
            overflow: 'hidden',
            background: COR.azulClaro,
          }}
        >
          <img
            src={FOTO[quem]}
            alt=""
            draggable={false}
            style={{ width: '100%', height: `${190}%`, objectFit: 'cover', objectPosition: 'top' }}
          />
        </span>
        {P.solta ? (
          <span
            aria-hidden="true"
            style={{ ...BALOO, flex: 'none', fontSize: L.tags.fs, color: COR.noite }}
          >
            {NOME[quem]}
          </span>
        ) : null}
      </button>
    )
  })
  const C = L.cartas
  return (
    <div ref={medida}>
      <QuadroI largura={L.W} altura={L.H} corte={retrato ? 64 : 0}>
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
          {`O Dedé é o ${ordinal(config.dede ?? 1, 'dede')} da esquerda. A Debinha é a ${ordinal(config.debinha ?? 1, 'debinha')} da direita. Quantas crianças há entre eles?`}
        </span>
        <svg
          aria-hidden="true"
          width={L.W}
          height={L.H}
          viewBox={`0 0 ${L.W} ${L.H}`}
          style={{ ...em(0, 0), pointerEvents: 'none' }}
        >
          <path
            d={trilha}
            stroke={COR.azulClaro}
            strokeWidth={retrato ? 10 : 14}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {(
          [
            ['esquerda', L.esq],
            ['direita', L.dir],
          ] as const
        ).map(([t, p]) => (
          <span
            key={t}
            aria-hidden="true"
            style={{
              ...NUNITO,
              ...em(p.x, p.y),
              padding: '2px 10px',
              borderRadius: 999,
              background: COR.noite,
              color: '#fff',
              fontSize: L.rot,
            }}
          >
            {t}
          </span>
        ))}
        {kids}
        {etiquetas}
        {ok2 ? (
          <CartasI
            options={config.options ?? []}
            value={play.answer ?? null}
            disabled={parado}
            marks={marks}
            onPick={(answer) => onPlay({ ...play, answer })}
            label="Quantas crianças há entre eles?"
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

// ── R2: as barras da Lia e do Téo ────────────────────────────────────────────────────────

const BARRAS = {
  largo: {
    W: 1152,
    H: 500,
    q: { x: 28, y: 12, w: 1090, fs: 28 },
    x0: 136,
    u: 12,
    uj: 12,
    lb: 100,
    tr: 172,
    trh: 72,
    teoW: 1000,
    jb: 270,
    bh: 44,
    fl: 26,
    banco: {
      x: 136,
      ty: 372,
      y: 408,
      dez: [300, 88],
      um: [180, 88],
      dx: 320,
      pw: [140, 18],
      ph: 22,
      fs: 32,
    },
    juntar: { x: 136, y: 374, w: 380 },
    cartas: { x: 136, y: 374, w: 120, h: 96, fs: 50, gap: 16 },
  },
  celular: {
    W: 366,
    H: 500,
    q: { x: 8, y: 4, w: 350, fs: 17 },
    x0: 12,
    u: 7,
    uj: 4,
    lb: 100,
    tr: 164,
    trh: 64,
    teoW: 358,
    jb: 270,
    bh: 34,
    fl: 18,
    banco: {
      x: 8,
      ty: 332,
      y: 360,
      dez: [200, 76],
      um: [136, 76],
      dx: 214,
      pw: [100, 14],
      ph: 16,
      fs: 26,
    },
    juntar: { x: 8, y: 342, w: 350 },
    cartas: { x: 8, y: 342, w: 80, h: 64, fs: 36, gap: 10 },
  },
} as const

const riscado = (u: number) =>
  `repeating-linear-gradient(90deg, transparent 0 ${u - 1.5}px, rgba(15,26,51,.55) ${u - 1.5}px ${u}px)`

function Barras({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
}: ExploradorGameProps<'doispassos'>) {
  const [medida, retrato] = useRetrato()
  const L = retrato ? BARRAS.celular : BARRAS.largo
  const parado = disabled || mode === 'still'
  const lia = config.lia ?? 35
  const more = config.more ?? 12
  const teo = play.teo ?? []
  const tot = doispassosTeo(play)
  const pronto = doispassosTeoErro(config, tot) === null
  const junto = Boolean(play.juntou)

  function porPeca(v: 10 | 1) {
    if (parado || pronto) return
    if (tot + v > 59) return onSay('Não cabe mais na barra.')
    onPlay({ ...play, teo: [...teo, v] })
    if (tot + v === lia + more) onSay(`O Téo tem ${lia + more}! Agora junte as barras.`)
    else onSay(String(tot + v))
  }
  function tirarPeca() {
    if (parado) return
    if (pronto) return onSay(`A barra do Téo já está pronta: ${tot}.`)
    if (!teo.length) return onSay('Toque nas peças para montar a barra do Téo.')
    onPlay({ ...play, teo: teo.slice(0, -1) })
  }
  function juntar() {
    if (parado) return
    onPlay({ ...play, juntou: true })
    onSay('Uma barra só: a Lia e o Téo juntos. Quantas figurinhas?')
  }
  const drag = useFaiscaDrag((item, target) => {
    if (target === 'teo' && (item === 'dez' || item === 'um')) porPeca(item === 'dez' ? 10 : 1)
  })

  /** As peças de uma barra (no celular, os quadradinhos seguidos viram um pedaço riscado). */
  const barra = (
    pecas: readonly number[],
    x: number,
    y: number,
    cor: string,
    u: number,
    chave: string,
  ) => {
    const out: { x: number; w: number; dez: boolean }[] = []
    let xx = x
    for (const v of pecas) {
      const ult = out[out.length - 1]
      if (v === 1 && u < 8 && ult && !ult.dez) ult.w += u
      else out.push({ x: xx, w: v * u, dez: v === 10 })
      xx += v * u
    }
    return out.map((p, i) => (
      <span
        // biome-ignore lint/suspicious/noArrayIndexKey: as peças na ordem em que entraram
        key={`${chave}-${i}`}
        aria-hidden="true"
        style={{
          ...em(p.x, y, p.w, L.bh),
          boxSizing: 'border-box',
          borderRadius: 4,
          backgroundColor: cor,
          border: `2px solid ${COR.tinta}`,
          backgroundImage: p.dez || u < 8 ? riscado(u) : undefined,
          pointerEvents: 'none',
          zIndex: 4,
        }}
      />
    ))
  }
  const pecasLia = [
    ...Array.from({ length: Math.floor(lia / 10) }, () => 10),
    ...Array.from({ length: lia % 10 }, () => 1),
  ]
  const laranja = pronto ? '#18b26a' : COR.laranja
  const yTeo = L.tr + (L.trh - L.bh) / 2
  const mx = L.x0 + lia * L.u
  const acesoTeo = marks.has('teo')
  const rotulos: ReactNode[] = retrato
    ? [
        <RotuloI
          key="l"
          tamanho={L.fl}
          cor={COR.azulEscuro}
          style={{ ...BALOO, ...em(8, 78) }}
        >{`Lia: ${lia}`}</RotuloI>,
        <RotuloI
          key="t"
          tamanho={L.fl}
          cor={pronto ? COR.verdeEscuro : '#c2410c'}
          style={{ ...BALOO, ...em(8, 142) }}
        >{`Téo: ${tot}`}</RotuloI>,
      ]
    : [
        <RotuloI
          key="l"
          tamanho={L.fl}
          cor={COR.azulEscuro}
          style={{ ...BALOO, ...em(28, L.lb + 8) }}
        >
          Lia
        </RotuloI>,
        <RotuloI
          key="t"
          tamanho={L.fl}
          cor={pronto ? COR.verdeEscuro : '#c2410c'}
          style={{ ...BALOO, ...em(28, L.tr + L.trh / 2 - 13), zIndex: 5 }}
        >
          Téo
        </RotuloI>,
        <RotuloI
          key="l2"
          tamanho={L.fl}
          cor={COR.azulEscuro}
          style={{ ...BALOO, ...em(mx + 12, L.lb + 8) }}
        >
          {String(lia)}
        </RotuloI>,
        tot ? (
          <RotuloI
            key="t2"
            tamanho={L.fl}
            cor={pronto ? COR.verdeEscuro : '#c2410c'}
            style={{ ...BALOO, ...em(L.x0 + tot * L.u + 12, L.tr + L.trh / 2 - 13), zIndex: 5 }}
          >
            {String(tot)}
          </RotuloI>
        ) : null,
      ]
  if (junto)
    rotulos.push(
      retrato ? (
        <RotuloI key="j" tamanho={L.fl} style={{ ...BALOO, ...em(8, 248) }}>
          Juntos: ?
        </RotuloI>
      ) : (
        <RotuloI key="j" tamanho={L.fl} style={{ ...BALOO, ...em(16, L.jb + 8) }}>
          Juntos
        </RotuloI>
      ),
    )
  const B = L.banco
  const banco = (['dez', 'um'] as const).map((id) => {
    const b = drag.bind(id, parado)
    const arrastando = drag.dragging === id
    const [w, h] = id === 'dez' ? B.dez : B.um
    return (
      <button
        key={id}
        type="button"
        aria-label={
          id === 'dez'
            ? 'Barra de 10: toque para pôr na barra do Téo'
            : 'Quadradinho de 1: toque para pôr na barra do Téo'
        }
        disabled={parado}
        onPointerDown={b.onPointerDown}
        onPointerMove={b.onPointerMove}
        onPointerUp={b.onPointerUp}
        onPointerCancel={b.onPointerCancel}
        onClick={drag.tap(() => porPeca(id === 'dez' ? 10 : 1))}
        className="active:translate-y-1"
        style={{
          ...BALOO,
          ...em(B.x + (id === 'dez' ? 0 : B.dx), B.y, w, h),
          borderRadius: 20,
          background: '#fff',
          boxShadow: `0 0 0 3px ${COR.azulLinha}, 0 6px 0 3px ${COR.azulLinha}`,
          cursor: 'grab',
          touchAction: 'none',
          zIndex: arrastando ? 50 : 20,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          fontSize: B.fs,
          color: COR.noite,
          transform: arrastando ? b.style?.transform : undefined,
        }}
      >
        <span
          aria-hidden="true"
          style={{
            flex: 'none',
            width: id === 'dez' ? B.pw[0] : B.pw[1],
            height: B.ph,
            borderRadius: 3,
            backgroundColor: COR.laranja,
            boxShadow: `0 0 0 2px ${COR.tinta}`,
            backgroundImage: id === 'dez' ? riscado(B.pw[0] / 10) : undefined,
          }}
        />
        {id === 'dez' ? '10' : '1'}
      </button>
    )
  })
  return (
    <div ref={medida}>
      <QuadroI largura={L.W} altura={L.H} corte={retrato ? 70 : 0}>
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
          {`A Lia tem ${lia} figurinhas. O Téo tem ${more} a mais que a Lia. Quantas eles têm juntos?`}
        </span>
        {rotulos}
        <button
          type="button"
          data-fg-drop="teo"
          aria-label={`Barra do Téo com ${tot}. Toque para tirar a última peça.`}
          disabled={parado}
          onClick={tirarPeca}
          className={cn(acesoTeo && 'fg-wrong')}
          style={{
            ...em(L.x0 - 8, L.tr, L.teoW, L.trh),
            borderRadius: 16,
            background: pronto ? '#e3f6ec' : '#fff',
            boxShadow: acesoTeo
              ? ANEL_ACESO
              : pronto
                ? `0 0 0 3px ${COR.verde}`
                : '0 0 0 3px #ffd2b3, 0 5px 0 3px #ffd2b3',
          }}
        />
        {barra(pecasLia, L.x0, L.lb, '#4f82f7', L.u, 'lia')}
        {barra(teo, L.x0, yTeo, laranja, L.u, 'teo')}
        {junto ? barra(pecasLia, L.x0, L.jb, '#4f82f7', L.uj, 'jl') : null}
        {junto ? barra(teo, L.x0 + lia * L.uj, L.jb, laranja, L.uj, 'jt') : null}
        <span
          aria-hidden="true"
          style={{
            ...em(mx - 2, L.lb - 6, 0, L.tr + L.trh - L.lb + 10),
            borderLeft: `4px dashed ${COR.azulEscuro}`,
            pointerEvents: 'none',
            zIndex: 6,
          }}
        />
        {pronto ? (
          <span
            aria-hidden="true"
            style={{
              ...BALOO,
              ...em(mx, L.tr + L.trh + 6, more * L.u),
              textAlign: 'center',
              fontSize: retrato ? 15 : 20,
              color: COR.azulEscuro,
            }}
          >
            {`${more} a mais`}
          </span>
        ) : null}
        {pronto ? null : (
          <>
            <RotuloI tamanho={retrato ? 15 : 19} style={em(B.x, B.ty)}>
              Toque ou arraste para a barra do Téo:
            </RotuloI>
            {banco}
          </>
        )}
        {pronto && !junto ? (
          <AcaoI
            primario
            onClick={juntar}
            disabled={parado}
            largura={L.juntar.w}
            altura={retrato ? 60 : 68}
            fonte={retrato ? 20 : 22}
            style={em(L.juntar.x, L.juntar.y)}
          >
            Juntar as barras
          </AcaoI>
        ) : null}
        {junto ? (
          <CartasI
            options={config.options ?? []}
            value={play.answer ?? null}
            disabled={parado}
            marks={marks}
            onPick={(answer) => onPlay({ ...play, answer })}
            label="Quantas eles têm juntos?"
            largura={L.cartas.w}
            altura={L.cartas.h}
            fonte={L.cartas.fs}
            gap={L.cartas.gap}
            style={em(L.cartas.x, L.cartas.y)}
          />
        ) : null}
      </QuadroI>
    </div>
  )
}

// ── Brinquedo do cartão: caixas iguais e as balas soltas ─────────────────────────────────

function Bala() {
  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 60 40"
      aria-hidden="true"
      style={{ display: 'block' }}
    >
      <path
        d="M4 8 L16 20 L4 32 Z M56 8 L44 20 L56 32 Z"
        fill={COR.rosa}
        stroke={COR.tinta}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <ellipse
        cx="30"
        cy="20"
        rx="16"
        ry="13"
        fill={COR.rosa}
        stroke={COR.tinta}
        strokeWidth="2.5"
      />
    </svg>
  )
}

const CAIXAS = {
  largo: {
    W: 1152,
    H: 450,
    q: { x: 28, y: 12, w: 1090, fs: 28 },
    x0: 106,
    u: 26,
    by: 138,
    bh: 96,
    t: { x: 28, y: 280, w: 1096, fs: 28 },
    k: { x: 28, y: 332, w: 1096 },
    bs: 88,
    seg: 40,
    sfs: 40,
    m: [40, 70, 68],
    mfs: 24,
  },
  celular: {
    W: 366,
    H: 420,
    q: { x: 8, y: 4, w: 350, fs: 18 },
    x0: 20,
    u: 9,
    by: 132,
    bh: 64,
    t: { x: 8, y: 256, w: 350, fs: 20 },
    k: { x: 8, y: 316, w: 350 },
    bs: 80,
    seg: 26,
    sfs: 24,
    m: [30, 50, 52],
    mfs: 18,
  },
} as const

function Caixas({
  config,
  play,
  disabled,
  mode = 'play',
  onPlay,
  onSay,
}: ExploradorGameProps<'doispassos'>) {
  const [medida, retrato] = useRetrato()
  const L = retrato ? CAIXAS.celular : CAIXAS.largo
  const parado = disabled || mode === 'still'
  const boxes = config.boxes ?? 3
  const loose = config.loose ?? 5
  const total = config.total ?? 26
  const k = play.each ?? 1
  const tot = boxes * k + loose
  const kMax = Math.min(20, Math.ceil((total - loose) / boxes) + 3)

  function mudar(d: number) {
    if (parado) return
    const n = Math.max(1, Math.min(kMax, k + d))
    if (n === k)
      return onSay(d < 0 ? 'Cada caixa tem pelo menos 1 bala.' : `Assim passa muito do ${total}.`)
    const t = boxes * n + loose
    onPlay({ ...play, each: n })
    if (t === total)
      onSay(
        `${['', 'Uma', 'Duas', 'Três', 'Quatro', 'Cinco'][boxes]} caixas de ${n} e mais ${loose}: ${total}! Volte ao cartão e escolha.`,
      )
    else if (t > total) onSay(`Passou da marca do ${total}: ${t} balas. Tire uma de cada caixa.`)
    else onSay(`${n} em cada caixa: ${t} balas.`)
  }
  const corte = Math.round(L.bh * 0.28)
  const segs = Array.from({ length: boxes }, (_, i) => (
    <span
      // biome-ignore lint/suspicious/noArrayIndexKey: as caixas iguais, na ordem
      key={i}
      aria-hidden="true"
      style={{
        ...BALOO,
        ...em(L.x0 + i * k * L.u, L.by, k * L.u, L.bh),
        boxSizing: 'border-box',
        borderRadius: 10,
        backgroundColor: COR.madeira,
        border: `3px solid ${COR.tinta}`,
        backgroundImage: `linear-gradient(to bottom, transparent ${corte}px, ${COR.tinta} ${corte}px, ${COR.tinta} ${corte + 2}px, transparent ${corte + 2}px)`,
        display: 'grid',
        placeItems: 'center',
        fontSize: L.sfs,
        color: COR.madeiraTexto,
        overflow: 'hidden',
      }}
    >
      {k * L.u >= L.seg ? k : ''}
    </span>
  ))
  const x5 = L.x0 + boxes * k * L.u
  const bw = Math.min((loose * L.u - 10) / 2, (L.bh - 10) / 3 / 0.67)
  const spots = [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
    [0.5, 2],
  ] as const
  const balas = Array.from({ length: loose }, (_, i) => {
    const [a, b] = spots[i % spots.length] ?? [0, 0]
    return (
      <span
        // biome-ignore lint/suspicious/noArrayIndexKey: as balas soltas iguais
        key={i}
        aria-hidden="true"
        style={{
          ...em(
            x5 + (loose * L.u - 2 * bw) / 2 + a * bw,
            L.by + (L.bh - 3 * bw * 0.67) / 2 + b * bw * 0.67,
            bw - 2,
            (bw - 2) * 0.67,
          ),
          pointerEvents: 'none',
        }}
      >
        <Bala />
      </span>
    )
  })
  const m = L.x0 + total * L.u
  const botao = (menos: boolean) => (
    <button
      type="button"
      aria-label={menos ? 'Uma bala a menos em cada caixa' : 'Uma bala a mais em cada caixa'}
      disabled={parado}
      onClick={() => mudar(menos ? -1 : 1)}
      className="grid place-items-center active:translate-y-1 disabled:opacity-60"
      style={{
        width: L.bs,
        height: L.bs,
        borderRadius: 24,
        background: menos ? '#fff' : COR.ilha,
        boxShadow: menos
          ? `0 0 0 3px ${COR.azulLinha}, 0 7px 0 3px ${COR.azulLinha}`
          : `0 7px 0 ${COR.ilhaEscura}`,
      }}
    >
      <svg width="36" height="36" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d={menos ? 'M5 12h14' : 'M5 12h14M12 5v14'}
          stroke={menos ? COR.noite : '#fff'}
          strokeWidth="3.6"
          strokeLinecap="round"
        />
      </svg>
    </button>
  )
  return (
    <div ref={medida}>
      <QuadroI largura={L.W} altura={L.H} corte={retrato ? 72 : 0}>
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
          {`${['', 'Uma', 'Duas', 'Três', 'Quatro', 'Cinco'][boxes]} caixas iguais e mais ${loose} balas somam ${total}. Quantas balas em cada caixa?`}
        </span>
        {segs}
        <span
          aria-hidden="true"
          style={{
            ...em(x5, L.by, loose * L.u, L.bh),
            boxSizing: 'border-box',
            borderRadius: 10,
            background: '#fff',
            border: `3px solid ${COR.tinta}`,
          }}
        />
        {balas}
        <span
          aria-hidden="true"
          style={{
            ...em(m - 2, L.by - L.m[0], 0, L.bh + L.m[1]),
            borderLeft: `4px dashed ${COR.vermelho}`,
          }}
        />
        <span
          aria-hidden="true"
          style={{
            ...BALOO,
            ...em(m - 60, L.by - L.m[2], 120),
            textAlign: 'center',
            fontSize: L.mfs,
            color: COR.vermelho,
          }}
        >
          {`${total} balas`}
        </span>
        <span
          aria-live="polite"
          style={{
            ...BALOO,
            ...em(L.t.x, L.t.y, L.t.w),
            textAlign: 'center',
            fontSize: L.t.fs,
            color: COR.noite,
          }}
        >
          {`${boxes} caixas de ${k} e mais ${loose}: ${tot} balas`}
        </span>
        <div
          style={{
            ...em(L.k.x, L.k.y, L.k.w),
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <span style={{ ...NUNITO, fontSize: retrato ? 16 : 20, color: COR.noite }}>
            Balas em cada caixa
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            {botao(true)}
            <span
              style={{
                ...BALOO,
                minWidth: L.bs,
                height: L.bs,
                borderRadius: 24,
                background: COR.amareloClaro,
                boxShadow: 'inset 0 0 0 3px #e8a317',
                display: 'grid',
                placeItems: 'center',
                fontSize: 46,
                color: COR.noite,
              }}
            >
              {k}
            </span>
            {botao(false)}
          </div>
        </div>
      </QuadroI>
    </div>
  )
}

// ── Cartão (rodada 3) ────────────────────────────────────────────────────────────────────

/** A figura do cartão: a barra do total em caixas iguais com “?” e o pedaço das balas soltas. */
export function DoisPassosCartao({
  boxes,
  loose,
  total,
}: Readonly<{ boxes: number; loose: number; total: number }>) {
  const [medida, retrato] = useRetrato()
  const nb = ['', 'Uma', 'Duas', 'Três', 'Quatro', 'Cinco'][boxes] ?? String(boxes)
  const q1 = `${nb} caixas iguais e mais ${loose} balas somam ${total} balas.`
  const q2 = 'Quantas balas há em cada caixa?'
  const aria = `${q1} ${q2} Uma barra de ${total} balas dividida em ${boxes} caixas iguais com ponto de interrogação e um pedaço com ${loose} balas.`
  const cada = (total - loose) / boxes
  const barra = (x0: number, y: number, u: number, h: number, fs: number, bfs: number) => {
    const out: ReactNode[] = [
      <path
        key="ch"
        d={`M${x0} ${y - 10} L${x0} ${y - 22} L${x0 + total * u} ${y - 22} L${x0 + total * u} ${y - 10}`}
        stroke={COR.noite}
        strokeWidth="3"
        fill="none"
      />,
      <text
        key="tt"
        x={x0 + (total * u) / 2}
        y={y - 30}
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize={bfs}
        fill={COR.noite}
      >
        {`${total} balas`}
      </text>,
    ]
    for (let i = 0; i < boxes; i++) {
      const x = x0 + i * cada * u
      out.push(
        <g key={`c${i}`}>
          <rect
            x={x + 2}
            y={y}
            width={cada * u - 4}
            height={h}
            rx="8"
            fill={COR.madeira}
            stroke={COR.tinta}
            strokeWidth="3"
          />
          <path
            d={`M${x + 2} ${y + h * 0.3} L${x + cada * u - 2} ${y + h * 0.3}`}
            stroke={COR.tinta}
            strokeWidth="2.5"
          />
          <text
            x={x + (cada * u) / 2}
            y={y + h * 0.82}
            textAnchor="middle"
            fontFamily="'Baloo 2', sans-serif"
            fontWeight="800"
            fontSize={fs}
            fill={COR.madeiraTexto}
          >
            ?
          </text>
        </g>,
      )
    }
    const x = x0 + boxes * cada * u
    out.push(
      <rect
        key="b"
        x={x + 2}
        y={y}
        width={loose * u - 4}
        height={h}
        rx="8"
        fill="#fff"
        stroke={COR.tinta}
        strokeWidth="3"
      />,
    )
    const bw = Math.min((loose * u - 12) / 2, (h - 10) / 3 / 0.67)
    const spots = [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
      [0.5, 2],
    ] as const
    for (let j = 0; j < loose; j++) {
      const [a, b] = spots[j % spots.length] ?? [0, 0]
      const bx = x + (loose * u - 2 * bw) / 2 + a * bw
      const by = y + (h - 3 * bw * 0.67) / 2 + b * bw * 0.67
      out.push(
        <g
          key={`b${j}`}
          transform={`translate(${bx.toFixed(1)} ${by.toFixed(1)}) scale(${(bw / 60).toFixed(3)})`}
        >
          <path
            d="M4 8 L16 20 L4 32 Z M56 8 L44 20 L56 32 Z"
            fill={COR.rosa}
            stroke={COR.tinta}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <ellipse
            cx="30"
            cy="20"
            rx="16"
            ry="13"
            fill={COR.rosa}
            stroke={COR.tinta}
            strokeWidth="3"
          />
        </g>,
      )
    }
    out.push(
      <text
        key="n"
        x={x + (loose * u) / 2}
        y={y + h + bfs + 4}
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize={bfs}
        fill={COR.noite}
      >
        {loose}
      </text>,
    )
    return out
  }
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
          <text
            x="171"
            y="26"
            {...texto}
            fontSize="16"
          >{`${nb} caixas iguais e mais ${loose} balas`}</text>
          <text
            x="171"
            y="47"
            {...texto}
            fontSize="16"
          >{`somam ${total} balas. Quantas balas`}</text>
          <text x="171" y="68" {...texto} fontSize="16">
            há em cada caixa?
          </text>
          {barra(15, 138, 12, 58, 34, 18)}
        </svg>
      </div>
    )
  return (
    <div ref={medida}>
      <svg role="img" aria-label={aria} viewBox="0 0 1104 262" className="h-auto w-full">
        <rect width="1104" height="262" rx="22" fill={COR.fundo} />
        <text x="552" y="40" {...texto} fontSize="26">{`${q1} ${q2}`}</text>
        {barra(162, 126, 30, 84, 46, 24)}
      </svg>
    </div>
  )
}
