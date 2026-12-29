'use client'

import {
  conBalanca,
  conBalancaPecas,
  conBalancaRecusa,
} from '@sistemazero/core/activity-games/explorador/k1'
import { useState } from 'react'
import { cn } from '../../../../lib/cn'
import {
  indiceDoAlvo,
  K1_APARECE,
  K1_PULSA,
  K1Estilos,
  lacunaAberta,
  RotuloK1,
  TecladoK1,
  TextoK1,
  useAbreLacuna,
} from './k1-comum'
import { LacunaAula, QuadroAula, registroCom, temaAula, useTeclado } from './kit-aulas'
import { BALOO, COR, em } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'
import { useX2Arrasto, useX2Treme } from './x2-comum'

/**
 * Construtor · Aula 5 · A balança (protótipo `C05-Balanca`, base E09). Caixas “?” e pequenas no
 * prato da esquerda, pequenas no da direita; o braço inclina quando os lados ficam diferentes.
 * Tirar pequenas: arrastar para fora do prato ou tocar nelas (a tela recusa tirar a caixa e tirar
 * do lado que já subiu, com a fala do protótipo). Só as caixas contra o resto: o momento 1 abre
 * “12 − 2 = ☐☐” e depois “10 ÷ 2 = ☐☐”; o momento 2 tem só “cada caixa = ☐”, aberto desde o começo.
 * O número errado acende as pequenas da direita (`direita`). Ao passar, o resto se reparte em
 * montes, um para cada caixa.
 */

const PIV = { x: 416, y: 120 }
const BRACO = 230
const QUEDA = 214
const PW = 300
const FORA_Y = 420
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

type Lado = 'esquerda' | 'direita'
type Peca = Readonly<{ id: number; x: number; y: number; s: number; caixa: boolean; lado: Lado }>

