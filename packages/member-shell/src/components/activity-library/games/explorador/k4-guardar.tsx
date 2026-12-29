'use client'

import { k4CaixasCheias } from '@sistemazero/core/activity-games/explorador/k4'
import { useState } from 'react'
import { useFaiscaDrag } from '../faisca-game-kit'
import { useTemporizadores } from './a1-pecas'
import { arrastavel } from './a3-comum'
import {
  ANEL_K4,
  CORES,
  LacunaK4,
  LinhaK4,
  lacunaDesejada,
  pos,
  semErradas,
  TINTA,
  TREME_K4,
  useRegistroK4,
} from './k4-comum'
import { QuadroAula, TecladoAula, temaAula } from './kit-aulas'
import { BALOO, NUNITO } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * Aula 18 · Guardar em caixas (protótipo `C18-Guardar`, o jogo do E15 com o registro). O montinho
 * de peças à esquerda e as caixas vazias. Tocar numa caixa a enche; arrastar uma peça (ou tocar
 * nela) leva uma para a caixa começada; uma caixa de cada vez. No momento 1, quando não cabe outra
 * caixa cheia, “sobra ☐”; a sobra vai para uma caixa; “caixas: ☐”. No momento 2, “caixas: ☐” assim
 * que não cabe outra caixa cheia.
 */

const MADEIRA = '#f3d6a4'
const BORDA = '#b07a3a'

function Peca() {
  return (
    <svg
      width="46"
      height="46"
      viewBox="0 0 46 46"
      aria-hidden="true"
      style={{ position: 'absolute', left: 5, top: 5 }}
    >
      <rect
        x="3"
        y="3"
        width="40"
        height="40"
        rx="9"
        fill="#ffc02e"
        stroke={TINTA}
        strokeWidth="3"
      />
      <path d="M10 12 H 26" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".6" />
    </svg>
  )
}

const caixaPos = (k: number) => ({ x: 448 + (k % 3) * 138, y: 196 + Math.floor(k / 3) * 140 })
const pecaPos = (i: number) => ({ x: 40 + (i % 7) * 56, y: 228 + Math.floor(i / 7) * 56 })
const lugarPos = (cabe: number, j: number) =>
  cabe === 5
    ? j < 3
      ? { x: 8 + j * 38, y: 8 }
      : { x: 27 + (j - 3) * 38, y: 46 }
    : { x: 8 + (j % 3) * 38 + (cabe < 3 ? 19 : 0), y: 8 + Math.floor(j / 3) * 38 }

