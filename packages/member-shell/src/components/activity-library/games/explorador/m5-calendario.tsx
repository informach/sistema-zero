'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import { cn } from '../../../../lib/cn'
import { Encolhe } from '../av-a-pecas'
import {
  Bolo,
  CartaM5,
  M5_ANEL_ERRO,
  M5_COR,
  M5_NUNITO,
  M5_SOMBRA_CHEIO,
  M5_TEXTO,
  QuadroM5,
  Sapo,
} from './m5-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * E17 · Semanas e relógios (protótipo `E17-Calendario`). Objeto: o calendário do mês com o sapo
 * em “hoje”; ele pula um dia por vez (“Pular um dia” ou tocar na casa seguinte) e cada pulo ganha
 * um número; a carta de número decide. Desenho: o relógio de ponteiros, “+5 min” e “−5 min”, o
 * arco amarelo e o contador de minutos; Conferir. Brinquedo do cartão: o calendário com hoje na
 * quarta e as cartas de dia da semana (apoio, não confere).
 */

type Config = FaiscaGameConfigOf<'calendario'>

export const M5_DIAS = [
  { curto: 'dom', nome: 'domingo' },
  { curto: 'seg', nome: 'segunda' },
  { curto: 'ter', nome: 'terça' },
  { curto: 'qua', nome: 'quarta' },
  { curto: 'qui', nome: 'quinta' },
  { curto: 'sex', nome: 'sexta' },
  { curto: 'sáb', nome: 'sábado' },
] as const

const diaDaSemana = (firstWeekday: number, day: number) => (((firstWeekday + day - 1) % 7) + 7) % 7
const comFeira = (weekday: number) =>
  weekday === 0 || weekday === 6
    ? (M5_DIAS[weekday]?.nome ?? '')
    : `${M5_DIAS[weekday]?.nome ?? ''}-feira`

export function CalendarioGame(props: ExploradorGameProps<'calendario'>) {
  return props.config.clock ? <Relogio {...props} /> : <Calendario {...props} />
}

// ── O calendário ─────────────────────────────────────────────────────────────────────────

const CEL = 80
const PASSO = 84
const LINHA = 88
const CAB = 48