export function ConBalancaGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_con_balanca'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const quantas = config.lacunas.length
  const duas = quantas === 2
  const resto = config.direita - config.soltas
  const valor = resto / config.quantas
  const total = conBalancaPecas(config)
  const passou = disabled && play.registro[quantas - 1] != null
  const [inclinou, setInclinou] = useState(0)
  const [treme, tremer] = useX2Treme()

  // Ao passar, a balança fica como deve: só as caixas contra o resto, repartido em montes.
  const fora = (() => {
    if (!passou) return play.fora
    const tirados = [...play.fora]
    for (let id = config.quantas; id < config.quantas + config.soltas; id++)
      if (!tirados.includes(id)) tirados.push(id)
    const direita = Array.from(
      { length: config.direita },
      (_, k) => config.quantas + config.soltas + k,
    ).filter((id) => !tirados.includes(id))
    for (const id of direita.slice(resto)) tirados.push(id)
    return tirados
  })()
  const agora = conBalanca(config, fora)
  const pronto = agora.pronto

  const aberta = parado
    ? null
    : duas
      ? pronto
        ? lacunaAberta(play.registro, quantas, marks, passou)
        : null
      : 0
  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, numero) =>
      decide({
        ...play,
        registro: registroCom(play.registro, indiceDoAlvo(alvo), numero, quantas),
      }),
  })
  useAbreLacuna(teclado, aberta, aberta === null ? 1 : (config.lacunas[aberta] ?? 1))

  // O braço e os pratos (o lado mais pesado desce).
  const d = agora.esquerda - agora.direita
  const ang = d === 0 ? 0 : -Math.sign(d) * Math.min(9, 4 + Math.abs(d) * 1.2)
  const dy = BRACO * Math.sin((ang * Math.PI) / 180)
  const prato = { esquerda: PIV.y - dy + QUEDA, direita: PIV.y + dy + QUEDA }
  const cx = { esquerda: PIV.x - BRACO, direita: PIV.x + BRACO }
  const ladoDe = (id: number): Lado =>
    id < config.quantas + config.soltas ? 'esquerda' : 'direita'

  const pecas: Peca[] = []
  const ficam = (de: number, ate: number) =>
    Array.from({ length: ate - de }, (_, k) => de + k).filter((id) => !fora.includes(id))
  const caixas = ficam(0, config.quantas)
  const soltas = ficam(config.quantas, config.quantas + config.soltas)
  const direita = ficam(config.quantas + config.soltas, total)
  caixas.forEach((id, k) => {
    pecas.push({
      id,
      x: cx.esquerda - (caixas.length * 102 - 12) / 2 + k * 102,
      y: prato.esquerda - 92,
      s: 90,
      caixa: true,
      lado: 'esquerda',
    })
  })
  soltas.forEach((id, k) => {
    pecas.push({
      id,
      x: cx.esquerda - (soltas.length * 60 - 4) / 2 + k * 60,
      y: prato.esquerda - 150,
      s: 56,
      caixa: false,
      lado: 'esquerda',
    })
  })
  direita.forEach((id, k) => {
    if (passou) {
      const h = Math.floor(k / valor)
      const j = k % valor
      pecas.push({
        id,
        x: cx.direita - (config.quantas * 152 - 32) / 2 + h * 152 + (j % 2) * 60,
        y: prato.direita - 58 * (Math.floor(j / 2) + 1),
        s: 56,
        caixa: false,
        lado: 'direita',
      })
      return
    }
    pecas.push({
      id,
      x: cx.direita - 120 + (k % 4) * 60,
      y: prato.direita - 58 * (Math.floor(k / 4) + 1),
      s: 56,
      caixa: false,
      lado: 'direita',
    })
  })

  function tirar(id: number) {
    if (parado) return
    const recusa = conBalancaRecusa(config, play.fora, id)
    if (recusa === 'fora') return
    if (recusa === 'pronto')
      return onSay(duas ? 'Agora complete o registro.' : 'Agora digite quanto vale cada caixa.')
    if (recusa === 'caixa') {
      tremer(`peca-${id}`)
      return onSay('A caixa fica: queremos saber quanto ela vale.')
    }
    if (recusa === 'subiu') {
      tremer(`peca-${id}`)
      return onSay('Esse lado já subiu. Tire do outro lado.')
    }
    const novo = [...play.fora, id]
    const antes = conBalanca(config, play.fora)
    const depois = conBalanca(config, novo)
    // O número que o servidor recusou sai junto: a balança mudou.
    const jogada = { ...play, fora: novo, registro: duas ? play.registro : [] }
    if (depois.pronto) return decide(jogada)
    onPlay(jogada)
    if (depois.igual) return onSay('Igual de novo! Continue: tire o mesmo dos dois lados.')
    if (antes.igual) {
      setInclinou((n) => n + 1)
      return onSay(
        inclinou === 0
          ? 'A balança inclinou. Tire o mesmo dos dois lados.'
          : 'Inclinou. Agora tire do outro lado.',
      )
    }
    onSay('Ainda inclinada. Continue desse lado.')
  }

  const arrasto = useX2Arrasto((item, dx, dy2) => {
    const id = Number(item.replace('peca-', ''))
    const q = pecas.find((p) => p.id === id)
    if (!q) return
    const centroX = q.x + dx + q.s / 2
    const centroY = q.y + dy2 + q.s / 2
    const ty = prato[q.lado]
    const dentro = Math.abs(centroX - cx[q.lado]) < 160 && centroY > ty - 230 && centroY < ty + 30
    if (!dentro) tirar(id)
  })

  // As peças que saíram, pequenas, na caixa “fora” de cada lado.
  const minis: { x: number; key: number }[] = []
  for (const lado of ['esquerda', 'direita'] as const) {
    let j = 0
    for (const id of fora) {
      if (ladoDe(id) !== lado) continue
      minis.push({ x: cx[lado] - 110 + 16 + j * 44, key: id })
      j++
    }
  }
  const realceDireita = marks.has('direita')
  const confirmada0 = play.registro[0] != null && !marks.has('lacuna-0')

  return (
    <QuadroAula
      config={config}
      play={play}
      marks={marks}
      disabled={disabled}
      passo={passou ? 2 : duas ? (pronto ? (confirmada0 ? 1 : 0) : 0) : pronto ? 1 : 0}
      onPlay={onPlay}
      onDecide={decide}
    >
      <K1Estilos />
      <svg
        aria-hidden="true"
        width="1152"
        height="552"
        viewBox="0 0 1152 552"
        style={{ ...em(0, 0), pointerEvents: 'none', zIndex: 2 }}
      >
        <path
          d={`M${PIV.x} ${PIV.y} V 504`}
          stroke={tema.step}
          strokeWidth="20"
          strokeLinecap="round"
        />
        <path
          d={`M${PIV.x - 70} 538 H ${PIV.x + 70} L ${PIV.x + 40} 502 H ${PIV.x - 40} Z`}
          fill={tema.step}
        />
      </svg>
      {(['esquerda', 'direita'] as const).map((lado) => (
        <div
          key={`fora-${lado}`}
          aria-hidden="true"
          style={{
            ...em(cx[lado] - 110, FORA_Y, 220, 100),
            borderRadius: 22,
            background: '#fff',
            boxShadow: `inset 0 0 0 3px ${tema.light}`,
            zIndex: 2,
          }}
        >
          <RotuloK1 left={14} top={6}>
            fora
          </RotuloK1>
        </div>
      ))}
      {(['esquerda', 'direita'] as const).map((lado) => (
        <div
          key={lado}
          aria-hidden="true"
          style={{
            ...em(cx[lado] - PW / 2, prato[lado] - QUEDA, PW, QUEDA + 26),
            zIndex: 3,
            pointerEvents: 'none',
            transition: 'top .4s ease',
          }}
        >
          <svg
            width={PW}
            height={QUEDA + 26}
            viewBox={`0 0 ${PW} ${QUEDA + 26}`}
            aria-hidden="true"
          >
            <path
              d={`M${PW / 2} 0 L 12 ${QUEDA} M${PW / 2} 0 L ${PW - 12} ${QUEDA}`}
              stroke={BRACO_COR}
              strokeWidth="4"
            />
            <path d={`M0 ${QUEDA} Q ${PW / 2} ${QUEDA + 40} ${PW} ${QUEDA} Z`} fill={tema.light} />
            <path
              d={`M0 ${QUEDA} L ${PW} ${QUEDA}`}
              stroke={tema.step}
              strokeWidth="7"
              strokeLinecap="round"
            />
          </svg>
        </div>
      ))}
      <div
        aria-hidden="true"
        style={{
          ...em(PIV.x - BRACO - 10, PIV.y - 9, 2 * BRACO + 20, 18),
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
          ...em(PIV.x - 14, PIV.y - 14, 28, 28),
          background: COR.amarelo,
          border: `4px solid ${COR.amareloEscuro}`,
          boxSizing: 'border-box',
          zIndex: 5,
        }}
      />
      <span
        role="status"
        className={marks.has('inclinada') ? 'fg-wrong' : undefined}
        style={{
          ...BALOO,
          ...em(PIV.x - 110, 68, 220),
          textAlign: 'center',
          fontSize: 26,
          lineHeight: '32px',
          color: agora.igual ? COR.verdeEscuro : COR.vermelho,
          zIndex: 5,
        }}
      >
        {agora.igual ? 'igual' : 'inclinada'}
      </span>
      {pecas.map((q) => {
        const arrastando = arrasto.arrasto?.item === `peca-${q.id}`
        const bind = arrasto.bind(`peca-${q.id}`, parado || pronto)
        const pisca = realceDireita && q.lado === 'direita'
        return (
          <button
            key={q.id}
            type="button"
            aria-label={`${q.caixa ? 'Caixa' : 'Peça pequena'}, prato da ${q.lado}${pronto || q.caixa ? '' : '. Toque para tirar.'}`}
            disabled={parado}
            onPointerDown={bind.onPointerDown}
            onPointerMove={bind.onPointerMove}
            onPointerUp={bind.onPointerUp}
            onPointerCancel={bind.onPointerCancel}
            onClick={arrasto.toque(() => tirar(q.id))}
            className={cn('border-0 bg-transparent p-0', treme === `peca-${q.id}` && 'fg-wrong')}
            style={{
              ...em(
                q.x + (arrastando ? (arrasto.arrasto?.dx ?? 0) : 0),
                q.y + (arrastando ? (arrasto.arrasto?.dy ?? 0) : 0),
                q.s,
                q.s,
              ),
              borderRadius: 16,
              zIndex: arrastando ? 50 : 20,
              cursor: pronto || parado ? 'default' : 'grab',
              touchAction: 'none',
              transform: arrastando ? 'scale(1.08)' : undefined,
              transition: arrastando ? 'none' : 'left .4s ease, top .4s ease',
              animation: pisca ? K1_PULSA : undefined,
            }}
          >
            {q.caixa ? <Caixa /> : <Cubo />}
            {q.caixa ? (
              <span
                aria-hidden="true"
                style={{
                  ...BALOO,
                  ...em(0, 34, q.s),
                  textAlign: 'center',
                  fontSize: 42,
                  color: '#fff',
                  textShadow: `0 2px 0 ${COR.tinta}`,
                  pointerEvents: 'none',
                }}
              >
                {passou ? String(valor) : '?'}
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
            ...em(m.x, FORA_Y + 40, 34, 34),
            borderRadius: 7,
            background: COR.amarelo,
            boxShadow: `0 0 0 2px ${COR.tinta}`,
            zIndex: 6,
            pointerEvents: 'none',
            animation: K1_APARECE,
          }}
        />
      ))}
      {passou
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
                  prato.direita + 28,
                  56,
                  44,
                ),
                borderRadius: 14,
                background: COR.verde,
                color: '#fff',
                fontSize: 30,
                zIndex: 9,
                animation: K1_APARECE,
              }}
            >
              {valor}
            </span>
          ))
        : null}

      <RotuloK1 left={844} top={74} cor={tema.deep}>
        {duas ? 'Registro' : 'Quanto vale cada caixa?'}
      </RotuloK1>
      {duas ? (
        <>
          <TextoK1 left={844} top={104} altura={70} tamanho={38}>
            {`${config.direita} − ${config.soltas} =`}
          </TextoK1>
          {pronto ? (
            <LacunaAula
              teclado={teclado}
              alvo="lacuna-0"
              max={config.lacunas[0] ?? 2}
              valor={play.registro[0]}
              errada={marks.has('lacuna-0')}
              tema={tema}
              left={1006}
              top={104}
              disabled={parado || aberta !== 0}
              rotulo="O que sobra"
            />
          ) : (
            <Vazias
              left={1006}
              top={104}
              n={config.lacunas[0] ?? 2}
              largura={54}
              borda={tema.edge}
            />
          )}
          {confirmada0 ? (
            <TextoK1 left={844} top={188} altura={60} tamanho={34}>
              <span
                className="grid place-items-center"
                style={{
                  display: 'inline-grid',
                  width: 94,
                  height: 60,
                  borderRadius: 12,
                  background: COR.verdeClaro,
                  boxShadow: `0 0 0 3px ${COR.verde}`,
                  color: tema.deep,
                }}
              >
                {play.registro[0]}
              </span>
            </TextoK1>
          ) : (
            <Vazias left={844} top={188} n={2} largura={44} altura={60} borda={tema.edge} />
          )}
          <TextoK1
            left={950}
            top={188}
            altura={60}
            tamanho={34}
            cor={confirmada0 ? COR.tinta : '#9aa6bb'}
          >
            {`÷ ${config.quantas} =`}
          </TextoK1>
          {confirmada0 ? (
            <LacunaAula
              teclado={teclado}
              alvo="lacuna-1"
              max={config.lacunas[1] ?? 2}
              valor={play.registro[1]}
              errada={marks.has('lacuna-1')}
              tema={tema}
              left={1040}
              top={188}
              largura={48}
              altura={60}
              tamanho={38}
              disabled={parado || aberta !== 1}
              rotulo="Cada caixa"
            />
          ) : (
            <Vazias
              left={1040}
              top={188}
              n={config.lacunas[1] ?? 2}
              largura={48}
              altura={60}
              borda={tema.edge}
            />
          )}
        </>
      ) : (
        <>
          <TextoK1 left={844} top={104} tamanho={32} largura={290}>
            {`${config.quantas} caixas + ${config.soltas} = ${config.direita}`}
          </TextoK1>
          <TextoK1 left={844} top={188} altura={70} tamanho={34}>
            cada caixa =
          </TextoK1>
          <LacunaAula
            teclado={teclado}
            alvo="lacuna-0"
            max={config.lacunas[0] ?? 1}
            valor={play.registro[0]}
            errada={marks.has('lacuna-0')}
            tema={tema}
            left={1056}
            top={188}
            disabled={parado || aberta !== 0}
            rotulo="Cada caixa"
          />
        </>
      )}
      <TecladoK1
        teclado={teclado}
        tema={tema}
        disabled={parado || aberta === null}
        left={844}
        top={280}
        escala={0.9}
      />
    </QuadroAula>
  )
}

/** As caixas de algarismo ainda fechadas (a lacuna que vem depois). */
function Vazias({
  left,
  top,
  n,
  largura,
  altura = 70,
  borda,
}: Readonly<{
  left: number
  top: number
  n: number
  largura: number
  altura?: number
  borda: string
}>) {
  return (
    <span aria-hidden="true" className="flex" style={{ ...em(left, top), gap: 6, zIndex: 6 }}>
      {Array.from({ length: n }, (_, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: as caixas vazias, fixas
          key={i}
          style={{
            width: largura,
            height: altura,
            borderRadius: 14,
            background: '#ffffff',
            boxShadow: `0 0 0 3px ${borda}`,
          }}
        />
      ))}
    </span>
  )
}
