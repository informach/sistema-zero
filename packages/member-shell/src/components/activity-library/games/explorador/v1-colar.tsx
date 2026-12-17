'use client'

import {
  MEUCOLAR_CONTAS,
  MEUCOLAR_NOME,
  type MeucolarForma,
  meucolarAcertou,
  meucolarBlocoErro,
  meucolarCertas,
  meucolarFaixaErro,
  meucolarFigura,
  meucolarJanela,
} from '@sistemazero/core/activity-games/explorador/v1'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { FAISCA_PACE } from '../faisca-game-kit'
import { QuadroI } from './i1-pecas'
import { BALOO, COR, em, maiuscula, NUNITO, useRetrato } from './m1-pecas'
import { porqueAberto } from './porque'
import type { ExploradorGameProps } from './tipos'
import { PorqueNoPalco, TextoV } from './v1-pecas'

/**
 * V02 · O colar que eu invento (protótipo `V02-Colar`, largo e celular). R1: a paleta de quatro
 * contas (cor e forma diferentes), o bloco de 3 que a criança inventa e o colar: os 3 primeiros
 * blocos à vista e o resto no saquinho; a 20ª entre as contas do bloco, “Conferir montando” acende
 * o colar inteiro e sobe o porquê. R2: a faixa 1, 2, 3 e as casas 21–26 tampadas; marcar as que
 * são quadrado e “Pronto” (a 1ª etapa, conferida aqui com os dados públicos); depois a figura da
 * posição 60. Brinquedo do cartão: as casas 22–27; tocar revela a figura.
 */
export function ColarView(props: ExploradorGameProps<'meucolar'>) {
  if (props.config.stage === 'desenho') return <Faixa {...props} />
  if (props.config.stage === 'brinquedo') return <FaixaQueRevela {...props} />
  return <MeuColar {...props} />
}

type Conta = (typeof MEUCOLAR_CONTAS)[number]

const D = {
  redonda: 'M20 4a16 16 0 1 0 0.01 0z',
  quadrada: 'M6 6h28v28H6z',
  triangulo: 'M20 4L37 34H3z',
  losango: 'M20 2l17 18-17 18L3 20z',
  estrela: 'M20 3l5 10.5 11.5 1.5-8.5 8 2.2 11.5L20 29l-10.2 5.5L12 23 3.5 15l11.5-1.5z',
  coracao: 'M20 34C8 25 3 19 3 12.5A8.5 8.5 0 0 1 20 9a8.5 8.5 0 0 1 17 3.5C37 19 32 25 20 34z',
} as const

const CONTA: Readonly<Record<Conta, { nome: string; cor: string; d: string }>> = {
  vermelha: { nome: 'vermelha redonda', cor: '#e0453a', d: D.redonda },
  azul: { nome: 'azul quadrada', cor: '#1b5cf3', d: D.quadrada },
  amarela: { nome: 'amarela de triângulo', cor: '#ffc02e', d: D.triangulo },
  verde: { nome: 'verde de losango', cor: '#0f9a55', d: D.losango },
}

const FIGURA: Readonly<Record<MeucolarForma, { cor: string; d: string }>> = {
  estrela: { cor: '#ffc02e', d: D.estrela },
  bola: { cor: '#f368a6', d: D.redonda },
  quadrado: { cor: '#0f9a55', d: D.quadrada },
  triangulo: { cor: '#1b5cf3', d: D.triangulo },
  coracao: { cor: '#e0453a', d: D.coracao },
}

/** Uma conta ou figura desenhada (40 × 40, com o contorno escuro do protótipo). */
function Forma({ d, cor, tamanho }: Readonly<{ d: string; cor: string; tamanho: number }>) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 40 40"
      aria-hidden="true"
      style={{ display: 'block' }}
    >
      <path d={d} fill={cor} stroke={COR.tinta} strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  )
}

const W_LARGO = 1152
const W_CEL = 366
const H = 552
const ANEL_OK = `0 0 0 5px ${COR.verde}, 0 7px 0 5px ${COR.verdeEscuro}`
const ANEL_RUIM = `0 0 0 5px ${COR.vermelho}, 0 7px 0 5px ${COR.vermelhoEscuro}`
const ANEL_AMARELO = `0 0 0 5px ${COR.amarelo}, 0 6px 0 5px ${COR.amareloEscuro}`
const ANEL_BRANCO = `0 0 0 3px ${COR.borda}, 0 7px 0 3px ${COR.bordaFundo}`
const ANEL_TAMPA = `0 0 0 3px ${COR.tinta}, 0 6px 0 3px ${COR.tinta}`
const NOITE_SACO = '#2c3550'

