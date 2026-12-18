'use client'

import type { FaiscaGamePlayOf } from '@sistemazero/core/activity-games'
import {
  AULA_CON_MEDIANA_ALGARISMOS,
  aulaConMedianaConfereCada,
  aulaConMedianaEmOrdem,
  aulaConMedianaPassos,
  aulaConMedianaRank,
  aulaConMedianaValores,
  k3PassoAtual,
} from '@sistemazero/core/activity-games/explorador/k3'
import { Fragment, useState } from 'react'
import { cn } from '../../../../lib/cn'
import {
  K3_COR,
  K3Estilos,
  K3Lacuna,
  K3Linha,
  K3Rotulo,
  K3Texto,
  k3Limpo,
  useK3Teclado,
} from './k3-comum'
import { QuadroAula, registroCom, TecladoAula, temaAula } from './kit-aulas'
import { BALOO, em } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'
import { useX3Arrasto } from './x3-comum'

/**
 * Aula 11 · A medida do meio (protótipo `C11-Mediana`, desenho do E08). Três barras com as
 * medidas, embaralhadas, sobre três lugares “menor · meio · maior”. Arrastar a barra até um lugar
 * (ou tocar na barra e no lugar, ou em outra barra) troca as duas de lugar. Momento 1: a barra que
 * vai para um lugar errado não sai do seu (a jogada leva `recusada`; o servidor diz o porquê e a
 * barra treme); em ordem, as barras param e o teclado abre o registro “em ordem: 2, ☐, 9” e
 * depois “a do meio: ☐”. Momento 2: troca livre e o teclado já aberto em “a mediana: ☐”.
 */

type Props = ExploradorGameProps<'aula_con_mediana'>
type Play = FaiscaGamePlayOf<'aula_con_mediana'>

/** O canto esquerdo de cada lugar, a largura da barra, a linha de base e 1 unidade (px). */
const SX = [134, 294, 454] as const
const BW = 104
const BASE = 484
const U = 30
const CORES = ['#ff8a3d', '#1b5cf3', '#0f9a55'] as const
const LUGAR = ['menor', 'meio', 'maior'] as const
const REG_X = 600

