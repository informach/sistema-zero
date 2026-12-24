'use client'

import { centenasMaior, centenasMesa } from '@sistemazero/core/activity-games/explorador/i1'
import { type CSSProperties, type ReactNode, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import { AcaoI, CartasI, QuadroI, RotuloI } from './i1-pecas'
import { ANEL_ACESO, BALOO, COR, em, extenso, maiuscula, NUNITO, useRetrato } from './m1-pecas'
import { PlacaConferir } from './placa-conferir'
import type { ExploradorGameProps } from './tipos'

/**
 * I01 · A fábrica das centenas (protótipo `I01-Fabrica`, largo e celular). R1: os montes de
 * caixas, envelopes e soltas; tocar (ou arrastar) no monte de soltas leva uma ao envelope aberto
 * e no de envelopes leva um à caixa aberta; dez fecham. As cartas decidem. R2: o quadro C | D | U
 * e a placa do Dedé; os pontos chegam, 10 pontos viram 1 barra e as cartas aparecem. Brinquedo do
 * cartão: as cartas de algarismo nas casas C, D, U, e o número também em caixas, envelopes e soltas.
 */
export function FabricaView(props: ExploradorGameProps<'centenas'>) {
  if (props.config.stage === 'desenho') return <QuadroCDU {...props} />
  if (props.config.stage === 'brinquedo') return <CasasCDU {...props} />
  return <Fabrica {...props} />
}

// ── Desenhos (os do protótipo) ───────────────────────────────────────────────────────────

function Envelope({ w, h }: Readonly<{ w: number; h: number }>) {
  return (
    <svg width={w} height={h} viewBox="0 0 60 40" aria-hidden="true" style={{ display: 'block' }}>
      <rect
        x="2"
        y="2"
        width="56"
        height="36"
        rx="6"
        fill={COR.azulClaro}
        stroke={COR.tinta}
        strokeWidth="3"
      />
      <path d="M4 8 L30 24 L56 8" fill="none" stroke={COR.tinta} strokeWidth="3" />
    </svg>
  )
}

function Caixa({ w, h }: Readonly<{ w: number; h: number }>) {
  return (
    <svg width={w} height={h} viewBox="0 0 60 56" aria-hidden="true" style={{ display: 'block' }}>
      <rect
        x="3"
        y="12"
        width="54"
        height="41"
        rx="6"
        fill={COR.azul}
        stroke={COR.tinta}
        strokeWidth="3"
      />
      <rect
        x="1"
        y="4"
        width="58"
        height="12"
        rx="4"
        fill="#4f82f7"
        stroke={COR.tinta}
        strokeWidth="3"
      />
      <text
        x="30"
        y="43"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="20"
        fill="#fff"
      >
        100
      </text>
    </svg>
  )
}

function Figu({ w, h }: Readonly<{ w: number; h: number }>) {
  return (
    <svg width={w} height={h} viewBox="0 0 46 58" aria-hidden="true" style={{ display: 'block' }}>
      <rect
        x="2"
        y="2"
        width="42"
        height="54"
        rx="8"
        fill="#fff"
        stroke={COR.tinta}
        strokeWidth="3"
      />
      <path
        d="M23 12l4.2 9 9.8 1.2-7.2 6.6 2 9.8-8.8-5-8.8 5 2-9.8-7.2-6.6 9.8-1.2z"
        fill={COR.amarelo}
        stroke={COR.tinta}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  )
}

type Caixa4 = { x: number; y: number; w: number; h: number }
type Grade = { cols: number; w: number; h: number; gx: number; gy: number; ox: number; oy: number }

const grade = (n: number, g: Grade) =>
  Array.from({ length: n }, (_, i) => ({
    x: g.ox + (i % g.cols) * g.gx,
    y: g.oy + Math.floor(i / g.cols) * g.gy,
  }))

// ── R1: os montes da fábrica ─────────────────────────────────────────────────────────────

const FABRICA = {
  largo: {
    W: 1152,
    H: 540,
    caixas: { x: 26, y: 24, w: 200, h: 200 },
    envs: { x: 242, y: 24, w: 380, h: 200 },
    soltas: { x: 26, y: 240, w: 596, h: 290 },
    aEnv: { x: 648, y: 24, w: 236, h: 200 },
    aCaixa: { x: 898, y: 24, w: 236, h: 200 },
    slot: { cols: 5, w: 40, h: 50, gx: 44, gy: 62, ox: 10, oy: 44 },
    gCaixas: { cols: 2, w: 66, h: 62, gx: 80, gy: 70, ox: 20, oy: 16 },
    gEnvs: { cols: 5, w: 60, h: 40, gx: 70, gy: 48, ox: 14, oy: 12 },
    gSoltas: { cols: 8, w: 42, h: 52, gx: 70, gy: 74, ox: 24, oy: 18 },
    q: { x: 650, y: 250, fs: 22 },
    cartas: { x: 648, y: 288, w: 104, h: 96, fs: 44, gap: 14, cols: 4 },
    rot: 17,
  },
  celular: {
    W: 366,
    H: 488,
    caixas: { x: 8, y: 8, w: 104, h: 132 },
    envs: { x: 120, y: 8, w: 238, h: 132 },
    soltas: { x: 8, y: 148, w: 350, h: 118 },
    aEnv: { x: 8, y: 276, w: 170, h: 118 },
    aCaixa: { x: 188, y: 276, w: 170, h: 118 },
    slot: { cols: 5, w: 28, h: 34, gx: 32, gy: 40, ox: 7, oy: 30 },
    gCaixas: { cols: 2, w: 40, h: 38, gx: 46, gy: 42, ox: 10, oy: 10 },
    gEnvs: { cols: 6, w: 34, h: 23, gx: 37, gy: 28, ox: 6, oy: 8 },
    gSoltas: { cols: 12, w: 22, h: 28, gx: 27, gy: 32, ox: 8, oy: 6 },
    q: { x: 10, y: 402, fs: 18 },
    cartas: { x: 8, y: 404, w: 80, h: 76, fs: 36, gap: 10, cols: 4 },
    rot: 14,
  },
} as const

const ANEL_MONTE = `0 0 0 3px ${COR.madeiraBorda}, 0 6px 0 3px ${COR.madeiraBorda}`
const ANEL_MONTE_ON = `0 0 0 5px ${COR.amarelo}, 0 6px 0 5px ${COR.amareloEscuro}`
const ANEL_ABERTO = `0 0 0 3px ${COR.azul}, 0 6px 0 3px ${COR.azulEscuro}`

function Fabrica({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
}: ExploradorGameProps<'centenas'>) {
  const [medida, retrato] = useRetrato()
  const L = retrato ? FABRICA.celular : FABRICA.largo
  const mesa = centenasMesa(config, play)
  const soltas = play.soltas ?? 0
  const pacotes = play.pacotes ?? 0

  function tocarSoltas() {
    if (disabled) return
    if (mesa.soltas === 0) return onSay('Acabaram as soltas.')
    onPlay({ ...play, soltas: soltas + 1 })
    if ((soltas + 1) % 10 === 0) onSay('Fechou um envelope: dez figurinhas!')
  }
  function tocarEnvs() {
    if (disabled) return
    if (mesa.envelopes === 0) return onSay('Não há envelopes fechados no monte.')
    onPlay({ ...play, pacotes: pacotes + 1 })
    if ((pacotes + 1) % 10 === 0) onSay('Fechou uma caixa: dez envelopes são cem!')
  }
  function devolverEnv() {
    if (disabled || !mesa.envelopeAberto) return
    onPlay({ ...play, soltas: soltas - mesa.envelopeAberto })
    onSay('As soltas voltaram para o monte.')
  }
  function devolverCaixa() {
    if (disabled || !mesa.caixaAberta) return
    onPlay({ ...play, pacotes: pacotes - mesa.caixaAberta })
    onSay('Os envelopes voltaram para o monte.')
  }
  const drag = useFaiscaDrag(
    (item, target) => {
      if (item === 'soltas' && target === 'aEnv') tocarSoltas()
      if (item === 'envs' && target === 'aCaixa') tocarEnvs()
    },
    { pode: (item, alvo) => alvo === (item === 'soltas' ? 'aEnv' : 'aCaixa') },
  )

  const fs = retrato ? { w: 22, h: 28 } : { w: 42, h: 52 }
  const es = retrato ? { w: 34, h: 23 } : { w: 60, h: 40 }
  const cs = retrato ? { w: 40, h: 38 } : { w: 66, h: 62 }

  const monte = (
    id: 'caixas' | 'envs' | 'soltas',
    R: Caixa4,
    label: string,
    aria: string,
    itens: ReactNode,
    ativo: boolean,
    aceso: boolean,
    onTap: () => void,
  ) => {
    const b = id === 'caixas' ? null : drag.bind(id, disabled)
    const arrastando = drag.dragging === id
    return (
      <button
        key={id}
        type="button"
        aria-label={aria}
        disabled={disabled}
        onPointerDown={b?.onPointerDown}
        onPointerMove={b?.onPointerMove}
        onPointerUp={b?.onPointerUp}
        onPointerCancel={b?.onPointerCancel}
        onClick={drag.tap(onTap)}
        className={cn(aceso && 'fg-wrong')}
        style={{
          ...em(R.x, R.y, R.w, R.h),
          padding: 0,
          borderRadius: 20,
          background: '#f3e4c8',
          boxShadow: aceso ? ANEL_ACESO : ativo ? ANEL_MONTE_ON : ANEL_MONTE,
          cursor: b ? 'grab' : 'pointer',
          touchAction: 'none',
          overflow: 'hidden',
        }}
      >
        {itens}
        <span
          aria-hidden="true"
          style={{
            ...NUNITO,
            position: 'absolute',
            left: 10,
            bottom: 6,
            fontSize: L.rot,
            color: COR.madeiraTexto,
          }}
        >
          {label}
        </span>
        {arrastando && b?.style ? (
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: R.w / 2 - 20,
              top: 30,
              zIndex: 50,
              pointerEvents: 'none',
              transform: `${b.style.transform} scale(1.15)`,
            }}
          >
            {id === 'soltas' ? <Figu {...fs} /> : <Envelope {...es} />}
          </span>
        ) : null}
      </button>
    )
  }
  const itens = (n: number, g: Grade, desenho: ReactNode) =>
    grade(n, g).map((p, i) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: peças iguais, na ordem do monte
      <span key={i} aria-hidden="true" style={{ position: 'absolute', left: p.x, top: p.y }}>
        {desenho}
      </span>
    ))
  const aberto = (
    id: 'aEnv' | 'aCaixa',
    R: Caixa4,
    label: string,
    cheios: number,
    aria: string,
    onTap: () => void,
    desenho: ReactNode,
  ) => (
    <button
      key={id}
      type="button"
      data-fg-drop={id}
      aria-label={aria}
      disabled={disabled}
      onClick={onTap}
      style={{
        ...em(R.x, R.y, R.w, R.h),
        padding: 0,
        borderRadius: 20,
        background: '#fff',
        boxShadow: ANEL_ABERTO,
      }}
    >
      <span
        aria-hidden="true"
        style={{
          ...NUNITO,
          position: 'absolute',
          left: 10,
          top: 6,
          fontSize: L.rot,
          color: COR.noite,
        }}
      >
        {label}
      </span>
      {grade(10, L.slot).map((p, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: as dez vagas fixas
          key={i}
          aria-hidden="true"
          style={{
            ...em(p.x, p.y, L.slot.w, L.slot.h),
            borderRadius: 8,
            border: `2px dashed ${COR.azulLinha}`,
            boxSizing: 'border-box',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          {i < cheios ? desenho : null}
        </span>
      ))}
    </button>
  )
  const C = L.cartas
  return (
    <div ref={medida}>
      <QuadroI largura={L.W} altura={L.H}>
        {monte(
          'caixas',
          L.caixas,
          'Caixas',
          `Monte de caixas de cem: ${mesa.caixas}`,
          itens(mesa.caixas, L.gCaixas, <Caixa {...cs} />),
          false,
          marks.has('caixas'),
          () => onSay('Essas caixas já estão fechadas: cada uma tem cem.'),
        )}
        {monte(
          'envs',
          L.envs,
          'Envelopes',
          `Monte de envelopes de dez: ${mesa.envelopes}. Toque para levar um à caixa aberta`,
          itens(mesa.envelopes, L.gEnvs, <Envelope {...es} />),
          mesa.envelopes > 0,
          marks.has('envelopes'),
          tocarEnvs,
        )}
        {monte(
          'soltas',
          L.soltas,
          'Soltas',
          `Monte de figurinhas soltas: ${mesa.soltas}. Toque para levar uma ao envelope aberto`,
          itens(mesa.soltas, L.gSoltas, <Figu {...fs} />),
          mesa.soltas > 0,
          false,
          tocarSoltas,
        )}
        {aberto(
          'aEnv',
          L.aEnv,
          'Envelope aberto',
          mesa.envelopeAberto,
          `Envelope aberto com ${mesa.envelopeAberto}. Toque para devolver as soltas.`,
          devolverEnv,
          <Figu w={L.slot.w - 4} h={L.slot.h - 4} />,
        )}
        {aberto(
          'aCaixa',
          L.aCaixa,
          'Caixa aberta',
          mesa.caixaAberta,
          `Caixa aberta com ${mesa.caixaAberta} envelopes. Toque para devolver.`,
          devolverCaixa,
          <Envelope w={L.slot.w - 6} h={L.slot.h - 16} />,
        )}
        {retrato ? null : (
          <RotuloI tamanho={L.q.fs} style={em(L.q.x, L.q.y)}>
            Quantas figurinhas?
          </RotuloI>
        )}
        <CartasI
          options={config.options ?? []}
          value={play.answer ?? null}
          disabled={disabled}
          marks={marks}
          onPick={(answer) => onPlay({ ...play, answer })}
          label="Quantas figurinhas?"
          largura={C.w}
          altura={C.h}
          fonte={C.fs}
          colunas={C.cols}
          gap={C.gap}
          style={em(C.x, C.y)}
        />
      </QuadroI>
    </div>
  )
}

// ── R2: o quadro C | D | U e o Dedé ──────────────────────────────────────────────────────

const QUADRO = {
  largo: {
    W: 1152,
    H: 532,
    head: { x: 26, y: 6, fs: 30, big: 40 },
    col: { x: 24, y: 124, w: 236, h: 400, gap: 14, ty: 96, fs: 19 },
    q: 96,
    bar: { w: 200, h: 22, gy: 22 },
    pt: { d: 34, gx: 50, gy: 46, ox: 18 },
    placa: { x: 776, y: 124, w: 356 },
    troca: { x: 776, y: 138, w: 340 },
    cartas: { x: 776, y: 288, w: 150, h: 100, fs: 50, gap: 16, cols: 2 },
  },
  celular: {
    W: 366,
    H: 452,
    head: { x: 10, y: 2, fs: 22, big: 28 },
    col: { x: 8, y: 68, w: 112, h: 224, gap: 7, ty: 46, fs: 15 },
    q: 56,
    bar: { w: 92, h: 14, gy: 14 },
    pt: { d: 20, gx: 26, gy: 26, ox: 6 },
    placa: { x: 8, y: 306, w: 350 },
    troca: { x: 8, y: 310, w: 350 },
    cartas: { x: 8, y: 310, w: 80, h: 76, fs: 36, gap: 10, cols: 4 },
  },
} as const

const NOMES_CDU = ['Centenas', 'Dezenas', 'Unidades'] as const
const MARCA_CDU = ['centenas', 'dezenas', 'unidades'] as const

function QuadroCDU({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
}: ExploradorGameProps<'centenas'>) {
  const [medida, retrato] = useRetrato()
  const L = retrato ? QUADRO.celular : QUADRO.largo
  const have = config.have ?? 0
  const add = config.add ?? 0
  const placa = config.placa ?? { quem: 'dede' as const, texto: '' }
  const chegou = play.veredito != null
  const trocou = Boolean(play.trocou)
  const c0 = Math.floor(have / 100)
  const d0 = Math.floor(have / 10) % 10
  const u0 = have % 10
  const dJunto = d0 + Math.floor(add / 10)
  const uJunto = u0 + (add % 10)
  const C = c0
  const D = chegou ? dJunto + (trocou ? 1 : 0) : d0
  const U = chegou ? uJunto - (trocou ? 10 : 0) : u0
  const sobra = chegou && U >= 10

  function responder(veredito: 'certo' | 'errado') {
    if (disabled) return
    onPlay({ ...play, veredito })
    if (veredito === 'errado')
      onSay(`Vamos conferir. Os ${add} entram no quadro. Olhe as unidades!`)
  }
  function trocar() {
    if (disabled || !sobra) return
    onPlay({ ...play, trocou: true })
    onSay('Dez pontos viraram uma barra. Quantas figurinhas há agora?')
  }
  const drag = useFaiscaDrag((item, target) => {
    if (item === 'pontos' && target === 'dezenas') trocar()
  })

  const K = L.col
  const colX = (i: number) => K.x + i * (K.w + K.gap)
  const solido = (fantasma: boolean): CSSProperties =>
    fantasma
      ? { backgroundColor: 'transparent', boxShadow: `inset 0 0 0 3px ${COR.azul}` }
      : { backgroundColor: COR.azul, boxShadow: `0 0 0 2px ${COR.tinta}` }
  const pecas: ReactNode[] = []
  for (let i = 0; i < C; i++)
    pecas.push(
      <span
        key={`c${i}`}
        aria-hidden="true"
        style={{
          ...em(colX(0) + (K.w - L.q) / 2, K.y + 14 + i * (L.q + 12), L.q, L.q),
          borderRadius: 8,
          ...solido(false),
          backgroundImage:
            'linear-gradient(90deg, rgba(255,255,255,.35) 1px, transparent 1px), linear-gradient(rgba(255,255,255,.35) 1px, transparent 1px)',
          backgroundSize: `${L.q / 10}px ${L.q / 10}px`,
        }}
      />,
    )
  const nD = chegou ? D : dJunto
  for (let i = 0; i < nD; i++)
    pecas.push(
      <span
        key={`d${i}`}
        aria-hidden="true"
        style={{
          ...em(
            colX(1) + (K.w - L.bar.w) / 2,
            K.y + 14 + i * (L.bar.h + L.bar.gy),
            L.bar.w,
            L.bar.h,
          ),
          borderRadius: 5,
          ...solido(!chegou && i >= d0),
          backgroundImage:
            !chegou && i >= d0
              ? undefined
              : `repeating-linear-gradient(90deg, transparent 0 ${L.bar.w / 10 - 2}px, rgba(255,255,255,.5) ${L.bar.w / 10 - 2}px ${L.bar.w / 10}px)`,
        }}
      />,
    )
  const nU = chegou ? U : uJunto
  const ponto = (i: number) => ({
    x: colX(2) + L.pt.ox + (i % 4) * L.pt.gx,
    y: K.y + 14 + Math.floor(i / 4) * L.pt.gy,
  })
  for (let i = 0; i < nU; i++) {
    const p = ponto(i)
    pecas.push(
      <span
        key={`u${i}`}
        aria-hidden="true"
        className={cn(sobra && i < 10 && 'fg-agora')}
        style={{
          ...em(p.x, p.y, L.pt.d, L.pt.d),
          borderRadius: '50%',
          ...solido(!chegou && i >= u0),
          ...(sobra && i < 10
            ? { backgroundColor: COR.amarelo, boxShadow: `0 0 0 2px ${COR.tinta}` }
            : {}),
        }}
      />,
    )
  }
  const pontosB = drag.bind('pontos', disabled)
  const fimPontos = ponto(9)
  const H = L.cartas
  return (
    <div ref={medida}>
      <QuadroI largura={L.W} altura={L.H}>
        <span
          aria-hidden="true"
          style={{ ...BALOO, ...em(L.head.x, L.head.y), fontSize: L.head.fs, color: COR.noite }}
        >
          Tinha <b style={{ fontSize: L.head.big }}>{have}</b> · Chegaram{' '}
          <b style={{ fontSize: L.head.big }}>{add}</b>
        </span>
        {NOMES_CDU.map((nome, i) => {
          const marca = marks.has(MARCA_CDU[i] ?? '')
          const amarela = i === 2 && sobra
          return (
            <div key={nome}>
              <RotuloI tamanho={K.fs} style={{ ...em(colX(i), K.ty, K.w), textAlign: 'center' }}>
                {nome}
              </RotuloI>
              <div
                data-fg-drop={i === 1 && sobra ? 'dezenas' : undefined}
                data-fg-coluna={MARCA_CDU[i]}
                className={cn(marca && 'fg-wrong')}
                style={{
                  ...em(colX(i), K.y, K.w, K.h),
                  borderRadius: 18,
                  background: amarela ? COR.amareloClaro : '#fff',
                  boxShadow: marca
                    ? ANEL_ACESO
                    : `0 0 0 3px ${amarela ? '#e8a317' : COR.azulClaro}`,
                }}
              />
            </div>
          )
        })}
        {pecas}
        {sobra ? (
          <button
            type="button"
            aria-label="Dez pontos das unidades: arraste para as dezenas ou toque para trocar por uma barra"
            disabled={disabled}
            onPointerDown={pontosB.onPointerDown}
            onPointerMove={pontosB.onPointerMove}
            onPointerUp={pontosB.onPointerUp}
            onPointerCancel={pontosB.onPointerCancel}
            onClick={drag.tap(trocar)}
            style={{
              ...em(colX(2) + 4, K.y + 6, K.w - 8, fimPontos.y + L.pt.d + 8 - K.y - 6),
              borderRadius: 14,
              background: 'transparent',
              touchAction: 'none',
              cursor: 'grab',
              zIndex: 4,
              transform: pontosB.style?.transform,
            }}
          />
        ) : null}
        {chegou ? null : (
          <div style={em(L.placa.x, L.placa.y, L.placa.w)}>
            <PlacaConferir
              placa={placa}
              disabled={disabled}
              onResponder={responder}
              className={cn(
                '[&_button]:whitespace-nowrap [&_button]:!min-h-[68px]',
                !retrato && '[&>div:last-child]:!w-full',
              )}
            />
          </div>
        )}
        {sobra ? (
          <AcaoI
            primario
            onClick={trocar}
            disabled={disabled}
            largura={L.troca.w}
            altura={retrato ? 60 : 68}
            fonte={retrato ? 20 : 22}
            style={em(L.troca.x, L.troca.y)}
          >
            Trocar 10 pontos por 1 barra
          </AcaoI>
        ) : null}
        {chegou && !sobra ? (
          <CartasI
            options={config.options ?? []}
            value={play.answer ?? null}
            disabled={disabled}
            marks={marks}
            onPick={(answer) => onPlay({ ...play, answer })}
            label="Quantas figurinhas há agora?"
            largura={H.w}
            altura={H.h}
            fonte={H.fs}
            colunas={H.cols}
            gap={H.gap}
            style={em(H.x, H.y)}
          />
        ) : null}
      </QuadroI>
    </div>
  )
}

// ── Brinquedo do cartão: as cartas nas casas C, D, U ─────────────────────────────────────

const CASAS = {
  largo: {
    W: 1152,
    H: 470,
    carta: { x: 126, y: 108, w: 130, h: 150, gap: 30, fs: 72 },
    casa: { x: 616, y: 68, w: 150, h: 186, gap: 22, fs: 20, ty: -32 },
    val: { y: 288, q: 34, b: [44, 12], p: 14 },
    nomes: ['centenas', 'dezenas', 'unidades'],
  },
  celular: {
    W: 366,
    H: 470,
    carta: { x: 24, y: 24, w: 96, h: 110, gap: 10, fs: 54 },
    casa: { x: 14, y: 196, w: 104, h: 136, gap: 6, fs: 17, ty: -26 },
    val: { y: 348, q: 24, b: [28, 8], p: 9 },
    nomes: ['C', 'D', 'U'],
  },
} as const

const NOME_CASA = ['centenas', 'dezenas', 'unidades'] as const

function CasasCDU({
  config,
  play,
  disabled,
  mode = 'play',
  onPlay,
  onSay,
}: ExploradorGameProps<'centenas'>) {
  const [medida, retrato] = useRetrato()
  const L = retrato ? CASAS.celular : CASAS.largo
  const digits = config.digits ?? [0, 5, 6]
  const places = play.places ?? [null, null, null]
  const [sel, setSel] = useState<number | null>(null)
  const parado = disabled || mode === 'still'

  function mudar(next: (number | null)[]) {
    onPlay({ ...play, places: next })
    if (next.some((index) => index === null)) return
    const [c, d, u] = next.map((index) => digits[index ?? 0] ?? 0) as [number, number, number]
    const v = c * 100 + d * 10 + u
    if (v === centenasMaior(digits))
      onSay(
        `${maiuscula(extenso(c))} caixas e ${extenso(d)} envelopes: ${v}! Volte ao cartão e escolha.`,
      )
    else if (v < 100) onSay('Zero na frente não faz número de três algarismos.')
    else onSay(`${v} ainda não é o maior. A maior carta nas centenas.`)
  }
  function porNaCasa(carta: number, casa: number) {
    if (parado) return
    const next = places.map((index) => (index === carta ? null : index))
    next[casa] = carta
    setSel(null)
    mudar(next)
  }
  function tocarCarta(carta: number) {
    if (parado) return
    const onde = places.indexOf(carta)
    if (onde >= 0) {
      onPlay({ ...play, places: places.map((index) => (index === carta ? null : index)) })
      setSel(carta)
      return
    }
    setSel(sel === carta ? null : carta)
  }
  function tocarCasa(casa: number) {
    if (parado) return
    if (sel !== null) return porNaCasa(sel, casa)
    if (places[casa] != null) {
      onPlay({ ...play, places: places.map((index, k) => (k === casa ? null : index)) })
      return
    }
    onSay('Toque numa carta e depois na casa.')
  }
  const drag = useFaiscaDrag((item, target) => {
    if (item.startsWith('carta-') && target.startsWith('casa-'))
      porNaCasa(Number(item.slice(6)), Number(target.slice(5)))
  })
  const casaX = (k: number) => L.casa.x + k * (L.casa.w + L.casa.gap)
  const posCarta = (i: number) => {
    const k = places.indexOf(i)
    if (k >= 0)
      return { x: casaX(k) + (L.casa.w - L.carta.w) / 2, y: L.casa.y + (L.casa.h - L.carta.h) / 2 }
    return { x: L.carta.x + i * (L.carta.w + L.carta.gap), y: L.carta.y }
  }
  const valor: ReactNode[] = []
  places.forEach((index, k) => {
    if (index === null) return
    const d = digits[index] ?? 0
    const x0 = casaX(k) + 6
    const V = L.val
    for (let i = 0; i < d; i++) {
      const p =
        k === 0
          ? {
              x: x0 + (i % 3) * (V.q + 6),
              y: V.y + Math.floor(i / 3) * (V.q + 6),
              w: V.q,
              h: V.q,
              r: 5,
              cor: COR.azul,
            }
          : k === 1
            ? {
                x: x0 + (i % 2) * (V.b[0] + 8),
                y: V.y + Math.floor(i / 2) * (V.b[1] + 8),
                w: V.b[0],
                h: V.b[1],
                r: 3,
                cor: '#4f82f7',
              }
            : {
                x: x0 + (i % 3) * (V.p + 8),
                y: V.y + Math.floor(i / 3) * (V.p + 8),
                w: V.p,
                h: V.p,
                r: 99,
                cor: COR.amarelo,
              }
      valor.push(
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: as peças do valor, na ordem da casa
          key={`${k}-${i}`}
          aria-hidden="true"
          style={{
            ...em(p.x, p.y, p.w, p.h),
            borderRadius: p.r,
            background: p.cor,
            boxShadow: `0 0 0 2px ${COR.tinta}`,
          }}
        />,
      )
    }
  })
  return (
    <div ref={medida}>
      <QuadroI largura={L.W} altura={L.H}>
        {[0, 1, 2].map((k) => {
          const carta = places[k]
          return (
            <button
              key={`casa-${k}`}
              type="button"
              data-fg-drop={`casa-${k}`}
              aria-label={`Casa das ${NOME_CASA[k]}${carta != null ? `: ${digits[carta]}` : ''}`}
              disabled={parado}
              onClick={() => tocarCasa(k)}
              style={{
                ...em(casaX(k), L.casa.y, L.casa.w, L.casa.h),
                borderRadius: 22,
                background: COR.fundo,
                boxShadow:
                  sel !== null
                    ? `0 0 0 4px ${COR.amarelo}, 0 6px 0 4px ${COR.amareloEscuro}`
                    : `inset 0 0 0 3px ${COR.azul}`,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  ...NUNITO,
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: L.casa.ty,
                  textAlign: 'center',
                  fontSize: L.casa.fs,
                  color: COR.noite,
                }}
              >
                {L.nomes[k]}
              </span>
            </button>
          )
        })}
        {digits.map((d, i) => {
          const p = posCarta(i)
          const b = drag.bind(`carta-${i}`, parado)
          const arrastando = drag.dragging === `carta-${i}`
          const onde = places.indexOf(i)
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: as três cartas fixas
              key={i}
              type="button"
              aria-label={`Carta ${d}${onde >= 0 ? `, nas ${NOME_CASA[onde]}` : ''}`}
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
                boxShadow:
                  sel === i
                    ? `0 0 0 5px ${COR.amarelo}, 0 7px 0 5px ${COR.amareloEscuro}`
                    : `0 0 0 3px ${COR.tinta}, 0 6px 0 3px ${COR.tinta}`,
                touchAction: 'none',
                cursor: 'grab',
                zIndex: arrastando ? 50 : 20,
                transform: arrastando ? b.style?.transform : undefined,
              }}
            >
              {d}
            </button>
          )
        })}
        {valor}
      </QuadroI>
    </div>
  )
}

