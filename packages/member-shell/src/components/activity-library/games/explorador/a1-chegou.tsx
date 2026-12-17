'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import { A1_COR, A1_LARGURA, CartasAula, useTemporizadores } from './a1-pecas'
import { BALOO, em, Quadro } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * Aula 2 · O que chegou e o que saiu (protótipo `A02-Chegou`). O lago com as pedras e o carrinho
 * que traz as novas (laranja). Levar as que chegaram para o lago (arrastar ou tocar: um só
 * destino, um toque basta); depois as cartas da pergunta. No momento 1, o acerto abre o segundo
 * passo (marca `etapa-2`): as pedras do lago são contadas e duas voltam ao carrinho.
 */

const H = 552
const PEDRA = 88
const CINZA = ['#a9b4c8', '#6b7891'] as const
const LARANJA = ['#ff8a3d', '#c95f17'] as const
const slotLago = (i: number) => ({ x: 136 + (i % 4) * 120, y: 150 + Math.floor(i / 4) * 124 })
const slotCarro = (i: number) => ({ x: 822 + i * 108, y: 100 })

function Pedra({ cor, borda }: Readonly<{ cor: string; borda: string }>) {
  return (
    <svg width={PEDRA} height={PEDRA} viewBox="0 0 88 88" aria-hidden="true">
      <ellipse cx="44" cy="80" rx="32" ry="6" fill="rgba(15,26,51,.18)" />
      <path
        d="M12 52 C 8 30, 26 12, 46 13 C 68 14, 82 30, 78 52 C 75 70, 58 77, 42 76 C 24 75, 14 67, 12 52 Z"
        fill={cor}
        stroke={borda}
        strokeWidth="6"
      />
      <path
        d="M28 30 C 34 23, 44 21, 52 23"
        stroke="#fff"
        strokeWidth="5"
        opacity=".45"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  )
}

/** O cenário: grama, o lago, o carrinho e a seta tracejada do que se move agora. */
function Cenario({ seta }: Readonly<{ seta: 'chegar' | 'sair' | null }>) {
  return (
    <svg width={A1_LARGURA} height={H} aria-hidden="true" style={em(0, 0)}>
      <rect x="0" y="0" width={A1_LARGURA} height={H} fill="#e6f4dc" />
      <path
        d="M0 60 q 40 -18 80 0 M980 520 q 40 -18 80 0 M680 40 q 30 -14 60 0"
        stroke="#c6e3b2"
        strokeWidth="6"
        fill="none"
        strokeLinecap="round"
      />
      <ellipse
        cx="360"
        cy="252"
        rx="318"
        ry="182"
        fill="#8fd3f4"
        stroke="#5bb8e6"
        strokeWidth="8"
      />
      <path
        d="M120 170 q 26 -10 52 0 M520 380 q 26 -10 52 0 M560 140 q 26 -10 52 0"
        stroke="#c4ecfb"
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M776 186 H 1070 L 1044 262 H 802 Z"
        fill="#c98a4b"
        stroke="#8f5626"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <path d="M786 200 H 1060" stroke="#e0a96f" strokeWidth="6" />
      <path d="M1066 196 L 1124 160" stroke="#8f5626" strokeWidth="10" strokeLinecap="round" />
      <circle cx="922" cy="286" r="30" fill="#4a5672" stroke="#2b3550" strokeWidth="6" />
      <circle cx="922" cy="286" r="8" fill="#c9d3e3" />
      {seta ? (
        <path
          d={
            seta === 'chegar'
              ? 'M850 160 C 760 90, 640 110, 600 180'
              : 'M600 180 C 660 100, 780 90, 850 150'
          }
          stroke={A1_COR.amarelo}
          strokeWidth="7"
          strokeDasharray="4 14"
          strokeLinecap="round"
          fill="none"
        />
      ) : null}
    </svg>
  )
}