export function GuardarConGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_con_guardar'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const { cabe, pecas, lacunas } = config
  const comSobra = lacunas.length === 2
  const q = k4CaixasCheias(pecas, cabe)
  const caixas = play.caixas
  const pilha = pecas - caixas.reduce((a, b) => a + b, 0)
  const cheias = caixas.filter((n) => n === cabe).length
  const aberta = caixas.findIndex((n) => n > 0 && n < cabe)
  const atual = aberta >= 0 ? aberta : caixas.indexOf(0)
  const [treme, setTreme] = useState<number | null>(null)
  const timers = useTemporizadores()

  const desejada = lacunaDesejada(lacunas, play.registro, marks, (i) =>
    comSobra && i === 0 ? cheias >= q : comSobra ? pilha === 0 : cheias >= q,
  )
  const registro = useRegistroK4({
    lacunas,
    play,
    marks,
    disabled: parado,
    desejada,
    decide,
    onSay,
  })
  const ultima = lacunas.length - 1
  const passo = cheias < q ? 0 : pilha > 0 ? 1 : 2
  // Só se guarda enquanto há peça fora; no momento 1, a sobra vai para a caixa depois do registro.
  const pode = pilha > 0 && (cheias < q || !comSobra || registro.feita(0))

  function tremer(k: number) {
    setTreme(k)
    timers.depois(() => setTreme(null), 900)
  }
  function guardar(k: number, quantas: 'uma' | 'encher') {
    if (parado) return
    if (pilha > 0 && !pode) return onSay('Primeiro escreva a sobra no registro.')
    if (!pode) return onSay('Todas as peças já estão guardadas. Quantas caixas?')
    const n = caixas[k] ?? 0
    if (n >= cabe) {
      tremer(k)
      return onSay(`Essa caixa já está cheia: cabem só ${cabe}.`)
    }
    if (aberta >= 0 && aberta !== k) {
      tremer(aberta)
      return onSay('Termine de encher a caixa que você começou.')
    }
    const vao = Math.min(quantas === 'uma' ? 1 : cabe - n, pilha)
    const novas = caixas.map((x, i) => (i === k ? x + vao : x))
    const next = { ...play, caixas: novas, registro: semErradas(play.registro, marks) }
    const resta = pilha - vao
    const agora = novas.filter((x) => x === cabe).length
    // A caixa cheia que deixa só a sobra e a última peça guardada vão para a conferência.
    if (resta === 0 || (agora === q && cheias < q)) return decide(next)
    onPlay(next)
    if ((novas[k] ?? 0) < cabe) return onSay('Essa caixa ainda tem lugar.')
    onSay(
      `${agora} ${agora === 1 ? 'caixa cheia' : 'caixas cheias'}. ${resta === 1 ? 'Sobra 1 peça' : `Sobram ${resta} peças`}.`,
    )
  }
  const drag = useFaiscaDrag((_item, alvo) => {
    if (alvo.startsWith('caixa-')) guardar(Number(alvo.slice(6)), 'uma')
  })

  // Com a festa, a sobra que ficou fora aparece guardada (como no protótipo).
  const vistas =
    disabled && pilha > 0 && atual >= 0
      ? caixas.map((n, k) => (k === atual ? n + pilha : n))
      : caixas
  const fora = vistas === caixas ? pilha : 0
  const brilha = marks.has('pilha')
  const linhaCaixas = (y: number) => (
    <LinhaK4 x={880} y={y} style={{ height: 56 }}>
      <span style={{ fontSize: 36, marginRight: 4 }}>caixas:</span>
      <LacunaK4
        registro={registro}
        i={ultima}
        digitos={lacunas[ultima] ?? 1}
        tema={tema}
        inline
        largura={48}
        altura={56}
        tamanho={36}
        rotulo="Caixas"
      />
    </LinhaK4>
  )

  return (
    <QuadroAula
      config={config}
      play={play}
      marks={marks}
      disabled={parado}
      passo={passo}
      onPlay={onPlay}
      onDecide={decide}
    >
      <div
        aria-hidden="true"
        style={{
          ...pos(36, 184, 400, 444),
          borderRadius: 26,
          background: MADEIRA,
          boxShadow: 'inset 0 0 0 4px #c9a978',
        }}
      />
      <span
        role="status"
        aria-label={`${fora} peças no montinho`}
        style={{ ...pos(56, 190), ...NUNITO, fontSize: 22, color: tema.deep }}
      >
        peças: <b style={{ ...BALOO, fontSize: 30 }}>{fora}</b>
      </span>
      {Array.from({ length: fora }, (_, i) => {
        const p = pecaPos(i)
        const props = arrastavel(drag.bind(`peca-${i}`, parado || !pode), {
          ...pos(p.x, p.y, 56, 56),
          border: 0,
          padding: 0,
          background: 'transparent',
          borderRadius: 12,
          cursor: 'grab',
          zIndex: 20,
          animation: brilha ? 'fg-pulso 1s ease 2' : undefined,
        })
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: as peças do montinho são iguais
            key={i}
            type="button"
            aria-label="Peça solta"
            disabled={parado}
            onClick={drag.tap(() => {
              if (parado) return
              if (pilha > 0 && !pode) return onSay('Primeiro escreva a sobra no registro.')
              if (atual >= 0) guardar(atual, 'uma')
            })}
            onPointerDown={props.onPointerDown}
            onPointerMove={props.onPointerMove}
            onPointerUp={props.onPointerUp}
            onPointerCancel={props.onPointerCancel}
            style={props.style}
          >
            <Peca />
          </button>
        )
      })}
      {vistas.map((n, k) => {
        const b = caixaPos(k)
        const cheia = n === cabe
        const marcada = treme === k || marks.has(`caixa-${k}`)
        const quer = !parado && pode && k === atual
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: as caixas são fixas, pela posição
          <div key={k}>
            <button
              type="button"
              data-fg-drop={`caixa-${k}`}
              aria-label={`Caixa ${k + 1}, ${cheia ? 'cheia' : n ? `com ${n}` : 'vazia'}`}
              disabled={parado}
              onClick={() => guardar(k, 'encher')}
              style={{
                ...pos(b.x, b.y, 126, 88),
                border: 0,
                padding: 0,
                borderRadius: 18,
                cursor: 'pointer',
                background: n ? MADEIRA : '#fbeedd',
                boxShadow: marcada
                  ? ANEL_K4.errado
                  : quer
                    ? ANEL_K4.alvo
                    : cheia
                      ? ANEL_K4.certo
                      : `0 0 0 4px ${BORDA}, 0 6px 0 4px #8a5a2b`,
                animation: marcada ? TREME_K4 : undefined,
              }}
            >
              {Array.from({ length: cabe }, (_, j) => {
                const l = lugarPos(cabe, j)
                return (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: os lugares da caixa são fixos
                    key={j}
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      left: l.x,
                      top: l.y,
                      width: 34,
                      height: 34,
                      boxSizing: 'border-box',
                      borderRadius: 9,
                      border: j < n ? `3px solid ${TINTA}` : `3px dashed ${BORDA}`,
                      background: j < n ? CORES.amarelo : 'rgba(255,255,255,.75)',
                    }}
                  />
                )
              })}
            </button>
            <span
              aria-hidden="true"
              style={{
                ...pos(b.x, b.y + 98, 126),
                ...NUNITO,
                textAlign: 'center',
                fontSize: 17,
                color: cheia ? CORES.verdeEscuro : tema.deep,
              }}
            >
              {cheia ? 'cheia' : n ? `${n} de ${cabe}` : 'vazia'}
            </span>
          </div>
        )
      })}
      {comSobra ? (
        <>
          <span
            aria-hidden="true"
            style={{ ...pos(880, 186), ...NUNITO, fontSize: 17, color: tema.deep }}
          >
            Registro
          </span>
          <span
            aria-hidden="true"
            style={{ ...pos(880, 206), ...BALOO, fontSize: 36, lineHeight: 1, color: TINTA }}
          >
            {/* As caixas cheias só aparecem depois de enchidas: antes, a conta dava a sobra. */}
            {cheias >= q ? `${q} × ${cabe} = ${q * cabe}` : `__ × ${cabe} = __`}
          </span>
          <LinhaK4 x={880} y={246} style={{ height: 56 }}>
            <span style={{ fontSize: 36, marginRight: 4 }}>sobra</span>
            <LacunaK4
              registro={registro}
              i={0}
              digitos={lacunas[0] ?? 1}
              tema={tema}
              inline
              largura={48}
              altura={56}
              tamanho={36}
              rotulo="Sobra"
            />
          </LinhaK4>
          {linhaCaixas(306)}
        </>
      ) : (
        <>
          <span
            aria-hidden="true"
            style={{
              ...pos(880, 196, 280),
              ...BALOO,
              fontSize: 30,
              lineHeight: 1.05,
              color: tema.deep,
            }}
          >
            quantas caixas para guardar todas?
          </span>
          {linhaCaixas(300)}
        </>
      )}
      <TecladoAula teclado={registro.teclado} tema={tema} disabled={parado} left={844} top={250} />
    </QuadroAula>
  )
}
