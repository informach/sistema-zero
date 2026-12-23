'use client'

import {
  type SementeFigura,
  sementeDiaFora,
  sementeDiasQuePassaram,
  sementeMarcouTodos,
  sementeProximoToque,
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
  Tracos,
} from './a3-comum'
import { CANTEIRO, FIGURA, SOL } from './a3-semente-arte'
import { BALOO, em, Quadro } from './m1-pecas'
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

const NOME: Readonly<Record<SementeFigura, string>> = {
  plantar: 'Plantar a semente',
  regar: 'Regar',
  broto: 'O broto aparece',
}
const LUGAR = ['Primeiro', 'Depois', 'Por último'] as const
const LUGAR_FALA = ['Este é o primeiro.', 'Este é o depois.', 'Este é o por último.'] as const

// Os centros dos cartões ficam alinhados com os três destinos.
// A ordem da bandeja vem do manifesto, não da solução.
const CENTROS = [144, 454, 764] as const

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
    // A carta cobre o botão da vaga. O segundo toque deve alcançar
    // esse destino também quando as três figuras já estão em cima.
    const destino = lugarDe(figura)
    if (sel !== null && destino >= 0) return colocar(sel, destino)
    setSel(figura)
    onSay(`${NOME[figura]}. Agora toque num lugar.`)
  }
  function tocarVaga(lugar: number) {
    if (sel === null) return onSay(LUGAR_FALA[lugar] ?? '')
    colocar(sel, lugar)
  }

  return (
    <section aria-label="Primeiro, depois, por último" className="flex justify-center">
      <Quadro largura={908} altura={552} fundo={ROXO.board} borda={false}>
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 28,
            boxShadow: `inset 0 0 0 3px ${ROXO.edge}`,
            pointerEvents: 'none',
          }}
        />
        {CENTROS.map((x, v) => {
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
                  ...em(x - 110, 18, 220, 220),
                  border: 0,
                  padding: 0,
                  borderRadius: 30,
                  cursor: 'pointer',
                  zIndex: 6,
                  background: sel !== null && livre ? CORES.amareloClaro : 'rgba(255,255,255,.75)',
                  boxShadow: sel !== null ? ANEL.alvo : `0 0 0 2px ${ROXO.bg}`,
                }}
              >
                <svg width="220" height="220" viewBox="0 0 200 200" aria-hidden="true">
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
                  ...em(x - (v + 1) * 18 - 18, 249, (v + 1) * 36 + 36, 44),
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
        {[267, 577].map((x) => (
          <svg
            key={x}
            width="64"
            height="64"
            viewBox="0 0 24 24"
            aria-hidden="true"
            style={{ ...em(x, 96), zIndex: 6 }}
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
            ...em(24, 305, 860, 241),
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
          const x = (CENTROS[lugar >= 0 ? lugar : i] ?? 0) - 102
          const y = lugar >= 0 ? 26 : 321
          const errada = marks.has(`figura-${figura}`) && lugar >= 0
          const bound = arrastavel(drag.bind(figura, disabled), {
            ...em(x, y, 204, 204),
            padding: 8,
            border: 0,
            borderRadius: 26,
            background: '#fff',
            cursor: 'grab',
            zIndex: drag.dragging === figura ? 60 : 20,
            boxShadow: sel === figura ? ANEL.escolhido : errada ? ANEL.errado : ANEL.neutro,
            animation: errada && drag.dragging !== figura ? TREME : undefined,
          })
          return (
            <button
              key={figura}
              type="button"
              aria-label={`${NOME[figura]}${lugar >= 0 ? `, no lugar ${LUGAR[lugar]?.toLowerCase()}` : ''}`}
              aria-pressed={sel === figura}
              data-fg-figura={figura}
              data-fg-drop={lugar >= 0 ? `vaga-${lugar}` : undefined}
              disabled={disabled}
              className={cn(errada && 'fg-wrong')}
              {...bound}
              onClick={drag.tap(() => tocarFigura(figura))}
            >
              <svg
                width="188"
                height="188"
                viewBox="0 0 100 100"
                aria-hidden="true"
                style={{ display: 'block', borderRadius: 18 }}
              >
                <Tracos tracos={FIGURA[figura]} />
              </svg>
            </button>
          )
        })}
      </Quadro>
    </section>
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
  const passo = Math.min(160, 1120 / total)
  const largura = passo - 16
  const lado = Math.min(128, largura - 16)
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
      onSay(sementeProximoToque(config, next))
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
              ...pos(x, 133, largura, 275),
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
                left: largura < 124 ? 12 : 23,
                top: 7,
                ...BALOO,
                fontSize: 39,
                lineHeight: 1.18,
                color: ROXO.deep,
              }}
            >
              {dia}
            </span>
            <svg
              width="51"
              height="51"
              viewBox="0 0 100 100"
              aria-hidden="true"
              style={{ position: 'absolute', right: largura < 124 ? 8 : 15, top: 5 }}
            >
              <Tracos tracos={SOL} />
            </svg>
            <svg
              width={lado}
              height={lado}
              viewBox="0 0 100 100"
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: (largura - lado) / 2,
                top: 62 + (128 - lado) / 2,
                borderRadius: 16,
              }}
            >
              <Tracos tracos={figura ? FIGURA[figura] : CANTEIRO} />
            </svg>
            {marcado ? (
              <svg
                viewBox="0 0 100 100"
                aria-hidden="true"
                data-fg-x={dia}
                style={{
                  position: 'absolute',
                  left: (largura - 78) / 2,
                  top: 192,
                  width: 78,
                  height: 78,
                  animation: marks.has('xis') ? PISCA : undefined,
                }}
              >
                <path
                  d="M18 18L82 82M82 18L18 82"
                  stroke={CORES.vermelho}
                  strokeWidth="18"
                  strokeLinecap="round"
                />
              </svg>
            ) : null}
          </button>
        )
      })}
      {!perguntando && !marcados.some((dia) => !sementeDiaFora(config, dia)) ? (
        <svg
          aria-hidden="true"
          data-fg-inicio={plantio + 1}
          viewBox="0 0 124 60"
          style={{
            ...pos(x0 + (plantio - 1) * passo + largura / 2, 435, passo, passo / 2),
            pointerEvents: 'none',
          }}
        >
          <path d="M7 15H84V3L119 30 84 57V45H7Q3 45 3 41V19Q3 15 7 15Z" fill={ROXO.main} />
        </svg>
      ) : null}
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
