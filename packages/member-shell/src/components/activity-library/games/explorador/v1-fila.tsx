'use client'

import {
  DUASVEZES_COISAS,
  DUASVEZES_PALAVRAS,
  type DuasvezesCoisa,
  duasvezesChave,
  duasvezesHistoria,
  duasvezesLer,
  duasvezesQuem,
  duasvezesResultado,
  duasvezesTotal,
} from '@sistemazero/core/activity-games/explorador/v1'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { QuadroI } from './i1-pecas'
import { BALOO, COR, em, NUNITO, useRetrato } from './m1-pecas'
import { PlacaConferir } from './placa-conferir'
import { porqueAberto } from './porque'
import type { ExploradorGameProps } from './tipos'
import { CartasV, PorqueNoPalco, RotuloV, TextoV } from './v1-pecas'

/**
 * V04 · Contado duas vezes (protótipo `V04-DuasVezes`, largo e celular). R1: a fila de 9 com a
 * Debinha (foto) na 5ª da esquerda; o Dedé diz que é só somar (“Vale sempre” / “Não vale”);
 * “+ criança” e “− criança” pela direita; as contagens da esquerda e da direita aparecem sobre os
 * bonequinhos; quando ela fica 7ª da direita a fila acende (o total não aparece como número) e vêm
 * as cartas; com 11, o porquê. R2: o montador de história (coisa, começo, chegam ou saem, quantos)
 * e o desenho; “Pronto” confere aqui (dados públicos) e guarda; dois problemas diferentes nos
 * números fecham a rodada. Brinquedo do cartão: a fila com o Téo fixo no 6º da esquerda.
 */
export function FilaView(props: ExploradorGameProps<'duasvezes'>) {
  if (props.config.stage === 'desenho') return <Historia {...props} />
  return <Fila {...props} />
}

const W_LARGO = 1152
const W_CEL = 366
const H = 552
const ANEL_ON = `0 0 0 4px ${COR.amarelo}, 0 6px 0 4px ${COR.amareloEscuro}`
const ANEL_OFF = `0 0 0 3px ${COR.borda}, 0 6px 0 3px ${COR.bordaFundo}`
const LARANJA = '#ff8a3d'
const LARANJA_ESCURO = '#c2410c'

/** O bonequinho da fila (todos iguais; a roupa muda de cor). */
function Boneco({ roupa }: Readonly<{ roupa: string }>) {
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

function Menos({ cor }: Readonly<{ cor: string }>) {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12h14" stroke={cor} strokeWidth="3.6" strokeLinecap="round" />
    </svg>
  )
}
function Mais({ cor }: Readonly<{ cor: string }>) {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12h14M12 5v14" stroke={cor} strokeWidth="3.6" strokeLinecap="round" />
    </svg>
  )
}

// ── R1 e brinquedo do cartão: a fila ─────────────────────────────────────────────────────

const FILA = {
  largo: {
    frase: { x: 36, y: 6, w: 1090, fs: 26 },
    kw: 74,
    kh: 90,
    bs: 30,
    kfs: 16,
    nfs: 18,
    pfs: 18,
    pos: (i: number) => ({ x: 25 + i * 79, y: 244 }),
    dOff: -42,
    eOff: 98,
    ex: 25,
    ey: 168,
    dW: 120,
    dOff2: -76,
    by: 408,
    mx: 36,
    px: 276,
    btn: { w: 220, h: 84, fs: 28 },
    placa: { x: 24, y: 48, w: 1104 },
    cartas: { lx: 616, ly: 368, lfs: 24, x: 616, y: 408, w: 110, h: 84, fs: 46, gap: 14 },
    porque: 374,
  },
  celular: {
    frase: { x: 12, y: 2, w: 342, fs: 18 },
    kw: 40,
    kh: 56,
    bs: 22,
    kfs: 11,
    nfs: 13,
    pfs: 13,
    pos: (i: number) => ({ x: 19 + (i % 7) * 48, y: i < 7 ? 96 : 220 }),
    dOff: -24,
    eOff: 58,
    ex: 19,
    ey: 50,
    dW: 100,
    dOff2: 84,
    by: 316,
    mx: 12,
    px: 189,
    btn: { w: 165, h: 72, fs: 22 },
    placa: { x: 8, y: 328, w: 350 },
    cartas: { lx: 12, ly: 390, lfs: 17, x: 12, y: 418, w: 78, h: 70, fs: 36, gap: 10 },
    porque: 306,
  },
} as const

