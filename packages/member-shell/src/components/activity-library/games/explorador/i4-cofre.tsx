'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import {
  COFRE_FORMA_NOME,
  COFRE_NOME,
  type CofreForma,
  type CofreSimbolo,
  cofreConta,
  cofrePistas,
} from '@sistemazero/core/activity-games/explorador/i4'
import { Fragment, type ReactNode, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import {
  ANEL4,
  arrastavel,
  BALOO4,
  FiguraI4,
  I4,
  MaisMenos4,
  NUNITO4,
  PALCO,
  Palco4,
  TextoSvg,
} from './i4-comum'
import { em, useRetrato } from './m1-pecas'
import { PlacaConferir } from './placa-conferir'
import type { ExploradorGameProps } from './tipos'

/**
 * I14 · O cofre das pistas (protótipos `I14-Cofre` e `I14-Cofre-celular`). R1: as duas pistas
 * (soma e diferença) acendem verde ou vermelho ao vivo; tocar no monte põe um cubo no saquinho
 * escolhido (“O monte põe na”), tocar no saquinho tira, arrastar passa de um para o outro; o
 * Conferir decide. R2: a regra “todo cartão triangular é listrado”; separar os cinco cartões em
 * “Pode estar na caixa” e “Não pode” (arrastar ou tocar e tocar), Conferir; separado certo, a
 * Debinha diz uma coisa sobre um cartão da caixa e a criança confere. Brinquedo do cartão: − e +
 * de 10 em 10 até as duas pistas acenderem.
 */

type Config = FaiscaGameConfigOf<'cofre'>
type Pista = NonNullable<Config['pistas']>[number]

const LUA = 'M15 2.5a9.5 9.5 0 1 0 6.5 15.8A7.8 7.8 0 1 1 15 2.5z'
const ESTRELA = 'M12 2l3 6.5 7 .9-5.2 4.8 1.4 7L12 17.8 5.8 21.2l1.4-7L2 9.4l7-.9z'
const FORMA: Record<CofreForma, string> = {
  triangulo: 'M50 12L92 86H8Z',
  circulo: 'M50 10a40 40 0 1 0 .1 0z',
  quadrado: 'M14 14H86V86H14Z',
}

export function Simbolo({ nome, size }: Readonly<{ nome: CofreSimbolo; size: number }>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="block shrink-0"
    >
      {nome === 'estrela' ? (
        <path
          d={ESTRELA}
          fill="#ffc02e"
          stroke="#0f1a33"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      ) : nome === 'lua' ? (
        <path d={LUA} fill="#8b6cf0" stroke="#0f1a33" strokeWidth="1.6" strokeLinejoin="round" />
      ) : nome === 'triangulo' ? (
        <path
          d="M12 3L22 20H2Z"
          fill="#0f9a55"
          stroke="#0f1a33"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      ) : (
        <circle cx="12" cy="12" r="9" fill="#f368a6" stroke="#0f1a33" strokeWidth="1.6" />
      )}
    </svg>
  )
}

/** O padrão listrado dos cartões (uma vez por desenho). */
function Listras({ id }: Readonly<{ id: string }>) {
  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
      <defs>
        <pattern
          id={id}
          width="16"
          height="16"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="16" height="16" fill="#fff" />
          <rect width="8" height="16" fill="#c2410c" />
        </pattern>
      </defs>
    </svg>
  )
}

