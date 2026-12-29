'use client'

import { paresPalavra } from '@sistemazero/core/activity-games/explorador/a3'
import { useEffect, useRef, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import {
  AreaAula,
  arrastavel,
  CORES,
  PISCA,
  pos,
  ROXO,
  TREME,
  type Traco,
  Tracos,
} from './a3-comum'
import { BOLACHA, BORBOLETA, FLOR, JARDIM, LANCHE, PAR_COR } from './a3-pares-arte'
import type { ExploradorGameProps } from './tipos'

/**
 * A12 · Mostre como você descobriu (protótipo `A12-Pares`). Momento 1: a fila comprida de flores em
 * cima e as borboletas juntinhas embaixo; tocar uma flor e uma borboleta (ou arrastar de uma até a
 * outra) liga o par com uma linha. Peça que já tem par é recusada pela tela (treme, o Zappy diz). O último par
 * confere sozinho. Momento 2: o pote de bolachas (o montinho) e as duas bandejas (em fila, com casas, e espalhada);
 * tocar a peça e depois a bandeja (ou o montinho, para devolver), ou arrastar. O botão Conferir do
 * palco confere: com `pares`, os pares aparecem ligados e, com `sobra`, a que sobrou pisca;
 * `bandejas` faz as bandejas tremerem (falta pôr peças).
 * Os desenhos vêm de `scripts/cursos/estudio/arte_pares.py`, os mesmos do vídeo.
 */
const BAIXO: readonly (readonly [number, number])[] = [
  [520, 440],
  [620, 418],
  [706, 476],
  [566, 548],
  [664, 562],
  [470, 536],
  [760, 548],
  [612, 488],
  [740, 400],
]
const ESP: readonly (readonly [number, number])[] = [
  [565, 420],
  [790, 520],
  [985, 415],
  [650, 560],
  [870, 400],
  [990, 560],
  [710, 405],
  [540, 552],
  [880, 478],
]
const MONTE: readonly (readonly [number, number])[] = [
  [113, 575],
  [193, 575],
  [273, 575],
  [113, 497],
  [193, 497],
  [273, 497],
  [153, 419],
  [233, 419],
  [193, 345],
]

export function ParesView(props: ExploradorGameProps<'aula_pares'>) {
  if (props.config.momento === 1) return <Ligar {...props} />
  return <Bandejas {...props} />
}

/** A ficha redonda: o desenho no fundo branco, com o anel na cor do par. */
function Ficha({
  figura,
  anel,
  grosso,
}: Readonly<{ figura: readonly Traco[]; anel: string; grosso: boolean }>) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      style={{ display: 'block', width: '100%', height: '100%', overflow: 'visible' }}
    >
      <circle cx="50" cy="54" r="42" fill="rgba(15,26,51,.18)" />
      <circle cx="50" cy="48" r="42" fill="#fff" stroke={anel} strokeWidth={grosso ? 9 : 4} />
      <Tracos tracos={figura} />
    </svg>
  )
}

/** A bolacha não tem ficha: o anel só aparece quando ela é escolhida, ganha par ou sobra. */
function Bolacha({ anel }: Readonly<{ anel: string | null }>) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      style={{ display: 'block', width: '100%', height: '100%', overflow: 'visible' }}
    >
      <Tracos tracos={BOLACHA} />
      {anel ? (
        <>
          <circle cx="50" cy="48" r="46" fill="none" stroke="#fff" strokeWidth="13" />
          <circle cx="50" cy="48" r="46" fill="none" stroke={anel} strokeWidth="8" />
        </>
      ) : null}
    </svg>
  )
}

/** O cenário do desafio, igual ao do vídeo, por baixo das peças. */
function Cenario({ tracos }: Readonly<{ tracos: readonly Traco[] }>) {
  return (
    <svg
      viewBox="0 0 1152 552"
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', borderRadius: 28 }}
    >
      <Tracos tracos={tracos} />
    </svg>
  )
}

