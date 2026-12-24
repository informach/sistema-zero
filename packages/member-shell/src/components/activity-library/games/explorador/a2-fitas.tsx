'use client'

import {
  AULA_FITAS_MESA,
  aulaFitasAlinhadas,
  aulaFitasMedidas,
} from '@sistemazero/core/activity-games/explorador/a2'
import { useEffect, useState } from 'react'
import { cn } from '../../../../lib/cn'
import {
  A2_COR,
  A2_PACE,
  A2Bolinhas,
  A2Cartas,
  A2Prancha,
  a2Maiuscula,
  a2Palavra,
  useA2Arrasto,
  useA2Depois,
} from './a2-comum'
import type { ExploradorGameProps } from './tipos'

/**
 * A08 · Comparar com o mesmo começo (protótipo `A08-Fitas`). A linha de partida (a parede com a
 * bandeirinha) e duas fitas de blocos.
 * - Momento 1: a fita curta começa bem à frente. Arrastar cada fita até a linha (perto dela,
 *   encosta) ou tocar nela; com as duas na linha o servidor abre o passo 2 (`etapa-2`, as fitas
 *   brilham): tocar na mais comprida. A curta mostra onde começava (o contorno vermelho, `fantasma`).
 * - Momento 2: as fitas já na linha e o montinho de blocos. Arrastar um bloco para debaixo de uma
 *   fita (ou tocar no montinho e na fita, ou só na fita); o bloco além da ponta volta. Medidas as
 *   duas, aparecem as contas em bolinhas e as cartas (`etapa-2`); errada, a linha vermelha mostra
 *   onde a primeira acaba e os blocos a mais brilham (`guia`).
 */

type Props = ExploradorGameProps<'aula_fitas'>
const U = 90
const L = 86
const COR = {
  verde: ['#7fd3a6', '#3fa874'],
  rosa: ['#f8b4cf', '#e07aa6'],
} as const
const BLOCO = {
  borderRadius: 12,
  background: A2_COR.ouro,
  boxShadow: 'inset 0 -7px 0 #b98100, inset 0 4px 0 rgba(255,255,255,.4)',
} as const
const NOME = ['Primeira fita', 'Segunda fita'] as const
/** O montinho de blocos (M2) e onde o bloco arrastado começa. */
const MONTE = { x: 856, y: 38 }
const SAI = { x: 942, y: 138 }

