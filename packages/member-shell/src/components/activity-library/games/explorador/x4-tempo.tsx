'use client'

import { aulaHora } from '@sistemazero/core/activity-games/explorador/x4'
import { useRef, useState } from 'react'
import { useLarguraMedida } from '../../../scene-canvas'
import { useTemporizadores } from './a1-pecas'
import { pos } from './a3-comum'
import { BALOO, NUNITO } from './m1-pecas'
import type { ExploradorGameProps } from './tipos'
import { AreaX4, BotaoX4, CartasX4, TREME_X4, VINHO, X4_COR } from './x4-pecas'

/**
 * Aula 17 · A linha do tempo (protótipo `E17-Tempo`). Momento 1: a linha do tempo do evento em
 * pedaços de 15 minutos, cada marca com o relógio e o horário. “+15 min” (ou tocar no pedaço
 * seguinte) anda um pedaço e soma no contador; a linha das 10h acende. Com o evento todo (marca
 * `etapa-2`), “quanto tempo passa das 10h?”. Momento 2: o calendário do mês com hoje marcado e a
 * festa; “+1 dia” (ou tocar na casa seguinte) anda uma casa, com rastro numerado; depois “quantos
 * dias?”. A casa de partida não ganha número.
 */

const T = VINHO
const LX0 = 110
const LX1 = 1090
const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'] as const
const CAL_X = 52
const CAL_Y = 180
const CW = 82
const CH = 72

export function TempoGame(props: ExploradorGameProps<'aula_exp_tempo'>) {
  return props.config.momento === 1 ? <Linha {...props} /> : <Calendario {...props} />
}

/** O relógio pequeno de cada marca (como no protótipo). */
function Relogio({
  cx,
  cy,
  r,
  minutos,
}: Readonly<{ cx: number; cy: number; r: number; minutos: number }>) {
  const h = Math.floor(minutos / 60) % 12
  const m = minutos % 60
  const am = (m * 6 * Math.PI) / 180
  const ah = ((h + m / 60) * 30 * Math.PI) / 180
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#fff" stroke={T.deep} strokeWidth="4" />
      {Array.from({ length: 12 }, (_, k) => {
        const a = (k * 30 * Math.PI) / 180
        return (
          <path
            // biome-ignore lint/suspicious/noArrayIndexKey: as marcas do relógio são fixas
            key={k}
            d={`M${cx + (r - 6) * Math.sin(a)} ${cy - (r - 6) * Math.cos(a)} L${cx + (r - 2) * Math.sin(a)} ${cy - (r - 2) * Math.cos(a)}`}
            stroke="#0f1a33"
            strokeWidth="2"
          />
        )
      })}
      <path
        d={`M${cx} ${cy} L${cx + r * 0.5 * Math.sin(ah)} ${cy - r * 0.5 * Math.cos(ah)}`}
        stroke="#0f1a33"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d={`M${cx} ${cy} L${cx + r * 0.78 * Math.sin(am)} ${cy - r * 0.78 * Math.cos(am)}`}
        stroke={T.deep}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx={cx} cy={cy} r="3" fill="#0f1a33" />
    </g>
  )
}