/** Uma pista que acende ao vivo: a luz, a pista desenhada e a conta com os valores de agora. */
function PistaViva({
  pista,
  index,
  simbolos,
  valores,
  retrato,
  pisca,
  geo,
}: Readonly<{
  pista: Pista
  index: number
  simbolos: readonly [CofreSimbolo, CofreSimbolo]
  valores: readonly [number, number]
  retrato: boolean
  pisca: boolean
  geo: readonly [number, number, number, number]
}>) {
  const [a, b] = valores
  const ok = cofreConta(pista, valores) === pista.total
  const [fs, fs2, ic] = retrato ? [20, 17, 26] : [30, 24, 40]
  const sinal = (t: string) => (
    <span style={{ ...BALOO4, fontSize: fs + 4, color: I4.tinta }}>{t}</span>
  )
  const termos: ReactNode[] = []
  let conta: string
  if (pista.tipo === 'diferenca') {
    termos.push(
      <Simbolo key="a" nome={simbolos[0]} size={ic} />,
      <span key="t" style={{ ...BALOO4, fontSize: fs, whiteSpace: 'nowrap' }}>
        {`tem ${pista.total} a mais que`}
      </span>,
      <Simbolo key="b" nome={simbolos[1]} size={ic} />,
    )
    const d = a - b
    conta =
      d > 0
        ? `${a} tem ${d} a mais que ${b}`
        : d === 0
          ? `${a} e ${b}: iguais`
          : `${a} tem menos que ${b}`
  } else {
    const lista: CofreSimbolo[] = [
      ...Array<CofreSimbolo>(pista.termos[0]).fill(simbolos[0]),
      ...Array<CofreSimbolo>(pista.termos[1]).fill(simbolos[1]),
    ]
    const nums = [
      ...Array<number>(pista.termos[0]).fill(a),
      ...Array<number>(pista.termos[1]).fill(b),
    ]
    lista.forEach((s, i) => {
      termos.push(
        // biome-ignore lint/suspicious/noArrayIndexKey: os termos repetem
        <Fragment key={i}>
          {i ? sinal('+') : null}
          <Simbolo nome={s} size={ic} />
        </Fragment>,
      )
    })
    termos.push(<Fragment key="igual">{sinal('=')}</Fragment>)
    termos.push(
      <span key="total" style={{ ...BALOO4, fontSize: fs }}>
        {pista.total}
      </span>,
    )
    conta = `${nums.join(' + ')} = ${cofreConta(pista, valores)}`
  }
  const nome =
    pista.tipo === 'diferenca'
      ? `${COFRE_NOME[simbolos[0]].um} tem ${pista.total} a mais que ${COFRE_NOME[simbolos[1]].um}`
      : `${[...Array(pista.termos[0]).fill(COFRE_NOME[simbolos[0]].um), ...Array(pista.termos[1]).fill(COFRE_NOME[simbolos[1]].um)].join(' mais ')} igual a ${pista.total}`
  return (
    <div
      role="img"
      aria-label={`Pista ${index + 1}: ${nome}. Agora: ${conta}${ok ? ', acesa.' : ', vermelha.'}`}
      className={cn(pisca && !ok && 'fg-wrong')}
      style={{
        ...em(...geo),
        borderRadius: retrato ? 18 : 24,
        background: ok ? I4.verdeClaro : I4.vermelhoClaro,
        boxShadow: `0 0 0 4px ${ok ? I4.verde : I4.vermelho}`,
        padding: retrato ? '6px 12px' : '12px 20px',
        color: I4.tinta,
      }}
    >
      <div
        className="flex items-center"
        style={{ gap: retrato ? 6 : 10, height: retrato ? 34 : 52 }}
      >
        <span
          className="shrink-0 rounded-full"
          style={{
            width: retrato ? 18 : 26,
            height: retrato ? 18 : 26,
            background: ok ? I4.verde : I4.vermelho,
            boxShadow: `0 0 0 3px #fff, 0 0 0 5px ${ok ? I4.verdeEscuro : I4.vermelhoEscuro}`,
          }}
        />
        {termos}
      </div>
      <span
        style={{
          ...BALOO4,
          display: 'block',
          marginLeft: retrato ? 28 : 40,
          fontWeight: 700,
          fontSize: fs2,
          color: I4.cinza,
        }}
      >
        {conta}
      </span>
    </div>
  )
}

export function CofreGame(props: ExploradorGameProps<'cofre'>) {
  if (props.config.stage === 'desenho') return <RegraGame {...props} />
  if (props.config.stage === 'brinquedo') return <ValoresGame {...props} />
  return <SaquinhosGame {...props} />
}

// ── R1: os saquinhos ─────────────────────────────────────────────────────────────────────────