function Calendario({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
}: ExploradorGameProps<'calendario'>) {
  const mes = config.calendar
  if (!mes) return null
  const toy = mode === 'toy'
  const still = mode === 'still'
  const linhas = Math.ceil((mes.firstWeekday + mes.days) / 7)
  const largura = 7 * PASSO - 4
  const altura = CAB + linhas * LINHA - 8
  const pulos = play.day - mes.today
  const xy = (day: number) => {
    const index = mes.firstWeekday + day - 1
    return { x: (index % 7) * PASSO, y: CAB + Math.floor(index / 7) * LINHA }
  }
  const sapo = xy(play.day)

  const pular = () => {
    if (disabled) return
    if (play.day >= mes.days) {
      onSay('O mês acabou!')
      return
    }
    onPlay({ ...play, day: play.day + 1, pick: null })
  }
  const tocarDia = (day: number) => {
    if (disabled) return
    if (day === play.day + 1) return pular()
    if (day === play.day - 1 && day >= mes.today) return onPlay({ ...play, day, pick: null })
    if (day === play.day) return
    onSay('Pule um dia por vez: toque no dia seguinte ao sapo.')
  }
  /** O brinquedo do cartão: a carta de dia não confere, o Zappy só comenta. */
  const escolherDia = (weekday: number) => {
    onPlay({ ...play, pick: weekday })
    if (!toy || mes.jumps === undefined) return
    const parou = diaDaSemana(mes.firstWeekday, play.day)
    if (pulos === mes.jumps && weekday === parou)
      onSay(
        `${mes.jumps} pulos: o sapo parou na ${M5_DIAS[parou]?.nome}! Volte ao cartão e escolha.`,
      )
    else
      onSay(
        pulos === mes.jumps
          ? 'Olhe em que coluna o sapo parou.'
          : `Faça o sapo dar ${mes.jumps} pulos e olhe a coluna.`,
      )
  }

  const calendario = (
    <Encolhe largura={largura} altura={altura}>
      <div className="relative" style={{ width: largura, height: altura }}>
        {M5_DIAS.map((dia, index) => (
          <span
            key={dia.curto}
            aria-hidden="true"
            className="absolute grid place-items-center rounded-xl text-white"
            style={{
              left: index * PASSO,
              top: 0,
              width: CEL,
              height: 40,
              background: M5_COR.ilha,
              fontFamily: M5_NUNITO,
              fontWeight: 900,
              fontSize: 20,
            }}
          >
            {dia.curto}
          </span>
        ))}
        {Array.from({ length: mes.days }, (_, i) => {
          const day = i + 1
          const p = xy(day)
          const hoje = day === mes.today
          const festa = mes.party === day
          const visitado = day > mes.today && day <= play.day
          const proximo = day === play.day + 1 && !disabled
          const errado = marks.has(`dia-${day}`)
          const nome = M5_DIAS[diaDaSemana(mes.firstWeekday, day)]?.nome ?? ''
          return (
            <button
              key={day}
              type="button"
              aria-label={`Dia ${day}, ${nome}${hoje ? ', hoje' : ''}${festa ? ', dia da festa' : ''}${day === play.day ? ', o sapo está aqui' : ''}`}
              disabled={disabled}
              onClick={() => tocarDia(day)}
              className={cn('absolute rounded-xl border-0 p-0', errado && 'fg-wrong')}
              style={{
                left: p.x,
                top: p.y,
                width: CEL,
                height: CEL,
                background: errado ? M5_COR.vermelhoClaro : visitado ? '#d9f2df' : '#fff',
                boxShadow: errado
                  ? `0 0 0 5px ${M5_COR.vermelho}`
                  : hoje
                    ? `0 0 0 4px ${M5_COR.laranja}`
                    : proximo
                      ? `0 0 0 3px ${M5_COR.ilha}`
                      : `0 0 0 2px ${M5_COR.linha}`,
                cursor: disabled ? 'default' : 'pointer',
              }}
            >
              <span
                className="absolute"
                style={{ ...M5_TEXTO, left: 7, top: 3, fontSize: 24, color: M5_COR.tinta }}
              >
                {day}
              </span>
              {visitado && day !== play.day ? (
                <span
                  aria-hidden="true"
                  className="absolute grid place-items-center rounded-full text-white"
                  style={{
                    ...M5_TEXTO,
                    right: 4,
                    bottom: 4,
                    width: 26,
                    height: 26,
                    fontSize: 17,
                    background: M5_COR.laranja,
                  }}
                >
                  {day - mes.today}
                </span>
              ) : null}
              {festa ? (
                <span className="absolute" style={{ right: 4, top: 4 }}>
                  <Bolo />
                </span>
              ) : null}
            </button>
          )
        })}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute z-20"
          style={{
            left: sapo.x + 26,
            top: sapo.y + 22,
            transition: 'left .3s ease, top .3s ease',
          }}
        >
          <Sapo size={52} />
        </span>
      </div>
    </Encolhe>
  )

  const comCartas = !still
  return (
    <div className="flex flex-wrap items-start justify-center gap-x-10 gap-y-5">
      {calendario}
      <div className="flex w-[470px] max-w-full flex-col gap-6">
        <div className="flex flex-wrap items-center gap-5">
          <div
            className="flex flex-col items-center justify-center rounded-3xl bg-white"
            style={{ width: 200, height: 112, boxShadow: `0 0 0 3px ${M5_COR.linha}` }}
            role="status"
            aria-label={`${pulos} ${pulos === 1 ? 'pulo' : 'pulos'}`}
          >
            <span
              style={{ fontFamily: M5_NUNITO, fontWeight: 900, fontSize: 20, color: M5_COR.funda }}
            >
              Pulos
            </span>
            <span style={{ ...M5_TEXTO, fontSize: 60, lineHeight: 1, color: M5_COR.ilha }}>
              {pulos}
            </span>
          </div>
          {still ? null : (
            <button
              type="button"
              aria-label="Pular um dia"
              disabled={disabled}
              onClick={pular}
              className="flex items-center justify-center gap-2 rounded-[26px] border-0 text-white transition active:translate-y-1 disabled:opacity-60"
              style={{
                ...M5_TEXTO,
                width: 236,
                height: 88,
                fontSize: 26,
                background: M5_COR.ilha,
                boxShadow: M5_SOMBRA_CHEIO,
              }}
            >
              <Sapo size={44} />
              Pular um dia
            </button>
          )}
        </div>
        <p style={{ ...M5_TEXTO, fontSize: 30, color: M5_COR.tinta, margin: 0 }}>
          {config.question}
        </p>
        {comCartas && config.options ? (
          <fieldset className="flex flex-wrap gap-[18px]" disabled={disabled}>
            <legend className="sr-only">Escolha uma carta</legend>
            {config.options.map((value) => (
              <CartaM5
                key={value}
                label={String(value)}
                chosen={play.pick === value}
                wrong={play.pick === value && marks.has(`carta-${value}`)}
                disabled={disabled}
                onPick={() => onPlay({ ...play, pick: value })}
                width={124}
                height={110}
                fontSize={56}
              >
                {value}
              </CartaM5>
            ))}
          </fieldset>
        ) : null}
        {comCartas && config.weekdays ? (
          <fieldset className="flex flex-wrap gap-[18px]" disabled={disabled}>
            <legend className="sr-only">Escolha o dia da semana</legend>
            {config.weekdays.map((weekday) => (
              <CartaM5
                key={weekday}
                label={M5_DIAS[weekday]?.nome ?? ''}
                chosen={play.pick === weekday}
                wrong={play.pick === weekday && marks.has(`carta-${weekday}`)}
                disabled={disabled}
                onPick={() => escolherDia(weekday)}
                fontSize={36}
              >
                {M5_DIAS[weekday]?.nome}
              </CartaM5>
            ))}
          </fieldset>
        ) : null}
      </div>
    </div>
  )
}

