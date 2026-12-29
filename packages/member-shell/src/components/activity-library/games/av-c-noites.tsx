'use client'

import { faiscaNeighborDays, faiscaNumberWord } from '@sistemazero/core/activity-games'
import { useEffect, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import { ZappyStill } from '../../lesson-ui/mascot'
import {
  AcheiTodos,
  AVC_RITMO,
  Bloco,
  CartasNumero,
  COR,
  capital,
  em,
  lugar,
  naDoDia,
  nomeDoDia,
  PlacaDia,
  px,
  Raiz,
} from './av-c-comum'
import type { FaiscaAvGameProps } from './faisca-av-kit'

/**
 * 09 · Quantas noites faltam? A faixa de dias (as placas da roda) com as luas entre eles.
 * `noites`: tocar nas luas entre hoje e o dia da festa e escolher a carta. `vizinhos`: marcar os
 * dois dias vizinhos do sábado, um antes e um depois (Achei todos). `dia` (o brinquedo do cartão): ontem já
 * marcado; tocar no hoje, no amanhã e no depois de amanhã.
 */

const LUA = 'M15.5 3.5a8.5 8.5 0 1 0 5 13.6A7 7 0 0 1 15.5 3.5z'
const LARGURA = 1104
const ESTREITO = 600
const PASSO = 136
const PLACA = { w: 120, h: 104 }
const TAGS = ['hoje', 'amanhã', 'depois de amanhã'] as const

function Praia({ tamanho = 64 }: Readonly<{ tamanho?: number }>) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" style={{ width: px(tamanho), height: px(tamanho) }}>
      <circle cx="38" cy="10" r="7" fill="#ffc02e" />
      <path
        d="M6 24a18 14 0 0 1 36 0z"
        fill="#f368a6"
        stroke="#0f1a33"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M18 24a6 14 0 0 1 12 0" fill="#fff" stroke="#0f1a33" strokeWidth="2" />
      <path d="M24 10v30" stroke="#0f1a33" strokeWidth="3" strokeLinecap="round" />
      <path d="M2 42q11-6 22 0t22 0v6H2z" fill="#ffd666" stroke="#b98100" strokeWidth="2" />
    </svg>
  )
}

function Bolo() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" style={{ width: px(64), height: px(64) }}>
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
        strokeWidth="2.5"
      />
      <rect
        x="4"
        y="31"
        width="40"
        height="13"
        rx="4"
        fill="#ffd666"
        stroke="#0f1a33"
        strokeWidth="2.5"
      />
      <path d="M8 26q4 4 8 0t8 0 8 0 8 0" stroke="#fff" strokeWidth="2.5" fill="none" />
    </svg>
  )
}

/** A etiqueta em cima da placa (hoje, ontem, amanhã…). */
function Etiqueta({ texto, cor }: Readonly<{ texto: string; cor: string }>) {
  return (
    <span
      aria-hidden="true"
      style={{
        position: 'absolute',
        left: '50%',
        top: px(-26),
        transform: 'translateX(-50%)',
        whiteSpace: 'nowrap',
        padding: `${px(2)} ${px(12)}`,
        borderRadius: 999,
        background: cor,
        color: '#fff',
        fontWeight: 900,
        fontSize: px(18),
        fontFamily: 'Nunito, sans-serif',
      }}
    >
      {texto}
    </span>
  )
}

