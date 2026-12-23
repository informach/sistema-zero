'use client'

import { aulaConTempoAntes } from '@sistemazero/core/activity-games/explorador/k5'
import { aulaHora } from '@sistemazero/core/activity-games/explorador/x4'
import { useState } from 'react'
import { useTemporizadores } from './a1-pecas'
import { pos } from './a3-comum'
import {
  alvoDe,
  indiceDe,
  K5_COR,
  LacunaK5,
  PainelK5,
  PISCA_K5,
  TextoK5,
  TREME_K5,
  useLacunaAberta,
} from './k5-comum'
import { QuadroAula, registroCom, TecladoAula, temaAula, useTeclado } from './kit-aulas'
import { BALOO, NUNITO } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * Aula 23 · A linha do tempo (protótipo `C23-Tempo`, a linha do E17). Os pedaços de `passo`
 * minutos, cada divisa com o relógio e a hora; “+15 min” (ou tocar no pedaço seguinte) anda um
 * pedaço e soma no contador; a linha do marco (10h) acende ao passar. Momento 1: ao chegar às 10h,
 * “9h45 → 10h: ☐☐ min” (só anda depois de acertar), e no fim “90 − 15 = ☐☐ min”. Momento 2: sem
 * o registro do meio, “passa das 15h: ☐☐ min”. No número errado piscam os pedaços que ele contou.
 */

const LX0 = 110
const LX1 = 1090
const CLK_Y = 212
const BLK_Y = 250

/** O relógio pequeno de cada divisa (como no protótipo). */
function Relogio({
  cx,
  cy,
  minutos,
  cor,
}: Readonly<{ cx: number; cy: number; minutos: number; cor: string }>) {
  const r = 22
  const h = Math.floor(minutos / 60) % 12
  const m = minutos % 60
  const am = (m * 6 * Math.PI) / 180
  const ah = ((h + m / 60) * 30 * Math.PI) / 180
  const f = (v: number) => Math.round(v * 10) / 10
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#fff" stroke={cor} strokeWidth="3.5" />
      {Array.from({ length: 12 }, (_, k) => {
        const a = (k * 30 * Math.PI) / 180
        return (
          <path
            // biome-ignore lint/suspicious/noArrayIndexKey: as marcas do relógio são fixas
            key={k}
            d={`M${f(cx + (r - 5) * Math.sin(a))} ${f(cy - (r - 5) * Math.cos(a))} L${f(cx + (r - 2) * Math.sin(a))} ${f(cy - (r - 2) * Math.cos(a))}`}
            stroke="#0f1a33"
            strokeWidth="2"
          />
        )
      })}
      <path
        d={`M${cx} ${cy} L${f(cx + r * 0.5 * Math.sin(ah))} ${f(cy - r * 0.5 * Math.cos(ah))}`}
        stroke="#0f1a33"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d={`M${cx} ${cy} L${f(cx + r * 0.78 * Math.sin(am))} ${f(cy - r * 0.78 * Math.cos(am))}`}
        stroke={cor}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx={cx} cy={cy} r="3" fill="#0f1a33" />
    </g>
  )
}

/** Onde a lacuna começa depois de um texto do registro (Baloo 34, que começa em 64). */
const depoisDoTexto = (texto: string) => 64 + texto.length * 21 + 14