/** As linhas dos pares, por cima de tudo (sem pegar toque). */
function Linhas({
  linhas,
}: Readonly<{ linhas: readonly (readonly [number, number, number, number, string])[] }>) {
  return (
    <svg
      width="1152"
      height="552"
      viewBox="24 112 1152 552"
      aria-hidden="true"
      data-fg-linhas={linhas.length}
      style={{ position: 'absolute', left: 0, top: 0, zIndex: 15, pointerEvents: 'none' }}
    >
      {linhas.map(([x1, y1, x2, y2, cor]) => (
        <g key={`${x1}-${y1}-${x2}-${y2}`} strokeLinecap="round">
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#fff" strokeWidth="16" />
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={cor} strokeWidth="9" />
        </g>
      ))}
    </svg>
  )
}

/** Um balanço curto numa peça (a recusa da tela), que some sozinho. */
function useTreme() {
  const [treme, setTreme] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  function tremer(id: string) {
    if (timer.current) clearTimeout(timer.current)
    setTreme(id)
    timer.current = setTimeout(() => setTreme(null), 700)
  }
  return [treme, tremer] as const
}

// ── Momento 1: ligar os pares ────────────────────────────────────────────────────────────

const FALA_PARES = ['Um par.', 'Dois pares.', 'Três pares.', 'Quatro pares.', 'Cinco pares.']

function Ligar({ config, play, disabled, onPlay, onSay }: ExploradorGameProps<'aula_pares'>) {
  const cima = config.cima ?? 5
  const baixo = config.baixo ?? 5
  const pares = play.pares ?? []
  const [sel, setSel] = useState<string | null>(null)
  const [treme, tremer] = useTreme()
  const centro = (id: string): readonly [number, number] => {
    const k = Number(id.slice(1))
    if (id.startsWith('t')) return [150 + (k * 900) / Math.max(1, cima - 1), 204]
    return BAIXO[k] ?? [600, 500]
  }
  const parDe = (id: string) => {
    const k = Number(id.slice(1))
    return pares.findIndex(([a, b]) => (id.startsWith('t') ? a === k : b === k))
  }
  function jaTem(id: string) {
    setSel(null)
    tremer(id)
    onSay('Essa já tem par. Escolha uma sem linha.')
  }
  function ligar(a: string, b: string) {
    const [de, para] = a.startsWith('t') ? [a, b] : [b, a]
    const next = [...pares, [Number(de.slice(1)), Number(para.slice(1))] as const]
    setSel(null)
    onPlay({ ...play, pares: next })
    if (next.length < cima) onSay(FALA_PARES[next.length - 1] ?? `${next.length} pares.`)
  }
  function tocar(id: string) {
    if (parDe(id) >= 0) return jaTem(id)
    if (sel === null || sel[0] === id[0]) {
      if (sel === id) return setSel(null)
      setSel(id)
      onSay(id.startsWith('t') ? 'Agora toque numa borboleta.' : 'Agora toque numa flor.')
      return
    }
    ligar(sel, id)
  }
  const drag = useFaiscaDrag(
    (item, alvo) => {
      const outra = alvo.slice('peca-'.length)
      if (!alvo.startsWith('peca-') || outra[0] === item[0]) return
      if (parDe(item) >= 0) return jaTem(item)
      if (parDe(outra) >= 0) return jaTem(outra)
      ligar(item, outra)
    },
    { pode: (item, alvo) => alvo.startsWith('peca-') && alvo['peca-'.length] !== item[0] },
  )
  const ids = [
    ...Array.from({ length: cima }, (_, k) => `t${k}`),
    ...Array.from({ length: baixo }, (_, k) => `b${k}`),
  ]
  const linhas = pares.map(([a, b], i) => {
    const [x1, y1] = centro(`t${a}`)
    const [x2, y2] = centro(`b${b}`)
    return [x1, y1, x2, y2, PAR_COR[i % PAR_COR.length] ?? ROXO.main] as const
  })
  return (
    <AreaAula label="A fila comprida e as juntinhas">
      <Cenario tracos={JARDIM} />
      <Linhas linhas={linhas} />
      {ids.map((id) => {
        const [cx, cy] = centro(id)
        const par = parDe(id)
        const cor = par >= 0 ? PAR_COR[par % PAR_COR.length] : null
        const escolhida = sel === id || drag.dragging === id
        const deCima = id.startsWith('t')
        const bound = arrastavel(drag.bind(id, disabled), {
          ...pos(cx - 48, cy - 48, 96, 96),
          border: 0,
          padding: 0,
          borderRadius: '50%',
          background: 'transparent',
          cursor: 'pointer',
          zIndex: 20,
          transform: escolhida ? 'scale(1.1)' : undefined,
          animation: treme === id ? TREME : undefined,
        })
        return (
          <button
            key={id}
            type="button"
            aria-label={`${deCima ? 'Flor' : 'Borboleta'} ${Number(id.slice(1)) + 1}${cor ? ', com par' : ''}`}
            aria-pressed={sel === id}
            data-fg-drop={`peca-${id}`}
            data-fg-par={cor ? 'sim' : undefined}
            disabled={disabled}
            className={cn(treme === id && 'fg-wrong')}
            {...bound}
            onClick={drag.tap(() => tocar(id))}
          >
            <Ficha
              figura={deCima ? FLOR : BORBOLETA}
              anel={cor ?? (escolhida ? ROXO.deep : '#5c9c7a')}
              grosso={Boolean(cor) || escolhida}
            />
          </button>
        )
      })}
    </AreaAula>
  )
}

