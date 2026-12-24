'use client'

import { faiscaNumberWord } from '@sistemazero/core/activity-games'
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import { BALOO, BotaoDaCena, CartasDeNumero, Cena, COR, Encolhe, Selo } from './av-a-pecas'
import { Rostinho } from './faisca-arte'
import { type FaiscaAvGameProps, useGuardarJeito } from './faisca-av-kit'
import { FAISCA_PACE } from './faisca-game-kit'

/**
 * Jogo 02 · O elevador da Debinha (protótipo `V02-Elevador`): o prédio com térreo e dois andares.
 * Rodada 1 (criar): em cada andar, alguém entra ou sai (− / +); “Subir” faz a viagem e, chegando
 * com o pedido, guarda o jeito. Rodada 2 e cartão (começar pelo fim): “Voltar o filme” faz a
 * viagem de ré, andar por andar (quem entrou sai, quem saiu volta), e a criança escolhe a carta.
 */

export const ROUPA = [
  '#1b5cf3',
  '#f368a6',
  '#0f9a55',
  '#6d3bf5',
  '#f36a2b',
  '#0b6b74',
  '#c8246f',
  '#e8a317',
  '#46536e',
  '#1343b8',
]
const PELE = ['#f1c7a3', '#8d5a3b', '#d9a27a', '#5c3a24', '#f5d0b5', '#b27a55']
const CAB = ['#6b3e1f', '#0f1a33', '#c98d00', '#0f1a33', '#8a5a2b', '#3b2412']

export const ICONE = {
  entra: 'M3 12h11M10 7l5 5-5 5M19 5v14',
  sai: 'M5 5v14M9 12h11M16 7l5 5-5 5',
  gente: 'M12 3.5a3.5 3.5 0 1 0 0.01 0zM5.5 21v-4a6.5 6.5 0 0 1 13 0v4',
} as const

/** A pessoa do elevador (60 × 84): adultos e crianças, cada um com o seu cabelo. */
export function PessoaCorpo({ id }: Readonly<{ id: number }>) {
  const roupa = ROUPA[id % 10]
  const pele = PELE[id % 6]
  const cabelo = CAB[(id + 2) % 6]
  return (
    <g>
      {id % 2 === 0 ? <path d="M12 20 q-3 20 4 24 h28 q7 -4 4 -24 z" fill={cabelo} /> : null}
      <rect x="18" y="64" width="10" height="20" rx="4" fill="#3a4a70" />
      <rect x="32" y="64" width="10" height="20" rx="4" fill="#3a4a70" />
      <path
        d="M16 44 q-7 6 -6 16 M44 44 q7 6 6 16"
        stroke={pele}
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M30 36 q16 0 17 14 v22 h-34 v-22 q1 -14 17 -14 z" fill={roupa} />
      <path d="M37 37 q9 2 10 13 v22 h-11 q6 -18 1 -35 z" fill="#000" opacity="0.14" />
      <circle cx="30" cy="21" r="18" fill={pele} />
      <path
        d="M11.4 21 q-2 -20 18.6 -20.5 q20.6 0.5 18.6 20.5 q-7 -3 -9 -11 q-10 8 -28.2 11 z"
        fill={cabelo}
      />
      <Rostinho x={30} y={22} abre={7} raio={2.7} sorriso={3.8} />
    </g>
  )
}

export function Pessoa({
  id,
  width,
  height,
}: Readonly<{ id: number; width: number; height: number }>) {
  return (
    <svg width={width} height={height} viewBox="0 0 60 84" aria-hidden="true">
      <PessoaCorpo id={id} />
    </svg>
  )
}

function Icone({ d, size, stroke = 3 }: Readonly<{ d: string; size: number; stroke?: number }>) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d={d}
        stroke="#fff"
        strokeWidth={stroke}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