export function ChegouGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_chegou'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const { velhas, novas } = config
  const total = velhas + novas
  const saem = config.saem ?? 0
  const chegou = play.chegaram.length >= novas
  // O segundo passo abre com a marca `etapa-2`; depois, a jogada o mantém aberto (a carta certa é
  // o total de pedras, público).
  const etapa2 =
    saem > 0 && (marks.has('etapa-2') || play.sairam.length > 0 || play.resposta === total)
  const fase: 'chegar' | 'pergunta' | 'sair' = !chegou ? 'chegar' : etapa2 ? 'sair' : 'pergunta'
  const passou = disabled && play.sairam.length >= saem && play.resposta === total
  /** As que acabaram de chegar ficam laranja por um instante. */
  const [recentes, setRecentes] = useState<readonly number[]>([])
  /** A contagem que numera as pedras do lago (a criança vê o total antes de duas saírem). */
  const [numerar, setNumerar] = useState(0)
  const timers = useTemporizadores()
  const contou = useRef(false)

  useEffect(() => {
    if (fase !== 'sair' || play.sairam.length || contou.current) return
    contou.current = true
    for (let k = 1; k <= total; k++) timers.depois(() => setNumerar(k), k * 550)
    timers.depois(() => setNumerar(0), total * 550 + 900)
  }, [fase, play.sairam.length, total, timers])
  useEffect(() => {
    if (fase === 'chegar') contou.current = false
  }, [fase])

  const noLago = (pedra: number) =>
    (pedra < velhas || play.chegaram.includes(pedra)) && !play.sairam.includes(pedra)
  const posicao = (pedra: number) => {
    const saiu = play.sairam.indexOf(pedra)
    if (saiu >= 0) return slotCarro(saiu)
    if (pedra < velhas) return slotLago(pedra)
    const k = play.chegaram.indexOf(pedra)
    return k >= 0 ? slotLago(velhas + k) : slotCarro(pedra - velhas)
  }
  /** A ordem das pedras do lago, para numerar 1, 2, 3… */
  const ordemLago = Array.from({ length: total }, (_, pedra) => pedra)
    .filter(noLago)
    .sort((a, b) => {
      const slot = (p: number) => (p < velhas ? p : velhas + play.chegaram.indexOf(p))
      return slot(a) - slot(b)
    })

  function vaiLago(pedra: number) {
    if (parado || fase !== 'chegar' || pedra < velhas || play.chegaram.includes(pedra)) return
    const chegaram = [...play.chegaram, pedra]
    onPlay({ ...play, chegaram })
    setRecentes((antes) => [...antes, pedra])
    timers.depois(() => setRecentes((antes) => antes.filter((p) => p !== pedra)), 1500)
    const faltam = novas - chegaram.length
    onSay(
      faltam === 0
        ? config.pergunta
        : faltam === 1
          ? 'Chegou uma. Falta a outra.'
          : 'Chegou uma. Leve mais uma.',
    )
  }
  function vaiCarro(pedra: number) {
    if (parado || fase !== 'sair' || !noLago(pedra) || play.sairam.length >= saem) return
    const sairam = [...play.sairam, pedra]
    if (sairam.length < saem) {
      onPlay({ ...play, sairam })
      onSay('Saiu uma. Leve mais uma.')
      return
    }
    decide({ ...play, sairam })
  }
  function tocar(pedra: number) {
    if (parado) return
    if (fase === 'chegar') {
      if (noLago(pedra)) return onSay('Essa já estava no lago. Leve as do carrinho.')
      return vaiLago(pedra)
    }
    if (fase === 'sair') {
      if (!noLago(pedra)) return onSay('Essa já saiu. Leve outra para o carrinho.')
      return vaiCarro(pedra)
    }
    onSay(config.pergunta)
  }
  const drag = useFaiscaDrag((item, target) => {
    const pedra = Number(item.replace('pedra-', ''))
    if (target === 'lago') vaiLago(pedra)
    if (target === 'carrinho') vaiCarro(pedra)
  })
  const podeMover = (pedra: number) =>
    (fase === 'chegar' && !noLago(pedra)) || (fase === 'sair' && noLago(pedra))

  return (
    <Quadro largura={A1_LARGURA} altura={H} fundo="#e6f4dc">
      <Cenario
        seta={parado ? null : fase === 'chegar' ? 'chegar' : fase === 'sair' ? 'sair' : null}
      />
      <div
        data-fg-drop="lago"
        aria-hidden="true"
        className="rounded-[50%]"
        style={em(42, 70, 636, 364)}
      />
      <div
        data-fg-drop="carrinho"
        aria-hidden="true"
        className={cn('rounded-[28px]', marks.has('carrinho') && 'fg-wrong')}
        style={em(776, 60, 360, 270)}
      />
      {Array.from({ length: total }, (_, pedra) => {
        const nova = pedra >= velhas
        const lago = noLago(pedra)
        const laranja =
          (nova && !lago && !play.sairam.includes(pedra)) ||
          recentes.includes(pedra) ||
          (marks.has('novas') && nova)
        const destaque = (marks.has('todas') && lago) || (marks.has('novas') && nova)
        const [cor, borda] = laranja ? LARANJA : CINZA
        const pos = posicao(pedra)
        const k = ordemLago.indexOf(pedra) + 1
        const numero = lago && ((numerar > 0 && k <= numerar) || passou) ? k : 0
        const mexe = podeMover(pedra) && !parado
        const bound = drag.bind(`pedra-${pedra}`, !mexe)
        return (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: as pedras são fixas, pelo id
            key={pedra}
            data-fg-drop={lago ? 'lago' : 'carrinho'}
            className="pointer-events-none transition-[left,top] duration-300"
            style={{ ...em(pos.x, pos.y, PEDRA, PEDRA), zIndex: 6 }}
          >
            <button
              type="button"
              aria-label={`Pedra ${lago ? 'no lago' : 'no carrinho'}`}
              disabled={parado}
              onPointerDown={bound.onPointerDown}
              onPointerMove={bound.onPointerMove}
              onPointerUp={bound.onPointerUp}
              onPointerCancel={bound.onPointerCancel}
              onClick={drag.tap(() => tocar(pedra))}
              className={cn(
                'pointer-events-auto relative block border-0 bg-transparent p-0',
                destaque && 'fg-wrong',
              )}
              style={{
                width: PEDRA,
                height: PEDRA,
                touchAction: 'none',
                cursor: mexe ? 'grab' : 'pointer',
                transform: mexe && fase === 'chegar' ? 'scale(1.04)' : undefined,
                ...bound.style,
              }}
            >
              <Pedra cor={cor} borda={destaque ? A1_COR.amarelo : borda} />
              {numero ? (
                <span
                  aria-hidden="true"
                  className="fg-pop absolute grid place-items-center rounded-full"
                  style={{
                    ...BALOO,
                    left: 23,
                    top: 24,
                    width: 42,
                    height: 42,
                    background: A1_COR.tinta,
                    color: '#fff',
                    fontSize: 26,
                  }}
                >
                  {numero}
                </span>
              ) : null}
            </button>
          </div>
        )
      })}
      {fase === 'pergunta' ? (
        <div
          className="fg-pop rounded-[30px]"
          style={{ ...em(616, 340, 520, 200), background: 'rgba(255,255,255,.85)', zIndex: 10 }}
        >
          <CartasAula
            opcoes={config.cartas}
            escolha={play.resposta}
            marks={marks}
            certa={disabled && play.resposta === total}
            disabled={parado}
            onPick={(resposta) => decide({ ...play, resposta })}
            style={{ position: 'absolute', left: 28, top: 24 }}
          />
        </div>
      ) : null}
    </Quadro>
  )
}