function Linha({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_exp_tempo'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const inicio = config.inicio ?? 0
  const passo = config.passo ?? 15
  const n = config.blocos ?? 6
  const marco = config.marco ?? inicio + passo
  const antes = (marco - inicio) / passo
  const bw = (LX1 - LX0) / n
  const painel = useRef<HTMLDivElement>(null)
  const estreito = useLarguraMedida(painel) < 720
  const passos = play.andou
  const fim = passos >= n || marks.has('etapa-2')
  const [treme, setTreme] = useState<number | null>(null)
  const timers = useTemporizadores()
  const certa = disabled && play.resposta === inicio + passo * n - marco

  function andar() {
    if (parado) return
    if (passos >= n) {
      onSay(
        `A sessão terminou às ${aulaHora(inicio + passo * n)}. Quantos minutos vieram depois das ${aulaHora(marco)}?`,
      )
      return
    }
    const p = passos + 1
    const next = { ...play, andou: p }
    if (p === n) return decide(next)
    onPlay(next)
    onSay(
      p === antes
        ? `Até as ${aulaHora(marco)}: ${p * passo} minutos.`
        : `${p * passo} minutos. Agora são ${aulaHora(inicio + p * passo)}.`,
    )
  }
  function tocaBloco(i: number) {
    if (parado) return
    if (i === passos) return andar()
    if (i < passos) return onSay(`Esse pedaço já passou: ${passo} minutos.`)
    onSay('Ande um pedaço de cada vez.')
    setTreme(passos)
    timers.depois(() => setTreme(null), 900)
  }

  return (
    <div ref={painel} className="w-full min-w-0">
      <AreaX4 tema={T} altura={estreito ? 824 : undefined} label="A linha do tempo da sessão">
        <svg
          width="1152"
          height="160"
          viewBox="0 0 1152 160"
          aria-hidden="true"
          className="absolute top-0 left-0"
        >
          {Array.from({ length: n + 1 }, (_, i) => (
            <Relogio
              // biome-ignore lint/suspicious/noArrayIndexKey: um relógio por marca
              key={i}
              cx={LX0 + i * bw - 24}
              cy={70}
              r={estreito ? 47 : 32}
              minutos={inicio + i * passo}
            />
          ))}
        </svg>
        {Array.from({ length: n }, (_, i) => {
          const feito = i < passos
          const prox = i === passos
          const mk = treme === i || marks.has(`bloco-${i}`)
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: os pedaços são fixos
              key={i}
              type="button"
              aria-label={`Pedaço de ${passo} minutos${feito ? ', já passou' : ''}`}
              disabled={parado}
              onClick={() => tocaBloco(i)}
              style={{
                ...pos(Math.round(LX0 + i * bw + 3), 232, Math.round(bw - 6), 56),
                ...BALOO,
                border: 0,
                padding: 0,
                borderRadius: 14,
                cursor: 'pointer',
                fontSize: estreito ? 42 : 32,
                color: X4_COR.tinta,
                background: feito
                  ? i < antes
                    ? X4_COR.amarelo
                    : X4_COR.rosa
                  : prox
                    ? X4_COR.amareloClaro
                    : '#f4e6ee',
                boxShadow: mk
                  ? `0 0 0 4px ${X4_COR.vermelho}`
                  : prox && passos < n
                    ? `0 0 0 3px ${X4_COR.amarelo}`
                    : `inset 0 0 0 3px ${T.edge}`,
                animation: mk ? TREME_X4 : undefined,
              }}
            >
              {feito ? passo : ''}
            </button>
          )
        })}
        <span
          aria-hidden="true"
          style={{
            ...pos(Math.round(LX0 + antes * bw - 4), 192, 8, 140),
            borderRadius: 4,
            zIndex: 4,
            background: passos >= antes ? X4_COR.amarelo : T.edge,
            boxShadow: passos >= antes ? '0 0 0 4px rgba(255,192,46,.4)' : 'none',
          }}
        />
        {Array.from({ length: n + 1 }, (_, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: um horário por marca
            key={i}
            aria-hidden="true"
            style={{
              ...pos(Math.round(LX0 + i * bw - 73), 336, 146),
              ...BALOO,
              textAlign: 'center',
              fontSize: estreito ? 44 : 32,
              lineHeight: 1.1,
              color: i === antes && passos >= antes ? T.main : X4_COR.tinta,
            }}
          >
            {aulaHora(inicio + i * passo)}
          </span>
        ))}
        <span
          role="img"
          aria-label={`Marcador às ${aulaHora(inicio + passos * passo)}`}
          style={{
            ...pos(Math.round(LX0 + passos * bw - 26), 234, 52, 52),
            borderRadius: '50%',
            background: X4_COR.amarelo,
            boxShadow: '0 0 0 4px #0f1a33',
            zIndex: 6,
            pointerEvents: 'none',
            transition: 'left .25s ease',
          }}
        />
        <BotaoX4
          tema={T}
          label={`+${passo} min`}
          disabled={parado || fim}
          onClick={andar}
          style={{
            ...(estreito ? pos(105, 420, 452, 136) : pos(80, 420, 250, 100)),
            fontSize: estreito ? 62 : 40,
          }}
        >
          +{passo} min
        </BotaoX4>
        <div
          role="status"
          aria-label={`${passos * passo} minutos`}
          style={{
            ...(estreito ? pos(620, 420, 456, 136) : pos(360, 412, 250, 116)),
            borderRadius: 26,
            background: '#fff',
            boxShadow: `0 0 0 3px ${T.edge}`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span style={{ ...NUNITO, fontSize: estreito ? 38 : 20, color: T.deep }}>minutos</span>
          <span style={{ ...BALOO, fontSize: 60, color: T.main }}>{passos * passo}</span>
        </div>
        {fim ? (
          <>
            <span
              aria-hidden="true"
              style={{
                ...(estreito ? pos(90, 600, 1000) : pos(650, 397, 510)),
                textAlign: 'center',
                ...BALOO,
                fontSize: estreito ? 49 : 31,
                lineHeight: 1.1,
                color: X4_COR.tinta,
              }}
            >
              Minutos depois das {aulaHora(marco)}?
            </span>
            <CartasX4
              opcoes={config.cartas}
              escolha={play.resposta}
              marks={marks}
              certa={certa}
              disabled={parado}
              tema={T}
              largura={estreito ? 276 : 140}
              altura={estreito ? 155 : 110}
              fonte={estreito ? 78 : 56}
              gap={estreito ? 48 : 20}
              onPick={(resposta) => decide({ ...play, resposta })}
              style={estreito ? pos(138, 690) : pos(660, 456)}
            />
          </>
        ) : null}
      </AreaX4>
    </div>
  )
}

function Bolo() {
  return (
    <svg width="30" height="30" viewBox="0 0 48 48" aria-hidden="true">
      <path d="M24 4c3 4 3 7 0 8c-3-1-3-4 0-8z" fill="#ff8a3d" />
      <path d="M22 12h4v8h-4z" fill="#1b5cf3" />
      <rect
        x="8"
        y="20"
        width="32"
        height="12"
        rx="4"
        fill="#f8b4cf"
        stroke="#0f1a33"
        strokeWidth="3"
      />
      <rect
        x="4"
        y="31"
        width="40"
        height="13"
        rx="4"
        fill="#ffd666"
        stroke="#0f1a33"
        strokeWidth="3"
      />
    </svg>
  )
}

function Pino() {
  return (
    <svg width="30" height="35" viewBox="0 0 34 40" aria-hidden="true">
      <ellipse cx="17" cy="36" rx="12" ry="4" fill="rgba(15,26,51,.25)" />
      <path
        d="M9 34 Q 10 20 17 18 Q 24 20 25 34 Z"
        fill={T.mainCru}
        stroke="#0f1a33"
        strokeWidth="2.5"
      />
      <circle cx="17" cy="12" r="8" fill={T.mainCru} stroke="#0f1a33" strokeWidth="2.5" />
    </svg>
  )
}

function Calendario({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'aula_exp_tempo'>) {
  const decide = onDecide ?? onPlay
  const parado = disabled || mode === 'still'
  const hoje = config.hoje ?? 1
  const festa = config.festa ?? hoje + 1
  const primeiro = config.primeiro ?? 0
  const total = config.dias ?? 31
  const dia = hoje + play.andou
  const chegou = dia >= festa || marks.has('etapa-2')
  const painel = useRef<HTMLDivElement>(null)
  const estreito = useLarguraMedida(painel) < 720
  // A última semana pode ser a sexta. Reserve a linha abaixo dela para o toque e as cartas.
  const controlesY = CAL_Y + Math.ceil((primeiro + total) / 7) * CH + 16
  const [treme, setTreme] = useState<number | null>(null)
  const timers = useTemporizadores()
  const cell = (d: number) => {
    const k = d - 1 + primeiro
    return { x: CAL_X + (k % 7) * CW, y: CAL_Y + Math.floor(k / 7) * CH }
  }

  function andar() {
    if (parado) return
    if (dia >= festa) {
      onSay('Chegou na festa! Quantos dias até a festa?')
      return
    }
    const next = { ...play, andou: play.andou + 1 }
    if (dia + 1 === festa) return decide(next)
    onPlay(next)
    onSay(`${next.andou} ${next.andou === 1 ? 'movimento' : 'movimentos'}.`)
  }
  function tocaDia(d: number) {
    if (parado) return
    if (d === dia + 1 && dia < festa) return andar()
    if (d === dia) return onSay('O marcador está aqui. Toque na casa seguinte.')
    if (d < dia)
      return onSay(d === hoje ? 'Aqui é hoje: a casa de partida.' : 'Por aqui já passou.')
    if (dia >= festa) return onSay(`A festa é no dia ${festa}. Já chegou!`)
    onSay('Ande uma casa por vez: um dia de cada vez.')
    setTreme(dia + 1)
    timers.depois(() => setTreme(null), 900)
  }
  const pino = cell(dia)

  return (
    <div ref={painel}>
      <AreaX4
        tema={T}
        label="O calendário do mês"
        largura={estreito ? 624 : undefined}
        altura={estreito ? controlesY - 112 + 140 : undefined}
      >
        {DIAS.map((nome, i) => (
          <span
            key={nome}
            aria-hidden="true"
            style={{
              ...pos(CAL_X + i * CW, 132, CW - 6, 36),
              ...NUNITO,
              borderRadius: 10,
              background: T.main,
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
              fontSize: estreito ? 23 : 18,
            }}
          >
            {nome}
          </span>
        ))}
        {Array.from({ length: total }, (_, i) => {
          const d = i + 1
          const p = cell(d)
          const passou = d > hoje && d <= dia
          const mk = treme === d || marks.has(`dia-${d}`)
          return (
            <button
              key={d}
              type="button"
              aria-label={`Dia ${d}${d === hoje ? ', hoje' : ''}${d === festa ? ', festa' : ''}`}
              disabled={parado}
              onClick={() => tocaDia(d)}
              style={{
                ...pos(p.x, p.y, 76, 64),
                border: 0,
                padding: 0,
                borderRadius: 12,
                cursor: 'pointer',
                background:
                  d === hoje
                    ? X4_COR.amareloClaro
                    : passou
                      ? '#fde1ee'
                      : d === festa
                        ? '#e6f6ff'
                        : '#fff',
                boxShadow: mk
                  ? `0 0 0 4px ${X4_COR.vermelho}`
                  : d === hoje
                    ? `0 0 0 3px ${X4_COR.amarelo}`
                    : d === dia + 1 && dia < festa && !parado
                      ? `0 0 0 3px ${T.main}`
                      : `0 0 0 2px ${T.edge}`,
                animation: mk ? TREME_X4 : undefined,
              }}
            >
              <span
                aria-hidden="true"
                className="absolute"
                style={{
                  ...BALOO,
                  left: 6,
                  top: 2,
                  fontSize: estreito ? 30 : 24,
                  lineHeight: 1.2,
                  color: X4_COR.tinta,
                }}
              >
                {d}
              </span>
              {passou ? (
                <span
                  aria-hidden="true"
                  className="fg-pop absolute"
                  style={{
                    ...BALOO,
                    right: 4,
                    bottom: 4,
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    background: X4_COR.laranjaPeca,
                    color: '#fff',
                    fontSize: estreito ? 21 : 17,
                    lineHeight: '26px',
                    textAlign: 'center',
                  }}
                >
                  {d - hoje}
                </span>
              ) : null}
              {d === festa ? (
                <span aria-hidden="true" className="absolute" style={{ left: 4, bottom: 2 }}>
                  <Bolo />
                </span>
              ) : null}
              {d === hoje ? (
                <span
                  aria-hidden="true"
                  className="absolute"
                  style={{
                    ...NUNITO,
                    left: 4,
                    bottom: 2,
                    fontSize: estreito ? 22 : 13,
                    color: T.main,
                  }}
                >
                  hoje
                </span>
              ) : null}
            </button>
          )
        })}
        <span
          aria-hidden="true"
          style={{
            ...pos(pino.x + 44, pino.y + 2, 30, 35),
            zIndex: 8,
            pointerEvents: 'none',
            transition: 'left .25s ease, top .25s ease',
          }}
        >
          <Pino />
        </span>
        {!(estreito && chegou) && (
          <BotaoX4
            tema={T}
            label="+1 dia"
            disabled={parado}
            onClick={andar}
            style={{
              ...(estreito ? pos(156, controlesY, 360, 110) : pos(690, 170, 280, 100)),
              fontSize: 38,
            }}
          >
            +1 dia
          </BotaoX4>
        )}
        {chegou ? (
          <>
            <span
              aria-hidden="true"
              style={{
                ...(estreito ? pos(52, controlesY + 35, 228) : pos(690, 330, 460)),
                ...BALOO,
                fontSize: 30,
                lineHeight: 1.1,
                color: X4_COR.tinta,
              }}
            >
              quantos dias?
            </span>
            <CartasX4
              opcoes={config.cartas}
              escolha={play.resposta}
              marks={marks}
              certa={disabled && play.resposta === festa - hoje}
              disabled={parado}
              tema={T}
              largura={estreito ? 144 : 150}
              altura={estreito ? 104 : 120}
              gap={24}
              onPick={(resposta) => decide({ ...play, resposta })}
              style={estreito ? pos(304, controlesY) : pos(690, 390)}
            />
          </>
        ) : null}
      </AreaX4>
    </div>
  )
}