const MAX_FILA = 14

function Fila({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'duasvezes'>) {
  const [medida, retrato] = useRetrato()
  const L = retrato ? FILA.celular : FILA.largo
  const W = retrato ? W_CEL : W_LARGO
  const brinquedo = config.stage === 'brinquedo'
  const teo = config.quem === 'teo'
  const Q = duasvezesQuem(config)
  const p = (config.lugar ?? 5) - 1
  const alvo = config.direita ?? 7
  const n = play.n ?? config.fila ?? 9
  const certo = n - p === alvo
  const decidiu = brinquedo || play.veredito != null
  const verPorque = Boolean(config.porque) && porqueAberto(marks, play.porque)
  const parado = disabled || mode === 'still'
  const verBotoes = decidiu && !verPorque
  const placa = config.placa

  function responder(veredito: 'certo' | 'errado') {
    if (parado) return
    onPlay({ ...play, veredito })
    if (veredito === 'errado')
      onSay(
        `Vamos montar a fila. Use mais e menos até ${Q.nome} ser ${Q.nome.slice(0, 1)} ${alvo}${Q.o} da direita.`,
      )
  }
  function mudar(d: number) {
    if (parado) return
    if (!decidiu) return onSay('Primeiro decida: vale sempre ou não vale?')
    if (verPorque) return
    const novo = n + d
    if (novo < p + 1) return onSay(`${Q.Nome} fica na fila: não dá para tirar mais.`)
    if (novo > MAX_FILA) return onSay('A fila não cabe mais.')
    const dir = novo - p
    onPlay({ ...play, n: novo, ...(brinquedo ? {} : { answer: null }) })
    if (dir === alvo) {
      if (brinquedo)
        return onSay(
          `${maiusculaNumero(duasvezesTotal(config))} crianças! Volte ao cartão e escolha.`,
        )
      return onSay(
        `Agora ${Q.nome} é ${Q.nome.slice(0, 1)} ${alvo}${Q.o} da direita! Quantas crianças há na fila?`,
      )
    }
    if (dir > alvo)
      return onSay(`Passou: ${Q.nome} ficou ${dir}${Q.o} da direita. Tire uma criança.`)
    onSay(`${Q.Nome} é ${Q.nome.slice(0, 1)} ${dir}${Q.o} da direita.`)
  }

  const pisca = marks.has('marcada')
  const kids: ReactNode[] = []
  for (let i = 0; i < n; i++) {
    const pos = L.pos(i)
    const eu = i === p
    const dirN = n - i
    const esqN = i + 1
    const bx = pos.x + (L.kw - L.bs) / 2
    kids.push(
      <div
        key={i}
        role="listitem"
        aria-label={
          eu
            ? `${teo ? 'Téo' : 'Debinha'}: ${esqN}${Q.o} da esquerda e ${dirN}${Q.o} da direita`
            : `Criança ${esqN}`
        }
      >
        <span
          aria-hidden="true"
          className={cn(eu && pisca && 'fg-agora')}
          style={{
            ...em(pos.x, pos.y, L.kw, L.kh),
            borderRadius: 14,
            overflow: 'hidden',
            background: certo ? COR.amareloClaro : 'transparent',
            boxShadow: eu
              ? `0 0 0 3px ${teo ? LARANJA_ESCURO : '#e8a317'}`
              : certo
                ? '0 0 0 2px #e8a317'
                : 'none',
          }}
        >
          {eu && !teo ? (
            <img
              src="/ilustra/debinha-flat.webp"
              alt=""
              draggable={false}
              className="size-full select-none object-cover object-top"
            />
          ) : (
            <Boneco roupa={eu ? LARANJA : certo ? COR.amarelo : '#7ea0ee'} />
          )}
          {eu && teo ? (
            <span
              style={{
                ...BALOO,
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: retrato ? 3 : 6,
                textAlign: 'center',
                fontSize: L.kfs,
                color: '#fff',
              }}
            >
              Téo
            </span>
          ) : null}
        </span>
        {i >= p ? (
          <span
            aria-hidden="true"
            style={{
              ...BALOO,
              ...em(bx, pos.y + L.dOff, L.bs, L.bs),
              borderRadius: '50%',
              background: COR.amareloClaro,
              boxShadow: '0 0 0 2px #e8a317',
              display: 'grid',
              placeItems: 'center',
              fontSize: L.nfs,
              color: '#7a5200',
            }}
          >
            {dirN}
          </span>
        ) : null}
        {i <= p ? (
          <span
            aria-hidden="true"
            style={{
              ...BALOO,
              ...em(bx, pos.y + L.eOff, L.bs, L.bs),
              borderRadius: '50%',
              background: '#e8efff',
              boxShadow: '0 0 0 2px #7ea0ee',
              display: 'grid',
              placeItems: 'center',
              fontSize: L.nfs,
              color: COR.noite,
            }}
          >
            {esqN}
          </span>
        ) : null}
      </div>,
    )
  }
  const ultimo = L.pos(n - 1)
  const etiqueta = (texto: string) => (
    <span
      style={{
        ...NUNITO,
        padding: '1px 10px',
        borderRadius: 999,
        background: COR.noite,
        color: '#fff',
        fontSize: L.pfs,
      }}
    >
      {texto}
    </span>
  )
  const frase = brinquedo
    ? retrato
      ? `${Q.Nome} é ${Q.nome.slice(0, 1)} ${config.lugar}${Q.o} da esquerda. Deixe ${teo ? 'ele' : 'ela'} ${alvo}${Q.o} da direita.`
      : `${Q.Nome} é ${Q.nome.slice(0, 1)} ${config.lugar}${Q.o} da esquerda. Use mais e menos até ${teo ? 'ele' : 'ela'} ficar ${alvo}${Q.o} da direita.`
    : `${Q.Nome} é ${Q.nome.slice(0, 1)} ${config.lugar}${Q.o} da esquerda e ${Q.nome.slice(0, 1)} ${alvo}${Q.o} da direita.`
  const C = L.cartas
  return (
    <div ref={medida}>
      <QuadroI largura={W} altura={H}>
        <TextoV tamanho={L.frase.fs} style={em(L.frase.x, L.frase.y, L.frase.w)}>
          {frase}
        </TextoV>
        <span aria-hidden="true" style={em(L.ex, L.ey)}>
          {etiqueta('esquerda')}
        </span>
        <span
          aria-hidden="true"
          style={{
            ...em(ultimo.x + L.kw - L.dW, ultimo.y + L.dOff2, L.dW),
            textAlign: 'right',
          }}
        >
          {etiqueta('direita')}
        </span>
        <div role="list" aria-label={`A fila: ${n} crianças`}>
          {kids}
        </div>
        {verBotoes ? (
          <>
            <button
              type="button"
              aria-label="Sai uma criança pela direita"
              disabled={parado}
              onClick={() => mudar(-1)}
              className="flex items-center justify-center gap-1.5 active:translate-y-1"
              style={{
                ...BALOO,
                ...em(L.mx, L.by, L.btn.w, L.btn.h),
                borderRadius: 22,
                fontSize: L.btn.fs,
                color: COR.noite,
                background: '#fff',
                boxShadow: `0 0 0 3px ${COR.azulLinha}, 0 6px 0 3px ${COR.azulLinha}`,
              }}
            >
              <Menos cor={COR.noite} />
              criança
            </button>
            <button
              type="button"
              aria-label="Entra uma criança pela direita"
              disabled={parado}
              onClick={() => mudar(1)}
              className="flex items-center justify-center gap-1.5 active:translate-y-1"
              style={{
                ...BALOO,
                ...em(L.px, L.by, L.btn.w, L.btn.h),
                borderRadius: 22,
                fontSize: L.btn.fs,
                color: '#fff',
                background: COR.ilha,
                boxShadow: `0 6px 0 ${COR.ilhaEscura}`,
              }}
            >
              <Mais cor="#fff" />
              criança
            </button>
          </>
        ) : null}
        {!brinquedo && decidiu && certo ? (
          <>
            <TextoV tamanho={C.lfs} style={em(C.lx, C.ly)}>
              Quantas crianças há na fila?
            </TextoV>
            <CartasV
              options={config.options ?? []}
              value={play.answer ?? null}
              disabled={parado || verPorque}
              marks={marks}
              onPick={(answer) => onPlay({ ...play, answer })}
              label="Quantas crianças há na fila?"
              largura={C.w}
              altura={C.h}
              fonte={C.fs}
              gap={C.gap}
              style={{ ...em(C.x, C.y), zIndex: 30 }}
            />
          </>
        ) : null}
        {placa && !decidiu ? (
          <div style={{ ...em(L.placa.x, L.placa.y, L.placa.w), zIndex: 35 }}>
            <PlacaConferir
              placa={placa}
              disabled={parado}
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

const POR_EXTENSO = [
  'Zero',
  'Uma',
  'Duas',
  'Três',
  'Quatro',
  'Cinco',
  'Seis',
  'Sete',
  'Oito',
  'Nove',
  'Dez',
  'Onze',
  'Doze',
  'Treze',
  'Catorze',
] as const
/** “Nove crianças!”: o número por extenso (feminino) até 14. */
const maiusculaNumero = (n: number) => POR_EXTENSO[n] ?? String(n)

// ── R2: o montador de história ───────────────────────────────────────────────────────────

const ICONE: Readonly<Record<DuasvezesCoisa, { cor: string; d: string }>> = {
  pratos: { cor: '#ffffff', d: 'M20 5a15 15 0 1 0 0.01 0zM20 12a8 8 0 1 0 0.01 0z' },
  pessoas: { cor: '#7ea0ee', d: 'M20 4a7 7 0 1 0 0.01 0zM8 36c0-9 5-15 12-15s12 6 12 15z' },
  brinquedos: { cor: '#f368a6', d: 'M6 12l14-7 14 7v16l-14 7-14-7zM6 12l14 7 14-7M20 19v16' },
}

function Icone({ coisa, tamanho }: Readonly<{ coisa: DuasvezesCoisa; tamanho: number }>) {
  const I = ICONE[coisa]
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 40 40"
      aria-hidden="true"
      style={{ flex: 'none', display: 'block' }}
    >
      <path d={I.d} fill={I.cor} stroke={COR.tinta} strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  )
}

const HISTORIA = {
  largo: {
    frase: { x: 36, y: 6, fs: 26, texto: 'Invente um problema em que a resposta seja 8.' },
    rotulos: [
      { t: 'Coisa', x: 36, y: 52 },
      { t: 'Acontece', x: 336, y: 178 },
    ],
    rfs: 20,
    coisas: { x: 36, y: 80, gap: 162, w: 150, h: 80, fs: 18, is: 36 },
    ini: { lx: 36, ly: 178, x: 36, y: 204, w: 72, dw: 96, fs: 44 },
    q: { lx: 36, ly: 290, x: 36, y: 316, w: 72, dw: 96, fs: 44 },
    ops: [
      { x: 336, y: 204 },
      { x: 458, y: 204 },
    ],
    opw: 110,
    oph: 72,
    ofs: 24,
    pronto: { x: 336, y: 316, w: 232, h: 72, fs: 28 },
    quadro: { x: 596, y: 54, w: 530, h: 334, r: 22 },
    texto: { x: 616, y: 66, w: 490, fs: 24 },
    res: { x: 616, y: 328, w: 490, fs: 28 },
    ic: { x: 616, y: 184, s: 36, g: 42, n: 12, gy: 46 },
    ach: { lx: 36, ly: 416, x: [276, 616], y: 400, w: 320, h: 64, fs: 20 },
  },
  celular: {
    frase: { x: 12, y: 0, fs: 18, texto: 'Invente um problema que dê 8.' },
    rotulos: [],
    rfs: 16,
    coisas: { x: 12, y: 190, gap: 117, w: 108, h: 64, fs: 15, is: 28 },
    ini: { lx: 12, ly: 284, x: 96, y: 264, w: 64, dw: 80, fs: 34 },
    q: { lx: 12, ly: 432, x: 96, y: 412, w: 64, dw: 80, fs: 34 },
    ops: [
      { x: 12, y: 338 },
      { x: 129, y: 338 },
    ],
    opw: 108,
    oph: 64,
    ofs: 22,
    pronto: { x: 246, y: 338, w: 112, h: 64, fs: 22 },
    quadro: { x: 8, y: 30, w: 350, h: 150, r: 16 },
    texto: { x: 18, y: 34, w: 330, fs: 15 },
    res: { x: 18, y: 150, w: 330, fs: 17 },
    ic: { x: 18, y: 96, s: 20, g: 24, n: 14, gy: 26 },
    ach: { lx: 0, ly: 0, x: [12, 189], y: 486, w: 165, h: 56, fs: 15 },
  },
} as const

function Historia({
  config,
  play,
  disabled,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'duasvezes'>) {
  const [medida, retrato] = useRetrato()
  const L = retrato ? HISTORIA.celular : HISTORIA.largo
  const W = retrato ? W_CEL : W_LARGO
  const alvo = config.alvo ?? 8
  const coisa = play.coisa ?? 'pratos'
  const ini = play.ini ?? 6
  const op = play.op ?? 'chegam'
  const q = play.q ?? 1
  const achados = play.achados ?? []
  const pronto = achados.length >= 2
  const parado = disabled || pronto
  const [res, setRes] = useState<number | 'sai' | null>(null)
  const [treme, setTreme] = useState<number | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  function mudar(
    patch: Partial<{ coisa: DuasvezesCoisa; ini: number; op: 'chegam' | 'saem'; q: number }>,
  ) {
    if (parado) return
    setRes(null)
    onPlay({ ...play, ...patch })
  }
  function mexer(campo: 'ini' | 'q', d: number) {
    const [min, max] = campo === 'ini' ? [1, 12] : [1, 9]
    const v = (campo === 'ini' ? ini : q) + d
    if (v < min || v > max)
      return onSay(campo === 'ini' ? 'O começo vai de 1 a 12.' : 'Quantos vai de 1 a 9.')
    mudar(campo === 'ini' ? { ini: v } : { q: v })
  }
  function conferir() {
    if (parado) return
    const r = duasvezesResultado(ini, op, q)
    if (r === null) {
      setRes('sai')
      return onSay('Não dá para sair mais do que tem.')
    }
    if (r !== alvo) {
      setRes(r)
      return onSay(`Seu problema dá ${r}, não ${alvo}. Mude um número.`)
    }
    setRes(alvo)
    const key = duasvezesChave(coisa, ini, op, q)
    const numeros = duasvezesLer(key)?.numeros
    const repetido = achados.findIndex((k) => duasvezesLer(k)?.numeros === numeros)
    if (repetido >= 0) {
      setTreme(repetido)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setTreme(null), 700)
      return onSay('Esse você já inventou. Mude os números.')
    }
    const next = { ...play, achados: [...achados, key] }
    if (next.achados.length >= 2) return (onDecide ?? onPlay)(next)
    onPlay(next)
    onSay(
      `${duasvezesHistoria(coisa, ini, op, q, alvo)} Seu problema funciona! Agora invente outro jeito, diferente.`,
    )
  }

  const tot = ini + (op === 'chegam' ? q : 0)
  const icones: ReactNode[] = []
  for (let i = 0; i < tot; i++) {
    const novo = op === 'chegam' && i >= ini
    const sai = op === 'saem' && i >= ini - q
    icones.push(
      <span
        key={i}
        aria-hidden="true"
        style={{
          ...em(
            L.ic.x + (i % L.ic.n) * L.ic.g,
            L.ic.y + Math.floor(i / L.ic.n) * L.ic.gy,
            L.ic.s,
            L.ic.s,
          ),
          borderRadius: 8,
          background: novo ? '#c8f0d8' : 'transparent',
          opacity: sai ? 0.55 : 1,
        }}
      >
        <Icone coisa={coisa} tamanho={L.ic.s} />
        {sai ? (
          <svg
            width={L.ic.s}
            height={L.ic.s}
            viewBox="0 0 24 24"
            aria-hidden="true"
            style={{ position: 'absolute', left: 0, top: 0 }}
          >
            <path
              d="M4 4l16 16M20 4L4 20"
              stroke={COR.vermelho}
              strokeWidth="3.4"
              strokeLinecap="round"
            />
          </svg>
        ) : null}
      </span>,
    )
  }
  const resTxt =
    res === null
      ? ''
      : res === 'sai'
        ? 'Não dá: saem mais do que tem.'
        : res === alvo
          ? `Ficam ${alvo}. Funciona!`
          : `Ficam ${res}, não ${alvo}.`
  const curto = (key: string) => {
    const lido = duasvezesLer(key)
    if (!lido) return ''
    const plur = DUASVEZES_PALAVRAS[lido.coisa].plur
    return `${lido.ini}${retrato ? '' : ` ${plur}`}, ${lido.op === 'chegam' ? 'chega' : 'sai'}${lido.q === 1 ? ' 1' : `m ${lido.q}`}`
  }
  const stepper = (campo: 'ini' | 'q') => {
    const S = L[campo]
    const nome = campo === 'ini' ? 'Começo' : 'Quantos'
    return (
      <div key={campo}>
        <RotuloV tamanho={L.rfs} style={em(S.lx, S.ly, retrato ? 80 : 300)}>
          {nome}
        </RotuloV>
        <button
          type="button"
          aria-label={`${nome}: um a menos`}
          disabled={parado}
          onClick={() => mexer(campo, -1)}
          className="grid place-items-center active:translate-y-1"
          style={{
            ...em(S.x, S.y, S.w, S.w),
            borderRadius: 20,
            background: '#fff',
            boxShadow: `0 0 0 3px ${COR.azulLinha}, 0 6px 0 3px ${COR.azulLinha}`,
          }}
        >
          <Menos cor={COR.noite} />
        </button>
        <span
          aria-live="polite"
          style={{
            ...BALOO,
            ...em(S.x + S.w + 10, S.y, S.dw, S.w),
            borderRadius: 20,
            background: COR.amareloClaro,
            boxShadow: 'inset 0 0 0 3px #e8a317',
            display: 'grid',
            placeItems: 'center',
            fontSize: S.fs,
            color: COR.noite,
          }}
        >
          {campo === 'ini' ? ini : q}
        </span>
        <button
          type="button"
          aria-label={`${nome}: um a mais`}
          disabled={parado}
          onClick={() => mexer(campo, 1)}
          className="grid place-items-center active:translate-y-1"
          style={{
            ...em(S.x + S.w + 10 + S.dw + 10, S.y, S.w, S.w),
            borderRadius: 20,
            background: COR.ilha,
            boxShadow: `0 6px 0 ${COR.ilhaEscura}`,
          }}
        >
          <Mais cor="#fff" />
        </button>
      </div>
    )
  }
  const K = L.coisas
  const A = L.ach
  const rotulos: readonly Readonly<{ t: string; x: number; y: number }>[] = L.rotulos
  return (
    <div ref={medida}>
      <QuadroI largura={W} altura={H}>
        <TextoV tamanho={L.frase.fs} style={em(L.frase.x, L.frase.y)}>
          {L.frase.texto.replace('8', String(alvo))}
        </TextoV>
        {rotulos.map((r) => (
          <RotuloV key={r.t} tamanho={L.rfs} style={em(r.x, r.y)}>
            {r.t}
          </RotuloV>
        ))}
        <span
          aria-hidden="true"
          style={{
            ...em(L.quadro.x, L.quadro.y, L.quadro.w, L.quadro.h),
            borderRadius: L.quadro.r,
            background: '#fff',
            boxShadow: `0 0 0 2px ${COR.azulClaro}`,
          }}
        />
        <span
          aria-live="polite"
          style={{
            ...BALOO,
            ...em(L.texto.x, L.texto.y, L.texto.w),
            fontWeight: 700,
            fontSize: L.texto.fs,
            lineHeight: 1.15,
            color: COR.tinta,
          }}
        >
          {duasvezesHistoria(coisa, ini, op, q)}
        </span>
        {icones}
        <span
          aria-live="polite"
          style={{
            ...BALOO,
            ...em(L.res.x, L.res.y, L.res.w),
            fontSize: L.res.fs,
            color: res === alvo ? COR.verdeEscuro : COR.vermelho,
          }}
        >
          {resTxt}
        </span>
        {DUASVEZES_COISAS.map((k, i) => {
          const on = coisa === k
          return (
            <button
              key={k}
              type="button"
              aria-label={DUASVEZES_PALAVRAS[k].plur}
              aria-pressed={on}
              disabled={parado}
              onClick={() => mudar({ coisa: k })}
              className="flex flex-col items-center justify-center gap-0.5 active:translate-y-1"
              style={{
                ...NUNITO,
                ...em(K.x + i * K.gap, K.y, K.w, K.h),
                lineHeight: 1,
                padding: '0 6px',
                borderRadius: 20,
                fontSize: K.fs,
                color: COR.tinta,
                background: on ? COR.amareloClaro : '#fff',
                boxShadow: on ? ANEL_ON : ANEL_OFF,
              }}
            >
              <Icone coisa={k} tamanho={K.is} />
              <span>{DUASVEZES_PALAVRAS[k].plur}</span>
            </button>
          )
        })}
        {stepper('ini')}
        {(['chegam', 'saem'] as const).map((o, i) => {
          const on = op === o
          const pos = L.ops[i] ?? L.ops[0]
          return (
            <button
              key={o}
              type="button"
              aria-pressed={on}
              disabled={parado}
              onClick={() => mudar({ op: o })}
              className="active:translate-y-1"
              style={{
                ...BALOO,
                ...em(pos.x, pos.y, L.opw, L.oph),
                borderRadius: 20,
                fontSize: L.ofs,
                color: o === 'chegam' ? COR.verdeEscuro : COR.vermelhoEscuro,
                background: on ? (o === 'chegam' ? COR.verdeClaro : COR.vermelhoClaro) : '#fff',
                boxShadow: on ? ANEL_ON : ANEL_OFF,
              }}
            >
              {o}
            </button>
          )
        })}
        {stepper('q')}
        <button
          type="button"
          disabled={parado}
          onClick={conferir}
          className="active:translate-y-1 disabled:opacity-60"
          style={{
            ...BALOO,
            ...em(L.pronto.x, L.pronto.y, L.pronto.w, L.pronto.h),
            borderRadius: 22,
            fontSize: L.pronto.fs,
            color: '#fff',
            background: COR.ilha,
            boxShadow: `0 6px 0 ${COR.ilhaEscura}`,
          }}
        >
          Pronto
        </button>
        {retrato ? null : (
          <RotuloV tamanho={L.rfs} style={em(A.lx, A.ly)}>
            Problemas que dão {alvo}:
          </RotuloV>
        )}
        <div role="list" aria-label={`Problemas que dão ${alvo}`}>
          {[0, 1].map((j) => {
            const key = achados[j]
            return (
              <span
                key={j}
                role="listitem"
                aria-label={key ? curto(key) : `Lugar ${j + 1}, vazio`}
                className={cn(treme === j && 'fg-wrong')}
                style={{
                  ...BALOO,
                  ...em(A.x[j] ?? 0, A.y, A.w, A.h),
                  boxSizing: 'border-box',
                  borderRadius: 16,
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: A.fs,
                  color: COR.verdeEscuro,
                  background: key ? '#d9f2e4' : 'transparent',
                  border: key ? `3px solid ${COR.verde}` : `3px dashed ${COR.azulClaro}`,
                }}
              >
                {key ? curto(key) : ''}
              </span>
            )
          })}
        </div>
      </QuadroI>
    </div>
  )
}

// ── Cartão (rodada 3) ────────────────────────────────────────────────────────────────────

/** A figura do cartão: o Téo no meio da fila e as setas das duas contagens. */
export function FilaCartao({ lugar, direita }: Readonly<{ lugar: number; direita: number }>) {
  const [medida, retrato] = useRetrato()
  const q = `Numa fila, o Téo é o ${lugar}º da esquerda e o ${direita}º da direita. Quantas crianças há na fila?`
  const aria = `${q} Desenho: o Téo no meio da fila, com crianças dos dois lados, uma seta da esquerda até ele (${lugar}º) e outra da direita até ele (${direita}º).`
  const texto = { fontFamily: 'Nunito, sans-serif', fontWeight: 900 } as const
  const algarismo = { fontFamily: "'Baloo 2', sans-serif", fontWeight: 800 } as const
  const kid = (x: number, y: number, w: number, h: number, cor: string, op = 1) => (
    <g
      key={`${x}-${y}`}
      transform={`translate(${x} ${y}) scale(${(w / 64).toFixed(3)} ${(h / 72).toFixed(3)})`}
      opacity={op}
    >
      <circle cx="32" cy="18" r="13" fill="#f2c9a0" stroke={COR.tinta} strokeWidth="3" />
      <path d="M19 15 Q32 0 45 15" fill="#5a3b22" />
      <path
        d="M12 68 L12 46 Q12 33 32 33 Q52 33 52 46 L52 68 Z"
        fill={cor}
        stroke={COR.tinta}
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </g>
  )
  const seta = (
    x1: number,
    x2: number,
    y: number,
    lx: number,
    ly: number,
    txt: string,
    fs: number,
  ) => {
    const dir = x2 < x1 ? -1 : 1
    return (
      <g key={txt}>
        <path
          d={`M${x1} ${y} L${x2} ${y}`}
          stroke={COR.noite}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d={`M${x2 - dir * 12} ${y - 8} L${x2} ${y} L${x2 - dir * 12} ${y + 8}`}
          fill="none"
          stroke={COR.noite}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text x={lx} y={ly} textAnchor="middle" {...algarismo} fontSize={fs} fill={COR.noite}>
          {txt}
        </text>
      </g>
    )
  }
  const pontos = (x: number, y: number, r: number, g: number) =>
    [0, 1, 2].map((i) => <circle key={`${x}-${i}`} cx={x + i * g} cy={y} r={r} fill={COR.noite} />)
  if (retrato)
    return (
      <div ref={medida}>
        <svg role="img" aria-label={aria} viewBox="0 0 342 236" className="h-auto w-full">
          <rect width="342" height="236" rx="18" fill={COR.fundo} />
          {[
            `Numa fila, o Téo é o ${lugar}º da esquerda e o`,
            `${direita}º da direita. Quantas crianças há na`,
            'fila?',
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
          {pontos(22, 132, 3, 9)}
          {kid(52, 100, 40, 56, '#7ea0ee', 0.55)}
          {kid(98, 100, 40, 56, '#7ea0ee', 0.55)}
          {kid(151, 100, 40, 56, LARANJA)}
          {kid(204, 100, 40, 56, '#7ea0ee', 0.55)}
          {kid(250, 100, 40, 56, '#7ea0ee', 0.55)}
          {pontos(302, 132, 3, 9)}
          <text
            x="171"
            y="96"
            textAnchor="middle"
            {...algarismo}
            fontSize="14"
            fill={LARANJA_ESCURO}
          >
            Téo
          </text>
          {seta(14, 160, 174, 80, 196, `${lugar}º da esquerda`, 14)}
          {seta(328, 182, 174, 262, 196, `${direita}º da direita`, 14)}
        </svg>
      </div>
    )
  return (
    <div ref={medida}>
      <svg role="img" aria-label={aria} viewBox="0 0 1104 262" className="h-auto w-full">
        <rect width="1104" height="262" rx="22" fill={COR.fundo} />
        <text x="552" y="40" textAnchor="middle" {...texto} fontSize="26" fill={COR.tinta}>
          {`Numa fila, o Téo é o ${lugar}º da esquerda e o ${direita}º da direita.`}
        </text>
        <text x="552" y="76" textAnchor="middle" {...texto} fontSize="26" fill={COR.tinta}>
          Quantas crianças há na fila?
        </text>
        {pontos(190, 166, 6, 18)}
        {kid(260, 118, 64, 88, '#7ea0ee', 0.55)}
        {kid(350, 118, 64, 88, '#7ea0ee', 0.55)}
        {kid(520, 118, 64, 88, LARANJA)}
        {kid(690, 118, 64, 88, '#7ea0ee', 0.55)}
        {kid(780, 118, 64, 88, '#7ea0ee', 0.55)}
        {pontos(878, 166, 6, 18)}
        <text
          x="552"
          y="110"
          textAnchor="middle"
          {...algarismo}
          fontSize="22"
          fill={LARANJA_ESCURO}
        >
          Téo
        </text>
        {seta(140, 540, 226, 340, 254, `${lugar}º da esquerda`, 22)}
        {seta(964, 564, 226, 764, 254, `${direita}º da direita`, 22)}
      </svg>
    </div>
  )
}