export function NoitesGameC({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
  round,
}: FaiscaAvGameProps<'noites'>) {
  const still = mode === 'still'
  const travado = disabled || still
  const n = config.days.length
  const x0 = (LARGURA - (n * PASSO - (PASSO - PLACA.w))) / 2
  const xDe = (pos: number) => x0 + pos * PASSO
  // Tela estreita: a faixa em duas linhas (a lua do fim da linha fica na ponta).
  const porLinha = Math.ceil(n / 2)
  const x0e = (ESTREITO - (porLinha * PASSO - (PASSO - PLACA.w) + 46)) / 2
  const linhaE = config.ask === 'noites' ? 330 : 230
  const xE = (pos: number) => x0e + (pos % porLinha) * PASSO
  const yE = (pos: number) => Math.floor(pos / porLinha) * linhaE
  /** O lugar de uma peça presa à placa `pos` (dx, dy a partir do canto da placa). */
  const naPlaca = (pos: number, dx: number, dy: number, w?: number, h?: number) =>
    lugar(xDe(pos) + dx, yPlaca + dy, xE(pos) + dx, yPlaca + yE(pos) + dy, w, h)
  /** Uma faixa de largura toda, logo abaixo da última linha de placas. */
  const abaixo = (dy: number) => {
    const l = lugar(0, yPlaca + dy, 0, yPlaca + yE(n - 1) + dy)
    return { className: l.className, style: { ...l.style, width: '100%' } }
  }
  const [treme, setTreme] = useState<string | null>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const depois = (ms: number, fn: () => void) => {
    timers.current.push(setTimeout(fn, ms))
  }
  const tremer = (chave: string) => {
    setTreme(chave)
    depois(500, () => setTreme(null))
  }
  const yPlaca = 104
  const dia = (pos: number) => config.days[pos] ?? 0
  const Dia = (pos: number) => capital(nomeDoDia(dia(pos)))

  // ── noites: a carta que o servidor marcou mostra os dias (contou os dias) ou as luas ────────
  const noites = (config.event ?? 0) - config.today
  const cartaErrada = [...marks].find((mark) => mark.startsWith('carta-'))
  const errada = cartaErrada ? Number(cartaErrada.slice('carta-'.length)) : null
  const mostra = errada === null ? null : errada > noites ? 'dias' : 'luas'

  function tocarLua(k: number) {
    if (k < config.today || k >= (config.event ?? 0)) {
      tremer(`l${k}`)
      onSay('Essa noite não fica entre hoje e o aniversário.')
      return
    }
    if (play.moons.includes(k)) {
      onSay('Essa noite já contou!')
      return
    }
    const moons = [...play.moons, k]
    onPlay({ ...play, moons })
    onSay(String(moons.length))
    if (moons.length === noites)
      depois(AVC_RITMO.fala, () =>
        onSay(`Contou ${faiscaNumberWord(moons.length, true)} noites! Agora toque na carta.`),
      )
  }

  // ── vizinhos: marcar o dia antes e o dia depois ──────────────────────────────────────────────
  const certos = config.ask === 'vizinhos' ? faiscaNeighborDays(config) : []
  function marcarVizinho(pos: number) {
    if (pos === config.today) {
      onSay(`${naDoDia(dia(pos))} não é. O passeio é um dia antes ou um dia depois.`)
      return
    }
    if (play.marked.includes(pos)) {
      if (!certos.includes(pos)) {
        // O dia errado marcado sai com um toque.
        onPlay({ ...play, marked: play.marked.filter((item) => item !== pos) })
        return
      }
      tremer(`d${pos}`)
      onSay('Esse já tem!')
      return
    }
    const marked = [...play.marked, pos]
    const achados = marked.filter((item) => certos.includes(item))
    if (!certos.includes(pos)) {
      tremer(`d${pos}`)
      onPlay({ ...play, marked })
      return
    }
    onPlay({ ...play, marked })
    if (achados.length < certos.length)
      onSay(
        `${Dia(pos)} é um dia ${pos < config.today ? 'antes' : 'depois'}. Esse serve! Qual é o outro?`,
      )
  }

  // ── dia (o brinquedo do cartão): ontem já está; hoje, amanhã, depois de amanhã ─────────────
  const passos = Math.min(config.steps ?? 0, TAGS.length)
  const feitos = play.marked
  function andar(pos: number) {
    const k = feitos.length
    if (k >= passos) return
    const alvo = config.today + 1 + k
    if (pos === alvo) {
      const marked = [...feitos, pos]
      onPlay({ ...play, marked })
      onSay(`${capital(TAGS[k] ?? '')}: ${nomeDoDia(dia(pos))}.`)
      if (marked.length === passos)
        depois(AVC_RITMO.fala + 200, () =>
          onSay(`Achou o ${TAGS[passos - 1]}! Agora escolha no cartão.`),
        )
      return
    }
    tremer(`d${pos}`)
    if (pos === config.today)
      onSay(`${capital(nomeDoDia(dia(pos)))} foi ontem. Toque no dia seguinte.`)
    else if (feitos.includes(pos)) onSay('Esse já tem!')
    else if (pos < alvo) onSay('Esse dia já passou.')
    else
      onSay(
        [
          'Hoje vem logo depois de ontem.',
          'Amanhã vem logo depois de hoje.',
          'Depois de amanhã vem logo depois de amanhã.',
        ][k] ?? '',
      )
  }

  const ask = config.ask
  const zappyPos =
    ask === 'noites' ? config.today : ask === 'dia' ? (feitos.at(-1) ?? config.today) : null
  const altura = ask === 'noites' ? 488 : ask === 'vizinhos' ? 470 : 420
  const alturaE = ask === 'noites' ? 820 : ask === 'vizinhos' ? 720 : 800

  const placas = config.days.map((day, pos) => {
    let tag: { texto: string; cor: string } | null = null
    let anel = 'none'
    let opaco = false
    let icone: 'praia' | 'bolo' | null = null
    let rotulo = Dia(pos)
    if (ask === 'noites') {
      if (pos === config.today) tag = { texto: 'hoje', cor: COR.tinta }
      if (pos === config.event) {
        icone = 'bolo'
        rotulo += ', o aniversário'
      }
      if (mostra === 'dias' && pos >= config.today && pos <= (config.event ?? 0))
        anel = `0 0 0 6px ${COR.vermelho}`
      else if (pos === config.today) anel = `0 0 0 5px ${COR.amarelo}`
    } else if (ask === 'vizinhos') {
      const marcado = play.marked.includes(pos)
      if (marcado && certos.includes(pos)) icone = 'praia'
      if (pos === config.today) {
        anel = `0 0 0 5px ${COR.amarelo}`
        rotulo += ', não é o dia do passeio'
      } else if (marcado) {
        const certo = certos.includes(pos)
        anel = `0 0 0 6px ${certo ? COR.verde : COR.vermelho}`
        rotulo += certo ? ', marcado' : ', marcado, não serve'
      }
      if (marks.has(`dia-${pos}`)) anel = `0 0 0 6px ${COR.vermelho}`
    } else {
      if (pos === config.today) {
        tag = { texto: 'ontem', cor: '#46536e' }
        opaco = true
      }
      const k = feitos.indexOf(pos)
      if (k >= 0) {
        tag = { texto: TAGS[k] ?? '', cor: COR.ilha }
        anel = `0 0 0 6px ${COR.ilha}`
      }
    }
    if (tag) rotulo += `, ${tag.texto}`
    const tocar = () => {
      if (ask === 'noites') onSay(`${Dia(pos)}. Toque nas luas!`)
      else if (ask === 'vizinhos') marcarVizinho(pos)
      else andar(pos)
    }
    return (
      // biome-ignore lint/suspicious/noArrayIndexKey: a posição na faixa é a placa
      <div key={`${pos}-${day}`}>
        {icone ? (
          <span
            aria-hidden="true"
            className={cn('avc-aparece', naPlaca(pos, 0, -92).className)}
            style={{
              ...naPlaca(pos, 0, -92, PLACA.w).style,
              display: 'flex',
              justifyContent: 'center',
            }}
          >
            {icone === 'praia' ? <Praia /> : <Bolo />}
          </span>
        ) : null}
        <button
          type="button"
          aria-label={rotulo}
          aria-pressed={ask === 'vizinhos' ? play.marked.includes(pos) : undefined}
          disabled={travado}
          onClick={tocar}
          className={cn('avc-btn3d avc-p', treme === `d${pos}` && 'avc-treme')}
          style={{
            ...naPlaca(pos, 0, 0, PLACA.w, PLACA.h).style,
            border: 0,
            padding: 0,
            borderRadius: px(26),
            background: 'transparent',
            boxShadow: anel,
            opacity: opaco ? 0.75 : 1,
          }}
        >
          <PlacaDia day={day} largura={PLACA.w} altura={PLACA.h} raio={26} icone={40} fonte={24} />
          {tag ? <Etiqueta texto={tag.texto} cor={tag.cor} /> : null}
        </button>
      </div>
    )
  })

  const luas =
    ask !== 'noites'
      ? null
      : Array.from({ length: n - 1 }, (_, k) => {
          const acesa = play.moons.includes(k)
          const pisca = mostra === 'luas' && k >= config.today && k < (config.event ?? 0) && !acesa
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: a lua é a noite entre duas placas
              key={k}
              type="button"
              aria-label={`Noite de ${nomeDoDia(dia(k))} para ${nomeDoDia(dia(k + 1))}${acesa ? ', contada' : ''}`}
              aria-pressed={acesa}
              disabled={travado}
              onClick={() => tocarLua(k)}
              className={cn(
                'avc-btn3d avc-p',
                treme === `l${k}` ? 'avc-treme' : pisca ? 'avc-pisca3' : undefined,
              )}
              style={{
                ...naPlaca(k, PLACA.w + (PASSO - PLACA.w) / 2 - 43, 127, 86, 86).style,
                border: 0,
                padding: 0,
                borderRadius: '50%',
                background: acesa ? COR.tinta : '#e3e8f0',
                boxShadow: acesa
                  ? `0 0 0 4px ${COR.amarelo}`
                  : pisca
                    ? `0 0 0 5px ${COR.amarelo}`
                    : `0 0 0 3px ${COR.linha}`,
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" style={{ width: px(44), height: px(44) }}>
                <path
                  d={LUA}
                  fill={acesa ? '#ffd666' : '#fff'}
                  stroke={acesa ? '#ffd666' : '#9fb3c8'}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </svg>
              {acesa ? (
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    right: px(-8),
                    top: px(-8),
                    width: px(34),
                    height: px(34),
                    borderRadius: '50%',
                    background: COR.amarelo,
                    color: COR.tinta,
                    fontWeight: 800,
                    fontSize: px(22),
                    lineHeight: px(34),
                    textAlign: 'center',
                  }}
                >
                  {play.moons.indexOf(k) + 1}
                </span>
              ) : null}
            </button>
          )
        })

  const achados =
    ask !== 'vizinhos'
      ? []
      : [...play.marked]
          .filter((pos) => certos.includes(pos))
          .sort((a, b) => a - b)
          .map((pos) => [Math.min(pos, config.today), Math.max(pos, config.today)] as const)

  return (
    <Raiz>
      <Bloco
        largura={LARGURA}
        altura={altura}
        estreito={{ largura: ESTREITO, altura: alturaE }}
        rotulo="Faixa dos dias"
        papel="group"
      >
        {zappyPos !== null ? (
          <span
            aria-hidden="true"
            className="avc-p"
            style={{
              ...naPlaca(zappyPos, 22, -106, 76, 76).style,
              zIndex: 3,
              transition: 'left .35s ease, top .35s ease',
            }}
          >
            <ZappyStill expression="happy" className="size-full" />
          </span>
        ) : null}
        {placas}
        {luas}
        {ask === 'noites' && mode === 'play' ? (
          <div
            className="avc-p"
            style={{ ...abaixo(238).style, display: 'flex', justifyContent: 'center' }}
          >
            <CartasNumero
              opcoes={config.options ?? []}
              valor={play.answer}
              disabled={travado}
              marks={marks}
              tamanho={136}
              onPick={(answer) => (onDecide ?? onPlay)({ ...play, answer })}
            />
          </div>
        ) : null}
        {ask === 'vizinhos' ? (
          <>
            <div
              role="group"
              aria-label="Dias achados"
              className="avc-p"
              style={{
                ...abaixo(150).style,
                display: 'flex',
                justifyContent: 'center',
                gap: px(28),
              }}
            >
              {achados.map(([a, b]) => (
                <div
                  key={`${a}-${b}`}
                  role="img"
                  aria-label={`${nomeDoDia(dia(a))} e ${nomeDoDia(dia(b))}`}
                  className="avc-aparece"
                  style={{
                    width: px(236),
                    height: px(120),
                    borderRadius: px(26),
                    background: '#fff',
                    boxShadow: `0 0 0 3px ${COR.verde}, 0 6px 0 3px ${COR.verdeEscuro}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: px(8),
                  }}
                >
                  <PlacaDia day={dia(a)} largura={96} altura={84} raio={20} icone={30} fonte={20} />
                  <PlacaDia day={dia(b)} largura={96} altura={84} raio={20} icone={30} fonte={20} />
                </div>
              ))}
              {certos.slice(achados.length).map((pos) => (
                <div
                  key={`falta-${pos}`}
                  role="img"
                  aria-label="Falta achar um dia"
                  style={{
                    width: px(236),
                    height: px(120),
                    borderRadius: px(26),
                    background: '#fff',
                    boxShadow: `0 0 0 3px ${COR.linha}`,
                    display: 'grid',
                    placeItems: 'center',
                    fontWeight: 800,
                    fontSize: px(48),
                    color: COR.ilha,
                  }}
                >
                  ?
                </div>
              ))}
            </div>
            {mode === 'play' ? (
              <div
                className="avc-p"
                style={{
                  ...abaixo(290).style,
                  display: 'flex',
                  justifyContent: 'flex-end',
                  paddingRight: px(16),
                }}
              >
                <AcheiTodos round={round} disabled={travado} />
              </div>
            ) : null}
          </>
        ) : null}
        {ask === 'dia' ? (
          <div
            role="group"
            aria-label="Ontem, hoje, amanhã e depois de amanhã"
            className="avc-p"
            style={{
              ...abaixo(148).style,
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: px(14),
            }}
          >
            {['ontem', ...TAGS.slice(0, passos)].map((tag, k) => {
              const pos = k === 0 ? config.today : feitos[k - 1]
              return (
                <div
                  key={tag}
                  style={{ position: 'relative', width: px(170), height: px(150) }}
                  role="img"
                  aria-label={`${capital(tag)}: ${pos === undefined ? 'falta achar' : nomeDoDia(dia(pos))}`}
                >
                  <span
                    style={{
                      position: 'absolute',
                      left: px(-10),
                      right: px(-10),
                      top: 0,
                      textAlign: 'center',
                      whiteSpace: 'nowrap',
                      fontWeight: 800,
                      fontSize: px(22),
                      color: COR.escura,
                    }}
                  >
                    {tag}
                  </span>
                  <span
                    style={{ ...em(37, 40, 96, 84) }}
                    className={pos === undefined ? undefined : 'avc-aparece'}
                  >
                    {pos === undefined ? (
                      <span
                        style={{
                          display: 'grid',
                          placeItems: 'center',
                          width: '100%',
                          height: '100%',
                          borderRadius: px(20),
                          background: '#fff',
                          boxShadow: `0 0 0 3px ${COR.linha}`,
                          fontWeight: 800,
                          fontSize: px(48),
                          color: COR.ilha,
                        }}
                      >
                        ?
                      </span>
                    ) : (
                      <PlacaDia
                        day={dia(pos)}
                        largura={96}
                        altura={84}
                        raio={20}
                        icone={30}
                        fonte={20}
                      />
                    )}
                  </span>
                </div>
              )
            })}
          </div>
        ) : null}
      </Bloco>
    </Raiz>
  )
}

/** A figura do cartão (ontem → hoje? → amanhã? → depois de amanhã?), como no canvas. */
export function NoitesCartaoFigura({ ontem, passos }: Readonly<{ ontem: number; passos: number }>) {
  const tags = ['ontem', ...TAGS.slice(0, passos)]
  return (
    <Raiz>
      <Bloco
        largura={1104}
        altura={262}
        estreito={{ largura: 600 }}
        papel="img"
        rotulo={`Ontem foi ${nomeDoDia(ontem)}. ${tags
          .slice(1)
          .map(capital)
          .join(', ')} estão escondidos.`}
        style={{
          borderRadius: px(22),
          background: COR.fundo,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'center',
          gap: px(22),
          padding: px(16),
        }}
      >
        {tags.map((tag, k) => {
          const ultimo = k === tags.length - 1
          return (
            <div key={tag} style={{ display: 'flex', alignItems: 'center', gap: px(22) }}>
              <div style={{ position: 'relative', width: px(190), height: px(200) }}>
                <span
                  style={{
                    position: 'absolute',
                    left: px(-20),
                    right: px(-20),
                    top: 0,
                    textAlign: 'center',
                    whiteSpace: 'nowrap',
                    fontWeight: 800,
                    fontSize: px(28),
                    color: COR.escura,
                  }}
                >
                  {tag}
                </span>
                <span style={{ ...em(23, 54, 144, 130) }}>
                  {k === 0 ? (
                    <PlacaDia
                      day={ontem}
                      largura={144}
                      altura={130}
                      raio={30}
                      icone={56}
                      fonte={30}
                    />
                  ) : (
                    <span
                      style={{
                        display: 'grid',
                        placeItems: 'center',
                        width: '100%',
                        height: '100%',
                        borderRadius: px(30),
                        background: ultimo ? COR.amareloClaro : '#fff',
                        boxShadow: `0 0 0 4px ${ultimo ? COR.amarelo : COR.linha}`,
                        fontWeight: 800,
                        fontSize: px(72),
                        color: COR.ilha,
                      }}
                    >
                      ?
                    </span>
                  )}
                </span>
              </div>
              {ultimo ? null : (
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  style={{ width: px(40), height: px(40) }}
                >
                  <path
                    d="M5 12h12M12 6l6 6-6 6"
                    stroke={COR.ilha}
                    strokeWidth="3.4"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </div>
          )
        })}
      </Bloco>
    </Raiz>
  )
}