export function TempoGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_con_tempo'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const tema = temaAula(config.tema)
  const n = config.blocos
  const passoMin = config.passo
  const antes = aulaConTempoAntes(config)
  const ate = config.marco - config.inicio
  const total = passoMin * n
  const meio = config.lacunas.length === 2
  const ultimo = config.lacunas.length - 1
  const andou = play.andou
  const ateOk = !meio || play.registro[0] === ate
  const marco = aulaHora(config.marco)
  const bw = (LX1 - LX0) / n
  const [errou, setErrou] = useState<number | null>(null)
  const timers = useTemporizadores()
  const passo = meio ? (ateOk ? 1 : 0) : andou >= antes ? 1 : 0

  const teclado = useTeclado({
    onSay,
    onPronto: (alvo, valor) => {
      if (parado) return
      decide({
        ...play,
        registro: registroCom(play.registro, indiceDe(alvo), valor, config.lacunas.length),
      })
    },
  })
  const pedida = parado
    ? null
    : meio && andou >= antes && !ateOk
      ? 0
      : andou >= n && ateOk
        ? ultimo
        : null
  useLacunaAberta(
    teclado,
    pedida === null ? null : alvoDe(pedida),
    pedida === null ? 0 : (config.lacunas[pedida]?.max ?? 2),
  )

  function andar() {
    if (parado) return
    if (meio && andou >= antes && !ateOk) {
      onSay('Primeiro complete o registro com o teclado.')
      return
    }
    if (andou >= n) {
      onSay(`O ${config.nome} acabou. Quanto passa das ${marco}?`)
      return
    }
    const p = andou + 1
    const next = { ...play, andou: p }
    if (p === n) return decide(next)
    onPlay(next)
    onSay(
      p === antes
        ? meio
          ? `Chegou às ${marco}! Registre: de ${aulaHora(config.inicio)} até ${marco} são quantos minutos?`
          : `Chegou às ${marco}! Agora ande até o fim do ${config.nome}.`
        : `${p * passoMin} minutos. Agora são ${aulaHora(config.inicio + p * passoMin)}.`,
    )
  }
  function tocaBloco(i: number) {
    if (parado) return
    if (i === andou) return andar()
    if (i < andou) {
      onSay(`Esse pedaço já passou: ${passoMin} minutos.`)
      return
    }
    onSay('Ande um pedaço de cada vez.')
    setErrou(andou)
    timers.depois(() => setErrou(null), 900)
  }

  const teclaAberta = teclado.alvo !== null
  const l1 = meio ? `${aulaHora(config.inicio)} → ${marco}:` : `passa das ${marco}:`
  // A lacuna começa depois do rótulo (Baloo 34: até ~21 por letra, com folga de 14): com 316 fixo,
  // “passa das 14h:” ficava com o “h” por baixo das caixas; com 20 por letra, “20h48 → 21h:”.
  const cx1 = Math.max(meio ? 270 : 316, depoisDoTexto(l1))
  const lac1 = config.lacunas[0]
  const caixas1 = Math.max(lac1?.caixas ?? 2, String(play.registro[0] ?? '').length)
  const lac2 = config.lacunas[1]
  const l2 = `${total} − ${ateOk ? ate : '__'} =`
  // A 2ª linha também: com 232 fixo, “144 − __ =” ficava por baixo da lacuna, e o “min” em 350
  // ficava por baixo da 3ª caixa.
  const cx2 = Math.max(232, depoisDoTexto(l2))
  const caixas2 = Math.max(lac2?.caixas ?? 2, String(play.registro[1] ?? '').length)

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
      <svg
        aria-hidden="true"
        width="1152"
        height="552"
        viewBox="24 112 1152 552"
        className="pointer-events-none absolute inset-0"
      >
        {Array.from({ length: n + 1 }, (_, i) => (
          <Relogio
            // biome-ignore lint/suspicious/noArrayIndexKey: as divisas da linha são fixas
            key={i}
            cx={Math.round(LX0 + i * bw)}
            cy={CLK_Y}
            minutos={config.inicio + i * passoMin}
            cor={tema.deep}
          />
        ))}
      </svg>
      {Array.from({ length: n }, (_, i) => {
        const feito = i < andou
        const prox = i === andou && !teclaAberta && andou < n
        const mk = errou === i || marks.has(`bloco-${i}`)
        const amarelo = i < antes
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: os pedaços da linha são fixos
            key={i}
            type="button"
            aria-label={`Pedaço de ${passoMin} minutos${feito ? ', já passou' : ''}`}
            disabled={parado}
            onClick={() => tocaBloco(i)}
            className="border-0 p-0"
            style={{
              ...pos(Math.round(LX0 + i * bw + 3), BLK_Y, Math.round(bw - 6), 56),
              ...BALOO,
              borderRadius: 14,
              fontSize: 22,
              cursor: 'pointer',
              color: amarelo ? tema.deep : '#fff',
              background: feito
                ? amarelo
                  ? K5_COR.amarelo
                  : K5_COR.rosa
                : prox
                  ? '#fff3c4'
                  : '#f4e6ee',
              boxShadow: mk
                ? `0 0 0 4px ${K5_COR.vermelho}`
                : prox
                  ? `0 0 0 3px ${K5_COR.amarelo}`
                  : `inset 0 0 0 3px ${tema.edge}`,
              animation: errou === i ? TREME_K5 : mk ? PISCA_K5 : undefined,
            }}
          >
            {feito ? passoMin : ''}
          </button>
        )
      })}
      <span
        role="img"
        aria-label={`Linha das ${marco}${andou >= antes ? ', acesa' : ''}`}
        style={{
          ...pos(Math.round(LX0 + antes * bw - 4), BLK_Y - 14, 8, 72),
          borderRadius: 4,
          zIndex: 4,
          background: andou >= antes ? K5_COR.amarelo : tema.edge,
          boxShadow: andou >= antes ? '0 0 0 4px rgba(255,192,46,.4)' : 'none',
        }}
      />
      {Array.from({ length: n + 1 }, (_, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: as horas da linha são fixas
          key={i}
          aria-hidden="true"
          style={{
            ...pos(Math.round(LX0 + i * bw - 45), BLK_Y + 62, 90),
            ...BALOO,
            textAlign: 'center',
            lineHeight: 1.1,
            fontSize: i === antes ? 28 : n > 6 ? 20 : 24,
            color: i === antes && andou >= antes ? tema.main : K5_COR.tinta,
          }}
        >
          {aulaHora(config.inicio + i * passoMin)}
        </span>
      ))}
      <span
        aria-hidden="true"
        style={{
          ...pos(Math.round(LX0 + andou * bw - 26), BLK_Y + 2, 52, 52),
          borderRadius: '50%',
          background: K5_COR.amarelo,
          boxShadow: `0 0 0 4px ${K5_COR.tinta}`,
          zIndex: 6,
          pointerEvents: 'none',
          transition: 'left .25s ease',
        }}
      />

      <button
        type="button"
        aria-label={`+${passoMin} min`}
        disabled={parado}
        onClick={andar}
        className="border-0 active:translate-y-1"
        style={{
          ...pos(60, 372, 240, 96),
          ...BALOO,
          borderRadius: 28,
          background: tema.main,
          color: '#fff',
          fontSize: 40,
          boxShadow: `0 8px 0 ${tema.step}`,
          cursor: 'pointer',
        }}
      >
        +{passoMin} min
      </button>
      <div
        role="status"
        aria-label={`Minutos: ${andou * passoMin}`}
        className="flex flex-col items-center justify-center"
        style={{
          ...pos(330, 364, 220, 112),
          borderRadius: 26,
          background: '#fff',
          boxShadow: `0 0 0 3px ${tema.edge}`,
        }}
      >
        <span style={{ ...NUNITO, fontSize: 20, color: tema.deep }}>minutos</span>
        <span style={{ ...BALOO, fontSize: 56, color: tema.main }}>{andou * passoMin}</span>
      </div>
      <div
        aria-hidden="true"
        className="flex flex-col justify-center"
        style={{ ...pos(576, 364, 290, 112), gap: 4 }}
      >
        <span style={{ ...NUNITO, fontSize: 18, color: tema.deep }}>o {config.nome}</span>
        <span style={{ ...BALOO, fontSize: 28, lineHeight: 1.1 }}>
          começa às {aulaHora(config.inicio)}
        </span>
        <span style={{ ...BALOO, fontSize: 28, lineHeight: 1.1 }}>dura {total} min</span>
      </div>

      <PainelK5 x={44} y={492} w={830} h={meio ? 160 : 96} tema={tema} rotulo="Registro" />
      <TextoK5 x={64} y={516} h={60} tamanho={34} cor={K5_COR.tinta}>
        {l1}
      </TextoK5>
      <LacunaK5
        teclado={teclado}
        alvo={alvoDe(0)}
        caixas={lac1?.caixas ?? 2}
        max={lac1?.max ?? 2}
        valor={play.registro[0]}
        errada={marks.has('lacuna-0')}
        certa={(meio && ateOk) || disabled}
        tema={tema}
        left={cx1}
        top={516}
        largura={50}
        altura={60}
        tamanho={40}
        disabled={parado || (meio ? andou < antes : andou < n)}
        rotulo={meio ? `Lacuna até as ${marco}` : `Lacuna depois das ${marco}`}
      />
      <TextoK5 x={cx1 + caixas1 * 56 + 6} y={516} h={60} tamanho={30} cor={K5_COR.tinta}>
        min
      </TextoK5>
      {meio && lac2 ? (
        <>
          <TextoK5 x={64} y={584} h={60} tamanho={34} cor={K5_COR.tinta}>
            {l2}
          </TextoK5>
          <LacunaK5
            teclado={teclado}
            alvo={alvoDe(1)}
            caixas={lac2.caixas}
            max={lac2.max}
            valor={play.registro[1]}
            errada={marks.has('lacuna-1')}
            certa={disabled}
            tema={tema}
            left={cx2}
            top={584}
            largura={50}
            altura={60}
            tamanho={40}
            disabled={parado || andou < n || !ateOk}
            rotulo={`Lacuna depois das ${marco}`}
          />
          <TextoK5 x={cx2 + caixas2 * 56 + 6} y={584} h={60} tamanho={30} cor={K5_COR.tinta}>
            min
          </TextoK5>
        </>
      ) : null}
      <TecladoAula teclado={teclado} tema={tema} disabled={parado} left={856} top={248} />
    </QuadroAula>
  )
}