type Tipo = 'entra' | 'sai' | 'zero' | 'gente' | 'q'
const COR_DO_TIPO: Record<Tipo, string> = {
  entra: COR.verde,
  sai: COR.vermelho,
  zero: '#9aa6bd',
  gente: COR.azul,
  q: COR.azul,
}
const tipoDe = (delta: number): Tipo => (delta > 0 ? 'entra' : delta < 0 ? 'sai' : 'zero')

/** A plaquinha do andar: o ícone (entra, sai, gente) e o número. */
function Plaquinha({ tipo, n, anel }: Readonly<{ tipo: Tipo; n: number; anel?: string }>) {
  const cor = COR_DO_TIPO[tipo]
  const icone = tipo === 'entra' ? ICONE.entra : tipo === 'sai' ? ICONE.sai : ICONE.gente
  return (
    <span
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        height: 64,
        padding: '0 14px 0 8px',
        boxSizing: 'border-box',
        borderRadius: 20,
        background: '#fff',
        boxShadow: anel ?? `0 0 0 3px ${COR.borda}, 0 5px 0 3px ${COR.bordaFundo}`,
      }}
    >
      <span
        style={{
          width: 46,
          height: 46,
          borderRadius: '50%',
          background: cor,
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <Icone d={icone} size={28} />
      </span>
      <span style={{ ...BALOO, fontSize: 40, color: cor, minWidth: 26, textAlign: 'center' }}>
        {tipo === 'q' ? '?' : n}
      </span>
    </span>
  )
}

const falaPainel = (v: number) =>
  v > 0
    ? v === 1
      ? 'Entra um'
      : `Entram ${v}`
    : v < 0
      ? v === -1
        ? 'Sai um'
        : `Saem ${-v}`
      : 'Ninguém'

/** Onde fica o alto de cada andar no prédio (térreo, 1º, 2º), em px do desenho. */
const ANDAR_Y = [358, 198, 38] as const
const ANEL_AQUI = '0 0 0 5px #ffc02e, 0 5px 0 5px #b98100'

type Fora = Readonly<{ id: number; andar: number; j: number; tipo: 'entra' | 'sai' }>
type Viagem = Readonly<{
  pos: number
  ids: readonly number[]
  fora: readonly Fora[]
  viajando: boolean
  /** Começar pelo fim: o filme está no fim (`fim`) ou já voltou (`antes`). */
  fase: 'fim' | 'antes'
  chegou: 'ok' | 'erro' | null
  marca: number | null
}>

const faixa = (a: number, n: number) => Array.from({ length: n }, (_, i) => a + i)
const gente = (andar: number, ids: readonly number[], tipo: 'entra' | 'sai'): Fora[] =>
  ids.map((id, j) => ({ id, andar, j, tipo }))

