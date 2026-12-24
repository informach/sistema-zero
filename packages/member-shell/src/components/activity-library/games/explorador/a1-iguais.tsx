'use client'

import {
  aulaIguaisContagem,
  aulaIguaisInicio,
} from '@sistemazero/core/activity-games/explorador/a1'
import { useEffect, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import { A1_COR, A1_FUNDO, A1_LARGURA } from './a1-pecas'
import { em, Quadro } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * Aula 3 · Como deixar os grupos iguais (protótipo `A03-Iguais`). Dois pratos de morangos. Tocar
 * em morangos marca (pode marcar mais de um do mesmo prato) e tocar no outro prato leva os
 * marcados; arrastar um morango leva ele e os marcados do mesmo prato. Cada passagem confere: o
 * Zappy diz se ficou mais diferente ou se passou demais (o prato marcado treme). Quando os dois
 * ficam iguais, os pares aparecem ligados por linhas.
 */

const H = 480
const MORANGO = 80
const PRATO_X = [20, 612] as const
const PRATO_Y = 84

/** A casa de cada morango no prato: fileiras de quatro, centradas. */
function slot(lado: 0 | 1, i: number, n: number) {
  const linhas = Math.max(1, Math.ceil(n / 4))
  const l = Math.floor(i / 4)
  const c = i % 4
  const k = Math.min(4, n - l * 4)
  return {
    x: PRATO_X[lado] + 260 - (k * 94) / 2 + c * 94 + 7,
    y: PRATO_Y + 186 - (linhas * 88) / 2 + l * 88 + 2,
  }
}

function Morango({ borda }: Readonly<{ borda: string }>) {
  return (
    <svg width={MORANGO} height={MORANGO} viewBox="0 0 72 72" aria-hidden="true">
      <ellipse cx="36" cy="68" rx="22" ry="4" fill="rgba(15,26,51,.15)" />
      <path
        d="M36 66 C 18 58, 8 40, 12 28 C 16 18, 28 16, 36 20 C 44 16, 56 18, 60 28 C 64 40, 54 58, 36 66 Z"
        fill="#f0525f"
        stroke={borda}
        strokeWidth="5"
      />
      <path d="M22 18 L 30 22 L 36 12 L 42 22 L 50 18 L 46 26 L 26 26 Z" fill="#2e9d57" />
      {[
        [26, 36],
        [38, 34],
        [48, 38],
        [30, 48],
        [42, 50],
      ].map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2.4" fill="#ffe08a" />
      ))}
    </svg>
  )
}

