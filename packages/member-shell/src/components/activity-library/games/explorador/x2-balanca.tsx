'use client'

import {
  aulaExpBalanca,
  aulaExpBalancaLado,
  aulaExpBalancaPecas,
  aulaExpBalancaPergunta,
  aulaExpBalancaRecusa,
  aulaExpBalancaValor,
} from '@sistemazero/core/activity-games/explorador/x2'
import { BALOO, COR, em, useRetrato } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'
import {
  useX2Arrasto,
  useX2Treme,
  X2_APARECE,
  X2_COR,
  X2_NUNITO,
  X2_ROXO,
  X2_TREME,
  X2Area,
  X2Cartas,
} from './x2-comum'

/**
 * Aula 9 · A balança (protótipo `E09-Balanca`, tema roxo). A balança de pratos começa
 * equilibrada; o braço inclina quando os lados ficam diferentes. Tirar peças: arrastar para fora
 * do prato ou tocar nelas. O componente recusa tirar do lado que já subiu (“tire do outro lado”) e
 * tirar a caixa (“queremos saber quanto ela vale”). Quando fica igual de novo com um grande só
 * (M1) ou só as caixas (M2), vêm as cartas: quanto vale a peça. Ao acertar no M2, as pequenas da
 * direita se repartem em montes, um embaixo de cada caixa.
 */

const T = X2_ROXO
const CENTRO = 576
const QUEDA = 262
const BRACO_COR = '#8b6cc4'

function Cubo() {
  return (
    <svg width="100%" height="100%" viewBox="0 0 56 56" aria-hidden="true" style={em(0, 0)}>
      <rect
        x="3"
        y="3"
        width="50"
        height="50"
        rx="9"
        fill="#ffc02e"
        stroke={COR.tinta}
        strokeWidth="3"
      />
      <path d="M10 14 H 34" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".7" />
    </svg>
  )
}
function Grande() {
  return (
    <svg width="100%" height="100%" viewBox="0 0 100 100" aria-hidden="true" style={em(0, 0)}>
      <rect
        x="4"
        y="4"
        width="92"
        height="92"
        rx="16"
        fill="#6d3bf5"
        stroke={COR.tinta}
        strokeWidth="3.5"
      />
      <path d="M16 20 H 60" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".45" />
    </svg>
  )
}
function Caixa() {
  return (
    <svg width="100%" height="100%" viewBox="0 0 90 90" aria-hidden="true" style={em(0, 0)}>
      <rect
        x="4"
        y="18"
        width="82"
        height="68"
        rx="8"
        fill="#d9a066"
        stroke="#7a4f22"
        strokeWidth="3.5"
      />
      <path d="M4 30 H 86" stroke="#7a4f22" strokeWidth="3.5" />
      <path d="M30 18 V 30 M60 18 V 30" stroke="#7a4f22" strokeWidth="3" />
    </svg>
  )
}

type Peca = Readonly<{
  id: number
  x: number
  y: number
  s: number
  tipo: 'cubo' | 'grande' | 'caixa'
  lado: 'esquerda' | 'direita'
}>