function Cubos({
  n,
  s,
  g,
  cols,
  ox,
  oy,
}: Readonly<{ n: number; s: number; g: number; cols: number; ox: number; oy: number }>) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: cubos iguais
          key={i}
          style={{
            ...em(ox + (i % cols) * g, oy + Math.floor(i / cols) * g, s, s),
            borderRadius: 6,
            background: '#c2410c',
            boxShadow: 'inset -4px -4px 0 rgba(0,0,0,.22), 0 0 0 2px #7a2806',
          }}
        />
      ))}
    </>
  )
}

function SaquinhosGame({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
}: ExploradorGameProps<'cofre'>) {
  const [medida, retrato] = useRetrato()
  const [alvo, setAlvo] = useState<0 | 1>(0)
  const simbolos = config.simbolos ?? ['estrela', 'lua']
  const pistas = config.pistas ?? []
  const cubos = config.cubos ?? 0
  const [a, b] = play.valores
  const monte = cubos - a - b
  const nome = (i: 0 | 1) => COFRE_NOME[simbolos[i]].um
  const artigo = (i: 0 | 1) => (COFRE_NOME[simbolos[i]].f ? 'a' : 'o')
  const L = retrato
    ? {
        pista: [
          [8, 8, 350, 66],
          [8, 82, 350, 66],
        ] as const,
        saco: [
          [8, 160, 168, 174],
          [190, 160, 168, 174],
        ] as const,
        cubo: { s: 24, g: 30, cols: 5, ox: 10, oy: 56 },
        monte: [8, 374, 206, 172] as const,
        mcubo: { s: 24, g: 31, cols: 6, ox: 10, oy: 10 },
        selTit: [226, 348] as const,
        sel: [
          [226, 374, 132, 82],
          [226, 464, 132, 82],
        ] as const,
      }
    : {
        pista: [
          [24, 18, 536, 108],
          [588, 18, 540, 108],
        ] as const,
        saco: [
          [24, 150, 330, 384],
          [374, 150, 330, 384],
        ] as const,
        cubo: { s: 52, g: 60, cols: 5, ox: 18, oy: 100 },
        monte: [728, 150, 400, 228] as const,
        mcubo: { s: 52, g: 62, cols: 6, ox: 18, oy: 18 },
        selTit: [732, 394] as const,
        sel: [
          [728, 428, 190, 98],
          [938, 428, 190, 98],
        ] as const,
      }

  const mudar = (valores: readonly [number, number]) =>
    onPlay({ ...play, valores: [valores[0], valores[1]] })
  function porEm(i: 0 | 1) {
    if (monte <= 0) {
      onSay('O monte acabou. Toque num saquinho para tirar um cubo.')
      return
    }
    mudar(i === 0 ? [a + 1, b] : [a, b + 1])
  }
  function tirar(i: 0 | 1) {
    if (!play.valores[i]) {
      onSay(
        `${artigo(i) === 'a' ? 'A' : 'O'} ${nome(i)} está ${artigo(i) === 'a' ? 'vazia' : 'vazio'}.`,
      )
      return
    }
    mudar(i === 0 ? [a - 1, b] : [a, b - 1])
  }
  function passar(de: 0 | 1) {
    if (!play.valores[de]) return
    mudar(de === 0 ? [a - 1, b + 1] : [a + 1, b - 1])
  }
  const drag = useFaiscaDrag(
    (item, target) => {
      if (item === 'monte') {
        if (target === 'saco-0') porEm(0)
        else if (target === 'saco-1') porEm(1)
        return
      }
      const de = item === 'saco-0' ? 0 : 1
      if (target === `saco-${1 - de}`) passar(de)
      else if (target === 'monte') tirar(de)
    },
    { pode: (item, alvo) => alvo !== item && (item !== 'monte' || alvo.startsWith('saco-')) },
  )
  const W = retrato ? PALCO.retrato.W : PALCO.largo.W

  return (
    <Palco4 medida={medida} largura={W} altura={retrato ? 552 : PALCO.largo.H}>
      {pistas.map((pista, i) => (
        <PistaViva
          // biome-ignore lint/suspicious/noArrayIndexKey: a ordem das pistas
          key={i}
          pista={pista}
          index={i}
          simbolos={simbolos}
          valores={play.valores}
          retrato={retrato}
          pisca={marks.has(`pista-${i}`)}
          geo={L.pista[i] ?? L.pista[0]}
        />
      ))}
      {([0, 1] as const).map((i) => {
        const [x, y, w, h] = L.saco[i]
        const sel = alvo === i
        const bound = arrastavel(drag.bind(`saco-${i}`, disabled), {
          ...em(x, y, w, h),
          borderRadius: retrato ? 20 : 28,
          background: '#f3e4c8',
          boxShadow: sel ? ANEL4.escolhido : '0 0 0 3px #c9a978, 0 6px 0 3px #c9a978',
          padding: 0,
        })
        return (
          <button
            key={i}
            type="button"
            data-fg-drop={`saco-${i}`}
            aria-label={`Saquinho ${nome(i)} com ${play.valores[i]} cubos. Toque para tirar um.`}
            disabled={disabled}
            {...bound}
            onClick={drag.tap(() => tirar(i))}
          >
            <span style={em(retrato ? 8 : 14, retrato ? 8 : 12)}>
              <Simbolo nome={simbolos[i]} size={retrato ? 40 : 64} />
            </span>
            <span
              style={{
                ...BALOO4,
                position: 'absolute',
                right: retrato ? 12 : 20,
                top: retrato ? 8 : 12,
                fontSize: retrato ? 40 : 64,
                lineHeight: 1,
                color: I4.funda,
              }}
            >
              {play.valores[i]}
            </span>
            <Cubos n={play.valores[i]} {...L.cubo} />
          </button>
        )
      })}
      {(() => {
        const [x, y, w, h] = L.monte
        const bound = arrastavel(drag.bind('monte', disabled || monte <= 0), {
          ...em(x, y, w, h),
          borderRadius: retrato ? 20 : 28,
          background: '#fff',
          boxShadow: ANEL4.branco,
          padding: 0,
        })
        return (
          <button
            type="button"
            data-fg-drop="monte"
            aria-label={`Monte com ${monte} cubos. Toque para pôr um ${COFRE_NOME[simbolos[alvo]].f ? 'na' : 'no'} ${nome(alvo)}.`}
            disabled={disabled}
            className={cn(marks.has('mesa') && 'fg-wrong')}
            {...bound}
            onClick={drag.tap(() => porEm(alvo))}
          >
            <Cubos n={monte} {...L.mcubo} />
            <span
              style={{
                ...NUNITO4,
                position: 'absolute',
                left: retrato ? 12 : 18,
                bottom: retrato ? 6 : 12,
                fontSize: retrato ? 16 : 20,
                color: I4.marrom,
              }}
            >
              {`Monte: ${monte}`}
            </span>
          </button>
        )
      })()}
      <span
        style={{
          ...NUNITO4,
          ...em(L.selTit[0], L.selTit[1]),
          fontSize: retrato ? 16 : 20,
          color: I4.marrom,
        }}
      >
        O monte põe na:
      </span>
      {([0, 1] as const).map((i) => {
        const [x, y, w, h] = L.sel[i]
        const on = alvo === i
        return (
          <button
            key={i}
            type="button"
            aria-label={`O monte põe ${COFRE_NOME[simbolos[i]].f ? 'na' : 'no'} ${nome(i)}`}
            aria-pressed={on}
            disabled={disabled}
            onClick={() => {
              setAlvo(i)
              onSay(`O monte põe ${COFRE_NOME[simbolos[i]].f ? 'na' : 'no'} ${nome(i)}.`)
            }}
            className="flex items-center justify-center gap-2 transition active:translate-y-1"
            style={{
              ...BALOO4,
              ...em(x, y, w, h),
              borderRadius: 18,
              fontSize: retrato ? 19 : 22,
              color: I4.tinta,
              background: on ? I4.amareloClaro : '#fff',
              boxShadow: on ? ANEL4.escolhido : ANEL4.branco,
            }}
          >
            <Simbolo nome={simbolos[i]} size={retrato ? 30 : 36} />
            {nome(i)}
          </button>
        )
      })}
    </Palco4>
  )
}