// ── O relógio ────────────────────────────────────────────────────────────────────────────

const CX = 230
const CY = 230
const R = 214
const rad = (degrees: number) => (degrees * Math.PI) / 180

const MARCAS = Array.from({ length: 60 }, (_, i) => {
  const grande = i % 5 === 0
  const a = rad(i * 6)
  const r0 = R - (grande ? 22 : 11)
  const r1 = R - 3
  return {
    d: `M${(CX + r0 * Math.sin(a)).toFixed(1)} ${(CY - r0 * Math.cos(a)).toFixed(1)}L${(CX + r1 * Math.sin(a)).toFixed(1)} ${(CY - r1 * Math.cos(a)).toFixed(1)}`,
    w: grande ? 4 : 2,
  }
})
const NUMEROS = Array.from({ length: 12 }, (_, i) => {
  const h = i + 1
  const a = rad(h * 30)
  return { h, x: CX + 168 * Math.sin(a), y: CY - 168 * Math.cos(a) + 13 }
})

/** O arco amarelo do tempo que passou, a partir do minuto em que a aula começa. */
function arco(inicio: number, minutos: number): string {
  if (minutos <= 0) return ''
  if (minutos >= 60)
    return `M${CX} ${CY - R}A${R} ${R} 0 1 1 ${CX} ${CY + R}A${R} ${R} 0 1 1 ${CX} ${CY - R}Z`
  const a0 = rad(inicio * 6)
  const a1 = rad((inicio + minutos) * 6)
  const p = (a: number) =>
    `${(CX + R * Math.sin(a)).toFixed(1)} ${(CY - R * Math.cos(a)).toFixed(1)}`
  return `M${CX} ${CY}L${p(a0)}A${R} ${R} 0 ${minutos > 30 ? 1 : 0} 1 ${p(a1)}Z`
}