export function BalancaGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_exp_balanca'>) {
  const [ref, retrato] = useRetrato()
  const largura = retrato ? 704 : CENTRO * 2
  const piv = { x: largura / 2, y: retrato ? 102 : 84 }
  const braco = retrato ? 174 : 300
  const yFora = retrato ? 468 : 436
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const valor = aulaExpBalancaValor(config)
  const agora = aulaExpBalanca(config, play.fora)
  const passou = disabled && play.resposta === valor
  const montes = passou && config.incognita === 'caixa'
  const [treme, tremer] = useX2Treme()
  const pergunta = aulaExpBalancaPergunta(config)

  // O braço e os pratos (o lado mais pesado desce).
  const d = agora.esquerda - agora.direita
  const ang = d === 0 ? 0 : -Math.sign(d) * Math.min(9, 4 + Math.abs(d) * 1.2) * (retrato ? 1.6 : 1)
  const dy = braco * Math.sin((ang * Math.PI) / 180)
  const prato = { esquerda: piv.y - dy + QUEDA, direita: piv.y + dy + QUEDA }
  const cx = { esquerda: piv.x - braco, direita: piv.x + braco }

  // Onde fica cada peça que ainda está na balança.
  const pecas: Peca[] = []
  const ficam = (de: number, ate: number) =>
    Array.from({ length: ate - de }, (_, k) => de + k).filter((id) => !play.fora.includes(id))
  const iguais = ficam(0, config.quantas)
  const soltas = ficam(config.quantas, config.quantas + config.soltas)
  const direita = ficam(config.quantas + config.soltas, aulaExpBalancaPecas(config))
  if (config.incognita === 'grande')
    iguais.forEach((id, k) => {
      pecas.push({
        id,
        x: cx.esquerda - (iguais.length * 112 - 12) / 2 + k * 112,
        y: prato.esquerda - 100,
        s: 100,
        tipo: 'grande',
        lado: 'esquerda',
      })
    })
  else
    iguais.forEach((id, k) => {
      pecas.push({
        id,
        x: cx.esquerda - (iguais.length * 102 - 12) / 2 + k * 102,
        y: prato.esquerda - 92,
        s: 90,
        tipo: 'caixa',
        lado: 'esquerda',
      })
    })
  soltas.forEach((id, k) => {
    pecas.push({
      id,
      x: cx.esquerda - (soltas.length * 60 - 4) / 2 + k * 60,
      y: prato.esquerda - (config.incognita === 'caixa' ? 150 : 158),
      s: 56,
      tipo: 'cubo',
      lado: 'esquerda',
    })
  })
  const porLinha = config.direita > 6 ? 4 : 3
  direita.forEach((id, k) => {
    if (montes) {
      // Um monte embaixo de cada caixa, em colunas de dois.
      const h = Math.floor(k / valor)
      const j = k % valor
      pecas.push({
        id,
        x: cx.direita - (config.quantas * 152 - 32) / 2 + h * 152 + (j % 2) * 60,
        y: prato.direita - 58 * (Math.floor(j / 2) + 1),
        s: 56,
        tipo: 'cubo',
        lado: 'direita',
      })
      return
    }
    pecas.push({
      id,
      x: cx.direita - (porLinha * 60) / 2 + (k % porLinha) * 60,
      y: prato.direita - 58 * (Math.floor(k / porLinha) + 1),
      s: 56,
      tipo: 'cubo',
      lado: 'direita',
    })
  })

  function tirar(id: number) {
    if (parado) return
    const recusa = aulaExpBalancaRecusa(config, play.fora, id)
    if (recusa === 'fora') return
    if (recusa === 'pronto') {
      onSay(`Agora responda: ${pergunta.charAt(0).toLowerCase()}${pergunta.slice(1)}`)
      return
    }
    if (recusa === 'caixa') {
      tremer(`peca-${id}`)
      onSay('A caixa fica: queremos saber quanto ela vale.')
      return
    }
    if (recusa === 'subiu') {
      tremer(`peca-${id}`)
      onSay('Esse lado já subiu. Tire do outro lado.')
      return
    }
    const fora = [...play.fora, id]
    const depois = aulaExpBalanca(config, fora)
    onPlay({ ...play, fora })
    if (depois.igual) {
      if (depois.pronto)
        onSay(
          config.incognita === 'grande'
            ? `Reta de novo! Conte as amarelas que ficaram no prato. ${pergunta}`
            : `Divida as amarelas que ficaram em dois grupos iguais. ${pergunta}`,
        )
      else onSay('Reta de novo! Tire mais uma amarela de cada lado.')
      return
    }
    const retirar =
      depois.direita > depois.esquerda || config.incognita === 'caixa' ? 'uma amarela' : 'uma roxa'
    onSay(`A balança inclinou. Tire ${retirar} do prato que desceu.`)
  }

  const arrasto = useX2Arrasto((item, dx, dy2) => {
    const id = Number(item.replace('peca-', ''))
    const q = pecas.find((p) => p.id === id)
    if (!q) return
    const centroX = q.x + dx + q.s / 2
    const centroY = q.y + dy2 + q.s / 2
    const px = cx[q.lado]
    const ty = prato[q.lado]
    const dentro = Math.abs(centroX - px) < 175 && centroY > ty - 270 && centroY < ty + 40
    if (!dentro) tirar(id)
  })

  // As peças que saíram, pequenas, na caixa “fora” de cada lado.
  const minis: { x: number; y: number; s: number; cor: string; key: number }[] = []
  for (const [lado, x0] of [
    ['esquerda', 16],
    ['direita', largura - 216],
  ] as const) {
    let x = x0 + 16
    for (const id of play.fora) {
      if (aulaExpBalancaLado(config, id) !== lado) continue
      const grande = id < config.quantas
      const s = grande ? 54 : 34
      minis.push({ x, y: yFora + 92 - s, s, cor: grande ? '#6d3bf5' : '#ffc02e', key: id })
      x += s + 8
    }
  }
  const prontas = agora.pronto

  return (
    <div ref={ref} className="w-full min-w-0">
      <X2Area
        tema={T}
        label="A balança de pratos"
        largura={largura}
        altura={retrato ? 734 : undefined}
      >
        <svg
          aria-hidden="true"
          width={largura}
          height="552"
          viewBox={`0 0 ${largura} 552`}
          style={{ ...em(0, 0), pointerEvents: 'none' }}
        >
          <path
            d={`M${piv.x} ${piv.y} V 400`}
            stroke={T.step}
            strokeWidth="20"
            strokeLinecap="round"
          />
          <path
            d={`M${piv.x - 70} 432 H ${piv.x + 70} L ${piv.x + 40} 396 H ${piv.x - 40} Z`}
            fill={T.step}
          />
        </svg>
        {[16, largura - 216].map((x) => (
          <div
            key={x}
            aria-hidden="true"
            style={{
              ...em(x, yFora, 200, 104),
              borderRadius: 22,
              background: '#fff',
              boxShadow: `inset 0 0 0 3px ${T.light}`,
              zIndex: 2,
            }}
          >
            <span style={{ ...X2_NUNITO, ...em(14, 8), fontSize: retrato ? 27 : 21 }}>fora</span>
          </div>
        ))}
        {(['esquerda', 'direita'] as const).map((lado) => (
          <div
            key={lado}
            aria-hidden="true"
            style={{
              ...em(cx[lado] - 170, prato[lado] - QUEDA, 340, QUEDA + 26),
              zIndex: 3,
              pointerEvents: 'none',
              transition: 'top .4s ease',
            }}
          >
            <svg
              width="340"
              height={QUEDA + 26}
              viewBox={`0 0 340 ${QUEDA + 26}`}
              aria-hidden="true"
            >
              <path
                d={`M170 0 L 12 ${QUEDA} M170 0 L 328 ${QUEDA}`}
                stroke={BRACO_COR}
                strokeWidth="4"
              />
              <path d={`M0 ${QUEDA} Q 170 ${QUEDA + 44} 340 ${QUEDA} Z`} fill={T.light} />
              <path
                d={`M0 ${QUEDA} L 340 ${QUEDA}`}
                stroke={T.step}
                strokeWidth="7"
                strokeLinecap="round"
              />
            </svg>
          </div>
        ))}
        <div
          aria-hidden="true"
          style={{
            ...em(piv.x - braco - 10, piv.y - 9, 2 * braco + 20, 18),
            borderRadius: 9,
            background: BRACO_COR,
            boxShadow: 'inset 0 -5px 0 #6b4f9e',
            transform: `rotate(${ang.toFixed(1)}deg)`,
            transition: 'transform .4s ease',
            zIndex: 4,
          }}
        />
        <span
          aria-hidden="true"
          className="rounded-full"
          style={{
            ...em(piv.x - 14, piv.y - 14, 28, 28),
            background: '#ffc02e',
            border: '4px solid #b98100',
            boxSizing: 'border-box',
            zIndex: 5,
          }}
        />
        <span
          role="status"
          style={{
            ...BALOO,
            ...em(piv.x - 110, 14, 220),
            textAlign: 'center',
            fontSize: retrato ? 33 : 26,
            color: agora.igual ? X2_COR.certoEscuro : COR.vermelho,
            zIndex: 5,
          }}
        >
          {agora.igual ? 'igual' : 'inclinada'}
        </span>
        {pecas.map((q) => {
          const arrastando = arrasto.arrasto?.item === `peca-${q.id}`
          const bind = arrasto.bind(`peca-${q.id}`, parado || prontas)
          const pisca = marks.has('direita') && q.lado === 'direita'
          const nome = { cubo: 'Peça amarela', grande: 'Peça roxa', caixa: 'Caixa' }[q.tipo]
          const texto =
            q.tipo === 'caixa'
              ? montes
                ? String(valor)
                : '?'
              : q.tipo === 'grande' && passou
                ? String(valor)
                : ''
          return (
            <button
              key={q.id}
              type="button"
              aria-label={`${nome}, prato da ${q.lado}${prontas || q.tipo === 'caixa' ? '' : '. Toque para tirar.'}`}
              disabled={parado}
              onPointerDown={bind.onPointerDown}
              onPointerMove={bind.onPointerMove}
              onPointerUp={bind.onPointerUp}
              onPointerCancel={bind.onPointerCancel}
              onClick={arrasto.toque(() => tirar(q.id))}
              className="border-0 bg-transparent p-0"
              style={{
                ...em(
                  q.x + (arrastando ? (arrasto.arrasto?.dx ?? 0) : 0),
                  q.y + (arrastando ? (arrasto.arrasto?.dy ?? 0) : 0),
                  q.s,
                  q.s,
                ),
                borderRadius: 16,
                zIndex: arrastando ? 50 : 20,
                cursor: prontas ? 'default' : 'grab',
                touchAction: 'none',
                transform: arrastando ? 'scale(1.08)' : undefined,
                transition: arrastando ? 'none' : 'left .4s ease, top .4s ease',
                animation:
                  treme === `peca-${q.id}`
                    ? X2_TREME
                    : pisca
                      ? 'x2-pulsa .6s ease-in-out 2'
                      : undefined,
              }}
            >
              {q.tipo === 'cubo' ? <Cubo /> : q.tipo === 'grande' ? <Grande /> : <Caixa />}
              {texto ? (
                <span
                  aria-hidden="true"
                  style={{
                    ...BALOO,
                    ...em(0, q.tipo === 'caixa' ? 34 : 30, q.s),
                    textAlign: 'center',
                    fontSize: 42,
                    color: '#fff',
                    textShadow: `0 2px 0 ${COR.tinta}`,
                    pointerEvents: 'none',
                  }}
                >
                  {texto}
                </span>
              ) : null}
            </button>
          )
        })}
        {minis.map((m) => (
          <span
            key={m.key}
            aria-hidden="true"
            style={{
              ...em(m.x, m.y, m.s, m.s),
              borderRadius: 7,
              background: m.cor,
              boxShadow: `0 0 0 2px ${COR.tinta}`,
              zIndex: 6,
              pointerEvents: 'none',
              animation: X2_APARECE,
            }}
          />
        ))}
        {montes
          ? Array.from({ length: config.quantas }, (_, h) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: um monte por caixa
                key={h}
                aria-hidden="true"
                className="grid place-items-center"
                style={{
                  ...BALOO,
                  ...em(
                    cx.direita - (config.quantas * 152 - 32) / 2 + h * 152 + 30,
                    prato.direita - 58 * Math.ceil(valor / 2) - 52,
                    56,
                    44,
                  ),
                  borderRadius: 14,
                  background: X2_COR.certo,
                  color: '#fff',
                  fontSize: 30,
                  zIndex: 9,
                  animation: X2_APARECE,
                }}
              >
                {valor}
              </span>
            ))
          : null}
        {prontas ? (
          <X2Cartas
            opcoes={config.cartas}
            escolha={play.resposta}
            marks={marks}
            certa={passou}
            disabled={parado}
            onPick={(resposta) => decide({ ...play, resposta })}
            tema={T}
            altura={96}
            style={{ left: piv.x - 213, top: retrato ? 596 : 440 }}
          />
        ) : null}
      </X2Area>
    </div>
  )
}