// ── R2: a regra “todo” ───────────────────────────────────────────────────────────────────────

function RegraGame({
  id,
  config,
  play,
  disabled,
  marks,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'cofre'>) {
  const [medida, retrato] = useRetrato()
  const [sel, setSel] = useState<number | null>(null)
  const cartoes = config.cartoes ?? []
  const regra = config.regra ?? 'triangulo'
  const placaVisivel = marks.has('placa') || play.veredito !== null
  const lis = `i14lis-${id}`
  const L = retrato
    ? {
        regra: [8, 8, 350, 58] as const,
        iconeRegra: 44,
        fsRegra: 19,
        tray: [
          [8, 80],
          [123, 80],
          [238, 80],
          [66, 192],
          [181, 192],
        ] as const,
        ts: 100,
        box: [
          [8, 304, 168, 252],
          [190, 304, 168, 252],
        ] as const,
        bs: 70,
        bg: 76,
        bcols: 2,
        ox: 14,
        oy: 30,
        fsBox: 17,
        placa: [8, 76, 350] as const,
      }
    : {
        regra: [24, 16, 1104, 66] as const,
        iconeRegra: 60,
        fsRegra: 30,
        tray: [0, 1, 2, 3, 4].map((i) => [236 + i * 140, 100] as const),
        ts: 120,
        box: [
          [24, 248, 590, 286],
          [638, 248, 490, 286],
        ] as const,
        bs: 104,
        bg: 116,
        bcols: 4,
        ox: 28,
        oy: 50,
        fsBox: 26,
        placa: [24, 94, 1104] as const,
      }
  const pos = (i: number) => {
    const onde = play.onde[i] ?? null
    if (onde === null) {
      const [x, y] = L.tray[i] ?? [0, 0]
      return { x, y, s: L.ts }
    }
    const [bx, by] = L.box[onde === 'pode' ? 0 : 1]
    const k = play.onde.slice(0, i).filter((item) => item === onde).length
    return {
      x: bx + L.ox + (k % L.bcols) * L.bg,
      y: by + L.oy + Math.floor(k / L.bcols) * L.bg,
      s: L.bs,
    }
  }
  const nomeDe = (i: number) => {
    const c = cartoes[i]
    return c ? `${COFRE_FORMA_NOME[c.forma]} ${c.listrado ? 'listrado' : 'liso'}` : ''
  }
  function colocar(i: number, onde: 'pode' | 'nao') {
    setSel(null)
    onPlay({ ...play, onde: play.onde.map((item, k) => (k === i ? onde : item)) })
  }
  function tocarCartao(i: number) {
    if (placaVisivel) {
      onSay(`Agora diga: ${config.placa?.quem === 'dede' ? 'o Dedé' : 'a Debinha'} está certa?`)
      return
    }
    setSel(sel === i ? null : i)
  }
  function tocarCaixa(onde: 'pode' | 'nao') {
    if (placaVisivel) {
      onSay(`Agora diga: ${config.placa?.quem === 'dede' ? 'o Dedé' : 'a Debinha'} está certa?`)
      return
    }
    if (sel === null) {
      onSay('Toque num cartão e depois na caixa.')
      return
    }
    colocar(sel, onde)
  }
  const drag = useFaiscaDrag((item, target) => {
    if (placaVisivel) return
    const i = Number(item.slice(7))
    if (target === 'caixa-pode') colocar(i, 'pode')
    else if (target === 'caixa-nao') colocar(i, 'nao')
  })
  const W = retrato ? PALCO.retrato.W : PALCO.largo.W
  const caixas = [
    ['pode', 'Pode estar na caixa', I4.verdeEscuro, '#eef8f2', I4.verde],
    ['nao', 'Não pode', I4.vermelhoEscuro, '#fdeeee', I4.vermelho],
  ] as const

  return (
    <Palco4 medida={medida} largura={W} altura={retrato ? 566 : PALCO.largo.H}>
      <Listras id={lis} />
      <div
        className="flex items-center"
        style={{
          ...em(L.regra[0], L.regra[1], L.regra[2], L.regra[3]),
          gap: 12,
          padding: '0 14px',
          borderRadius: 20,
          background: '#fff',
          boxShadow: `0 0 0 3px ${I4.linha}`,
        }}
      >
        <svg
          width={L.iconeRegra}
          height={L.iconeRegra}
          viewBox="0 0 100 100"
          aria-hidden="true"
          className="shrink-0"
        >
          <path
            d={FORMA[regra]}
            fill={`url(#${lis})`}
            stroke="#0f1a33"
            strokeWidth="6"
            strokeLinejoin="round"
          />
        </svg>
        <span style={{ ...BALOO4, fontSize: L.fsRegra, color: I4.funda }}>
          {`A regra da caixa: todo cartão ${regra === 'triangulo' ? 'triangular' : regra === 'circulo' ? 'redondo' : 'quadrado'} é listrado.`}
        </span>
      </div>
      {caixas.map(([onde, nome, cor, fundo, linha], k) => {
        const [x, y, w, h] = L.box[k] ?? L.box[0]
        return (
          <button
            key={onde}
            type="button"
            data-fg-drop={`caixa-${onde}`}
            aria-label={`${nome}. Toque para pôr o cartão escolhido.`}
            disabled={disabled}
            onClick={() => tocarCaixa(onde)}
            style={{
              ...em(x, y, w, h),
              padding: 0,
              borderRadius: retrato ? 20 : 26,
              background: fundo,
              boxShadow:
                sel !== null
                  ? '0 0 0 4px #ffc02e, 0 6px 0 4px #b98100'
                  : `inset 0 0 0 3px ${linha}`,
            }}
          >
            <span
              style={{
                ...BALOO4,
                position: 'absolute',
                left: 0,
                right: 0,
                top: retrato ? 8 : 12,
                textAlign: 'center',
                fontSize: L.fsBox,
                lineHeight: 1,
                color: cor,
              }}
            >
              {nome}
            </span>
          </button>
        )
      })}
      {cartoes.map((c, i) => {
        const p = pos(i)
        const foco = placaVisivel && i === config.foco
        const ruim = !placaVisivel && marks.has(`cartao-${i}`)
        const escolhido = sel === i
        const bound = arrastavel(drag.bind(`cartao-${i}`, disabled || placaVisivel), {
          ...em(p.x, p.y, p.s, p.s),
          padding: 0,
          borderRadius: 16,
          background: '#fff',
          zIndex: 20,
          boxShadow: escolhido
            ? ANEL4.escolhido
            : ruim
              ? ANEL4.errado
              : foco
                ? '0 0 0 6px #e8a317, 0 6px 0 6px #b98100'
                : '0 0 0 3px #d6deea, 0 5px 0 3px #b9c6d9',
        })
        const onde = play.onde[i]
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: o cartão é a posição na lista
            key={i}
            type="button"
            aria-label={`Cartão ${nomeDe(i)}${onde === 'pode' ? ', em Pode estar na caixa' : onde === 'nao' ? ', em Não pode' : ''}`}
            aria-pressed={escolhido}
            disabled={disabled}
            className={cn((ruim || foco) && 'fg-wrong')}
            {...bound}
            onClick={drag.tap(() => tocarCartao(i))}
          >
            <svg
              width={p.s}
              height={p.s}
              viewBox="0 0 100 100"
              aria-hidden="true"
              className="block"
            >
              <path
                d={FORMA[c.forma]}
                fill={c.listrado ? `url(#${lis})` : '#fde8d6'}
                stroke="#0f1a33"
                strokeWidth="5"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )
      })}
      {placaVisivel && config.placa ? (
        <div style={{ ...em(L.placa[0], L.placa[1], L.placa[2]), zIndex: 35 }}>
          <PlacaConferir
            placa={config.placa}
            disabled={disabled}
            className="[&_button]:min-h-[72px] [&_button]:text-[22px]"
            onResponder={(veredito) => (onDecide ?? onPlay)({ ...play, veredito })}
          />
        </div>
      ) : null}
    </Palco4>
  )
}