export function MedianaGame({
  config,
  play,
  disabled,
  marks,
  mode,
  onPlay,
  onDecide,
  onSay,
}: Props) {
  const tema = temaAula(config.tema)
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const confere = aulaConMedianaConfereCada(config)
  const valores = aulaConMedianaValores(config)
  /** A jogada sem o que o servidor recusou (o próximo toque parte daqui). */
  const base: Play = { ...play, recusada: null, registro: k3Limpo(play.registro, marks) }
  const emOrdem = aulaConMedianaEmOrdem(config, play.lugar)
  const atual = k3PassoAtual(aulaConMedianaPassos(config, base), base.registro)
  const parada = confere && emOrdem
  /** A lacuna aberta: no momento 1, a do passo atual; no 2, a primeira vazia (desde o começo). */
  const vazia = base.registro.indexOf(null)
  const aberta = parado
    ? null
    : confere
      ? atual >= 1 && atual <= config.lacunas.length
        ? atual - 1
        : null
      : vazia < 0
        ? null
        : vazia
  const [sel, setSel] = useState<number | null>(null)
  const teclado = useK3Teclado({
    aberta,
    max: AULA_CON_MEDIANA_ALGARISMOS,
    onSay,
    onPronto: (indice, valor) =>
      decide({ ...base, registro: registroCom(base.registro, indice, valor) }),
  })

  const lugarDe = (barra: number) => play.lugar.indexOf(barra)
  function poe(barra: number, k: number) {
    if (parado) return
    setSel(null)
    if (parada) {
      onSay('Já está em ordem. Agora complete o registro.')
      return
    }
    const de = lugarDe(barra)
    if (de === k || de < 0) return
    if (confere && aulaConMedianaRank(config, barra) !== k) {
      decide({ ...base, recusada: { barra, lugar: k } })
      return
    }
    const lugar = [...play.lugar]
    lugar[de] = lugar[k] ?? barra
    lugar[k] = barra
    const next: Play = { ...base, lugar }
    if (aulaConMedianaEmOrdem(config, lugar)) {
      decide(next)
      return
    }
    onPlay(next)
    onSay(confere ? 'Isso. E as outras?' : 'Trocou. Está em ordem?')
  }
  function tocarBarra(barra: number) {
    if (parado) return
    if (parada) {
      onSay('Já está em ordem. Agora complete o registro.')
      return
    }
    if (sel === null || sel === barra) {
      setSel(sel === barra ? null : barra)
      if (sel !== barra) onSay(`Barra ${valores[barra]}. Agora toque no lugar dela.`)
      return
    }
    poe(sel, lugarDe(barra))
  }
  function tocarLugar(k: number) {
    if (parado) return
    if (parada) {
      onSay('Já está em ordem. Agora complete o registro.')
      return
    }
    if (sel === null) {
      onSay('Toque numa barra primeiro. Depois toque no lugar.')
      return
    }
    poe(sel, k)
  }
  const drag = useX3Arrasto((item, dx) => {
    const barra = Number(item.slice('barra-'.length))
    const x = (SX[lugarDe(barra)] ?? 0) + dx + BW / 2
    let k = -1
    let melhor = Number.POSITIVE_INFINITY
    SX.forEach((sx, i) => {
      const d = Math.abs(x - (sx + BW / 2))
      if (d < melhor) {
        melhor = d
        k = i
      }
    })
    if (melhor <= 110) poe(barra, k)
  })

  const ordem = [...valores].sort((a, b) => a - b)
  const comOrdem = config.lacunas.includes('ordem')
  const passo = emOrdem ? 1 : 0
  const regCor = (feito: boolean) => (feito ? K3_COR.tinta : K3_COR.apagado)

  return (
    <QuadroAula
      config={config}
      play={play}
      marks={marks}
      disabled={disabled}
      passo={passo}
      onPlay={onPlay}
      onDecide={onDecide}
    >
      <K3Estilos />
      <svg
        aria-hidden="true"
        width={1152}
        height={552}
        viewBox="0 0 1152 552"
        className="pointer-events-none absolute inset-0"
      >
        <path
          d={`M${SX[0] - 40} ${BASE} H${SX[2] + BW + 40}`}
          stroke={tema.deep}
          strokeWidth="4"
          strokeLinecap="round"
        />
      </svg>
      <span
        aria-hidden="true"
        style={{
          ...em(136, 84, 420),
          ...BALOO,
          textAlign: 'center',
          fontSize: 24,
          color: tema.deep,
          zIndex: 6,
        }}
      >
        as medidas: {valores.slice(0, -1).join(', ')} e {valores.at(-1)}
      </span>
      {LUGAR.map((nome, k) => {
        const quer = sel !== null
        return (
          <button
            key={nome}
            type="button"
            aria-label={`Lugar: ${nome}`}
            disabled={parado}
            onClick={() => tocarLugar(k)}
            className="border-0 p-0"
            style={{
              ...em((SX[k] ?? 0) - 14, 136, BW + 28, BASE - 136 + 50),
              borderRadius: 22,
              background: quer ? K3_COR.creme : 'rgba(255,255,255,.6)',
              boxShadow: quer
                ? `inset 0 0 0 3px ${K3_COR.amareloForte}`
                : `inset 0 0 0 3px ${tema.light}`,
              cursor: parado ? 'default' : 'pointer',
              zIndex: 3,
            }}
          >
            <span
              style={{
                ...em(0, BASE - 136 + 50 - 36, BW + 28),
                fontFamily: 'var(--font-nunito, Nunito), var(--font-sans, sans-serif)',
                fontWeight: 900,
                fontSize: 22,
                textAlign: 'center',
                color: tema.deep,
              }}
            >
              {nome}
            </span>
          </button>
        )
      })}
      {valores.map((valor, barra) => {
        const k = lugarDe(barra)
        const h = valor * U
        const arrastando = drag.arrasto?.item === `barra-${barra}`
        const certa = emOrdem || (confere && aulaConMedianaRank(config, barra) === k)
        const recusada = play.recusada?.barra === barra && marks.has(`barra-${barra}`)
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: as barras são fixas
            key={barra}
            type="button"
            aria-label={`Barra ${valor}, no lugar ${LUGAR[k]}`}
            aria-pressed={sel === barra}
            disabled={parado}
            {...drag.bind(`barra-${barra}`, parado || parada)}
            onClick={drag.toque(() => tocarBarra(barra))}
            className={cn('border-0 p-0', recusada && 'fg-wrong')}
            style={{
              ...em(SX[k] ?? 0, BASE - h, BW, h),
              borderRadius: '16px 16px 4px 4px',
              background: CORES[barra % 3],
              boxShadow:
                sel === barra
                  ? `0 0 0 5px ${K3_COR.tinta}`
                  : recusada
                    ? `0 0 0 5px ${K3_COR.vermelho}`
                    : certa && confere
                      ? `0 0 0 4px ${K3_COR.verde}`
                      : 'none',
              cursor: parado || parada ? 'default' : 'grab',
              touchAction: 'none',
              zIndex: arrastando ? 50 : 20,
              transform: arrastando
                ? `translate(${drag.arrasto?.dx ?? 0}px, ${drag.arrasto?.dy ?? 0}px) scale(1.05)`
                : undefined,
              transition: arrastando ? 'none' : 'left .2s ease',
            }}
          >
            <span
              style={{
                ...em(0, 4, BW),
                ...BALOO,
                textAlign: 'center',
                fontSize: 44,
                lineHeight: '52px',
                color: '#ffffff',
              }}
            >
              {valor}
            </span>
          </button>
        )
      })}

      {comOrdem ? (
        <>
          <K3Rotulo left={REG_X} top={84} cor={tema.deep}>
            Registro
          </K3Rotulo>
          <K3Rotulo
            left={REG_X}
            top={120}
            tamanho={22}
            cor={regCor(emOrdem || base.registro[0] != null)}
          >
            em ordem:
          </K3Rotulo>
          <K3Linha left={REG_X} top={160} gap={6}>
            <K3Texto tamanho={42} cor={regCor(emOrdem)}>
              {ordem[0]},
            </K3Texto>
            <K3Lacuna
              teclado={teclado}
              indice={0}
              max={AULA_CON_MEDIANA_ALGARISMOS}
              valor={play.registro[0]}
              marks={marks}
              aberta={aberta === 0}
              tema={tema}
            />
            <K3Texto tamanho={42} cor={regCor(emOrdem)}>
              , {ordem[2]}
            </K3Texto>
          </K3Linha>
        </>
      ) : null}
      {config.lacunas.map((tipo, indice) =>
        tipo === 'mediana' ? (
          <Fragment key={tipo}>
            <K3Rotulo
              left={REG_X}
              top={comOrdem ? 264 : 120}
              tamanho={22}
              cor={comOrdem ? regCor(base.registro[0] != null) : tema.deep}
            >
              {comOrdem ? 'a do meio:' : 'a mediana:'}
            </K3Rotulo>
            <K3Linha left={REG_X} top={comOrdem ? 300 : 160}>
              <K3Lacuna
                teclado={teclado}
                indice={indice}
                max={AULA_CON_MEDIANA_ALGARISMOS}
                valor={play.registro[indice]}
                marks={marks}
                aberta={aberta === indice}
                tema={tema}
              />
            </K3Linha>
          </Fragment>
        ) : null,
      )}
      <TecladoAula teclado={teclado} tema={tema} disabled={parado} />
    </QuadroAula>
  )
}