// ── Cartão (rodada 3) ────────────────────────────────────────────────────────────────────

/** A figura do cartão: as três cartas e as casas C, D, U (largo e em pé, como no protótipo). */
export function FabricaCartao({ digits }: Readonly<{ digits: readonly number[] }>) {
  const [medida, retrato] = useRetrato()
  const q = `Com as cartas ${digits.join(', ').replace(/, (\d)$/, ' e $1')}, qual é o maior número de três algarismos?`
  const aria = `${q} As cartas ${digits.join(', ')} e as casas das centenas, dezenas e unidades.`
  const texto = { fontFamily: 'Nunito, sans-serif', fontWeight: 900 } as const
  if (retrato)
    return (
      <div ref={medida}>
        <svg role="img" aria-label={aria} viewBox="0 0 342 236" className="h-auto w-full">
          <rect width="342" height="236" rx="18" fill={COR.fundo} />
          <text x="171" y="30" textAnchor="middle" {...texto} fontSize="18" fill={COR.tinta}>
            {`Com as cartas ${digits.join(', ').replace(/, (\d)$/, ' e $1')}, qual é o maior`}
          </text>
          <text x="171" y="54" textAnchor="middle" {...texto} fontSize="18" fill={COR.tinta}>
            número de três algarismos?
          </text>
          {digits.map((d, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: as três cartas fixas
            <g key={i} transform={`translate(${30 + i * 100} 74)`}>
              <rect width="80" height="92" rx="16" fill="#fff" stroke={COR.tinta} strokeWidth="3" />
              <text
                x="40"
                y="66"
                textAnchor="middle"
                fontFamily="'Baloo 2', sans-serif"
                fontWeight="800"
                fontSize="56"
                fill={COR.noite}
              >
                {d}
              </text>
            </g>
          ))}
          {['C', 'D', 'U'].map((l, i) => (
            <g key={l} transform={`translate(${30 + i * 100} 178)`}>
              <rect
                width="80"
                height="52"
                rx="12"
                fill={COR.fundo}
                stroke={COR.azul}
                strokeWidth="3"
                strokeDasharray="8 6"
              />
              <text x="40" y="34" textAnchor="middle" {...texto} fontSize="20" fill={COR.noite}>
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
        <text x="552" y="44" textAnchor="middle" {...texto} fontSize="28" fill={COR.tinta}>
          {q}
        </text>
        {digits.map((d, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: as três cartas fixas
          <g key={i} transform={`translate(${120 + i * 140} 78)`}>
            <rect width="110" height="130" rx="20" fill="#fff" stroke={COR.tinta} strokeWidth="3" />
            <text
              x="55"
              y="96"
              textAnchor="middle"
              fontFamily="'Baloo 2', sans-serif"
              fontWeight="800"
              fontSize="80"
              fill={COR.noite}
            >
              {d}
            </text>
          </g>
        ))}
        <path d="M560 148 h50" stroke={COR.cinzaTexto} strokeWidth="4" strokeLinecap="round" />
        <path
          d="M600 136 l14 12 -14 12"
          fill="none"
          stroke={COR.cinzaTexto}
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {NOME_CASA.map((n, i) => (
          <g key={n} transform={`translate(${640 + i * 140} 88)`}>
            <rect
              width="120"
              height="120"
              rx="18"
              fill={COR.fundo}
              stroke={COR.azul}
              strokeWidth="3"
              strokeDasharray="10 8"
            />
            <text x="60" y="160" textAnchor="middle" {...texto} fontSize="22" fill={COR.noite}>
              {n}
            </text>
          </g>
        ))}
      </svg>
    </div>
  )
}