// ── O brinquedo do cartão: os valores de 10 em 10 ────────────────────────────────────────────

function ValoresGame({
  config,
  play,
  disabled,
  mode,
  onPlay,
  onSay,
}: ExploradorGameProps<'cofre'>) {
  const [medida, retrato] = useRetrato()
  const simbolos = config.simbolos ?? ['triangulo', 'bola']
  const pistas = config.pistas ?? []
  const passo = config.passo ?? 10
  const maximo = config.maximo ?? 300
  const travado = disabled || mode === 'still'
  function mudar(i: 0 | 1, d: number) {
    const atual = play.valores[i]
    const novo = Math.max(0, Math.min(maximo, atual + d))
    if (novo === atual) return
    const valores: [number, number] = i === 0 ? [novo, play.valores[1]] : [play.valores[0], novo]
    onPlay({ ...play, valores })
    if (cofrePistas(config, valores).every(Boolean))
      onSay('As duas pistas acenderam! Volte ao cartão e escolha.')
  }
  const L = retrato
    ? {
        pista: [
          [8, 8, 350, 66],
          [8, 82, 350, 66],
        ] as const,
        ctrl: [
          [8, 182, 350],
          [8, 300, 350],
        ] as const,
        h: 96,
        b: 72,
        vw: 76,
        vfs: 36,
        ic: 40,
        gap: 6,
        pad: 10,
        lfs: 18,
      }
    : {
        pista: [
          [24, 28, 536, 108],
          [588, 28, 540, 108],
        ] as const,
        ctrl: [
          [24, 208, 536],
          [588, 208, 540],
        ] as const,
        h: 120,
        b: 84,
        vw: 130,
        vfs: 56,
        ic: 76,
        gap: 16,
        pad: 24,
        lfs: 30,
      }
  const W = retrato ? PALCO.retrato.W : PALCO.largo.W
  return (
    <Palco4 medida={medida} largura={W} altura={retrato ? 410 : 360}>
      {pistas.map((pista, i) => (
        <PistaViva
          // biome-ignore lint/suspicious/noArrayIndexKey: a ordem das pistas
          key={i}
          pista={pista}
          index={i}
          simbolos={simbolos}
          valores={play.valores}
          retrato={retrato}
          pisca={false}
          geo={L.pista[i] ?? L.pista[0]}
        />
      ))}
      {([0, 1] as const).map((i) => {
        const [x, y, w] = L.ctrl[i]
        const nome = COFRE_NOME[simbolos[i]].um
        return (
          <div
            key={i}
            className="flex items-center"
            style={{
              ...em(x, y, w, L.h),
              gap: L.gap,
              padding: `0 ${L.pad}px`,
              borderRadius: 24,
              background: '#fff',
              boxShadow: `0 0 0 3px ${I4.linha}`,
            }}
          >
            <Simbolo nome={simbolos[i]} size={L.ic} />
            <span style={{ ...BALOO4, flex: 1, fontSize: L.lfs, color: I4.cinza }}>vale</span>
            <MaisMenos4
              sinal="-"
              label={`${nome}: menos ${passo}`}
              disabled={travado}
              onClick={() => mudar(i, -passo)}
              size={L.b}
            />
            <span
              aria-live="polite"
              className="grid shrink-0 place-items-center"
              style={{
                ...BALOO4,
                width: L.vw,
                height: L.b,
                borderRadius: 18,
                background: I4.claro,
                fontSize: L.vfs,
                color: I4.ilha,
              }}
            >
              {play.valores[i]}
            </span>
            <MaisMenos4
              sinal="+"
              label={`${nome}: mais ${passo}`}
              disabled={travado}
              onClick={() => mudar(i, passo)}
              size={L.b}
            />
          </div>
        )
      })}
    </Palco4>
  )
}