// ── R1: o colar inventado ────────────────────────────────────────────────────────────────

const COLAR = {
  largo: {
    frase: { x: 36, y: 6, fs: 24, texto: 'Invente o seu colar: escolha um bloco de 3 contas.' },
    cs: 44,
    pos: (k: number) => ({ x: 266 + ((k - 1) % 10) * 64, y: k <= 10 ? 52 : 138 }),
    nOff: 50,
    nfs: 17,
    sacos: [
      { x: 832, y: 42, w: 64, h: 86 },
      { x: 256, y: 128, w: 644, h: 86 },
    ],
    saquinho: { x: 780, y: 216, w: 120, fs: 16 },
    seuBloco: { x: 107, y: 224 },
    contas: { x: 64, y: 378 },
    bloco: { x: 107, y: 260, w: 110, gap: 16, s: 70 },
    paleta: { x: 64, y: 412, w: 100, gap: 16, s: 64 },
    pergunta: { x: 616, y: 228, w: 500, fs: 28, align: 'left' as const },
    cartas: { x: 616, y: 276, w: 130, gap: 20, s: 86 },
    montar: { x: 616, y: 428, w: 430, h: 76, fs: 28 },
    porque: 220,
  },
  celular: {
    frase: { x: 12, y: 2, fs: 18, texto: 'Invente um bloco de 3 contas.' },
    cs: 28,
    pos: (k: number) => ({ x: 12 + ((k - 1) % 10) * 34, y: k <= 10 ? 36 : 92 }),
    nOff: 30,
    nfs: 12,
    sacos: [
      { x: 307, y: 30, w: 40, h: 50 },
      { x: 7, y: 86, w: 344, h: 50 },
    ],
    saquinho: { x: 248, y: 136, w: 100, fs: 12 },
    seuBloco: null,
    contas: null,
    bloco: { x: 49, y: 152, w: 80, gap: 14, s: 50 },
    paleta: { x: 18, y: 468, w: 72, gap: 14, s: 46 },
    pergunta: { x: 12, y: 240, w: 342, fs: 18, align: 'center' as const },
    cartas: { x: 23, y: 270, w: 96, gap: 16, s: 62 },
    montar: { x: 12, y: 378, w: 342, h: 60, fs: 22 },
    porque: 236,
  },
} as const

