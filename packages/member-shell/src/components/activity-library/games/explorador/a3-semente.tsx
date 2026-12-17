'use client'

import {
  type SementeFigura,
  sementeDiaFora,
  sementeDiasQuePassaram,
  sementeMarcouTodos,
} from '@sistemazero/core/activity-games/explorador/a3'
import { useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import {
  ANEL,
  AreaAula,
  arrastavel,
  CartasAula,
  CORES,
  PISCA,
  pos,
  ROXO,
  TREME,
  type Traco,
  Tracos,
} from './a3-comum'
import { BALOO } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * A09 · Antes, depois e o que se repete no dia (protótipo `A09-Semente`). Momento 1: as três
 * figuras (plantar, regar, o broto) vão para os lugares primeiro, depois, por último (arrastar ou
 * tocar a figura e depois o lugar); com os três lugares cheios, confere. As erradas ficam
 * vermelhas e tremem (marcas `figura-*`); trocar uma de lugar confere de novo. Momento 2: a tira
 * de dias; tocar num dia põe o X. O dia de plantar ou depois do broto confere na hora e treme
 * (`dia-N`); o X errado sai no próximo toque. Com todos os dias certos (marca `etapa-2`), as
 * cartas perguntam quantos dias passaram.
 */
export function SementeView(props: ExploradorGameProps<'aula_semente'>) {
  if (props.config.momento === 1) return <Ordem {...props} />
  return <Dias {...props} />
}

const CEU: Traco = ['M0 0h100v100H0z', '#eaf6ff']
const SOLO: readonly Traco[] = [
  ['M0 70h100v30H0z', '#a8743f'],
  ['M0 70h100v4H0z', '#8a5a2b'],
]
const FIGURA: Readonly<Record<SementeFigura, readonly Traco[]>> = {
  plantar: [
    CEU,
    ...SOLO,
    ['M28 74a14 5 0 1 0 28 0a14 5 0 1 0 -28 0z', '#5a3616'],
    [
      'M62 8C76 8 88 16 88 28L88 40C88 46 82 48 78 44L70 36C66 40 58 40 56 34L54 24C52 14 56 8 62 8z',
      '#f4c09a',
      '#c98a5e',
      2.5,
    ],
    ['M58 30C54 30 50 32 50 36', 'none', '#c98a5e', 2.5],
    ['M38 54a6 8 0 1 0 12 0a6 8 0 1 0 -12 0z', '#6b4220'],
    ['M36 36v8M44 32v10M52 36v8', 'none', '#9aa8c0', 2.5],
  ],
  regar: [
    CEU,
    ...SOLO,
    ['M24 70a16 5 0 1 0 32 0a16 5 0 1 0 -32 0z', '#8a5a2b'],
    ['M56 18h30v26H56z', '#5b7cfa', '#1343b8', 2.5],
    ['M86 22c10 0 10 18 0 18', 'none', '#1343b8', 4],
    ['M58 34L30 22', 'none', '#1343b8', 6],
    ['M26 16l8 4-4 8-8-4z', '#5b7cfa', '#1343b8', 2],
    ['M24 34c-3 4-3 7 0 7s3-3 0-7z', '#3fa8f5'],
    ['M34 44c-3 4-3 7 0 7s3-3 0-7z', '#3fa8f5'],
    ['M20 50c-3 4-3 7 0 7s3-3 0-7z', '#3fa8f5'],
    ['M40 56c-3 4-3 7 0 7s3-3 0-7z', '#3fa8f5'],
  ],
  broto: [
    CEU,
    ...SOLO,
    ['M50 72V46', 'none', '#0a6e3c', 5],
    ['M50 52c-14-2-24-12-22-22c12 0 22 10 22 22z', '#0f9a55'],
    ['M50 50c14-2 24-12 22-22c-12 0-22 10-22 22z', '#0f9a55'],
  ],
}
const SOL: readonly Traco[] = [
  ['M32 50a18 18 0 1 0 36 0a18 18 0 1 0 -36 0z', CORES.amarelo],
  [
    'M50 18v-10M50 82v10M18 50H8M82 50h10M27 27l-7-7M73 27l7-7M27 73l-7 7M73 73l7 7',
    'none',
    CORES.amarelo,
    6,
  ],
]
const NOME: Readonly<Record<SementeFigura, string>> = {
  plantar: 'Plantar a semente',
  regar: 'Regar',
  broto: 'O broto aparece',
}
const LUGAR = ['Primeiro', 'Depois', 'Por último'] as const
const LUGAR_FALA = ['Este é o primeiro.', 'Este é o depois.', 'Este é o por último.'] as const

/** Os lugares (x de cada um) e as figuras esperando embaixo (x de cada uma), do protótipo. */
const VX = [200, 500, 800] as const
const TX = [282, 514, 746] as const

// ── Momento 1: primeiro, depois, por último ──────────────────────────────────────────────

function Ordem({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
}: ExploradorGameProps<'aula_semente'>) {
  const figuras = config.figuras ?? []
  const lugares = play.lugares ?? [null, null, null]
  const [sel, setSel] = useState<SementeFigura | null>(null)
  const lugarDe = (figura: SementeFigura) => lugares.indexOf(figura)

  function mudar(next: readonly (SementeFigura | null)[]) {
    setSel(null)
    onPlay({ ...play, lugares: next })
  }
  /** Põe a figura no lugar; a que estava lá troca com ela (ou volta para baixo). */
  function colocar(figura: SementeFigura, lugar: number) {
    const de = lugarDe(figura)
    if (de === lugar) return setSel(null)
    const next = [...lugares]
    const ocupante = next[lugar] ?? null
    if (de >= 0) next[de] = ocupante
    next[lugar] = figura
    mudar(next)
  }
  function voltar(figura: SementeFigura) {
    const de = lugarDe(figura)
    if (de < 0) return setSel(null)
    mudar(lugares.map((item, i) => (i === de ? null : item)))
  }
  const drag = useFaiscaDrag((item, alvo) => {
    const figura = item as SementeFigura
    if (alvo === 'bandeja') voltar(figura)
    else if (alvo.startsWith('vaga-')) colocar(figura, Number(alvo.slice('vaga-'.length)))
  })
  function tocarFigura(figura: SementeFigura) {
    if (sel === figura) return setSel(null)
    setSel(figura)
    onSay(`${NOME[figura]}. Agora toque num lugar.`)
  }
  function tocarVaga(lugar: number) {
    if (sel === null) return onSay(LUGAR_FALA[lugar] ?? '')
    colocar(sel, lugar)
  }

  return (
    <AreaAula label="Primeiro, depois, por último">
      {VX.map((x, v) => {
        const livre = lugares[v] === null
        return (
          <div key={x}>
            <button
              type="button"
              aria-label={LUGAR[v]}
              data-fg-drop={`vaga-${v}`}
              disabled={disabled}
              onClick={() => tocarVaga(v)}
              style={{
                ...pos(x, 140, 200, 200),
                border: 0,
                padding: 0,
                borderRadius: 30,
                cursor: 'pointer',
                zIndex: 6,
                background: sel !== null && livre ? CORES.amareloClaro : 'rgba(255,255,255,.75)',
                boxShadow: sel !== null ? ANEL.alvo : `0 0 0 2px ${ROXO.bg}`,
              }}
            >
              <svg width="200" height="200" viewBox="0 0 200 200" aria-hidden="true">
                <rect
                  x="8"
                  y="8"
                  width="184"
                  height="184"
                  rx="24"
                  fill="none"
                  stroke={ROXO.edge}
                  strokeWidth="5"
                  strokeDasharray="14 10"
                />
              </svg>
            </button>
            <div
              aria-hidden="true"
              style={{
                ...pos(x + 100 - (v + 1) * 18 - 18, 352, (v + 1) * 36 + 36, 44),
                borderRadius: 22,
                background: '#fff',
                boxShadow: `0 0 0 2px ${ROXO.edge}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                zIndex: 6,
              }}
            >
              {Array.from({ length: v + 1 }, (_, i) => (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: bolinhas iguais
                  key={i}
                  style={{ width: 22, height: 22, borderRadius: '50%', background: ROXO.main }}
                />
              ))}
            </div>
          </div>
        )
      })}
      {[404, 704].map((x) => (
        <svg
          key={x}
          width="64"
          height="64"
          viewBox="0 0 24 24"
          aria-hidden="true"
          style={{ ...pos(x, 208), zIndex: 6 }}
        >
          <path
            d="M4 12h14M12 5l7 7-7 7"
            stroke={ROXO.main}
            strokeWidth="3.4"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ))}
      <button
        type="button"
        aria-label="Lugar das figuras soltas"
        data-fg-drop="bandeja"
        disabled={disabled}
        onClick={() => (sel !== null && lugarDe(sel) >= 0 ? voltar(sel) : undefined)}
        style={{
          ...pos(60, 414, 1080, 230),
          border: 0,
          padding: 0,
          background: 'transparent',
          borderTop: `4px solid ${ROXO.bg}`,
          zIndex: 5,
          cursor: sel !== null && lugarDe(sel) >= 0 ? 'pointer' : 'default',
        }}
      />
      {figuras.map((figura, i) => {
        const lugar = lugarDe(figura)
        const [x, y] = lugar >= 0 ? [(VX[lugar] ?? 0) + 14, 154] : [TX[i] ?? 0, 432]
        const errada = marks.has(`figura-${figura}`) && lugar >= 0
        const bound = arrastavel(drag.bind(figura, disabled), {
          ...pos(x, y, 172, 172),
          padding: 10,
          border: 0,
          borderRadius: 26,
          background: '#fff',
          cursor: 'grab',
          zIndex: drag.dragging === figura ? 60 : 20,
          boxShadow: errada ? ANEL.errado : sel === figura ? ANEL.escolhido : ANEL.neutro,
          animation: errada ? TREME : undefined,
        })
        return (
          <button
            key={figura}
            type="button"
            aria-label={`${NOME[figura]}${lugar >= 0 ? `, no lugar ${LUGAR[lugar]?.toLowerCase()}` : ''}`}
            aria-pressed={sel === figura}
            data-fg-figura={figura}
            disabled={disabled}
            className={cn(errada && 'fg-wrong')}
            {...bound}
            onClick={drag.tap(() => tocarFigura(figura))}
          >
            <svg
              width="152"
              height="152"
              viewBox="0 0 100 100"
              aria-hidden="true"
              style={{ display: 'block', borderRadius: 18 }}
            >
              <Tracos tracos={FIGURA[figura]} />
            </svg>
          </button>
        )
      })}
    </AreaAula>
  )
}

// ── Momento 2: a tira de dias ────────────────────────────────────────────────────────────

function Dias({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
}: ExploradorGameProps<'aula_semente'>) {
  const total = config.dias ?? 7
  const plantio = config.plantio ?? 1
  const broto = config.broto ?? plantio
  const marcados = play.marcados ?? []
  const perguntando = sementeMarcouTodos(config, play) || marks.has('etapa-2')
  const passo = Math.min(156, 1092 / total)
  const largura = passo - 16
  const x0 = 24 + (1152 - (passo * (total - 1) + largura)) / 2
  const opcoes = config.opcoes ?? []
  const painel = opcoes.length * 150 + (opcoes.length - 1) * 18 + 54

  function tocarDia(dia: number) {
    const validos = marcados.filter((d) => !sementeDiaFora(config, d))
    if (marcados.includes(dia)) {
      // O X errado (que o Zappy explicou) sai; o certo já está marcado.
      if (sementeDiaFora(config, dia)) onPlay({ ...play, marcados: validos })
      else onSay('Esse dia já tem X.')
      return
    }
    const next = [...validos, dia]
    onPlay({ ...play, marcados: next })
    if (!sementeDiaFora(config, dia) && next.length < sementeDiasQuePassaram(config).length)
      onSay('Isso. Marque os outros dias até o broto.')
  }

  return (
    <AreaAula label="Os dias até o broto">
      {Array.from({ length: total }, (_, i) => {
        const dia = i + 1
        const x = x0 + i * passo
        const marcado = marcados.includes(dia)
        const figura = dia === plantio ? 'plantar' : dia === broto ? 'broto' : null
        const treme = marks.has(`dia-${dia}`)
        const nome = `Dia ${dia}${dia === plantio ? ', plantou a semente' : dia === broto ? ', apareceu o broto' : ''}${marcado ? ', marcado' : ''}`
        return (
          <button
            key={dia}
            type="button"
            aria-label={nome}
            aria-pressed={marcado}
            disabled={disabled || perguntando}
            onClick={() => tocarDia(dia)}
            className={cn(treme && 'fg-wrong')}
            style={{
              ...pos(x, 136, largura, 272),
              border: 0,
              padding: 0,
              borderRadius: 26,
              cursor: 'pointer',
              zIndex: 6,
              background: marcado ? CORES.amareloClaro : figura ? '#fff' : 'rgba(255,255,255,.8)',
              boxShadow:
                dia === broto
                  ? `0 0 0 4px ${CORES.verde}, 0 7px 0 4px ${CORES.verdeEscuro}`
                  : dia === plantio
                    ? '0 0 0 4px #c98a5e, 0 7px 0 4px #8a5a2b'
                    : ANEL.neutro,
              animation: treme ? TREME : undefined,
            }}
          >
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: 10,
                top: 8,
                ...BALOO,
                fontSize: 22,
                color: ROXO.deep,
              }}
            >
              {dia}
            </span>
            <svg
              width="84"
              height="84"
              viewBox="0 0 100 100"
              aria-hidden="true"
              style={{ position: 'absolute', left: (largura - 84) / 2, top: 34 }}
            >
              <Tracos tracos={SOL} />
            </svg>
            <svg
              width="120"
              height="120"
              viewBox="0 0 100 100"
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: (largura - 120) / 2,
                top: 136,
                borderRadius: 16,
              }}
            >
              <Tracos tracos={figura ? FIGURA[figura] : [CEU, ...SOLO]} />
            </svg>
            {marcado ? (
              <svg
                viewBox="0 0 100 100"
                aria-hidden="true"
                data-fg-x={dia}
                style={{
                  position: 'absolute',
                  left: (largura - 132) / 2,
                  top: 64,
                  width: 132,
                  height: 132,
                  animation: marks.has('xis') ? PISCA : undefined,
                }}
              >
                <path
                  d="M18 18L82 82M82 18L18 82"
                  stroke={CORES.vermelho}
                  strokeWidth="13"
                  strokeLinecap="round"
                  opacity=".85"
                />
              </svg>
            ) : null}
          </button>
        )
      })}
      {perguntando ? (
        <>
          <div
            aria-hidden="true"
            style={{
              ...pos(600 - painel / 2, 432, painel, 196),
              borderRadius: 30,
              background: 'rgba(255,255,255,.85)',
              boxShadow: `0 0 0 2px ${ROXO.edge}`,
              zIndex: 25,
            }}
          />
          <CartasAula
            opcoes={opcoes}
            escolha={play.resposta ?? null}
            marks={marks}
            disabled={disabled}
            onPick={(n) => onPlay({ ...play, resposta: n })}
            style={pos(627 - painel / 2, 452)}
          />
        </>
      ) : null}
    </AreaAula>
  )
}