/** O prédio, o elevador e as pessoas que entram e saem (o bloco da esquerda do canvas). */
function Predio({
  viagem,
  painel,
  largura,
  className,
}: Readonly<{
  viagem: Viagem
  painel: (andar: number) => ReactNode
  largura: number
  /** Classes do encolher (no celular o prédio fica menor, para os botões ficarem grandes). */
  className?: string
}>) {
  const porAndar = new Map<number, number>()
  for (const g of viagem.fora) porAndar.set(g.andar, (porAndar.get(g.andar) ?? 0) + 1)
  return (
    <Encolhe largura={largura} altura={528} className={className}>
      <svg
        aria-hidden="true"
        width="560"
        height="528"
        viewBox="10 0 560 528"
        style={{ position: 'absolute', left: 0, top: 0 }}
      >
        <path
          d="M10 22 L 290 4 L 570 22 Z"
          fill="#cf3f36"
          stroke="#9e2a22"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <rect
          x="20"
          y="22"
          width="540"
          height="496"
          rx="6"
          fill="#f6e7cf"
          stroke="#b98a55"
          strokeWidth="5"
        />
        <rect x="86" y="30" width="240" height="488" fill="#46536e" />
        <path d="M150 30 V 518 M262 30 V 518" stroke="#5f6b85" strokeWidth="4" />
        <rect x="336" y="38" width="220" height="160" fill="#fff6e6" />
        <rect x="336" y="198" width="220" height="160" fill="#fdeed6" />
        <rect x="336" y="358" width="220" height="160" fill="#fff6e6" />
        <path d="M20 198 H 560 M20 358 H 560 M20 518 H 560" stroke="#b98a55" strokeWidth="8" />
        <path d="M520 470 h 26 v 48 h -26 z" fill="#8a5a2b" />
      </svg>
      {ANDAR_Y.map((top, andar) => (
        <span key={top}>
          <Selo style={{ position: 'absolute', left: 20, top: top + 56, zIndex: 6 }}>
            {andar === 0 ? 'T' : andar}
          </Selo>
          <div
            style={{
              position: 'absolute',
              left: 562,
              top: top + 40,
              height: 76,
              display: 'flex',
              alignItems: 'center',
              zIndex: 12,
            }}
          >
            {painel(andar)}
          </div>
        </span>
      ))}
      <div
        role="img"
        aria-label={`Elevador com ${viagem.ids.length} pessoas`}
        style={{
          position: 'absolute',
          left: 80,
          top: (ANDAR_Y[viagem.pos] ?? ANDAR_Y[0]) + 12,
          width: 232,
          height: 142,
          borderRadius: 18,
          background: '#fffdf6',
          boxShadow: '0 0 0 6px #ffc02e, 0 0 0 9px #b98100',
          zIndex: 8,
          transition: 'top .6s ease',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 10,
            top: 10,
            width: 214,
            display: 'flex',
            flexWrap: 'wrap',
            gap: 4,
          }}
        >
          {viagem.ids.map((id) => (
            <Pessoa key={id} id={id} width={39} height={55} />
          ))}
        </div>
        <span
          data-fg-conta={viagem.ids.length}
          style={{
            ...BALOO,
            position: 'absolute',
            right: -22,
            top: -24,
            width: 54,
            height: 54,
            borderRadius: '50%',
            background:
              viagem.chegou === 'erro'
                ? COR.vermelho
                : viagem.chegou === 'ok' || viagem.fase === 'antes'
                  ? COR.verde
                  : COR.tinta,
            color: '#fff',
            fontSize: 32,
            display: 'grid',
            placeItems: 'center',
            boxShadow: '0 0 0 4px #fff',
          }}
        >
          {viagem.ids.length}
        </span>
      </div>
      {viagem.fora.map((g) => {
        const total = porAndar.get(g.andar) ?? 1
        const passo = Math.min(42, 196 / Math.max(1, total - 1))
        return (
          <div
            key={`${g.tipo}-${g.id}`}
            className="fg-pop"
            style={{
              position: 'absolute',
              left: 328 + g.j * passo,
              top: (ANDAR_Y[g.andar] ?? 0) + 92,
              width: 44,
              height: 62,
              zIndex: 9,
            }}
          >
            <Pessoa id={g.id} width={44} height={62} />
            <span
              style={{
                position: 'absolute',
                left: 8,
                top: -26,
                width: 28,
                height: 28,
                borderRadius: '50%',
                background: g.tipo === 'entra' ? COR.verde : COR.vermelho,
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <Icone d={ICONE[g.tipo]} size={18} stroke={3.4} />
            </span>
          </div>
        )
      })}
    </Encolhe>
  )
}

const botaoMaisMenos = (cor: string, borda: string): CSSProperties => ({
  borderRadius: 20,
  background: '#fff',
  boxShadow: `0 0 0 3px ${borda}, 0 5px 0 3px ${cor}`,
})

export function ElevadorView(props: FaiscaAvGameProps<'barquinho'>) {
  return props.config.goal === 'criar' ? <ElevadorCriar {...props} /> : <ElevadorFilme {...props} />
}

function useTimers() {
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(
    () => () => {
      for (const timer of timers.current) clearTimeout(timer)
    },
    [],
  )
  return {
    later(fn: () => void, ms: number) {
      timers.current.push(setTimeout(fn, ms))
    },
    clear() {
      for (const timer of timers.current) clearTimeout(timer)
      timers.current = []
    },
  }
}

/** Um passo da viagem a cada 3/4 de segundo, como no canvas (o teste encurta `FAISCA_PACE`). */
const passo = () => (FAISCA_PACE.stop * 15) / 32

/** Roda a lista de passos (cada um muda a viagem) e no fim chama `fim`. */
function roteiro(
  timers: ReturnType<typeof useTimers>,
  setViagem: (fn: (v: Viagem) => Viagem) => void,
  passos: readonly Partial<Viagem>[],
  fim: () => void,
) {
  passos.forEach((p, i) => {
    timers.later(() => setViagem((v) => ({ ...v, ...p })), passo() * (i + 1))
  })
  timers.later(fim, passo() * (passos.length + 1))
}

// ── Rodada 1: inventar dois jeitos de chegar com 5 ──────────────────────────────────────

function ElevadorCriar({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
  round,
}: FaiscaAvGameProps<'barquinho'>) {
  const floors = config.floors ?? 2
  const capacity = config.capacity ?? 8
  const target = config.target ?? 0
  const ways = config.ways ?? 1
  const deltas = play.deltas ?? Array(floors).fill(0)
  const inicio: Viagem = {
    pos: 0,
    ids: faixa(0, config.start),
    fora: [],
    viajando: false,
    fase: 'fim',
    chegou: null,
    marca: null,
  }
  const [viagem, setViagem] = useState<Viagem>(inicio)
  const timers = useTimers()
  const [guardar, locais, shake] = useGuardarJeito(config, round, onSay)

  const mudar = (andar: number, delta: number) => {
    if (viagem.viajando) return
    const d = deltas.map((v, i) => (i === andar - 1 ? v + delta : v))
    let n = config.start
    for (const change of d) {
      n += change
      if (n < 0) {
        onSay('Não tem mais ninguém para sair!')
        return
      }
      if (n > capacity) {
        onSay(`Cheio! Cabem ${faiscaNumberWord(capacity, true)} no elevador.`)
        return
      }
    }
    timers.clear()
    setViagem(inicio)
    onPlay({ ...play, deltas: d })
    onSay(falaPainel(d[andar - 1] ?? 0))
  }

  const subir = () => {
    if (viagem.viajando) return
    const zero = deltas.indexOf(0)
    if (zero >= 0) {
      setViagem({ ...inicio, marca: zero + 1 })
      onSay('Mude alguma coisa em cada andar!')
      return
    }
    let ids = faixa(0, config.start)
    let proximo = config.start
    const passos: Partial<Viagem>[] = []
    deltas.forEach((d, i) => {
      const andar = i + 1
      passos.push({ pos: andar, fora: [] })
      if (d > 0) {
        const novos = faixa(proximo, d)
        proximo += d
        passos.push({ fora: gente(andar, novos, 'entra') })
        ids = [...ids, ...novos]
        passos.push({ ids, fora: [] })
      } else {
        passos.push({ ids: ids.slice(0, d), fora: gente(andar, ids.slice(d), 'sai') })
        ids = ids.slice(0, d)
      }
    })
    setViagem({ ...inicio, viajando: true })
    onSay('Subindo!')
    const jogada = play
    roteiro(timers, setViagem, passos, () => {
      const vale = guardar(
        jogada,
        jogada,
        round.found.length + 1 < ways ? 'Deu! Agora faça de OUTRO jeito.' : undefined,
      )
      const n = ids.length
      setViagem((v) => ({ ...v, viajando: false, chegou: vale || n === target ? 'ok' : 'erro' }))
    })
  }

  /**
   * O painel de cada andar. No prédio (`fora` falso) os − / + somem no celular: lá eles vão para a
   * faixa embaixo do prédio (`fora`), grandes, e no prédio fica só a plaquinha.
   */
  const painel = (andar: number, fora = false) => {
    const soNoPredio = fora ? '' : '@max-[1079px]/elev:hidden'
    if (andar === 0)
      return (
        <Plaquinha
          tipo="gente"
          n={config.start}
          anel={viagem.viajando && viagem.pos === 0 ? ANEL_AQUI : undefined}
        />
      )
    if (andar > floors) return null
    const valor = deltas[andar - 1] ?? 0
    const errado =
      viagem.marca === andar || locais.has(`andar-${andar}`) || marks.has(`andar-${andar}`)
    return (
      <div
        className={cn('flex items-center gap-2', errado && 'fg-wrong')}
        style={{
          padding: 6,
          borderRadius: 26,
          boxShadow: errado ? `0 0 0 5px ${COR.vermelho}` : 'none',
        }}
      >
        <button
          type="button"
          disabled={disabled || viagem.viajando}
          aria-label={`Sai uma pessoa no andar ${andar}`}
          onClick={() => mudar(andar, -1)}
          className={cn(
            'grid size-16 place-items-center active:translate-y-1 disabled:opacity-60',
            soNoPredio,
            fora && 'size-[78px]',
          )}
          style={botaoMaisMenos(COR.vermelho, '#f2b8b3')}
        >
          <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12h14" stroke={COR.vermelho} strokeWidth="3.6" strokeLinecap="round" />
          </svg>
        </button>
        <span role="img" aria-label={`Andar ${andar}: ${falaPainel(valor)}`}>
          <Plaquinha
            tipo={tipoDe(valor)}
            n={Math.abs(valor)}
            anel={viagem.viajando && viagem.pos === andar ? ANEL_AQUI : undefined}
          />
        </span>
        <button
          type="button"
          disabled={disabled || viagem.viajando}
          aria-label={`Entra uma pessoa no andar ${andar}`}
          onClick={() => mudar(andar, 1)}
          className={cn(
            'grid size-16 place-items-center active:translate-y-1 disabled:opacity-60',
            soNoPredio,
            fora && 'size-[78px]',
          )}
          style={botaoMaisMenos(COR.verde, '#a8dcbf')}
        >
          <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12h14M12 5v14" stroke={COR.verde} strokeWidth="3.6" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    )
  }

  const erroChegada = locais.has('chegada') || marks.has('chegada')
  return (
    <Cena
      cor="#dff1ff"
      className="@container/elev flex flex-wrap items-start justify-center gap-x-3 gap-y-4 pt-3"
      fundo={<FundoDoPredio />}
    >
      <Predio
        largura={818}
        viagem={{ ...viagem, chegou: erroChegada && !viagem.viajando ? 'erro' : viagem.chegou }}
        painel={(andar) => painel(andar)}
        className="@max-[1079px]/elev:max-w-[280px]"
      />
      {/*
        Tela estreita (celular): embaixo do prédio, os − / + de cada andar, grandes; depois a meta,
        os jeitos (menores) e o Subir, lado a lado.
      */}
      <div className="hidden w-full flex-col items-center gap-2 @max-[1079px]/elev:flex">
        {Array.from({ length: floors }, (_, k) => floors - k).map((andar) => (
          <div key={andar} className="flex items-center gap-2">
            <Selo>{andar}</Selo>
            {painel(andar, true)}
          </div>
        ))}
      </div>
      <div className="flex w-[250px] flex-col items-center gap-4 pt-2 pb-3 @max-[1079px]/elev:w-full @max-[1079px]/elev:flex-row @max-[1079px]/elev:flex-wrap @max-[1079px]/elev:items-center @max-[1079px]/elev:justify-center @max-[1079px]/elev:gap-3 @max-[1079px]/elev:pt-0">
        <div
          role="img"
          aria-label={`Meta: chegar lá em cima com ${target}`}
          className="flex items-center justify-center gap-3.5 @max-[1079px]/elev:[zoom:0.62]"
          style={{
            width: 250,
            height: 92,
            borderRadius: 26,
            background: '#fff3c4',
            boxShadow: '0 0 0 3px #ffc02e, 0 6px 0 3px #b98100',
          }}
        >
          <svg width="56" height="64" viewBox="0 0 56 64" aria-hidden="true">
            <rect x="6" y="4" width="6" height="58" rx="3" fill="#46536e" />
            <path
              d="M12 6 L 52 18 L 12 32 Z"
              fill="#cf3f36"
              stroke="#9e2a22"
              strokeWidth="3"
              strokeLinejoin="round"
            />
          </svg>
          <Selo>{floors}</Selo>
          <span style={{ ...BALOO, fontSize: 58, color: '#1343b8' }}>{target}</span>
        </div>
        <ol
          aria-label="Jeitos achados"
          className="m-0 flex list-none flex-col gap-3 p-0 @max-[1079px]/elev:flex-row @max-[1079px]/elev:flex-wrap @max-[1079px]/elev:justify-center @max-[1079px]/elev:[zoom:0.5]"
        >
          {Array.from({ length: ways }, (_, i) => {
            const achado = round.found[i]
            const d = achado?.mechanic === 'barquinho' ? (achado.deltas ?? []) : null
            const treme = shake === i || marks.has(`achado-${i}`)
            return (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a ordem em que achou
                key={i}
                aria-label={
                  d
                    ? `Jeito ${i + 1}: ${d.map((v, k) => `${falaPainel(v)} no ${k + 1}º`).join(', ')}`
                    : `Jeito ${i + 1}: vazio`
                }
                className={cn('flex flex-col justify-center gap-2.5', treme && 'fg-wrong')}
                style={{
                  width: 250,
                  height: 128,
                  boxSizing: 'border-box',
                  borderRadius: 26,
                  paddingLeft: 26,
                  background: d ? '#fff' : 'rgba(255,255,255,.5)',
                  border: `4px ${d ? 'solid' : 'dashed'} ${d ? COR.verde : COR.cinza}`,
                }}
              >
                {d?.map((v, k) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: o andar é a identidade
                  <span key={k} className="flex items-center gap-1.5">
                    <Selo size={34} font={20}>
                      {k + 1}
                    </Selo>
                    <span
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: '50%',
                        background: COR_DO_TIPO[tipoDe(v)],
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      <Icone d={v > 0 ? ICONE.entra : v < 0 ? ICONE.sai : ICONE.gente} size={22} />
                    </span>
                    <span style={{ ...BALOO, fontSize: 32, color: COR_DO_TIPO[tipoDe(v)] }}>
                      {Math.abs(v)}
                    </span>
                  </span>
                ))}
              </li>
            )
          })}
        </ol>
        <BotaoDaCena
          label="Subir"
          disabled={disabled || viagem.viajando}
          onClick={subir}
          icon={
            <svg width="32" height="32" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 4l8 10h-5v6h-6v-6H4z" fill="currentColor" />
            </svg>
          }
        >
          Subir
        </BotaoDaCena>
      </div>
    </Cena>
  )
}

/** O céu atrás do prédio: a nuvem e a grama. */
function FundoDoPredio() {
  return (
    <>
      <svg
        width="200"
        height="60"
        viewBox="680 20 200 60"
        style={{ position: 'absolute', right: 300, top: 10 }}
      >
        <ellipse cx="760" cy="60" rx="70" ry="22" fill="#fff" />
        <ellipse cx="806" cy="48" rx="40" ry="20" fill="#fff" />
      </svg>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 30,
          background: '#bfe8a8',
        }}
      />
    </>
  )
}