function MeuColar({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'meucolar'>) {
  const [medida, retrato] = useRetrato()
  const L = retrato ? COLAR.celular : COLAR.largo
  const W = retrato ? W_CEL : W_LARGO
  const paleta: readonly Conta[] = config.paleta ?? MEUCOLAR_CONTAS
  const b = config.bloco ?? 3
  const alvo = config.alvo ?? 20
  const bloco: readonly (Conta | null)[] = play.bloco ?? Array.from({ length: b }, () => null)
  const erro = meucolarBlocoErro(play)
  const valido = erro === null
  const acertou = meucolarAcertou(config, play)
  const montou = Boolean(play.montou)
  const inteiros = Math.floor(alvo / b) * b
  const [montado, setMontado] = useState(3 * b)
  const [montando, setMontando] = useState(false)
  const [iguais, setIguais] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  const ate = montou ? alvo : montado
  const verPorque = Boolean(config.porque) && (montou || porqueAberto(marks, play.porque))
  const fins = marks.has('fins')

  const pronto = () => onSay('Seu colar está pronto. Confira montando.')
  function porConta(k: Conta) {
    if (disabled) return
    if (acertou) return pronto()
    const i = bloco.indexOf(null)
    if (i < 0) return onSay('O bloco já tem 3 contas. Toque numa conta do bloco para tirar.')
    const next = bloco.map((item, j) => (j === i ? k : item))
    setIguais(false)
    onPlay({ ...play, bloco: next, answer: null })
    if (next.includes(null)) return
    if (new Set(next).size === 1) {
      setIguais(true)
      return onSay('Assim não dá para ver o padrão. Use pelo menos duas cores.')
    }
    onSay(
      `Seu colar está pronto! As contas de ${3 * b + 1} a ${alvo} estão no saquinho. Qual é a ${alvo}ª conta?`,
    )
  }
  function tirar(i: number) {
    if (disabled) return
    if (acertou) return pronto()
    if (bloco[i] == null) return onSay('Toque numa conta embaixo para pôr no bloco.')
    setIguais(false)
    onPlay({ ...play, bloco: bloco.map((item, j) => (j === i ? null : item)), answer: null })
  }
  function montar() {
    if (disabled || montando || montou) return
    if (!acertou) return onSay(`Primeiro escolha a ${alvo}ª conta.`)
    const passos: number[] = []
    for (let m = 3 * b; m < alvo; ) {
      m = m + b > inteiros ? alvo : m + b
      passos.push(m)
    }
    setMontando(true)
    onSay(`Montando de bloco em bloco: ${passos.slice(0, -1).join(', ')}… ${alvo}!`)
    const pace = Math.max(1, Math.round(FAISCA_PACE.count * 0.56))
    const andar = (i: number) => {
      timer.current = setTimeout(() => {
        const m = passos[i] ?? alvo
        setMontado(m)
        if (i + 1 < passos.length) return andar(i + 1)
        setMontando(false)
        ;(onDecide ?? onPlay)({ ...play, montou: true })
      }, pace)
    }
    andar(0)
  }

  const cs = L.cs
  const contas: ReactNode[] = []
  for (let k = 1; k <= alvo; k++) {
    const p = L.pos(k)
    const item = valido ? bloco[(k - 1) % b] : null
    const c = item ? CONTA[item] : null
    const ve = Boolean(c) && k <= ate
    const lit = fins && k % b === 0 && k <= inteiros
    const fim = k === alvo && ate >= alvo
    const escondida = k > 3 * b
    contas.push(
      <span
        key={k}
        role="listitem"
        aria-label={`Conta ${k}${ve && c ? `: ${c.nome}` : escondida ? ': no saquinho' : ''}`}
        className={cn(fim || lit ? 'fg-agora' : undefined)}
        style={{
          ...em(p.x, p.y, cs, cs),
          borderRadius: '50%',
          boxShadow: lit
            ? `0 0 0 4px ${COR.amarelo}`
            : fim
              ? `0 0 0 4px ${COR.verde}`
              : ve
                ? 'none'
                : escondida
                  ? 'inset 0 0 0 2px #5d6a8f'
                  : `inset 0 0 0 2px ${COR.azulLinha}`,
        }}
      >
        {ve && c ? <Forma d={c.d} cor={c.cor} tamanho={cs} /> : null}
      </span>,
      <span
        key={`n${k}`}
        aria-hidden="true"
        style={{
          ...BALOO,
          ...em(p.x - 6, p.y + L.nOff, cs + 12),
          textAlign: 'center',
          fontSize: L.nfs,
          color: lit
            ? COR.amareloEscuro
            : k === alvo
              ? '#a3195b'
              : escondida && ate < k
                ? COR.azulClaro
                : COR.noite,
        }}
      >
        {k}
      </span>,
    )
  }
  const centro = (k: number) => {
    const p = L.pos(k)
    return `${p.x + cs / 2} ${p.y + cs / 2}`
  }
  const m = Math.max(10, ate)
  const fio = `M${centro(1)} L${centro(Math.min(10, alvo))}${m > 10 ? ` M${centro(11)} L${centro(m)}` : ''}`

  const P = L.paleta
  const B = L.bloco
  const K = L.cartas
  return (
    <div ref={medida}>
      <QuadroI largura={W} altura={H}>
        <TextoV tamanho={L.frase.fs} style={em(L.frase.x, L.frase.y)}>
          {L.frase.texto}
        </TextoV>
        {L.sacos.map((s) => (
          <span
            key={`${s.x}-${s.y}`}
            aria-hidden="true"
            style={{
              ...em(s.x, s.y, s.w, s.h),
              borderRadius: 16,
              background: NOITE_SACO,
              opacity: ate >= alvo ? 0.18 : 1,
              transition: 'opacity .4s ease',
            }}
          />
        ))}
        <span
          aria-hidden="true"
          style={{
            ...NUNITO,
            ...em(L.saquinho.x, L.saquinho.y, L.saquinho.w),
            textAlign: 'right',
            fontSize: L.saquinho.fs,
            color: COR.cinzaTexto,
          }}
        >
          saquinho
        </span>
        <svg
          aria-hidden="true"
          width={W}
          height={H}
          style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}
        >
          <path
            d={fio}
            fill="none"
            stroke="#8b6b4a"
            strokeWidth={retrato ? 3 : 4}
            strokeLinecap="round"
          />
        </svg>
        <div role="list" aria-label="O colar">
          {contas}
        </div>
        {L.seuBloco ? (
          <TextoV tamanho={24} style={em(L.seuBloco.x, L.seuBloco.y)}>
            Seu bloco
          </TextoV>
        ) : null}
        {L.contas ? (
          <TextoV tamanho={24} style={em(L.contas.x, L.contas.y)}>
            Contas
          </TextoV>
        ) : null}
        {paleta.map((k, i) => {
          const c = CONTA[k]
          return (
            <button
              key={k}
              type="button"
              aria-label={`Conta ${c.nome}`}
              disabled={disabled}
              onClick={() => porConta(k)}
              className="grid place-items-center active:translate-y-1"
              style={{
                ...em(P.x + i * (P.w + P.gap), P.y, P.w, P.w),
                borderRadius: 22,
                background: '#fff',
                boxShadow: `0 0 0 3px ${COR.borda}, 0 6px 0 3px ${COR.bordaFundo}`,
              }}
            >
              <Forma d={c.d} cor={c.cor} tamanho={P.s} />
            </button>
          )
        })}
        {bloco.map((k, i) => {
          const c = k ? CONTA[k] : null
          const ruim = iguais || (marks.has('iguais') && erro === 'iguais')
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: os lugares fixos do bloco
              key={i}
              type="button"
              aria-label={
                c
                  ? `Lugar ${i + 1} do bloco: conta ${c.nome}. Toque para tirar.`
                  : `Lugar ${i + 1} do bloco, vazio`
              }
              disabled={disabled}
              onClick={() => tirar(i)}
              className={cn('grid place-items-center active:translate-y-1', ruim && 'fg-wrong')}
              style={{
                ...em(B.x + i * (B.w + B.gap), B.y, B.w, B.w),
                borderRadius: 22,
                background: c ? '#fff' : COR.fundo,
                boxShadow: ruim
                  ? `0 0 0 4px ${COR.vermelho}, 0 6px 0 4px ${COR.vermelhoEscuro}`
                  : c
                    ? `0 0 0 3px ${COR.ilha}, 0 6px 0 3px ${COR.ilhaEscura}`
                    : `inset 0 0 0 3px ${COR.azulLinha}`,
              }}
            >
              {c ? <Forma d={c.d} cor={c.cor} tamanho={B.s} /> : null}
            </button>
          )
        })}
        {valido ? (
          <>
            <TextoV
              tamanho={L.pergunta.fs}
              style={{
                ...em(L.pergunta.x, L.pergunta.y, L.pergunta.w),
                textAlign: L.pergunta.align,
              }}
            >
              Qual é a {alvo}ª conta do seu colar?
            </TextoV>
            <fieldset disabled={disabled || montou || montando} className="m-0 border-0 p-0">
              <legend className="sr-only">Qual é a {alvo}ª conta do seu colar?</legend>
              {bloco.map((k, i) => {
                if (!k) return null
                const c = CONTA[k]
                const on = play.answer === i
                const ok = on && acertou
                const ruim = on && !acertou
                return (
                  <button
                    // biome-ignore lint/suspicious/noArrayIndexKey: os lugares fixos do bloco
                    key={i}
                    type="button"
                    aria-label={`A ${i + 1}ª do bloco: conta ${c.nome}`}
                    aria-pressed={on}
                    onClick={() => onPlay({ ...play, answer: i })}
                    className={cn(
                      'grid place-items-center active:translate-y-1',
                      ruim && marks.has(`carta-${i}`) && 'fg-wrong',
                    )}
                    style={{
                      ...em(K.x + i * (K.w + K.gap), K.y, K.w, K.w),
                      borderRadius: 24,
                      background: ok ? COR.verdeClaro : ruim ? COR.vermelhoClaro : '#fff',
                      boxShadow: ok ? ANEL_OK : ruim ? ANEL_RUIM : ANEL_BRANCO,
                    }}
                  >
                    <Forma d={c.d} cor={c.cor} tamanho={K.s} />
                  </button>
                )
              })}
            </fieldset>
          </>
        ) : null}
        {acertou && !verPorque ? (
          <button
            type="button"
            disabled={disabled || montando}
            onClick={montar}
            className={cn(
              'active:translate-y-1 disabled:opacity-60',
              marks.has('montar') && 'fg-float',
            )}
            style={{
              ...BALOO,
              ...em(L.montar.x, L.montar.y, L.montar.w, L.montar.h),
              borderRadius: 22,
              fontSize: L.montar.fs,
              color: '#fff',
              background: COR.ilha,
              boxShadow: `0 6px 0 ${COR.ilhaEscura}`,
              zIndex: 5,
            }}
          >
            Conferir montando
          </button>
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

// ── Casas tampadas (a faixa e o brinquedo) ───────────────────────────────────────────────

type CasaV = Readonly<{
  n: number
  x: number
  y: number
  w: number
  h: number
  aberta: boolean
  figura: MeucolarForma
  fundo: string
  anel: string
  interrogacao: string
  treme: boolean
  aria: string
}>

function Casas({
  casas,
  forma,
  numero,
  interrogacao,
  nOff,
  disabled,
  onTocar,
}: Readonly<{
  casas: readonly CasaV[]
  forma: number
  numero: number
  interrogacao: number
  nOff: number
  disabled: boolean
  onTocar: (n: number) => void
}>) {
  return (
    <>
      {casas.map((q) => {
        const f = FIGURA[q.figura]
        return (
          <div key={q.n}>
            <button
              type="button"
              aria-label={q.aria}
              disabled={disabled}
              onClick={() => onTocar(q.n)}
              className={cn('grid place-items-center active:translate-y-1', q.treme && 'fg-wrong')}
              style={{
                ...em(q.x, q.y, q.w, q.h),
                borderRadius: 20,
                background: q.fundo,
                boxShadow: q.anel,
              }}
            >
              {q.aberta ? (
                <Forma d={f.d} cor={f.cor} tamanho={forma} />
              ) : (
                <span style={{ ...BALOO, fontSize: interrogacao, color: q.interrogacao }}>?</span>
              )}
            </button>
            <span
              aria-hidden="true"
              style={{
                ...BALOO,
                ...em(q.x, q.y + nOff, q.w),
                textAlign: 'center',
                fontSize: numero,
                color: COR.noite,
              }}
            >
              {q.n}
            </span>
          </div>
        )
      })}
    </>
  )
}

/** Um efeito que some sozinho (a casa errada treme). */
function usePiscada(ms: number) {
  const [valor, setValor] = useState<number | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  function acender(next: number | null) {
    if (timer.current) clearTimeout(timer.current)
    setValor(next)
    timer.current = setTimeout(() => setValor(null), ms)
  }
  return [valor, acender] as const
}

// ── R2: a faixa de posições ──────────────────────────────────────────────────────────────

const FAIXA = {
  largo: {
    frase: { x: 36, y: 6, w: 1090, fs: 24 },
    ini: { x: 36, y: 88, w: 100, gap: 10, nOff: 106, s: 66 },
    dots: { x: 376, y: 104, fs: 64 },
    casa: { w: 100, h: 100, pos: (i: number) => ({ x: 476 + i * 110, y: 88 }), nOff: 106 },
    forma: 66,
    ifs: 60,
    nfs: 24,
    pronto: { x: 476, y: 250, w: 230, h: 76, fs: 30 },
    e2: { x: 36, y: 266, fs: 30 },
    figs: { x: 36, y: 318, w: 140, h: 120, gap: 160, s: 76 },
  },
  celular: {
    frase: { x: 12, y: 2, w: 342, fs: 18 },
    ini: { x: 12, y: 80, w: 80, gap: 8, nOff: 84, s: 52 },
    dots: { x: 284, y: 108, fs: 40 },
    casa: {
      w: 100,
      h: 80,
      pos: (i: number) => ({ x: 12 + (i % 3) * 121, y: 196 + Math.floor(i / 3) * 112 }),
      nOff: 84,
    },
    forma: 56,
    ifs: 48,
    nfs: 18,
    pronto: { x: 12, y: 430, w: 342, h: 64, fs: 26 },
    e2: { x: 12, y: 416, fs: 22 },
    figs: { x: 12, y: 448, w: 100, h: 92, gap: 121, s: 56 },
  },
} as const

function Faixa({ config, play, disabled, marks, onPlay, onSay }: ExploradorGameProps<'meucolar'>) {
  const [medida, retrato] = useRetrato()
  const L = retrato ? FAIXA.celular : FAIXA.largo
  const W = retrato ? W_CEL : W_LARGO
  const padrao: readonly MeucolarForma[] = config.padrao ?? ['estrela', 'bola', 'quadrado']
  const mostra = config.mostra ?? 21
  const longe = config.longe ?? 60
  const janela = meucolarJanela(config)
  const certas = meucolarCertas(config)
  const marcadas = play.marcadas ?? []
  const abertas = play.abertas ?? []
  const achou = Boolean(play.achou)
  const figuraDe = (n: number): MeucolarForma => meucolarFigura(padrao, n) ?? 'estrela'
  const nomeDe = (n: number) => MEUCOLAR_NOME[figuraDe(n)]
  const [treme, tremer] = usePiscada(700)

  function tocar(n: number) {
    if (disabled) return
    if (achou) return onSay(`A ${n} é ${nomeDe(n)}. E a posição ${longe}?`)
    const on = marcadas.includes(n)
    onPlay({ ...play, marcadas: on ? marcadas.filter((x) => x !== n) : [...marcadas, n] })
  }
  function pronto() {
    if (disabled || achou) return
    const erro = meucolarFaixaErro(config, marcadas)
    if (!erro) {
      onPlay({ ...play, achou: true, abertas: janela })
      const passo = padrao.length
      return onSay(
        `Isso: ${certas.join(' e ')}! De ${passo} em ${passo} o ${nomeDe(mostra)} volta. E a posição ${longe}?`,
      )
    }
    if (erro.ruins.length)
      onPlay({
        ...play,
        marcadas: marcadas.filter((n) => !erro.ruins.includes(n)),
        abertas: [...abertas, ...erro.ruins.filter((n) => !abertas.includes(n))],
      })
    tremer(erro.casa)
    onSay(erro.texto)
  }

  const casas: CasaV[] = janela.map((n, i) => {
    const p = L.casa.pos(i)
    const aberta = abertas.includes(n)
    const marcada = marcadas.includes(n)
    const certaAberta = aberta && certas.includes(n)
    const erradaAberta = aberta && !certas.includes(n) && !achou
    return {
      n,
      x: p.x,
      y: p.y,
      w: L.casa.w,
      h: L.casa.h,
      aberta,
      figura: figuraDe(n),
      fundo: aberta
        ? erradaAberta
          ? COR.vermelhoClaro
          : certaAberta
            ? COR.verdeClaro
            : '#fff'
        : marcada
          ? COR.amareloClaro
          : NOITE_SACO,
      anel: erradaAberta
        ? `0 0 0 4px ${COR.vermelho}, 0 6px 0 4px ${COR.vermelhoEscuro}`
        : marcada || certaAberta
          ? ANEL_AMARELO
          : ANEL_TAMPA,
      interrogacao: marcada ? COR.amareloEscuro : COR.amarelo,
      treme: treme === n,
      aria: `Casa ${n}: ${aberta ? nomeDe(n) : marcada ? 'marcada' : 'tampada'}`,
    }
  })
  const F = L.figs
  return (
    <div ref={medida}>
      <QuadroI largura={W} altura={H}>
        <TextoV tamanho={L.frase.fs} style={em(L.frase.x, L.frase.y, L.frase.w)}>
          A posição {mostra} é {nomeDe(mostra)}. Toque nas casas de {janela[0]} a {janela.at(-1)}{' '}
          que também são {nomeDe(mostra)}.
        </TextoV>
        {padrao.map((k, i) => {
          const f = FIGURA[k]
          const x = L.ini.x + i * (L.ini.w + L.ini.gap)
          return (
            <div key={k}>
              <span
                role="img"
                aria-label={`Posição ${i + 1}: ${MEUCOLAR_NOME[k]}`}
                className="grid place-items-center"
                style={{
                  ...em(x, L.ini.y, L.ini.w, L.ini.w),
                  borderRadius: 20,
                  background: '#fff',
                  boxShadow: `0 0 0 3px ${COR.azulClaro}`,
                }}
              >
                <Forma d={f.d} cor={f.cor} tamanho={L.ini.s} />
              </span>
              <span
                aria-hidden="true"
                style={{
                  ...BALOO,
                  ...em(x, L.ini.y + L.ini.nOff, L.ini.w),
                  textAlign: 'center',
                  fontSize: L.nfs,
                  color: COR.noite,
                }}
              >
                {i + 1}
              </span>
            </div>
          )
        })}
        <span
          aria-hidden="true"
          style={{ ...BALOO, ...em(L.dots.x, L.dots.y), fontSize: L.dots.fs, color: COR.noite }}
        >
          …
        </span>
        <Casas
          casas={casas}
          forma={L.forma}
          numero={L.nfs}
          interrogacao={L.ifs}
          nOff={L.casa.nOff}
          disabled={disabled}
          onTocar={tocar}
        />
        {achou ? (
          <>
            <TextoV tamanho={L.e2.fs} style={em(L.e2.x, L.e2.y)}>
              E a posição {longe}?
            </TextoV>
            <fieldset disabled={disabled} className="m-0 border-0 p-0">
              <legend className="sr-only">E a posição {longe}?</legend>
              {(config.figuras ?? padrao).map((k, i) => {
                const f = FIGURA[k]
                const on = play.figura === k
                const ruim = on && marks.has(`figura-${k}`)
                return (
                  <button
                    key={k}
                    type="button"
                    aria-label={MEUCOLAR_NOME[k]}
                    aria-pressed={on}
                    onClick={() => onPlay({ ...play, figura: k })}
                    className={cn(
                      'grid place-items-center active:translate-y-1',
                      ruim && 'fg-wrong',
                    )}
                    style={{
                      ...em(F.x + i * F.gap, F.y, F.w, F.h),
                      borderRadius: 22,
                      background: ruim ? COR.vermelhoClaro : on ? COR.fundo3 : '#fff',
                      boxShadow: ruim
                        ? ANEL_RUIM
                        : on
                          ? `0 0 0 5px ${COR.ilha}, 0 7px 0 5px ${COR.ilhaEscura}`
                          : ANEL_BRANCO,
                    }}
                  >
                    <Forma d={f.d} cor={f.cor} tamanho={F.s} />
                  </button>
                )
              })}
            </fieldset>
          </>
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={pronto}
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
        )}
      </QuadroI>
    </div>
  )
}

// ── Brinquedo do cartão: as casas que revelam ────────────────────────────────────────────

const REVELA = {
  largo: {
    frase: { x: 76, y: 18, w: 1000, fs: 28 },
    casa: { w: 130, h: 130, pos: (i: number) => ({ x: 76 + i * 160, y: 118 }), nOff: 138 },
    forma: 84,
    ifs: 72,
    nfs: 28,
  },
  celular: {
    frase: { x: 12, y: 6, w: 342, fs: 18 },
    casa: {
      w: 100,
      h: 100,
      pos: (i: number) => ({ x: 12 + (i % 3) * 121, y: 86 + Math.floor(i / 3) * 140 }),
      nOff: 106,
    },
    forma: 64,
    ifs: 54,
    nfs: 20,
  },
} as const

function FaixaQueRevela({
  config,
  play,
  disabled,
  mode = 'play',
  onPlay,
  onSay,
}: ExploradorGameProps<'meucolar'>) {
  const [medida, retrato] = useRetrato()
  const L = retrato ? REVELA.celular : REVELA.largo
  const W = retrato ? W_CEL : W_LARGO
  const padrao: readonly MeucolarForma[] = config.padrao ?? ['estrela', 'bola', 'quadrado']
  const mostra = config.mostra ?? 22
  const janela = meucolarJanela(config)
  const abertas = play.abertas ?? []
  const [luz, setLuz] = useState<number | null>(null)
  const parado = disabled || mode === 'still'
  const figuraDe = (n: number): MeucolarForma => meucolarFigura(padrao, n) ?? 'estrela'
  const nomeDe = (n: number) => MEUCOLAR_NOME[figuraDe(n)]
  const procura = figuraDe(mostra)

  function tocar(n: number) {
    if (parado) return
    setLuz(n)
    if (n !== mostra && !abertas.includes(n)) onPlay({ ...play, abertas: [...abertas, n] })
    if (n === mostra) return onSay(`A ${n} é ${nomeDe(n)}, o cartão já mostra.`)
    if (figuraDe(n) === procura) return onSay(`O ${n} é ${nomeDe(n)}! Volte ao cartão e escolha.`)
    onSay(`A ${n} é ${nomeDe(n)}.`)
  }

  const casas: CasaV[] = janela.map((n, i) => {
    const p = L.casa.pos(i)
    const aberta = n === mostra || abertas.includes(n)
    const lit = luz === n
    return {
      n,
      x: p.x,
      y: p.y,
      w: L.casa.w,
      h: L.casa.h,
      aberta,
      figura: figuraDe(n),
      fundo: aberta
        ? lit && n !== mostra && figuraDe(n) === procura
          ? COR.verdeClaro
          : '#fff'
        : NOITE_SACO,
      anel: lit ? ANEL_AMARELO : ANEL_TAMPA,
      interrogacao: COR.amarelo,
      treme: false,
      aria: `Casa ${n}: ${aberta ? nomeDe(n) : 'tampada'}`,
    }
  })
  return (
    <div ref={medida}>
      <QuadroI largura={W} altura={H}>
        <TextoV tamanho={L.frase.fs} style={em(L.frase.x, L.frase.y, L.frase.w)}>
          {retrato
            ? `A ${mostra} é ${nomeDe(mostra)}. Toque numa casa para ver a figura.`
            : `${maiuscula(padrao.map((k) => MEUCOLAR_NOME[k]).join(', '))} se repetem. A ${mostra} é ${nomeDe(mostra)}. Toque numa casa para ver a figura.`}
        </TextoV>
        <Casas
          casas={casas}
          forma={L.forma}
          numero={L.nfs}
          interrogacao={L.ifs}
          nOff={L.casa.nOff}
          disabled={parado}
          onTocar={tocar}
        />
      </QuadroI>
    </div>
  )
}

// ── Cartão (rodada 3) ────────────────────────────────────────────────────────────────────

/** A figura do cartão: o bloco que se repete, a casa contada aberta e as outras tampadas. */
export function ColarCartao({
  padrao,
  janela,
}: Readonly<{ padrao: readonly MeucolarForma[]; janela: readonly [number, number] }>) {
  const [medida, retrato] = useRetrato()
  const casas = Array.from({ length: janela[1] - janela[0] + 1 }, (_, i) => janela[0] + i)
  const primeira = padrao[(janela[0] - 1) % padrao.length] ?? 'estrela'
  const nomes = padrao.map((k) => MEUCOLAR_NOME[k])
  const Lista = maiuscula(nomes.join(', '))
  const nome = MEUCOLAR_NOME[primeira]
  const aria = `${Lista} se repetem. A posição ${janela[0]} é ${nome}. Qual destas posições também é ${nome}? A faixa mostra a ${janela[0]} aberta, com ${nome === 'estrela' ? 'uma estrela' : `um ${nome}`}, e as casas de ${janela[0] + 1} a ${janela[1]} tampadas.`
  const texto = { fontFamily: 'Nunito, sans-serif', fontWeight: 900 } as const
  const algarismo = { fontFamily: "'Baloo 2', sans-serif", fontWeight: 800 } as const
  const forma = (x: number, y: number, s: number, k: MeucolarForma) => (
    <g transform={`translate(${x} ${y}) scale(${s / 40})`}>
      <path
        d={FIGURA[k].d}
        fill={FIGURA[k].cor}
        stroke={COR.tinta}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </g>
  )
  const casa = (x: number, y: number, s: number, n: number, aberta: boolean, nfs: number) => (
    <g key={n}>
      <rect
        x={x}
        y={y}
        width={s}
        height={s}
        rx={Math.floor(s / 6)}
        fill={aberta ? '#fff' : NOITE_SACO}
        stroke={COR.tinta}
        strokeWidth="3"
      />
      {aberta ? (
        forma(x + s * 0.18, y + s * 0.18, s * 0.64, primeira)
      ) : (
        <text
          x={x + s / 2}
          y={y + s * 0.7}
          textAnchor="middle"
          {...algarismo}
          fontSize={Math.floor(s * 0.55)}
          fill={COR.amarelo}
        >
          ?
        </text>
      )}
      <text
        x={x + s / 2}
        y={y + s + nfs + 4}
        textAnchor="middle"
        {...algarismo}
        fontSize={nfs}
        fill={COR.noite}
      >
        {n}
      </text>
    </g>
  )
  if (retrato)
    return (
      <div ref={medida}>
        <svg role="img" aria-label={aria} viewBox="0 0 342 236" className="h-auto w-full">
          <rect width="342" height="236" rx="18" fill={COR.fundo} />
          {[
            `${Lista} se repetem.`,
            `A posição ${janela[0]} é ${nome}. Qual destas`,
            `posições também é ${nome}?`,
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
          {casas.map((n, i) => casa(12 + i * 54, 86, 48, n, i === 0, 17))}
          <text x="100" y="202" textAnchor="end" {...texto} fontSize="13" fill={COR.cinzaTexto}>
            o bloco:
          </text>
          {padrao.map((k, i) => (
            <g key={k}>
              {forma(110 + i * 44, 180, 30, k)}
              <text
                x={125 + i * 44}
                y="228"
                textAnchor="middle"
                {...algarismo}
                fontSize="14"
                fill={COR.noite}
              >
                {i + 1}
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
          {`${Lista} se repetem. A posição ${janela[0]} é ${nome}.`}
        </text>
        <text x="552" y="76" textAnchor="middle" {...texto} fontSize="26" fill={COR.tinta}>
          {`Qual destas posições também é ${nome}?`}
        </text>
        {padrao.map((k, i) => (
          <g key={k}>
            {forma(40 + i * 66, 120, 50, k)}
            <text
              x={65 + i * 66}
              y="200"
              textAnchor="middle"
              {...algarismo}
              fontSize="22"
              fill={COR.noite}
            >
              {i + 1}
            </text>
          </g>
        ))}
        <text x="250" y="160" textAnchor="middle" {...algarismo} fontSize="44" fill={COR.noite}>
          …
        </text>
        {casas.map((n, i) => casa(300 + i * 110, 104, 90, n, i === 0, 24))}
      </svg>
    </div>
  )
}