// ── Momento 2: as duas bandejas ──────────────────────────────────────────────────────────

type Lugar = 'monte' | 'fila' | 'espalhada'
const NOME_LUGAR: Readonly<Record<Lugar, string>> = {
  monte: 'Montinho',
  fila: 'Bandeja em fila',
  espalhada: 'Bandeja espalhada',
}

function Bandejas({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
}: ExploradorGameProps<'aula_pares'>) {
  const casas = config.casas ?? 4
  const fila = play.fila ?? 0
  const espalhada = play.espalhada ?? 0
  const monte = Math.max(0, (config.monte ?? 8) - fila - espalhada)
  const [sel, setSel] = useState<Lugar | null>(null)
  const passoFila = Math.min(190, 570 / Math.max(1, casas - 1))
  const casa = (k: number): readonly [number, number] => [475 + k * passoFila, 220]

  function mover(de: Lugar, para: Lugar) {
    setSel(null)
    if (de === para) return
    if (para === 'fila' && fila >= casas)
      return onSay(`A fila está cheia: ${paresPalavra(casas)} casas.`)
    const conta = { fila, espalhada }
    if (de !== 'monte') conta[de] -= 1
    if (para !== 'monte') conta[para] += 1
    onPlay({ ...play, fila: conta.fila, espalhada: conta.espalhada })
  }
  function tocarPeca(lugar: Lugar) {
    if (sel === lugar) return setSel(null)
    setSel(lugar)
    onSay(
      lugar === 'monte'
        ? 'Agora toque numa bandeja.'
        : 'Toque noutra bandeja, ou no montinho para devolver.',
    )
  }
  function tocarLugar(lugar: Lugar) {
    if (sel === null) return onSay(`${NOME_LUGAR[lugar]}.`)
    mover(sel, lugar)
  }
  const drag = useFaiscaDrag((item, alvo) => {
    const de = item.split('-')[0] as Lugar
    if (alvo === 'monte' || alvo === 'fila' || alvo === 'espalhada') mover(de, alvo)
  })

  // Os pares: depois de conferir (ou na festa), ligados; a que sobrou pisca.
  const iguais = fila === espalhada && fila >= (config.minimo ?? 1)
  const mostraPares = marks.has('pares') || (disabled && iguais)
  const n = Math.min(fila, espalhada)
  const linhas = mostraPares
    ? Array.from({ length: n }, (_, i) => {
        const [x1, y1] = casa(i)
        const [x2, y2] = ESP[i] ?? [0, 0]
        return [x1, y1, x2, y2, PAR_COR[i % PAR_COR.length] ?? ROXO.main] as const
      })
    : []
  const bandejasTremem = marks.has('bandejas')
  const alvo = sel !== null ? `0 0 0 7px ${CORES.amarelo}` : undefined

  const pecas = [
    ...Array.from({ length: fila }, (_, k) => ({ id: `fila-${k}`, lugar: 'fila' as const, k })),
    ...Array.from({ length: espalhada }, (_, k) => ({
      id: `espalhada-${k}`,
      lugar: 'espalhada' as const,
      k,
    })),
    ...Array.from({ length: monte }, (_, k) => ({ id: `monte-${k}`, lugar: 'monte' as const, k })),
  ]

  return (
    <AreaAula label="O montinho e as duas bandejas">
      <Cenario tracos={LANCHE} />
      <button
        type="button"
        aria-label={NOME_LUGAR.monte}
        data-fg-drop="monte"
        disabled={disabled}
        onClick={() => tocarLugar('monte')}
        style={{
          ...pos(48, 344, 290, 290),
          border: 0,
          padding: 0,
          borderRadius: 58,
          background: 'transparent',
          boxShadow: alvo,
          cursor: 'pointer',
          zIndex: 5,
        }}
      />
      <button
        type="button"
        aria-label={NOME_LUGAR.fila}
        data-fg-drop="fila"
        disabled={disabled}
        onClick={() => tocarLugar('fila')}
        className={cn(bandejasTremem && 'fg-wrong')}
        style={{
          ...pos(364, 136, 792, 164),
          border: 0,
          padding: 0,
          borderRadius: 44,
          background: 'transparent',
          boxShadow: alvo,
          cursor: 'pointer',
          zIndex: 5,
          animation: bandejasTremem ? TREME : undefined,
        }}
      >
        <svg width="792" height="164" viewBox="0 0 792 164" aria-hidden="true">
          {Array.from({ length: casas }, (_, k) => (
            <circle
              // biome-ignore lint/suspicious/noArrayIndexKey: as casas da fila são fixas
              key={k}
              cx={casa(k)[0] - 364}
              cy="84"
              r="48"
              fill="none"
              stroke="#d9a765"
              strokeWidth="4"
              strokeDasharray="10 8"
            />
          ))}
        </svg>
      </button>
      <button
        type="button"
        aria-label={NOME_LUGAR.espalhada}
        data-fg-drop="espalhada"
        disabled={disabled}
        onClick={() => tocarLugar('espalhada')}
        className={cn(bandejasTremem && 'fg-wrong')}
        style={{
          ...pos(464, 326, 622, 312),
          border: 0,
          padding: 0,
          borderRadius: 126,
          background: 'transparent',
          boxShadow: alvo,
          cursor: 'pointer',
          zIndex: 5,
          animation: bandejasTremem ? TREME : undefined,
        }}
      />
      <Linhas linhas={linhas} />
      {pecas.map(({ id, lugar, k }) => {
        const [cx, cy] =
          lugar === 'fila'
            ? casa(k)
            : lugar === 'espalhada'
              ? (ESP[k] ?? [0, 0])
              : (MONTE[k] ?? [0, 0])
        const pareada = mostraPares && lugar !== 'monte' && k < n
        const sobrou = marks.has('sobra') && lugar !== 'monte' && k >= n
        const escolhida =
          sel === lugar &&
          k === (lugar === 'fila' ? fila : lugar === 'espalhada' ? espalhada : monte) - 1
        const bound = arrastavel(drag.bind(id, disabled), {
          ...pos(cx - 41, cy - 41, 82, 82),
          border: 0,
          padding: 0,
          borderRadius: '50%',
          background: 'transparent',
          cursor: 'pointer',
          zIndex: drag.dragging === id ? 60 : 20,
          transform: escolhida ? 'scale(1.08)' : undefined,
          animation: sobrou ? PISCA : undefined,
        })
        return (
          <button
            key={id}
            type="button"
            aria-label={`Bolacha ${lugar === 'monte' ? 'no montinho' : lugar === 'fila' ? 'na fila' : 'na bandeja espalhada'}`}
            aria-pressed={escolhida}
            data-fg-sobra={sobrou ? 'sim' : undefined}
            disabled={disabled}
            {...bound}
            onClick={drag.tap(() => tocarPeca(lugar))}
          >
            <Bolacha
              anel={
                sobrou
                  ? CORES.vermelho
                  : pareada
                    ? (PAR_COR[k % PAR_COR.length] ?? ROXO.main)
                    : escolhida
                      ? ROXO.deep
                      : null
              }
            />
          </button>
        )
      })}
    </AreaAula>
  )
}