export function FitasJogo({ config, play, disabled, marks, onPlay, onDecide, onSay }: Props) {
  const m1 = config.momento === 1
  const altura = m1 ? 460 : 552
  const ys = m1 ? [128, 298] : [28, 188]
  const alto = m1 ? 80 : 64
  const { depois } = useA2Depois()
  const [sel, setSel] = useState<'monte' | null>(null)
  const [sobra, setSobra] = useState<number | null>(null)
  const alinhadas = aulaFitasAlinhadas(play)
  const medidas = aulaFitasMedidas(config, play)
  const fase = m1 ? (alinhadas ? 'escolher' : 'alinhar') : medidas ? 'pergunta' : 'medir'
  // O porquê fica na tela depois do erro (o contorno de onde começava; a linha vermelha).
  const marcouFantasma = marks.has('fantasma')
  const marcouGuia = marks.has('guia')
  const [fantasma, setFantasma] = useState<number | null>(null)
  const [guia, setGuia] = useState(false)
  useEffect(() => {
    if (marcouFantasma && play.escolha !== null) setFantasma(play.escolha)
  }, [marcouFantasma, play.escolha])
  useEffect(() => {
    if (marcouGuia) setGuia(true)
  }, [marcouGuia])
  useEffect(() => {
    if (fase === 'alinhar') setFantasma(null)
    if (fase === 'medir') setGuia(false)
  }, [fase])

  const x0 = (i: number) => L + ((play.onde[i] ?? 0) / 10) * U
  const curta = (config.fitas[0]?.tamanho ?? 0) <= (config.fitas[1]?.tamanho ?? 0) ? 0 : 1
  const longa = 1 - curta

  function encostar(i: number) {
    const onde = play.onde.map((valor, k) => (k === i ? 0 : valor))
    const proxima = { ...play, onde }
    if (onde.every((valor) => valor === 0)) {
      // As duas na linha: confere e o servidor abre o passo 2.
      onDecide?.(proxima)
      return
    }
    onPlay(proxima)
    onSay('Essa encostou. Agora a outra.')
  }
  function poeBloco(k: number) {
    if (disabled || fase !== 'medir') return
    const tamanho = config.fitas[k]?.tamanho ?? 0
    const n = play.blocos[k] ?? 0
    setSel(null)
    if (n >= tamanho) {
      setSobra(k)
      depois(() => setSobra(null), 1800)
      onSay('Passou da ponta da fita. Esse bloco volta.')
      return
    }
    const blocos = play.blocos.map((valor, j) => (j === k ? n + 1 : valor))
    const proxima = { ...play, blocos }
    onSay(`${a2Maiuscula(a2Palavra(n + 1))}.`)
    if (aulaFitasMedidas(config, proxima)) {
      onDecide?.(proxima)
      return
    }
    onPlay(proxima)
    if (n + 1 === tamanho)
      depois(
        () => onSay(`A fita está medida: ${a2Palavra(tamanho)} blocos. Agora meça a outra.`),
        A2_PACE.aviso,
      )
  }
  function tocarFita(i: number) {
    if (disabled) return
    if (!m1) {
      poeBloco(i)
      return
    }
    if (fase === 'alinhar') {
      if ((play.onde[i] ?? 0) === 0) onSay('Essa já está na linha. Encoste a outra.')
      else encostar(i)
      return
    }
    onDecide?.({ ...play, escolha: i })
  }
  function tocarMonte() {
    if (disabled || fase !== 'medir') return
    setSel('monte')
    onSay('Agora toque na fita que vai ganhar o bloco.')
  }
  /** Debaixo de que fita o bloco do monte cai. */
  function alvoDe(item: string, dx: number, dy: number): number | null {
    if (item !== 'monte') return null
    const cx = SAI.x + dx + 43
    const cy = SAI.y + dy + 28
    const k = cx > 36 && cx < 836 ? ys.findIndex((y) => Math.abs(cy - (y + 96)) < 75) : -1
    return k < 0 ? null : k
  }
  const drag = useA2Arrasto((item, dx, dy) => {
    if (item === 'monte') {
      const k = alvoDe(item, dx, dy)
      if (k === null) {
        onSay('Solte o bloco debaixo de uma fita.')
        return
      }
      poeBloco(k)
      return true
    }
    const i = Number(item.slice('fita-'.length))
    const tamanho = config.fitas[i]?.tamanho ?? 0
    const x = Math.max(L, x0(i) + dx)
    if (x - L < 80) {
      encostar(i)
      return
    }
    const onde = Math.min((AULA_FITAS_MESA - tamanho) * 10, Math.round(((x - L) / U) * 10))
    onPlay({ ...play, onde: play.onde.map((valor, k) => (k === i ? onde : valor)) })
  })
  const aceso = drag.previa(alvoDe)

  const passou = disabled && !marks.size
  const contas = fase === 'pergunta'
  return (
    <A2Prancha
      altura={altura}
      label={m1 ? 'As fitas e a linha de partida' : 'Medir as fitas com blocos'}
    >
      <div
        aria-hidden="true"
        className="absolute rounded-[8px]"
        style={{
          left: 60,
          top: m1 ? 84 : 14,
          width: 26,
          height: m1 ? 330 : 320,
          background: '#a8743f',
          boxShadow: 'inset -5px 0 0 #8a5a2b',
          zIndex: 3,
        }}
      />
      <span
        aria-hidden="true"
        className="absolute grid place-items-center rounded-[10px]"
        style={{
          left: 46,
          top: m1 ? 420 : 340,
          width: 54,
          height: 28,
          background: A2_COR.degrau,
          zIndex: 3,
        }}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M5 21V4M5 4h12l-3 4 3 4H5"
            stroke="#fff"
            strokeWidth="2.4"
            fill="none"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </svg>
      </span>

      {m1 && fantasma !== null ? (
        <>
          <span
            aria-hidden="true"
            className="absolute"
            style={{
              left: L + (config.fitas[fantasma]?.inicio ?? 0) * U,
              top: ys[fantasma],
              width: (config.fitas[fantasma]?.tamanho ?? 0) * U,
              height: alto,
              boxSizing: 'border-box',
              border: `4px dashed ${A2_COR.vermelho}`,
              borderRadius: '10px 22px 22px 10px',
              zIndex: 2,
            }}
          />
          <svg
            aria-hidden="true"
            width="120"
            height="40"
            viewBox="0 0 120 40"
            className="absolute"
            style={{
              left: L + (config.fitas[fantasma]?.tamanho ?? 0) * U + 20,
              top: (ys[fantasma] ?? 0) + 20,
              zIndex: 2,
            }}
          >
            <path
              d="M114 20 H10 M24 8 L10 20 L24 32"
              stroke={A2_COR.vermelho}
              strokeWidth="5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </>
      ) : null}

      {config.fitas.map((fita, i) => {
        const [cor, degrau] = COR[fita.cor]
        const arrastando = drag.arrasto?.item === `fita-${i}`
        const x = arrastando ? Math.max(L, x0(i) + (drag.arrasto?.dx ?? 0)) : x0(i)
        const certa = passou && m1 && play.escolha === i
        const errada = marks.has(`fita-${i}`)
        const convida = m1 && fase === 'escolher' && !disabled && !errada
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: as duas fitas são fixas, na ordem da config
            key={i}
            type="button"
            aria-label={`${NOME[i] ?? 'Fita'}${
              !m1
                ? '. Toque para pôr um bloco.'
                : fase === 'alinhar'
                  ? '. Arraste até a linha, ou toque.'
                  : '. Toque se for a mais comprida.'
            }`}
            disabled={disabled}
            {...drag.bind(`fita-${i}`, disabled || fase !== 'alinhar')}
            onClick={drag.toque(() => tocarFita(i))}
            className={cn(
              'absolute touch-none border-0 p-0',
              errada && 'fg-wrong',
              convida && 'fg-a2-brilha',
            )}
            style={{
              left: x,
              top: ys[i],
              width: fita.tamanho * U,
              height: alto,
              borderRadius: '10px 24px 24px 10px',
              background: cor,
              boxShadow: `inset 0 -8px 0 ${degrau}, ${certa ? `0 0 0 5px ${A2_COR.ouro}` : arrastando ? '0 10px 20px rgba(15,26,51,.25)' : '0 4px 0 rgba(15,26,51,.12)'}`,
              cursor: fase === 'alinhar' ? 'grab' : 'pointer',
              zIndex: arrastando ? 50 : 10,
              transition: arrastando ? 'none' : 'left .3s ease',
            }}
          >
            {Array.from({ length: fita.tamanho - 1 }, (_, k) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: as divisões da fita são fixas
                key={k}
                aria-hidden="true"
                className="absolute rounded-[2px]"
                style={{
                  left: (k + 1) * U - 1,
                  top: 10,
                  width: 3,
                  height: alto - 26,
                  background: 'rgba(15,26,51,.22)',
                }}
              />
            ))}
          </button>
        )
      })}

      {!m1 && fase === 'medir'
        ? config.fitas.map((fita, k) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: as duas fitas são fixas
              key={`trilho-${k}`}
              data-fg-alvo={aceso === k ? '' : undefined}
              aria-hidden="true"
              className="absolute rounded-[12px]"
              style={{
                left: L,
                top: (ys[k] ?? 0) + 68,
                width: fita.tamanho * U,
                height: 56,
                boxSizing: 'border-box',
                border: `3px dashed ${A2_COR.borda}`,
                zIndex: 4,
              }}
            />
          ))
        : null}
      {!m1
        ? config.fitas.flatMap((_fita, k) =>
            Array.from({ length: play.blocos[k] ?? 0 }, (_, i) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: blocos iguais, em fila
                key={`bloco-${k}-${i}`}
                aria-hidden="true"
                className={cn(
                  'absolute',
                  contas && guia && k === longa && i >= (config.fitas[curta]?.tamanho ?? 0)
                    ? 'fg-a2-brilha'
                    : 'fg-a2-aparece',
                )}
                style={{
                  ...BLOCO,
                  left: L + i * U + 2,
                  top: (ys[k] ?? 0) + 68,
                  width: 86,
                  height: 56,
                  zIndex: 6,
                }}
              />
            )),
          )
        : null}

      {(m1 ? fantasma !== null : contas && guia) ? (
        <span
          aria-hidden="true"
          className="absolute"
          style={{
            left: L + (config.fitas[m1 ? (fantasma ?? curta) : curta]?.tamanho ?? 0) * U - 2,
            top: m1 ? 108 : 18,
            height: m1 ? 290 : 316,
            width: 0,
            borderLeft: `5px dashed ${A2_COR.vermelho}`,
            zIndex: 7,
          }}
        />
      ) : null}

      {contas
        ? config.fitas.map((fita, k) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: as duas fitas são fixas
              key={`conta-${k}`}
              role="img"
              aria-label={`${fita.tamanho} blocos`}
              className="fg-a2-aparece absolute rounded-[18px] bg-white"
              style={{
                left: L + fita.tamanho * U + 14,
                top: (ys[k] ?? 0) + 30,
                width: 66,
                height: 66,
                boxShadow: `0 0 0 3px ${A2_COR.main}`,
                zIndex: 6,
              }}
            >
              <A2Bolinhas n={fita.tamanho} tamanho={66} />
            </span>
          ))
        : null}

      {!m1 && fase === 'medir' ? (
        <button
          type="button"
          aria-label="Montinho de blocos iguais. Arraste um bloco para debaixo de uma fita."
          aria-pressed={sel === 'monte'}
          disabled={disabled}
          {...drag.bind('monte', disabled)}
          onClick={drag.toque(tocarMonte)}
          className="absolute touch-none rounded-[30px] border-0 bg-white p-0"
          style={{
            left: MONTE.x,
            top: MONTE.y,
            width: 260,
            height: 260,
            cursor: 'grab',
            zIndex: 5,
            boxShadow:
              sel === 'monte' || drag.arrasto?.item === 'monte'
                ? `0 0 0 5px ${A2_COR.tinta}`
                : `0 0 0 3px ${A2_COR.borda}, 0 8px 0 3px ${A2_COR.borda}`,
          }}
        >
          {[
            [36, 160],
            [136, 160],
            [86, 100],
            [36, 40],
            [136, 40],
          ].map(([x, y]) => (
            <span
              key={`${x}-${y}`}
              aria-hidden="true"
              className="absolute"
              style={{ ...BLOCO, left: x, top: y, width: 86, height: 56 }}
            />
          ))}
        </button>
      ) : null}
      {drag.arrasto?.item === 'monte' ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute"
          style={{
            ...BLOCO,
            left: SAI.x + drag.arrasto.dx,
            top: SAI.y + drag.arrasto.dy,
            width: 86,
            height: 56,
            opacity: 0.9,
            zIndex: 55,
          }}
        />
      ) : null}
      {sobra !== null ? (
        <span
          aria-hidden="true"
          data-a2-sobra=""
          className="fg-a2-volta absolute rounded-[12px]"
          style={{
            left: L + (config.fitas[sobra]?.tamanho ?? 0) * U + 6,
            top: (ys[sobra] ?? 0) + 68,
            width: 86,
            height: 56,
            background: '#f4b4ad',
            boxShadow: `inset 0 -7px 0 ${A2_COR.vermelho}`,
            zIndex: 6,
          }}
        />
      ) : null}

      {contas ? (
        <>
          <div
            aria-hidden="true"
            className="absolute rounded-[30px]"
            style={{
              left: 432,
              top: 346,
              width: 702,
              height: 196,
              background: 'rgba(255,255,255,.85)',
              zIndex: 25,
            }}
          />
          <A2Cartas
            options={config.cartas ?? []}
            value={play.resposta}
            passou={passou}
            marks={marks}
            disabled={disabled}
            onPick={(n) => onDecide?.({ ...play, resposta: n })}
            style={{ left: 456, top: 366, zIndex: 30 }}
          />
        </>
      ) : null}
    </A2Prancha>
  )
}