export function IguaisGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_iguais'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const inicio = aulaIguaisInicio(config.pratos)
  const lados = play.lados
  const [esquerda, direita] = aulaIguaisContagem(lados)
  const iguais = esquerda === direita
  const [marcados, setMarcados] = useState<readonly number[]>([])
  /** Os que acabaram de passar (tremem quando o Zappy explica o erro). */
  const [ultimo, setUltimo] = useState<readonly number[]>([])

  // Recomeçar: nada fica marcado.
  const inicial = lados.every((lado, i) => lado === inicio[i])
  useEffect(() => {
    if (!inicial) return
    setUltimo([])
    setMarcados([])
  }, [inicial])

  /** Os morangos de um prato na ordem das casas: os que começaram ali, depois os que chegaram. */
  const doLado = (lado: 0 | 1) =>
    lados
      .flatMap((atual, id) => (atual === lado ? [id] : []))
      .sort((a, b) => Number(inicio[a] !== lado) - Number(inicio[b] !== lado) || a - b)
  const ordem = [doLado(0), doLado(1)] as const
  const posicao = (id: number) => {
    const lado = lados[id] ?? 0
    return slot(lado, ordem[lado].indexOf(id), ordem[lado].length)
  }

  function passa(ids: readonly number[], para: 0 | 1) {
    const next = lados.map((lado, id) => (ids.includes(id) ? para : lado))
    setMarcados([])
    setUltimo(ids)
    decide({ ...play, lados: next })
  }
  function tocar(id: number) {
    if (parado) return
    const lado = lados[id]
    const mesmos = marcados.filter((k) => lados[k] === lado)
    const next = mesmos.includes(id) ? mesmos.filter((k) => k !== id) : [...mesmos, id]
    setMarcados(next)
    onSay(next.length ? 'Agora toque no outro prato.' : 'Toque num morango.')
  }
  function tocarPrato(lado: 0 | 1) {
    if (parado) return
    if (!marcados.length) return onSay('Primeiro toque num morango.')
    if (lados[marcados[0] ?? 0] === lado)
      return onSay('Esse morango já está nesse prato. Toque no outro prato.')
    passa(marcados, lado)
  }
  const drag = useFaiscaDrag(
    (item, target) => {
      const id = Number(item.replace('morango-', ''))
      const para = target === 'prato-0' ? 0 : target === 'prato-1' ? 1 : null
      if (para === null || parado || lados[id] === para) return
      passa([id, ...marcados.filter((k) => k !== id && lados[k] === lados[id])], para)
    },
    { pode: (item, alvo) => alvo !== `prato-${lados[Number(item.replace('morango-', ''))]}` },
  )

  // Os pares, como no protótipo: cada morango da esquerda liga um da direita, em arcos.
  const pares = iguais
    ? ordem[0].flatMap((id, i) => {
        const n = ordem[0].length
        const l = Math.floor(i / 4)
        const c = i % 4
        const k = Math.min(4, n - l * 4)
        const outro = ordem[1][l * 4 + (k - 1 - c)]
        if (outro === undefined) return []
        const a = posicao(id)
        const b = posicao(outro)
        const cima = l !== 1
        const h = (50 + (k - 1 - c) * 34) * (cima ? -1 : 1)
        const y = a.y + (cima ? 8 : 74)
        const ax = a.x + 40
        const bx = b.x + 40
        return [`M${ax} ${y} C ${ax} ${y + h}, ${bx} ${y + h}, ${bx} ${y}`]
      })
    : []
  const alvo = marcados.length ? lados[marcados[0] ?? 0] : null

  return (
    <Quadro largura={A1_LARGURA} altura={H} fundo={A1_FUNDO}>
      {([0, 1] as const).map((lado) => {
        const n = lado === 0 ? esquerda : direita
        const errado = marks.has(`prato-${lado}`)
        return (
          <button
            key={lado}
            type="button"
            data-fg-drop={`prato-${lado}`}
            aria-label={`Prato ${lado === 0 ? 'da esquerda' : 'da direita'}, ${n} morangos`}
            disabled={parado}
            onClick={() => tocarPrato(lado)}
            className={cn('border-0 bg-transparent p-0', errado && 'fg-wrong')}
            style={{ ...em(PRATO_X[lado], PRATO_Y, 520, 384), cursor: 'pointer' }}
          >
            <svg width="520" height="384" viewBox="0 0 520 384" aria-hidden="true">
              <ellipse cx="260" cy="198" rx="254" ry="176" fill={A1_COR.clara} />
              <ellipse
                cx="260"
                cy="186"
                rx="254"
                ry="176"
                fill="#fff"
                stroke={
                  iguais
                    ? A1_COR.verde
                    : errado
                      ? A1_COR.vermelho
                      : alvo !== null && alvo !== lado
                        ? A1_COR.amarelo
                        : A1_COR.linha
                }
                strokeWidth="6"
              />
              <ellipse
                cx="260"
                cy="186"
                rx="200"
                ry="130"
                fill="none"
                stroke="#e3ecff"
                strokeWidth="5"
              />
            </svg>
          </button>
        )
      })}
      {pares.length ? (
        <svg
          width={A1_LARGURA}
          height={H}
          aria-hidden="true"
          className="pointer-events-none"
          style={{ ...em(0, 0), zIndex: 3 }}
        >
          {pares.map((d) => (
            <path
              key={d}
              d={d}
              className="fg-pop"
              stroke={A1_COR.amarelo}
              strokeWidth="7"
              strokeLinecap="round"
              fill="none"
            />
          ))}
        </svg>
      ) : null}
      {lados.map((lado, id) => {
        const pos = posicao(id)
        const marcado = marcados.includes(id)
        const treme = ultimo.includes(id) && marks.size > 0
        const bound = drag.bind(`morango-${id}`, parado)
        return (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: os morangos são fixos, pelo id
            key={id}
            data-fg-drop={`prato-${lado}`}
            className="pointer-events-none transition-[left,top] duration-300"
            style={{ ...em(pos.x, pos.y, MORANGO, MORANGO), zIndex: marcado ? 6 : 5 }}
          >
            <button
              type="button"
              aria-label={`Morango${marcado ? ' marcado' : ''}, no prato ${lado === 0 ? 'da esquerda' : 'da direita'}`}
              aria-pressed={marcado}
              disabled={parado}
              onPointerDown={bound.onPointerDown}
              onPointerMove={bound.onPointerMove}
              onPointerUp={bound.onPointerUp}
              onPointerCancel={bound.onPointerCancel}
              onClick={drag.tap(() => tocar(id))}
              className={cn(
                'pointer-events-auto relative block border-0 bg-transparent p-0',
                treme && 'fg-wrong',
              )}
              style={{
                width: MORANGO,
                height: MORANGO,
                touchAction: 'none',
                cursor: parado ? 'default' : 'grab',
                transform: marcado ? 'translateY(-10px) scale(1.08)' : undefined,
                ...bound.style,
              }}
            >
              <Morango borda={marcado ? A1_COR.tinta : iguais ? A1_COR.verdeEscuro : '#c22c3a'} />
            </button>
          </div>
        )
      })}
    </Quadro>
  )
}
