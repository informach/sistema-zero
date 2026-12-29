'use client'

import {
  type FaiscaGamePlayOf,
  faiscaCantoMaisPerto,
  faiscaCantoPelaCasa,
  faiscaCasasDoRetangulo,
} from '@sistemazero/core/activity-games'
import {
  type AULA_MONTAR_CORES,
  aulaMontarCasas,
  aulaMontarEstado,
  aulaMontarTamanho,
} from '@sistemazero/core/activity-games/explorador/a2'
import { type ReactNode, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { A2_COR, A2IconeGirar, A2Prancha, useA2Arrasto } from './a2-comum'
import type { ExploradorGameProps } from './tipos'

/**
 * A07 · Peças que formam outra figura (protótipo `A07-Montar`). A malha com o lugar tracejado e a
 * bandeja à direita com as peças. Arrastar encaixa a peça na malha (ou devolve, se soltar na
 * bandeja); tocar escolhe a peça, tocar de novo gira, tocar numa casa leva a escolhida (e tocar na
 * bandeja a devolve). A tela pinta na hora as casas com duas peças (vermelho) e as fora do lugar
 * (laranja); o servidor confere e o Zappy dá o nome do erro. Cobriu tudo: a moldura dourada.
 */

type Props = ExploradorGameProps<'aula_montar'>
type Play = FaiscaGamePlayOf<'aula_montar'>
type Peca = Play['pecas'][number]

const COR: Record<(typeof AULA_MONTAR_CORES)[number], readonly [string, string]> = {
  laranja: ['#ff8a3d', '#c95f17'],
  azul: ['#1b5cf3', '#1343b8'],
  rosa: ['#f368a6', '#c8246f'],
  verde: ['#0f9a55', '#0a6e3c'],
}
const OX = 56
const OY = 38
/** Onde começa a bandeja (soltar a peça daqui para a direita a devolve). */
const CORTE = 640
const ALTURA = 520

export function MontarJogo({ config, play, disabled, marks, onPlay, onSay }: Props) {
  const [cols, rows] = config.grade
  const C = Math.min(110, Math.floor(560 / cols), Math.floor(440 / rows))
  const [sel, setSel] = useState<number | null>(null)
  const estado = aulaMontarEstado(config, play)
  const cheio = estado.situacao === 'cheio'
  const total = config.pecas.length
  // O erro que o servidor marcou: as peças das casas marcadas tremem.
  const marcadas = new Set(
    [...marks].filter((m) => m.startsWith('casa-')).map((m) => m.slice(5).replace('-', ',')),
  )
  const treme = (i: number) =>
    (marks.has('dupla') || marks.has('fora')) &&
    aulaMontarCasas(config, play, i).some((casa) => marcadas.has(casa))

  /** O lugar da peça `i` na bandeja (duas por linha; a última sozinha fica no meio). */
  const naBandeja = (i: number) => {
    const linha = Math.floor(i / 2)
    const sozinha = i === total - 1 && total % 2 === 1
    const sx = sozinha ? 804 : i % 2 === 0 ? 688 : 920
    const sy = (total <= 2 ? 56 : 38) + linha * 238
    const { w, h } = aulaMontarTamanho(config, play, i)
    return { x: sx + (220 - w * C) / 2, y: sy + (220 - h * C) / 2 }
  }
  const posicao = (i: number) => {
    const casa = play.pecas[i]?.casa
    return casa ? { x: OX + casa[0] * C, y: OY + casa[1] * C } : naBandeja(i)
  }
  /** Leva a peça para a casa (gx, gy), sem sair da malha. */
  const naMalha = (i: number, girada: boolean, gx: number, gy: number): Peca => {
    const peca = config.pecas[i]
    const w = (girada ? peca?.h : peca?.w) ?? 1
    const h = (girada ? peca?.w : peca?.h) ?? 1
    return {
      casa: [Math.min(Math.max(gx, 0), cols - w), Math.min(Math.max(gy, 0), rows - h)],
      girada,
    }
  }
  const alvo = config.alvo
  /** A peça cabe ali: toda no lugar tracejado, sem ficar em cima de outra. */
  const cabeEm = (i: number) => {
    const { w, h } = aulaMontarTamanho(config, play, i)
    const outras = new Set(
      config.pecas.flatMap((_, k) => (k === i ? [] : aulaMontarCasas(config, play, k))),
    )
    return (gx: number, gy: number) =>
      faiscaCasasDoRetangulo(gx, gy, w, h).every(
        ([x, y]) =>
          x >= alvo.x &&
          x < alvo.x + alvo.w &&
          y >= alvo.y &&
          y < alvo.y + alvo.h &&
          !outras.has(`${x},${y}`),
      )
  }
  function mudar(i: number, peca: Peca) {
    onPlay({ ...play, pecas: play.pecas.map((atual, k) => (k === i ? peca : atual)) })
  }
  function girar(i: number) {
    const atual = play.pecas[i]
    if (!atual) return
    const girada = !atual.girada
    mudar(i, atual.casa ? naMalha(i, girada, atual.casa[0], atual.casa[1]) : { casa: null, girada })
  }
  function tocarPeca(i: number) {
    if (disabled) return
    if (sel === i) {
      girar(i)
      return
    }
    setSel(i)
    onSay('Toque de novo para girar. Ou toque no lugar onde ela vai.')
  }
  function tocarCasa(x: number, y: number) {
    if (disabled) return
    if (sel === null) {
      onSay('Primeiro toque numa peça.')
      return
    }
    const { w, h } = aulaMontarTamanho(config, play, sel)
    const [gx, gy] = faiscaCantoPelaCasa(faiscaCasasDoRetangulo(0, 0, w, h), [x, y], cabeEm(sel))
    mudar(sel, naMalha(sel, play.pecas[sel]?.girada ?? false, gx, gy))
  }
  function tocarBandeja() {
    if (disabled) return
    const atual = sel === null ? null : play.pecas[sel]
    if (sel === null || !atual?.casa) {
      onSay('Toque numa peça, depois no lugar onde ela vai.')
      return
    }
    mudar(sel, { casa: null, girada: atual.girada })
  }
  /** Onde a peça cai se for solta agora: na malha, ou de volta na bandeja. */
  function queda(item: string, dx: number, dy: number): { i: number; peca: Peca } | null {
    const i = Number(item.slice('peca-'.length))
    const atual = play.pecas[i]
    if (!atual) return null
    const { w } = aulaMontarTamanho(config, play, i)
    const p = posicao(i)
    const x = p.x + dx
    const y = p.y + dy
    if (x + (w * C) / 2 > CORTE) return { i, peca: { casa: null, girada: atual.girada } }
    const [gx, gy] = faiscaCantoMaisPerto((x - OX) / C, (y - OY) / C, cabeEm(i))
    return { i, peca: naMalha(i, atual.girada, gx, gy) }
  }
  const drag = useA2Arrasto((item, dx, dy) => {
    const onde = queda(item, dx, dy)
    if (!onde) return
    setSel(onde.i)
    mudar(onde.i, onde.peca)
  })
  const previa = drag.arrasto && queda(drag.arrasto.item, drag.arrasto.dx, drag.arrasto.dy)
  const acesas = new Set<string>()
  if (previa?.peca.casa) {
    const { w, h } = aulaMontarTamanho(config, play, previa.i)
    for (const [x, y] of faiscaCasasDoRetangulo(previa.peca.casa[0], previa.peca.casa[1], w, h))
      acesas.add(`${x},${y}`)
  }

  const casas: ReactNode[] = []
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const dentro = x >= alvo.x && x < alvo.x + alvo.w && y >= alvo.y && y < alvo.y + alvo.h
      casas.push(
        <button
          key={`${x}-${y}`}
          type="button"
          aria-label={`Casa coluna ${x + 1}, linha ${y + 1}, ${dentro ? 'do lugar tracejado' : 'fora do lugar'}`}
          disabled={disabled}
          onClick={() => tocarCasa(x, y)}
          data-fg-alvo={acesas.has(`${x},${y}`) ? '' : undefined}
          className="absolute rounded-[10px] p-0"
          style={{
            left: OX + x * C,
            top: OY + y * C,
            width: C,
            height: C,
            boxSizing: 'border-box',
            border: dentro ? `4px dashed ${A2_COR.main}` : `2px dotted ${A2_COR.clara}`,
            background: dentro ? A2_COR.fundo : 'transparent',
            zIndex: 2,
          }}
        />,
      )
    }
  const marcas = [
    ...estado.dupla.map((casa) => ({ casa, cor: A2_COR.vermelho, tinta: 'rgba(207,63,54,.55)' })),
    ...estado.fora.map((casa) => ({ casa, cor: '#e07a00', tinta: 'rgba(255,160,40,.4)' })),
  ]

  return (
    <A2Prancha altura={ALTURA} label="O lugar tracejado e as peças">
      <button
        type="button"
        aria-label="Bandeja das peças"
        disabled={disabled}
        onClick={tocarBandeja}
        className="absolute border-0 p-0"
        style={{
          left: CORTE + 12,
          top: 0,
          width: 1152 - CORTE - 12,
          height: ALTURA,
          background: '#e2f5ea',
          boxShadow: `inset 3px 0 0 ${A2_COR.clara}`,
          zIndex: 1,
        }}
      />
      {casas}
      {cheio ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute rounded-[14px]"
          style={{
            left: OX + alvo.x * C - 6,
            top: OY + alvo.y * C - 6,
            width: alvo.w * C + 12,
            height: alvo.h * C + 12,
            boxSizing: 'border-box',
            border: `6px solid ${A2_COR.ouro}`,
            zIndex: 30,
          }}
        />
      ) : null}
      {config.pecas.map((peca, i) => {
        const [cor, degrau] = COR[peca.cor]
        const { w, h } = aulaMontarTamanho(config, play, i)
        const p = posicao(i)
        const arrastando = drag.arrasto?.item === `peca-${i}`
        const escolhida = sel === i
        const jeito = w === h ? '' : h > w ? ', em pé' : ', deitada'
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: as peças da bandeja são fixas
            key={i}
            type="button"
            aria-label={`Peça ${peca.cor}${jeito}${escolhida ? ', escolhida' : ''}. Arraste para o lugar. Toque duas vezes para girar.`}
            aria-pressed={escolhida}
            disabled={disabled}
            {...drag.bind(`peca-${i}`, disabled)}
            onClick={drag.toque(() => tocarPeca(i))}
            className={cn(
              'absolute touch-none border-0 bg-transparent p-0',
              treme(i) && 'fg-wrong',
            )}
            style={{
              left: p.x,
              top: p.y,
              width: w * C,
              height: h * C,
              zIndex: arrastando ? 50 : escolhida ? 25 : 20,
              cursor: 'grab',
              transform: arrastando
                ? `translate(${drag.arrasto?.dx ?? 0}px, ${drag.arrasto?.dy ?? 0}px) scale(1.05)`
                : undefined,
              transition: arrastando
                ? 'none'
                : 'left .16s ease, top .16s ease, width .16s ease, height .16s ease',
            }}
          >
            <span
              aria-hidden="true"
              className="absolute rounded-[16px]"
              style={{
                inset: 4,
                background: cor,
                opacity: 0.94,
                boxShadow: `inset 0 -9px 0 ${degrau}, inset 0 5px 0 rgba(255,255,255,.3), ${escolhida ? `0 0 0 5px ${A2_COR.tinta}` : '0 5px 0 rgba(15,26,51,.18)'}`,
              }}
            />
            <span
              aria-hidden="true"
              className="absolute top-1/2 left-1/2 -mt-6 -ml-6 grid size-12 place-items-center rounded-full"
              style={{ background: 'rgba(15,26,51,.28)', opacity: escolhida ? 1 : 0.5 }}
            >
              <A2IconeGirar size={30} cor="#fff" />
            </span>
          </button>
        )
      })}
      {marcas.map(({ casa, cor, tinta }) => {
        const [x = 0, y = 0] = casa.split(',').map(Number)
        return (
          <span
            key={`m-${casa}`}
            aria-hidden="true"
            className="fg-a2-acende pointer-events-none absolute rounded-[12px]"
            style={{
              left: OX + x * C,
              top: OY + y * C,
              width: C,
              height: C,
              boxSizing: 'border-box',
              border: `7px solid ${cor}`,
              background: tinta,
              zIndex: 40,
            }}
          />
        )
      })}
    </A2Prancha>
  )
}