// ── Rodada 2 e cartão: voltar o filme ───────────────────────────────────────────────────

function ElevadorFilme({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: FaiscaAvGameProps<'barquinho'>) {
  const stops =
    config.stops ??
    (config.moves ?? []).map((move) =>
      move.dir === 'in' ? { in: move.count, out: 0 } : { in: 0, out: move.count },
    )
  const k = stops.length
  const total = stops.reduce((sum, stop) => sum + stop.in - stop.out, 0)
  /** `start` é quantos há no fim; o começo é o que o filme mostra quando volta. */
  const base = config.start - total
  const fim: Viagem = {
    pos: k,
    ids: faixa(0, config.start),
    fora: [],
    viajando: false,
    fase: 'fim',
    chegou: null,
    marca: null,
  }
  const [viagem, setViagem] = useState<Viagem>(fim)
  const timers = useTimers()

  const voltar = (quieto = false) => {
    if (viagem.viajando) return
    if (viagem.fase === 'antes') {
      timers.clear()
      setViagem(fim)
      if (!quieto)
        onSay(k > 1 ? `De novo lá em cima: ${config.start}.` : `De novo: agora há ${config.start}.`)
      return
    }
    let ids = faixa(0, config.start)
    let proximo = config.start
    const passos: Partial<Viagem>[] = []
    for (let andar = k; andar >= 1; andar--) {
      const stop = stops[andar - 1]
      if (!stop) continue
      if (andar !== k) passos.push({ pos: andar, fora: [] })
      if (stop.in > 0) {
        const saem = ids.slice(-stop.in)
        ids = ids.slice(0, -stop.in)
        passos.push({ ids, fora: gente(andar, saem, 'sai') })
      }
      if (stop.out > 0) {
        const voltam = faixa(proximo, stop.out)
        proximo += stop.out
        passos.push({ fora: gente(andar, voltam, 'entra') })
        ids = [...ids, ...voltam]
        passos.push({ ids, fora: [] })
      } else passos.push({ fora: [] })
    }
    if (k > 1) passos.push({ pos: 0 })
    setViagem({ ...fim, viajando: true })
    if (!quieto) onSay('Voltando o filme!')
    roteiro(timers, setViagem, passos, () => {
      setViagem((v) => ({ ...v, viajando: false, fase: 'antes' }))
      if (!quieto)
        onSay(
          k > 1
            ? 'Voltamos ao térreo. Quantos há no elevador?'
            : 'Voltamos para antes da parada. Quantos há?',
        )
    })
  }

  const escolher = (answer: number) => {
    if (viagem.viajando) return
    const next = { ...play, answer }
    ;(onDecide ?? onPlay)(next)
    // Como no canvas: errou sem voltar o filme? O filme volta sozinho, quietinho.
    if (answer !== base && viagem.fase !== 'antes') timers.later(() => voltar(true), 2600)
  }

  const antes = viagem.fase === 'antes' && !viagem.viajando
  const tras = viagem.fase !== 'antes'
  const acao =
    mode === 'still' ? null : (
      <BotaoDaCena
        label={tras ? 'Voltar o filme' : 'Ver de novo'}
        disabled={disabled || viagem.viajando}
        onClick={() => voltar()}
        icon={
          <svg width="32" height="32" viewBox="0 0 24 24" aria-hidden="true">
            <path d={tras ? 'M11 6v12L3 12zM20 6v12l-8-6z' : 'M7 5v14l12-7z'} fill="currentColor" />
          </svg>
        }
      >
        {tras ? 'Voltar o filme' : 'Ver de novo'}
      </BotaoDaCena>
    )
  const cartas = mode === 'play'
  /** Sem as cartas (o brinquedo do cartão) e com uma parada só, o botão fica no térreo, que está livre. */
  const noTerreo = !cartas && k === 1
  const painel = (andar: number) => {
    const aqui = viagem.viajando && viagem.pos === andar ? ANEL_AQUI : undefined
    if (andar === 0) {
      // No celular o botão sai do prédio (que encolhe) e fica embaixo dele, grande.
      if (noTerreo) return <span className="@max-[869px]/elev:hidden">{acao}</span>
      return k > 1 ? (
        <span role="img" aria-label={antes ? `Térreo: ${viagem.ids.length}` : 'Térreo: quantos?'}>
          {antes ? (
            <Plaquinha tipo="gente" n={viagem.ids.length} anel={`0 0 0 5px ${COR.verde}`} />
          ) : (
            <Plaquinha tipo="q" n={0} anel={aqui} />
          )}
        </span>
      ) : null
    }
    const stop = stops[andar - 1]
    if (!stop) return null
    return (
      <span
        className="flex items-center gap-2"
        role="img"
        aria-label={`Andar ${andar}: ${[stop.out ? `saíram ${stop.out}` : '', stop.in ? `entraram ${stop.in}` : ''].filter(Boolean).join(' e ')}`}
      >
        {stop.out ? <Plaquinha tipo="sai" n={stop.out} anel={aqui} /> : null}
        {stop.in ? <Plaquinha tipo="entra" n={stop.in} anel={aqui} /> : null}
      </span>
    )
  }

  const duas = stops.some((stop) => stop.in && stop.out)
  return (
    <Cena
      cor="#dff1ff"
      className="@container/elev flex flex-wrap items-start justify-center gap-x-3 gap-y-4 pt-3"
      fundo={<FundoDoPredio />}
    >
      {/* No celular o prédio fica menor, e as cartas e o botão ganham o lugar (a tela não rola). */}
      <Predio
        largura={noTerreo ? 870 : duas ? 800 : 690}
        viagem={viagem}
        painel={painel}
        className={
          noTerreo
            ? undefined
            : duas
              ? '@max-[1129px]/elev:max-w-[400px]'
              : '@max-[1019px]/elev:max-w-[400px]'
        }
      />
      {noTerreo ? (
        <div className="hidden w-full justify-center pb-3 @max-[869px]/elev:flex">{acao}</div>
      ) : (
        // Embaixo do prédio (tela estreita), as cartas e o botão ficam lado a lado.
        <div
          className={cn(
            'flex w-[318px] flex-col items-center gap-5 pt-10 pb-3',
            duas
              ? '@max-[1129px]/elev:w-full @max-[1129px]/elev:flex-row @max-[1129px]/elev:flex-wrap @max-[1129px]/elev:justify-center @max-[1129px]/elev:pt-0'
              : '@max-[1019px]/elev:w-full @max-[1019px]/elev:flex-row @max-[1019px]/elev:flex-wrap @max-[1019px]/elev:justify-center @max-[1019px]/elev:pt-0',
          )}
        >
          {cartas ? (
            <CartasDeNumero
              options={config.options ?? []}
              value={play.answer}
              disabled={disabled || viagem.viajando}
              marks={marks}
              label="Quantos havia?"
              onPick={escolher}
              grade={
                duas
                  ? '@max-[1129px]/elev:flex @max-[1129px]/elev:flex-wrap @max-[1129px]/elev:justify-center'
                  : '@max-[1019px]/elev:flex @max-[1019px]/elev:flex-wrap @max-[1019px]/elev:justify-center'
              }
            />
          ) : null}
          {/* No celular baixo o botão fica um pouco maior (o toque passa de 44 px). */}
          <span
            className={cn(
              'max-w-full [&>button]:max-w-full @max-[350px]/elev:[&>button]:px-2! @max-[350px]/elev:[&>button]:text-2xl!',
              duas ? '@max-[1129px]/elev:[zoom:1.15]' : '@max-[1019px]/elev:[zoom:1.15]',
            )}
          >
            {acao}
          </span>
        </div>
      )}
    </Cena>
  )
}
