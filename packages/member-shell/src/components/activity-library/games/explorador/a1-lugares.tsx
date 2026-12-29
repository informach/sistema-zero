'use client'

import { aulaPalavra } from '@sistemazero/core/activity-games/explorador/a1'
import { useEffect, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import { A1_COR, A1_FUNDO, A1_LARGURA, CartasAula, useTemporizadores } from './a1-pecas'
import { BALOO, em, Quadro } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * Aula 1 · Um lugar para cada peça (protótipo `A01-UmLugar`). Momento 1: as casas tracejadas em
 * cima e as peças embaixo; levar uma peça para cada lugar (arrastar, ou tocar na peça e depois no
 * lugar) e tocar no lugar que ficou vazio. Momento 2: as peças em fila; contar tocando uma vez
 * cada (contar de novo é recusado), elas se espalham e vem “quantas agora?”.
 */

const H = 552
const CORES = [
  ['#ff8a3d', '#c95f17'],
  ['#1b5cf3', '#1343b8'],
  ['#f368a6', '#c8246f'],
  ['#0f9a55', '#0a6e3c'],
  ['#e8a317', '#a86f00'],
] as const
/** Onde as peças contadas vão parar quando se espalham (as do protótipo, no quadro). */
const ESPALHA = [
  [66, 138],
  [306, 28],
  [496, 188],
  [736, 38],
  [936, 158],
] as const
const PECA = 110
const LUGAR = 140

/** A peça: um bloco colorido com brilho (e o número da contagem, quando há). */
function Peca({
  indice,
  anel,
  numero,
}: Readonly<{ indice: number; anel?: string; numero?: number }>) {
  const [cor, borda] = CORES[indice % CORES.length] ?? CORES[0]
  return (
    <>
      <svg width={PECA} height={PECA} viewBox="0 0 110 110" aria-hidden="true">
        <ellipse cx="55" cy="104" rx="38" ry="5" fill="rgba(15,26,51,.15)" />
        <rect
          x="8"
          y="8"
          width="94"
          height="90"
          rx="20"
          fill={cor}
          stroke={anel ?? borda}
          strokeWidth="6"
        />
        <rect x="20" y="18" width="70" height="20" rx="10" fill="#fff" opacity=".35" />
      </svg>
      {numero ? (
        <span
          aria-hidden="true"
          className="absolute grid place-items-center rounded-full"
          style={{
            ...BALOO,
            left: 33,
            top: 31,
            width: 44,
            height: 44,
            background: A1_COR.tinta,
            color: '#fff',
            fontSize: 28,
          }}
        >
          {numero}
        </span>
      ) : null}
    </>
  )
}

export function LugaresGame(props: ExploradorGameProps<'aula_lugares'>) {
  return props.config.momento === 1 ? <Lugares {...props} /> : <Contar {...props} />
}

// ── Momento 1: um lugar para cada peça ──

function Lugares({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_lugares'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const n = config.lugares ?? config.pecas + 1
  const [sel, setSel] = useState<number | null>(null)
  const [treme, setTreme] = useState<number | null>(null)
  const timers = useTemporizadores()
  const todas = play.onde.every((lugar) => lugar !== null)
  const lx = (i: number) => A1_LARGURA / 2 - (n * 180) / 2 + i * 180 + 20
  const casa = (k: number) => ({
    x: A1_LARGURA / 2 - (config.pecas * 150) / 2 + k * 150 + 20,
    y: 408,
  })
  const drag = useFaiscaDrag((item, target) => {
    const peca = Number(item.replace('peca-', ''))
    if (target === 'chao') return mudar(peca, null)
    if (target.startsWith('lugar-')) colocar(peca, Number(target.replace('lugar-', '')))
  })

  function mudar(peca: number, lugar: number | null) {
    const onde = play.onde.map((atual, i) => (i === peca ? lugar : atual))
    onPlay({ ...play, onde })
    setSel(null)
    return onde
  }
  function colocar(peca: number, lugar: number) {
    if (parado || todas) return
    const dono = play.onde.findIndex((atual, i) => atual === lugar && i !== peca)
    if (dono >= 0) {
      setTreme(lugar)
      timers.depois(() => setTreme(null), 500)
      setSel(null)
      onSay('Esse lugar já tem peça. Cada lugar recebe uma.')
      return
    }
    const onde = mudar(peca, lugar)
    if (onde.every((atual) => atual !== null)) onSay('Toque no lugar que ficou sem peça.')
  }
  function tocarPeca(peca: number) {
    if (parado || todas) return
    setSel(sel === peca ? null : peca)
    if (sel !== peca) onSay('Agora toque num lugar.')
  }
  function tocarLugar(lugar: number) {
    if (parado) return
    if (todas) return decide({ ...play, vazio: lugar })
    if (sel === null) return onSay('Primeiro escolha uma peça.')
    colocar(sel, lugar)
  }

  let solta = 0
  return (
    <Quadro largura={A1_LARGURA} altura={H} fundo={A1_FUNDO}>
      <svg width={A1_LARGURA} height={H} aria-hidden="true" style={em(0, 0)}>
        <rect x="0" y="400" width={A1_LARGURA} height="152" fill={A1_COR.chao} />
        <path d={`M0 400 H${A1_LARGURA}`} stroke={A1_COR.clara} strokeWidth="4" />
      </svg>
      <div data-fg-drop="chao" style={em(0, 390, A1_LARGURA, H - 390)} />
      {Array.from({ length: n }, (_, i) => {
        const cheio = play.onde.includes(i)
        const brilha = todas && !cheio
        const achou = brilha && play.vazio === i && disabled
        const errado = treme === i || (play.vazio === i && marks.has(`lugar-${i}`))
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: os lugares são fixos, na ordem
            key={i}
            type="button"
            data-fg-drop={`lugar-${i}`}
            aria-label={`Lugar ${i + 1}${cheio ? ', com peça' : ', vazio'}`}
            disabled={parado}
            onClick={() => tocarLugar(i)}
            className={cn(
              'rounded-[30px] border-0 p-0',
              errado ? 'fg-wrong' : brilha && !disabled && 'fg-agora',
            )}
            style={{
              ...em(lx(i), 38, LUGAR, LUGAR),
              background: achou
                ? A1_COR.verdeClaro
                : brilha
                  ? A1_COR.amareloClaro
                  : sel !== null && !cheio
                    ? '#eef4ff'
                    : '#fff',
              boxShadow: achou
                ? A1_COR.anelCerto
                : errado
                  ? A1_COR.anelErrado
                  : brilha
                    ? `0 0 0 4px ${A1_COR.amarelo}`
                    : `0 0 0 3px ${A1_COR.clara}`,
              cursor: parado ? 'default' : 'pointer',
            }}
          >
            <svg width={LUGAR} height={LUGAR} viewBox="0 0 140 140" aria-hidden="true">
              <rect
                x="10"
                y="10"
                width="120"
                height="120"
                rx="24"
                fill="none"
                stroke={brilha ? '#e8a317' : A1_COR.linha}
                strokeWidth="5"
                strokeDasharray="12 9"
              />
            </svg>
          </button>
        )
      })}
      {play.onde.map((lugar, peca) => {
        const pos = lugar === null ? casa(solta++) : { x: lx(lugar) + 15, y: 53 }
        const bound = drag.bind(`peca-${peca}`, parado || todas)
        const marcada = sel === peca
        return (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: a peça é a posição na jogada
            key={peca}
            data-fg-drop={lugar === null ? 'chao' : `lugar-${lugar}`}
            className="pointer-events-none transition-[left,top] duration-200"
            style={{ ...em(pos.x, pos.y, PECA, PECA), zIndex: marcada ? 8 : 6 }}
          >
            <button
              type="button"
              aria-label={`Peça ${peca + 1}${lugar === null ? '' : `, no lugar ${lugar + 1}`}`}
              aria-pressed={marcada}
              disabled={parado}
              onPointerDown={bound.onPointerDown}
              onPointerMove={bound.onPointerMove}
              onPointerUp={bound.onPointerUp}
              onPointerCancel={bound.onPointerCancel}
              onClick={drag.tap(() => tocarPeca(peca))}
              className={cn(
                'pointer-events-auto relative block border-0 bg-transparent p-0',
                marks.has(`peca-${peca}`) && 'fg-wrong',
              )}
              style={{
                width: PECA,
                height: PECA,
                touchAction: 'none',
                cursor: parado || todas ? 'default' : 'grab',
                transform: marcada ? 'translateY(-10px) scale(1.06)' : undefined,
                ...bound.style,
              }}
            >
              <Peca indice={peca} anel={marcada ? A1_COR.tinta : undefined} />
            </button>
          </div>
        )
      })}
    </Quadro>
  )
}

// ── Momento 2: contar uma vez cada, espalhar e perguntar ──

function Contar({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_lugares'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const total = config.pecas
  const contou = play.contadas.length >= total
  const [fase, setFase] = useState<'contar' | 'espalhando' | 'espalhado' | 'pergunta'>(
    contou ? 'pergunta' : 'contar',
  )
  const [treme, setTreme] = useState<number | null>(null)
  const timers = useTemporizadores()

  // Recomeçar: a jogada volta ao começo e a fila também.
  useEffect(() => {
    if (play.contadas.length) return
    timers.limpar()
    setFase('contar')
  }, [play.contadas.length, timers])

  function tocar(peca: number) {
    if (parado || fase !== 'contar') return
    if (play.contadas.includes(peca)) {
      setTreme(peca)
      timers.depois(() => setTreme(null), 500)
      onSay('Essa já foi contada! Eu separo o que já contei para não contar de novo.')
      return
    }
    const contadas = [...play.contadas, peca]
    onPlay({ ...play, contadas })
    const k = contadas.length
    if (k < total) return onSay(String(k))
    const nome = aulaPalavra(k)
    onSay(
      `${nome.charAt(0).toUpperCase()}${nome.slice(1)}! O último número diz quantas peças há. Olhe: vou espalhar.`,
    )
    setFase('espalhando')
    timers.depois(() => setFase('espalhado'), 1900)
    timers.depois(() => {
      setFase('pergunta')
      onSay('E agora, quantas peças há?')
    }, 3000)
  }

  const espalhou = fase !== 'contar' && fase !== 'espalhando'
  const fila = (i: number) => ({ x: A1_LARGURA / 2 - (total * 150) / 2 + i * 150 + 20, y: 188 })
  return (
    <Quadro largura={A1_LARGURA} altura={H} fundo={A1_FUNDO}>
      <svg width={A1_LARGURA} height={H} aria-hidden="true" style={em(0, 0)}>
        <rect x="0" y="400" width={A1_LARGURA} height="152" fill={A1_COR.chao} />
        <path d={`M0 400 H${A1_LARGURA}`} stroke={A1_COR.clara} strokeWidth="4" />
      </svg>
      {Array.from({ length: total }, (_, peca) => {
        const ordem = play.contadas.indexOf(peca) + 1
        const lugar = ESPALHA[peca]
        const pos = espalhou && lugar ? { x: lugar[0], y: lugar[1] } : fila(peca)
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: as peças são fixas, na ordem
            key={peca}
            type="button"
            aria-label={`Peça${ordem ? ` contada: ${ordem}` : ''}`}
            disabled={parado}
            onClick={() => tocar(peca)}
            className={cn(
              'border-0 bg-transparent p-0 transition-[left,top] duration-700 ease-out',
              treme === peca && 'fg-wrong',
            )}
            style={{
              ...em(pos.x, pos.y, PECA, PECA),
              cursor: fase === 'contar' && !parado ? 'pointer' : 'default',
            }}
          >
            <Peca
              indice={peca}
              anel={ordem ? A1_COR.amarelo : undefined}
              numero={fase === 'contar' && ordem ? ordem : undefined}
            />
          </button>
        )
      })}
      {fase === 'pergunta' ? (
        <div
          className="fg-pop rounded-[30px]"
          style={{ ...em(616, 340, 520, 200), background: 'rgba(255,255,255,.85)' }}
        >
          <CartasAula
            opcoes={config.cartas ?? []}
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