// ── O cartão ─────────────────────────────────────────────────────────────────────────────────

function CofreFigura({ config }: Readonly<{ config: Config }>) {
  const [medida, retrato] = useRetrato()
  const simbolos = config.simbolos ?? ['triangulo', 'bola']
  const pistas = config.pistas ?? []
  const ask = config.ask ?? 1
  const nome = (i: number) => COFRE_NOME[simbolos[i] ?? 'bola'].um
  const pergunta = pistas
    .map((p) => {
      const termos = [...Array(p.termos[0]).fill(nome(0)), ...Array(p.termos[1]).fill(nome(1))]
      return `${termos.join(' mais ')} igual a ${p.total}`
    })
    .join('; ')
  const desenho = (s: CofreSimbolo, x: number, y: number, t: number) =>
    s === 'triangulo' || s === 'estrela' ? (
      <path
        key={`${x}`}
        d={`M${x} ${y - t * 0.55}L${x + t * 0.55} ${y + t * 0.42}H${x - t * 0.55}Z`}
        fill="#0f9a55"
        stroke="#0f1a33"
        strokeWidth="3"
        strokeLinejoin="round"
      />
    ) : (
      <circle
        key={`${x}`}
        cx={x}
        cy={y}
        r={t * 0.48}
        fill="#f368a6"
        stroke="#0f1a33"
        strokeWidth="3"
      />
    )
  const linha = (p: Pista, x0: number, y: number, t: number, gap: number, fs: number) => {
    const itens = [
      ...Array<CofreSimbolo>(p.termos[0]).fill(simbolos[0]),
      ...Array<CofreSimbolo>(p.termos[1]).fill(simbolos[1]),
    ]
    const out: ReactNode[] = []
    let x = x0
    itens.forEach((s, i) => {
      out.push(desenho(s, x, y, t))
      x += t / 2 + gap / 2
      out.push(
        <TextoSvg key={`s${x}`} x={x} y={y + fs * 0.35} size={fs} baloo>
          {i < itens.length - 1 ? '+' : '='}
        </TextoSvg>,
      )
      x += t / 2 + gap / 2
    })
    out.push(
      <TextoSvg key="t" x={x - t / 2 + 6} y={y + fs * 0.35} size={fs} baloo anchor="start">
        {p.total}
      </TextoSvg>,
    )
    return out
  }
  const [p1, p2] = pistas
  return (
    <div ref={medida}>
      <FiguraI4
        retrato={retrato}
        label={`${pergunta}. Quanto vale ${COFRE_NOME[simbolos[ask] ?? 'bola'].f ? 'a' : 'o'} ${nome(ask)}?`}
      >
        {retrato ? (
          <>
            <rect
              x="14"
              y="14"
              width="314"
              height="64"
              rx="16"
              fill="#fff"
              stroke={I4.linha}
              strokeWidth="3"
            />
            {p1 ? linha(p1, 44, 46, 36, 30, 30) : null}
            <rect
              x="14"
              y="88"
              width="314"
              height="64"
              rx="16"
              fill="#fff"
              stroke={I4.linha}
              strokeWidth="3"
            />
            {p2 ? linha(p2, 44, 120, 36, 30, 30) : null}
            <TextoSvg x={232} y={198} size={24} anchor="end">
              Quanto vale
            </TextoSvg>
            {desenho(simbolos[ask] ?? 'bola', 260, 190, 34)}
            <TextoSvg x={284} y={199} size={26} anchor="start">
              ?
            </TextoSvg>
          </>
        ) : (
          <>
            <rect
              x="60"
              y="30"
              width="520"
              height="100"
              rx="24"
              fill="#fff"
              stroke={I4.linha}
              strokeWidth="4"
            />
            {p1 ? linha(p1, 120, 80, 62, 60, 48) : null}
            <rect
              x="620"
              y="30"
              width="424"
              height="100"
              rx="24"
              fill="#fff"
              stroke={I4.linha}
              strokeWidth="4"
            />
            {p2 ? linha(p2, 690, 80, 62, 60, 48) : null}
            <TextoSvg x={680} y={216} size={38} anchor="end">
              {`Quanto vale ${COFRE_NOME[simbolos[ask] ?? 'bola'].f ? 'a' : 'o'} ${nome(ask)}`}
            </TextoSvg>
            {desenho(simbolos[ask] ?? 'bola', 722, 203, 58)}
            <TextoSvg x={760} y={217} size={40} anchor="start">
              ?
            </TextoSvg>
          </>
        )}
      </FiguraI4>
    </div>
  )
}

export function cofreCartao(config: Config) {
  return config.card ? <CofreFigura config={config} /> : null
}