function Relogio({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
}: ExploradorGameProps<'calendario'>) {
  const relogio = config.clock
  if (!relogio) return null
  const still = mode === 'still'
  const total = relogio.minute + play.minutes
  const hora = relogio.hour + Math.floor(total / 60)
  const mm = total % 60
  const rotM = mm * 6
  const rotH = ((hora % 12) + mm / 60) * 30
  const errado = marks.has('arco')
  const mudar = (delta: number) =>
    onPlay({ ...play, minutes: Math.max(0, Math.min(relogio.max, play.minutes + delta)) })
  const comeco = `${relogio.hour}h${relogio.minute ? String(relogio.minute).padStart(2, '0') : ''}`
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-14 gap-y-5">
      <svg
        role="img"
        aria-label={`Relógio de ponteiros. Passaram ${play.minutes} minutos desde as ${comeco}.`}
        viewBox="0 0 460 460"
        className={cn('block h-auto shrink', errado && 'fg-wrong')}
        style={{ width: 460, maxWidth: '100%' }}
      >
        <circle
          cx="230"
          cy="230"
          r="224"
          style={{ fill: errado ? M5_COR.vermelho : M5_COR.ilha }}
        />
        <circle cx={CX} cy={CY} r={R} fill="#fff" />
        {play.minutes > 0 ? (
          <path d={arco(relogio.minute, play.minutes)} fill={M5_COR.amarelo} opacity={0.75} />
        ) : null}
        {MARCAS.map((marca) => (
          <path
            key={marca.d}
            d={marca.d}
            stroke={M5_COR.tinta}
            strokeWidth={marca.w}
            strokeLinecap="round"
          />
        ))}
        {NUMEROS.map((n) => (
          <text
            key={n.h}
            x={n.x.toFixed(1)}
            y={n.y.toFixed(1)}
            textAnchor="middle"
            fontWeight="800"
            fontSize="38"
            fill={M5_COR.tinta}
            style={{ fontFamily: M5_TEXTO.fontFamily }}
          >
            {n.h}
          </text>
        ))}
        <g transform={`rotate(${rotH} 230 230)`} style={{ transition: 'transform .3s ease' }}>
          <path d="M230 236V118" stroke={M5_COR.tinta} strokeWidth="14" strokeLinecap="round" />
        </g>
        <g transform={`rotate(${rotM} 230 230)`}>
          <path
            d="M230 240V40"
            strokeWidth="9"
            strokeLinecap="round"
            style={{ stroke: M5_COR.ilha }}
          />
        </g>
        <circle cx="230" cy="230" r="13" fill={M5_COR.tinta} />
      </svg>
      <div className="flex w-[500px] max-w-full flex-col gap-8">
        <p className="m-0 flex flex-col gap-1.5" style={{ ...M5_TEXTO, fontSize: 32 }}>
          <span style={{ color: M5_COR.tinta }}>{config.question}</span>
          {config.ask ? <span style={{ color: M5_COR.ilha }}>{config.ask}</span> : null}
        </p>
        <div
          role="status"
          aria-label={`Passaram ${play.minutes} minutos`}
          className={cn(
            'flex items-center justify-center gap-3.5 rounded-[26px] bg-white',
            errado && 'fg-wrong',
          )}
          style={{
            height: 110,
            boxShadow: errado ? M5_ANEL_ERRO : `0 0 0 3px ${M5_COR.linha}`,
          }}
        >
          <span
            className="rounded-[10px]"
            style={{ width: 34, height: 34, background: M5_COR.amarelo, opacity: 0.85 }}
          />
          <span
            style={{ fontFamily: M5_NUNITO, fontWeight: 900, fontSize: 26, color: M5_COR.funda }}
          >
            Passaram
          </span>
          <span style={{ ...M5_TEXTO, fontSize: 64, lineHeight: 1, color: M5_COR.ilha }}>
            {play.minutes}
          </span>
          <span
            style={{ fontFamily: M5_NUNITO, fontWeight: 900, fontSize: 26, color: M5_COR.funda }}
          >
            minutos
          </span>
        </div>
        {still ? null : (
          <div className="flex flex-wrap gap-6">
            <button
              type="button"
              aria-label="Voltar 5 minutos"
              disabled={disabled || play.minutes <= 0}
              onClick={() => mudar(-5)}
              className="rounded-[28px] border-0 bg-white transition active:translate-y-1 disabled:opacity-60"
              style={{
                ...M5_TEXTO,
                width: 230,
                height: 96,
                fontSize: 36,
                color: M5_COR.funda,
                boxShadow: `0 0 0 3px ${M5_COR.linha}, 0 7px 0 3px ${M5_COR.linha}`,
              }}
            >
              − 5 min
            </button>
            <button
              type="button"
              aria-label="Andar 5 minutos"
              disabled={disabled || play.minutes >= relogio.max}
              onClick={() => mudar(5)}
              className="rounded-[28px] border-0 text-white transition active:translate-y-1 disabled:opacity-60"
              style={{
                ...M5_TEXTO,
                width: 230,
                height: 96,
                fontSize: 36,
                background: M5_COR.ilha,
                boxShadow: M5_SOMBRA_CHEIO,
              }}
            >
              + 5 min
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ── O cartão ─────────────────────────────────────────────────────────────────────────────

/** A figura do cartão: a faixa da semana com hoje marcado e a pergunta numa linha. */
export function calendarioCartao(config: Config) {
  const mes = config.calendar
  if (!config.card || !mes || mes.jumps === undefined) return null
  const hoje = diaDaSemana(mes.firstWeekday, mes.today)
  const pergunta = `Hoje é ${comFeira(hoje)}. Que dia será daqui a ${mes.jumps} dias?`
  return (
    <QuadroM5 label={`A semana de domingo a sábado. ${pergunta}`}>
      <text
        x="552"
        y="46"
        textAnchor="middle"
        fontWeight="900"
        fontSize="30"
        fill={M5_COR.tinta}
        style={{ fontFamily: M5_NUNITO }}
      >
        {pergunta}
      </text>
      {M5_DIAS.map((dia, i) => (
        <g key={dia.curto} transform={`translate(${62 + i * 142} 86)`}>
          <rect
            width="128"
            height="110"
            rx="18"
            strokeWidth="4"
            style={{ fill: i === hoje ? M5_COR.ilha : '#fff', stroke: M5_COR.ilha }}
          />
          <text
            x="64"
            y="66"
            textAnchor="middle"
            fontWeight="800"
            fontSize="36"
            style={{ fontFamily: M5_TEXTO.fontFamily, fill: i === hoje ? '#fff' : M5_COR.funda }}
          >
            {dia.curto}
          </text>
        </g>
      ))}
      <text
        x={62 + hoje * 142 + 64}
        y="236"
        textAnchor="middle"
        fontWeight="900"
        fontSize="26"
        style={{ fontFamily: M5_NUNITO, fill: M5_COR.ilha }}
      >
        hoje
      </text>
    </QuadroM5>
  )
}
