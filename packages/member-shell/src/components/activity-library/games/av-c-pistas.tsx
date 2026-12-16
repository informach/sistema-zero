'use client'

import {
  type FaiscaGameConfigOf,
  type FaiscaMonster,
  type FaiscaMonsterClue,
  faiscaHouseClueHolds,
  faiscaHouseClueSpeech,
  faiscaMonstersLeft,
  faiscaNumberWord,
} from '@sistemazero/core/activity-games'
import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import {
  ANEL,
  ANEL_AMARELO,
  ANEL_CINZA,
  ANEL_VERDE,
  ANEL_VERMELHO,
  Bloco,
  BotaoGrande,
  COR,
  capital,
  circ,
  type Forma,
  Formas,
  formasDe,
  type ItemDeCasa,
  lugar,
  nomeDe,
  px,
  Raiz,
  Selo,
} from './av-c-comum'
import { type FaiscaAvGameProps, PlacaDoZappy, placaAberta, useGuardarJeito } from './faisca-av-kit'
import { useFaiscaDrag } from './faisca-game-kit'

/**
 * 10 · A pista que falta. Rodada 1 (`pistas` com `choose`): adivinhar o monstrinho do Zappy com
 * poucas perguntas. Rodadas 2 e 3 (`casas`): a placa do Zappy e dois jeitos que cumprem a pista
 * (criar); as cadeiras perto da janela (o brinquedo do cartão).
 */

function useDepois() {
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  return (ms: number, fn: () => void) => {
    timers.current.push(setTimeout(fn, ms))
  }
}

// ── Rodada 1: os monstrinhos e as perguntas ──────────────────────────────────────────────

const MONSTRO_COR: Record<FaiscaMonster['color'], readonly [string, string]> = {
  azul: ['#4f7dff', '#1343b8'],
  rosa: ['#f37fb4', '#b0346d'],
  verde: ['#4cc38a', '#0a6e3c'],
}

function formasDoMonstro(monstro: FaiscaMonster): Forma[] {
  const [cor, traco] = MONSTRO_COR[monstro.color]
  const formas: Forma[] = []
  if (monstro.horns)
    formas.push({ d: 'M30 40 L22 8 L44 32 Z M70 40 L78 8 L56 32 Z', f: '#ffd666', s: '#b98100' })
  formas.push(
    { d: 'M16 92 C 8 60, 18 30, 50 28 C 82 30, 92 60, 84 92 Z', f: cor, s: traco },
    { d: 'M24 92 v6 h14 v-6z M62 92 v6 h14 v-6z', f: cor, s: traco },
  )
  if (monstro.eyes === 1)
    formas.push(
      { d: circ(50, 54, 14), f: '#fff', s: COR.tinta },
      { d: circ(50, 56, 6), f: COR.tinta, s: COR.tinta },
    )
  else
    formas.push(
      { d: circ(38, 54, 11) + circ(62, 54, 11), f: '#fff', s: COR.tinta },
      { d: circ(40, 56, 5) + circ(60, 56, 5), f: COR.tinta, s: COR.tinta },
    )
  formas.push({ d: 'M38 74 q12 10 24 0', f: 'none', s: COR.tinta })
  return formas
}

function nomeDoMonstro(monstro: FaiscaMonster, olhosVariam: boolean): string {
  const olhos = olhosVariam ? (monstro.eyes === 1 ? ', de um olho só' : ', de dois olhos') : ''
  return `Monstrinho ${monstro.color} ${monstro.horns ? 'com chifre' : 'sem chifre'}${olhos}`
}

/** A pergunta que a pista vira: o texto, o desenho e a resposta do Zappy. */
function pergunta(clue: FaiscaMonsterClue) {
  const olhos = clue.eyes === 1 ? 'um olho só' : 'dois olhos'
  switch (clue.about) {
    case 'chifres':
      return {
        texto: 'Tem chifre?',
        d: 'M10 40 C 12 24, 22 10, 38 6 C 30 16, 26 28, 28 40 Z',
        f: '#ffd666',
        d2: '',
        resposta: clue.yes ? 'Sim, tem chifre!' : 'Não, não tem chifre.',
      }
    case 'cor':
      return {
        texto: `É ${clue.color}?`,
        d: 'M24 4 C 34 18, 40 26, 40 32 A 16 16 0 0 1 8 32 C 8 26, 14 18, 24 4 Z',
        f: MONSTRO_COR[clue.color ?? 'azul'][0],
        d2: '',
        resposta: clue.yes ? `Sim, é ${clue.color}!` : `Não, não é ${clue.color}.`,
      }
    case 'olhos':
      return {
        texto: `Tem ${olhos}?`,
        d: 'M4 24 C 14 8, 34 8, 44 24 C 34 40, 14 40, 4 24 Z',
        f: '#fff',
        d2: circ(24, 24, 8),
        resposta: clue.yes ? `Sim, tem ${olhos}!` : `Não, não tem ${olhos}.`,
      }
    default:
      return {
        texto: 'Tem boca?',
        d: 'M6 18 C 12 42, 36 42, 42 18 Z',
        f: '#e0567a',
        d2: 'M14 20h20v5H14z',
        resposta: clue.yes ? 'Sim, tem boca.' : 'Não, não tem boca.',
      }
  }
}

export function PistasGameC({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: FaiscaAvGameProps<'pistas'>) {
  const travado = disabled || mode === 'still'
  const asked = play.asked ?? []
  const limite = config.choose ?? 2
  const restam = faiscaMonstersLeft(config, asked)
  const fora = (id: string) => !restam.some((item) => item.id === id)
  const olhosVariam = new Set(config.monsters.map((item) => item.eyes)).size > 1
  const [treme, setTreme] = useState<string | null>(null)
  const depois = useDepois()
  const tremer = (chave: string) => {
    setTreme(chave)
    depois(500, () => setTreme(null))
  }
  const palavra = faiscaNumberWord(limite, true)

  function perguntar(clue: FaiscaMonsterClue) {
    if (asked.includes(clue.id)) {
      onSay('Essa já foi! Escolha outra.')
      return
    }
    if (restam.length === 1) {
      onSay('Já sobrou um só! Toque nele.')
      return
    }
    if (asked.length >= limite) {
      tremer(`q-${clue.id}`)
      onSay(`Só ${palavra} perguntas! Toque em Recomeçar.`)
      return
    }
    const novas = [...asked, clue.id]
    const sobram = faiscaMonstersLeft(config, novas)
    const crossed = config.monsters
      .filter((item) => !sobram.some((other) => other.id === item.id))
      .map((item) => item.id)
    onPlay({ ...play, asked: novas, crossed, pick: null })
    const resposta = pergunta(clue).resposta
    if (sobram.length === restam.length)
      onSay(
        `${resposta} Essa pergunta não tirou ninguém!${novas.length >= limite ? ' Toque em Recomeçar.' : ''}`,
      )
    else if (sobram.length === 1) onSay(`${resposta} Sobrou um! Toque nele.`)
    else if (novas.length >= limite)
      onSay(`${resposta} Acabaram as perguntas e sobraram ${sobram.length}. Toque em Recomeçar.`)
    else onSay(`${resposta} Sobraram ${sobram.length}. Mais uma pergunta.`)
  }

  function escolher(monstro: FaiscaMonster) {
    // No brinquedo, o Zappy responde aqui mesmo; na rodada, a escolha confere.
    if (mode === 'toy' || !onDecide) {
      if (fora(monstro.id)) {
        tremer(`m-${monstro.id}`)
        onSay('Esse saiu!')
      } else if (restam.length > 1) {
        tremer(`m-${monstro.id}`)
        onSay(`Ainda sobram ${restam.length}. Faça uma pergunta.`)
      } else onSay('Isso! Esse é o monstrinho do Zappy.')
      if (!onDecide) onPlay({ ...play, pick: monstro.id })
      return
    }
    onDecide({ ...play, pick: monstro.id })
  }

  return (
    <Raiz>
      <Bloco largura={1104} estreito={{ largura: 600 }}>
        <div
          role="group"
          aria-label="Monstrinhos"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: px(36),
            padding: `${px(12)} 0 ${px(50)}`,
          }}
        >
          {config.monsters.map((monstro) => {
            const saiu = fora(monstro.id)
            const errado = marks.has(monstro.id) && play.pick === monstro.id
            const certo = !saiu && restam.length === 1
            return (
              <button
                key={monstro.id}
                type="button"
                aria-label={`${nomeDoMonstro(monstro, olhosVariam)}${saiu ? ', saiu' : ''}`}
                disabled={travado}
                onClick={() => escolher(monstro)}
                className={cn('avc-btn3d', (treme === `m-${monstro.id}` || errado) && 'avc-treme')}
                style={{
                  width: px(200),
                  height: px(200),
                  border: 0,
                  padding: 0,
                  borderRadius: px(34),
                  background: '#fff',
                  boxShadow: errado ? ANEL_VERMELHO : certo ? ANEL_AMARELO : ANEL_CINZA,
                  opacity: saiu ? 0.35 : 1,
                  filter: saiu ? 'grayscale(1)' : 'none',
                  transition: 'opacity .4s ease, filter .4s ease',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <Formas formas={formasDoMonstro(monstro)} tamanho={170} />
              </button>
            )
          })}
        </div>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            alignItems: 'center',
            gap: px(24),
            paddingBottom: px(20),
          }}
        >
          <div
            role="img"
            aria-label={`Perguntas que ainda pode fazer: ${Math.max(limite - asked.length, 0)}`}
            style={{
              width: px(150),
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: px(10),
            }}
          >
            <div style={{ display: 'flex', gap: px(12) }}>
              {Array.from({ length: limite }, (_, k) => {
                const gasta = k < asked.length
                return (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: as fichas são só uma contagem
                    key={k}
                    style={{
                      width: px(60),
                      height: px(60),
                      borderRadius: '50%',
                      background: gasta ? '#e3e8f0' : COR.ilha,
                      boxShadow: gasta ? 'none' : `0 ${px(5)} 0 ${COR.escura}`,
                      display: 'grid',
                      placeItems: 'center',
                      fontWeight: 800,
                      fontSize: px(36),
                      color: gasta ? '#9fb3c8' : '#fff',
                      transition: 'background .3s ease',
                    }}
                  >
                    ?
                  </span>
                )
              })}
            </div>
            <span style={{ fontWeight: 800, fontSize: px(22), color: COR.escura }}>
              {limite} perguntas
            </span>
          </div>
          {config.clues.map((clue) => {
            const q = pergunta(clue)
            const feita = asked.includes(clue.id)
            const ruim = marks.has(`pista-${clue.id}`)
            return (
              <button
                key={clue.id}
                type="button"
                aria-label={`${q.texto}${feita ? ` Resposta: ${clue.yes ? 'sim' : 'não'}.` : ''}`}
                aria-pressed={feita}
                disabled={travado}
                onClick={() => perguntar(clue)}
                className={cn('avc-btn3d', (treme === `q-${clue.id}` || ruim) && 'avc-treme')}
                style={{
                  position: 'relative',
                  width: px(280),
                  height: px(120),
                  border: 0,
                  borderRadius: px(30),
                  background: feita ? COR.fundo : '#fff',
                  boxShadow: ruim ? ANEL_VERMELHO : feita ? `0 0 0 3px ${COR.linha}` : ANEL,
                  display: 'flex',
                  alignItems: 'center',
                  gap: px(12),
                  padding: `0 ${px(16)}`,
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    flex: 'none',
                    width: px(76),
                    height: px(76),
                    borderRadius: px(22),
                    background: COR.fundo,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <svg viewBox="0 0 48 48" style={{ width: px(60), height: px(60) }}>
                    <path
                      d={q.d}
                      fill={q.f}
                      stroke={COR.tinta}
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                    />
                    {q.d2 ? <path d={q.d2} fill={COR.tinta} /> : null}
                  </svg>
                </span>
                <span
                  aria-hidden="true"
                  style={{
                    fontWeight: 800,
                    fontSize: px(30),
                    lineHeight: 1,
                    color: COR.tinta,
                    textAlign: 'left',
                  }}
                >
                  {q.texto}
                </span>
                {feita ? (
                  <span
                    aria-hidden="true"
                    className="avc-aparece"
                    style={{
                      position: 'absolute',
                      right: px(-12),
                      top: px(-14),
                      padding: `${px(2)} ${px(14)}`,
                      borderRadius: 999,
                      background: clue.yes ? COR.verde : COR.vermelho,
                      color: '#fff',
                      fontWeight: 800,
                      fontSize: px(24),
                    }}
                  >
                    {clue.yes ? 'Sim' : 'Não'}
                  </span>
                ) : null}
              </button>
            )
          })}
        </div>
      </Bloco>
    </Raiz>
  )
}

// ── Rodadas 2 e 3: as casas e as cadeiras ────────────────────────────────────────────────

type ConfigCasas = FaiscaGameConfigOf<'casas'>
type PistaDeCasa = ConfigCasas['clues'][number]

const CASA = [
  { nome: 'azul', cor: '#7fa6ff', teto: '#1343b8', porta: '#dbe6ff' },
  { nome: 'amarela', cor: '#ffd666', teto: '#b98100', porta: '#fff3c4' },
  { nome: 'verde', cor: '#7fd6a3', teto: '#0a6e3c', porta: '#d5f2e1' },
] as const
const CADEIRA = ['Cadeira da janela', 'Cadeira do meio', 'Cadeira do fim'] as const
const nomeDoLugar = (k: number, casas: boolean) =>
  casas ? `Casa ${CASA[k]?.nome ?? ''}` : (CADEIRA[k] ?? '')

/** O símbolo de “sim” (seta verde) ou “não” (x vermelho) da pista. */
function SimNao({ sim, tamanho = 54 }: Readonly<{ sim: boolean; tamanho?: number }>) {
  return (
    <span
      aria-hidden="true"
      style={{
        flex: 'none',
        width: px(tamanho),
        height: px(tamanho),
        borderRadius: '50%',
        background: sim ? COR.verde : COR.vermelho,
        display: 'grid',
        placeItems: 'center',
        boxShadow: `0 ${px(4)} 0 ${sim ? COR.verdeEscuro : COR.vermelhoEscuro}`,
      }}
    >
      <svg viewBox="0 0 24 24" style={{ width: px(tamanho * 0.56), height: px(tamanho * 0.56) }}>
        <path
          d={sim ? 'M4 12h14M13 6l6 6-6 6' : 'M6 6l12 12M18 6L6 18'}
          stroke="#fff"
          strokeWidth="3.5"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  )
}

/** O alvo da pista: a casa (na cor dela), a janela ou as três cadeiras com uma destacada. */
function AlvoDaPista({ slot, casas }: Readonly<{ slot: number; casas: boolean }>) {
  if (casas) {
    const casa = CASA[slot] ?? CASA[0]
    return (
      <svg viewBox="0 0 80 80" aria-hidden="true" style={{ width: px(80), height: px(80) }}>
        <path d="M6 40 L40 8 L74 40Z" fill={casa.teto} />
        <path d="M14 38h52v36H14z" fill={casa.cor} stroke={COR.tinta} strokeWidth="2.5" />
        <path d="M33 52h14v22H33z" fill="#7a4f24" />
      </svg>
    )
  }
  if (slot === 0)
    return (
      <svg viewBox="0 0 80 80" aria-hidden="true" style={{ width: px(80), height: px(80) }}>
        <rect
          x="10"
          y="8"
          width="60"
          height="64"
          rx="6"
          fill="#bfe3ff"
          stroke={COR.tinta}
          strokeWidth="3.5"
        />
        <path d="M40 8v64M10 40h60" stroke={COR.tinta} strokeWidth="3.5" />
        <circle cx="56" cy="24" r="7" fill={COR.amarelo} />
      </svg>
    )
  return (
    <svg viewBox="0 0 110 70" aria-hidden="true" style={{ width: px(110), height: px(70) }}>
      {[6, 43, 80].map((x, k) => {
        const destaque = k === slot
        return (
          <path
            key={x}
            d={`M${x} 14h24v26H${x}zM${x} 40h24v6H${x}zM${x + 3} 46v18M${x + 21} 46v18`}
            stroke={destaque ? COR.ilha : '#9fb3c8'}
            strokeWidth="4"
            fill={destaque ? '#c0b2ee' : '#e3e8f0'}
            strokeLinejoin="round"
          />
        )
      })}
    </svg>
  )
}

/** O cartão da pista: quem, sim ou não, e onde. Verde quando vale, vermelho quando não vale. */
function CartaoDaPista({
  clue,
  mode,
  estado,
  treme,
  comNome,
  onTocar,
  disabled,
  style,
  className,
}: Readonly<{
  clue: PistaDeCasa
  mode: ConfigCasas['mode']
  estado: boolean | null
  treme?: boolean
  comNome?: boolean
  onTocar?: () => void
  disabled?: boolean
  style?: CSSProperties
  className?: string
}>) {
  const fala = faiscaHouseClueSpeech(clue, mode)
  const casas = mode === 'casas'
  const simples = clue.rule === 'em' || clue.rule === 'nao_em'
  const conteudo = (
    <>
      <Formas formas={formasDe(clue.item as ItemDeCasa)} tamanho={84} />
      {comNome ? (
        <span style={{ fontWeight: 800, fontSize: px(28), color: COR.escura }}>
          {capital(nomeDe(clue.item as ItemDeCasa))}
        </span>
      ) : null}
      {simples ? (
        <>
          <SimNao sim={clue.rule === 'em'} />
          <AlvoDaPista slot={clue.slot ?? 0} casas={casas} />
        </>
      ) : (
        <span
          style={{ fontWeight: 800, fontSize: px(22), color: COR.tinta, flex: 1, lineHeight: 1.1 }}
        >
          {fala}
        </span>
      )}
      {estado !== null ? (
        <span style={{ position: 'absolute', right: px(-10), top: px(-10) }}>
          <Selo certo={estado} />
        </span>
      ) : null}
    </>
  )
  const base: CSSProperties = {
    height: px(104),
    border: 0,
    borderRadius: px(26),
    background: '#fff',
    boxShadow: estado === true ? ANEL_VERDE : estado === false ? ANEL_VERMELHO : ANEL_CINZA,
    padding: `0 ${px(18)}`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    transition: 'box-shadow .25s ease',
    ...style,
  }
  if (!onTocar)
    return (
      <div role="img" aria-label={fala} className={className} style={base}>
        {conteudo}
      </div>
    )
  return (
    <button
      type="button"
      aria-label={`Pista: ${fala}${estado === true ? ' Está verde.' : estado === false ? ' Está vermelha.' : ''}`}
      disabled={disabled}
      onClick={onTocar}
      className={cn('avc-btn3d', treme && 'avc-treme', className)}
      style={base}
    >
      {conteudo}
    </button>
  )
}

function DesenhoCasa({
  k,
  brilho,
  largura = 190,
}: Readonly<{ k: number; brilho: boolean; largura?: number }>) {
  const casa = CASA[k] ?? CASA[0]
  return (
    <svg
      viewBox="0 0 190 240"
      aria-hidden="true"
      style={{ width: px(largura), height: px((largura * 240) / 190), display: 'block' }}
    >
      <path
        d="M4 92 L95 12 L186 92Z"
        fill={casa.teto}
        stroke={COR.tinta}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M18 88h154v146H18z" fill={casa.cor} stroke={COR.tinta} strokeWidth="3" />
      <rect
        x="32"
        y="100"
        width="126"
        height="122"
        rx="22"
        fill={casa.porta}
        stroke={brilho ? COR.amarelo : '#9fb3c8'}
        strokeWidth="6"
        strokeDasharray="12 8"
      />
    </svg>
  )
}

function DesenhoCadeira({ brilho }: Readonly<{ brilho?: boolean }>) {
  return (
    <svg
      viewBox="0 0 190 240"
      aria-hidden="true"
      style={{ width: px(190), height: px(240), display: 'block' }}
    >
      {brilho !== undefined ? (
        <rect
          x="20"
          y="30"
          width="150"
          height="196"
          rx="24"
          fill={brilho ? '#fff3c4' : 'rgba(255,255,255,.5)'}
          stroke={brilho ? COR.amarelo : '#9fb3c8'}
          strokeWidth="6"
          strokeDasharray="12 8"
        />
      ) : null}
      <path
        d="M45 40h100v110H45z"
        fill="#c98b4e"
        stroke={COR.tinta}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M35 150h120v18H35z"
        fill="#a8743f"
        stroke={COR.tinta}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M45 168v54M145 168v54" stroke={COR.tinta} strokeWidth="8" strokeLinecap="round" />
    </svg>
  )
}

function Janela({ largura = 130 }: Readonly<{ largura?: number }>) {
  return (
    <svg
      viewBox="0 0 130 180"
      aria-hidden="true"
      style={{ width: px(largura), height: px((largura * 180) / 130), display: 'block' }}
    >
      <rect
        x="10"
        y="10"
        width="110"
        height="150"
        rx="10"
        fill="#bfe3ff"
        stroke={COR.tinta}
        strokeWidth="5"
      />
      <path d="M65 10v150M10 85h110" stroke={COR.tinta} strokeWidth="5" />
      <circle cx="96" cy="40" r="14" fill={COR.amarelo} />
      <path
        d="M0 10q20 60 4 150M130 10q-20 60 -4 150"
        stroke="#f368a6"
        strokeWidth="10"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  )
}

/** O jeito guardado: as três casas com quem mora em cada uma. */
function JeitoGuardado({
  config,
  slotOf,
  indice,
  treme,
}: Readonly<{
  config: ConfigCasas
  slotOf: readonly (number | null)[] | null
  indice: number
  treme: boolean
}>) {
  const quem = [0, 1, 2].map((k) => {
    const i = slotOf?.indexOf(k) ?? -1
    return i >= 0 ? (config.items[i] as ItemDeCasa) : null
  })
  const rotulo = slotOf
    ? `Jeito ${indice + 1}: ${quem
        .map((item, k) => (item ? `${nomeDe(item)} na casa ${CASA[k]?.nome}` : ''))
        .filter(Boolean)
        .join(', ')}`
    : `Jeito ${indice + 1}: vazio`
  return (
    <div
      role="img"
      aria-label={rotulo}
      className={cn(slotOf ? (treme ? 'avc-treme' : 'avc-aparece') : undefined)}
      style={{
        width: '100%',
        height: '100%',
        borderRadius: px(24),
        background: slotOf ? '#fff' : 'rgba(255,255,255,.5)',
        boxShadow: slotOf
          ? `0 0 0 3px ${COR.verde}, 0 6px 0 3px ${COR.verdeEscuro}`
          : `inset 0 0 0 3px ${COR.linha}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: px(8),
      }}
    >
      {slotOf ? (
        quem.map((item, k) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: a casa é a posição
            key={k}
            style={{
              width: px(80),
              height: px(80),
              borderRadius: px(16),
              background: CASA[k]?.cor,
              boxShadow: `inset 0 ${px(-6)} 0 ${CASA[k]?.teto}`,
              display: 'grid',
              placeItems: 'center',
            }}
          >
            {item ? <Formas formas={formasDe(item)} tamanho={64} /> : null}
          </span>
        ))
      ) : (
        <span style={{ fontWeight: 800, fontSize: px(44), color: '#c0b2ee' }}>?</span>
      )}
    </div>
  )
}

/** Os lugares e a bandeja, nas duas telas (larga e estreita). */
function geometria(config: ConfigCasas) {
  const casas = config.mode === 'casas'
  const n = config.clues.length
  if (casas) {
    const topoE = 20 + n * 116 + 4
    return {
      casas,
      altura: Math.max(520, 24 + n * 124 + 2 * 124 + 110),
      alturaE: topoE + 418 + 128 + 84 + 22,
      pista: (i: number) => lugar(24, 24 + i * 124, 135, 20 + i * 116),
      guardado: (j: number) =>
        lugar(44, 24 + n * 124 + j * 124, j === 0 ? 6 : 304, topoE + 418, 290, 108),
      guardar: lugar(44, 24 + n * 124 + 2 * 124 + 4, 155, topoE + 418 + 128, 290),
      lugarX: [520, 735, 950],
      lugarXE: [100, 300, 500],
      lugarY: 24,
      lugarYE: topoE,
      chao: 290,
      chaoE: topoE + 258,
      bandejaX: 400,
      bandejaXE: 20,
      dentroY: 103,
      janela: null,
    }
  }
  return {
    casas,
    altura: Math.max(470, 24 + n * 124 + 10),
    alturaE: 24 + Math.max(n * 116, 190) + 20 + 262 + 160,
    pista: (i: number) => lugar(24, 24 + i * 124, 160, 24 + i * 116),
    guardado: (j: number) => lugar(0, 0 + j, 0, 0),
    guardar: lugar(0, 0),
    lugarX: [600, 790, 980],
    lugarXE: [100, 300, 500],
    lugarY: 24,
    lugarYE: 24 + Math.max(n * 116, 190) + 20,
    chao: 290,
    chaoE: 24 + Math.max(n * 116, 190) + 20 + 258,
    bandejaX: 380,
    bandejaXE: 20,
    dentroY: 66,
    janela: lugar(366, 60, 10, 24),
  }
}

export function CasasGameC({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
  round,
}: FaiscaAvGameProps<'casas'>) {
  const g = geometria(config)
  const criar = config.goal === 'criar'
  const travado = disabled || mode === 'still' || (criar && placaAberta(config, round))
  const [sel, setSel] = useState<number | null>(null)
  const [pistaTreme, setPistaTreme] = useState<number | null>(null)
  const depois = useDepois()
  const [guardar, locais, shake] = useGuardarJeito(config, round, onSay)
  const vazio = { mechanic: 'casas' as const, slotOf: [null, null, null] as (number | null)[] }
  const slotOf = play.slotOf
  const lugarDe = (i: number) => slotOf[i] ?? null
  const quemEm = (k: number) => slotOf.indexOf(k)
  const Nome = (i: number) => capital(nomeDe(config.items[i] as ItemDeCasa))
  const todasMarcas = new Set([...marks, ...locais])

  function conferirBrinquedo(novo: readonly (number | null)[]) {
    if (mode !== 'toy' || novo.some((slot) => slot === null)) return
    const ruim = config.clues.findIndex(
      (clue) => faiscaHouseClueHolds(config, clue, novo) === false,
    )
    const clue = config.clues[ruim]
    if (clue) {
      setPistaTreme(ruim)
      depois(900, () => setPistaTreme(null))
      onSay(`Olhe a pista vermelha: ${faiscaHouseClueSpeech(clue, config.mode)}`)
      return
    }
    onSay(
      `${config.clues.length === 2 ? 'As duas pistas ficaram verdes!' : 'As pistas ficaram verdes!'} Agora escolha no cartão.`,
    )
  }

  function por(i: number, k: number | null) {
    const novo = slotOf.map((slot, j) => (j === i ? k : k !== null && slot === k ? null : slot))
    onPlay({ ...play, slotOf: novo })
    setSel(null)
    conferirBrinquedo(novo)
  }

  const { bind, tap, dragging } = useFaiscaDrag((item, alvo) => {
    const i = Number(item)
    if (alvo === 'bandeja') por(i, null)
    else if (alvo.startsWith('lugar-')) por(i, Number(alvo.slice('lugar-'.length)))
  })

  function tocarItem(i: number) {
    if (sel === null && lugarDe(i) !== null) {
      por(i, null)
      return
    }
    if (sel === i) {
      setSel(null)
      return
    }
    setSel(i)
    onSay(`${Nome(i)}. Toque ${g.casas ? 'numa casa' : 'numa cadeira'}.`)
  }

  function tocarLugar(k: number) {
    if (sel !== null) {
      por(sel, k)
      return
    }
    const i = quemEm(k)
    onSay(
      i >= 0
        ? `${nomeDoLugar(k, g.casas)}: ${nomeDe(config.items[i] as ItemDeCasa)}.`
        : g.casas
          ? 'Escolha um bicho e toque na casa.'
          : 'Escolha uma criança e toque na cadeira.',
    )
  }

  function guardarJeito() {
    if (placaAberta(config, round)) {
      onSay('Primeiro responda ao Zappy: está certo?')
      return
    }
    const ultimo = round.found.length + 1 >= (config.ways ?? 2)
    guardar(
      play,
      vazio,
      ultimo ? undefined : 'Guardou! Agora arrume de OUTRO jeito que também deixa a pista verde.',
    )
  }

  const ondeItem = (i: number) => {
    const k = lugarDe(i)
    const x = g.lugarX[k ?? i] ?? 0
    const xe = g.lugarXE[k ?? i] ?? 0
    if (k === null) return lugar(x - 58, g.chao + 25, xe - 58, g.chaoE + 25, 116, 116)
    return lugar(x - 58, g.lugarY + g.dentroY, xe - 58, g.lugarYE + g.dentroY, 116, 116)
  }

  const chao = lugar(0, g.chao, 0, g.chaoE)
  const bandeja = lugar(g.bandejaX, g.chao + 16, g.bandejaXE, g.chaoE + 16)

  return (
    <Raiz gap={14}>
      {criar ? (
        <div style={{ width: '100%', maxWidth: 1104 }}>
          <PlacaDoZappy
            config={config}
            round={round}
            onSay={onSay}
            disabled={disabled || mode === 'still'}
            mostre="Mostre dois jeitos diferentes que obedecem à pista. Arrume e guarde."
            entaoMostre="Então mostre! Arrume os bichos obedecendo à pista e guarde."
          />
        </div>
      ) : null}
      <Bloco
        largura={1104}
        altura={g.altura}
        estreito={{ largura: 600, altura: g.alturaE }}
        style={{
          borderRadius: px(32),
          background: COR.fundo,
          boxShadow: `0 0 0 3px ${COR.linha}`,
        }}
      >
        <div
          aria-hidden="true"
          className={chao.className}
          style={{
            ...chao.style,
            right: 0,
            bottom: 0,
            background: '#dcefd0',
            borderRadius: `0 0 ${px(32)} ${px(32)}`,
          }}
        />
        <div
          data-fg-drop="bandeja"
          role="group"
          aria-label={g.casas ? 'Bichos sem casa' : 'Crianças sem cadeira'}
          className={bandeja.className}
          style={{
            ...bandeja.style,
            right: px(22),
            height: px(134),
            borderRadius: px(30),
            background: '#efe9ff',
            border: `3px dashed #d4c8f5`,
          }}
        />
        {g.janela ? (
          <span
            aria-hidden="true"
            className={g.janela.className}
            style={{ ...g.janela.style, zIndex: 1 }}
          >
            <Janela />
          </span>
        ) : null}
        {config.clues.map((clue, i) => {
          const p = g.pista(i)
          return (
            <CartaoDaPista
              // biome-ignore lint/suspicious/noArrayIndexKey: a pista é a ordem do cartão
              key={i}
              clue={clue}
              mode={config.mode}
              estado={faiscaHouseClueHolds(config, clue, slotOf)}
              treme={pistaTreme === i || todasMarcas.has(`pista-${i}`)}
              disabled={disabled}
              onTocar={() => onSay(faiscaHouseClueSpeech(clue, config.mode))}
              className={p.className}
              style={{ ...p.style, width: px(330), zIndex: 6 }}
            />
          )
        })}
        {[0, 1, 2].map((k) => {
          const p = lugar(
            (g.lugarX[k] ?? 0) - 95,
            g.lugarY,
            (g.lugarXE[k] ?? 0) - 95,
            g.lugarYE,
            190,
            240,
          )
          const i = quemEm(k)
          const brilho = sel !== null && i < 0
          return (
            <button
              key={k}
              type="button"
              data-fg-drop={`lugar-${k}`}
              aria-label={`${nomeDoLugar(k, g.casas)}${i >= 0 ? `, com ${nomeDe(config.items[i] as ItemDeCasa)}` : ''}`}
              disabled={travado}
              onClick={() => tocarLugar(k)}
              className={p.className}
              style={{
                ...p.style,
                border: 0,
                padding: 0,
                background: 'transparent',
                zIndex: 2,
              }}
            >
              {g.casas ? <DesenhoCasa k={k} brilho={brilho} /> : <DesenhoCadeira brilho={brilho} />}
            </button>
          )
        })}
        {config.items.map((item, i) => {
          const p = ondeItem(i)
          const k = lugarDe(i)
          const escolhido = sel === i
          const handlers = bind(String(i), travado)
          return (
            <span
              key={item}
              className={p.className}
              style={{
                ...p.style,
                zIndex: dragging === String(i) ? 50 : 20,
                transition: dragging === String(i) ? 'none' : 'left .25s ease, top .25s ease',
              }}
            >
              <button
                type="button"
                aria-label={`${Nome(i)}${k === null ? '' : g.casas ? `, na casa ${CASA[k]?.nome}` : `, na ${CADEIRA[k]?.toLowerCase()}`}`}
                aria-pressed={escolhido}
                disabled={travado}
                onClick={tap(() => tocarItem(i))}
                onPointerDown={handlers.onPointerDown}
                onPointerMove={handlers.onPointerMove}
                onPointerUp={handlers.onPointerUp}
                onPointerCancel={handlers.onPointerCancel}
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '100%',
                  border: 0,
                  padding: px(3),
                  borderRadius: px(28),
                  background: escolhido ? COR.amareloClaro : k === null ? '#fff' : 'transparent',
                  boxShadow: escolhido
                    ? `0 0 0 4px ${COR.tinta}`
                    : k === null
                      ? ANEL_CINZA
                      : 'none',
                  touchAction: 'none',
                  cursor: travado ? 'default' : 'grab',
                  ...handlers.style,
                  transform: handlers.style?.transform
                    ? `${handlers.style.transform} scale(1.1) rotate(-4deg)`
                    : undefined,
                }}
              >
                <Formas formas={formasDe(item as ItemDeCasa)} tamanho={110} />
                {g.casas ? null : (
                  <span
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      left: '50%',
                      bottom: px(-14),
                      transform: 'translateX(-50%)',
                      minWidth: px(34),
                      height: px(30),
                      borderRadius: px(15),
                      background: COR.tinta,
                      color: '#fff',
                      fontWeight: 800,
                      fontSize: px(20),
                      display: 'grid',
                      placeItems: 'center',
                      padding: `0 ${px(8)}`,
                    }}
                  >
                    {Nome(i)}
                  </span>
                )}
              </button>
            </span>
          )
        })}
        {criar ? (
          <>
            {Array.from({ length: config.ways ?? 2 }, (_, j) => {
              const p = g.guardado(j)
              const achado = round.found[j]
              return (
                <div
                  // biome-ignore lint/suspicious/noArrayIndexKey: a vaga é a ordem do jeito
                  key={j}
                  className={p.className}
                  style={{ ...p.style, zIndex: 5 }}
                >
                  <JeitoGuardado
                    config={config}
                    indice={j}
                    slotOf={achado?.mechanic === 'casas' ? achado.slotOf : null}
                    treme={shake === j || marks.has(`achado-${j}`)}
                  />
                </div>
              )
            })}
            {mode === 'play' ? (
              <div className={g.guardar.className} style={{ ...g.guardar.style, zIndex: 5 }}>
                <BotaoGrande
                  rotulo="Guardar jeito"
                  tom="ilha"
                  largura={290}
                  fonte={30}
                  disabled={travado}
                  onClick={guardarJeito}
                >
                  <span
                    style={{
                      width: px(54),
                      height: px(54),
                      borderRadius: px(17),
                      background: '#fff',
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      style={{ width: px(32), height: px(32) }}
                    >
                      <path
                        d="M5 4h11l3 3v13H5z"
                        fill="none"
                        stroke={COR.ilha}
                        strokeWidth="2.4"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M8 4v5h7V4M8 20v-6h8v6"
                        stroke={COR.ilha}
                        strokeWidth="2.4"
                        fill="none"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  Guardar jeito
                </BotaoGrande>
              </div>
            ) : null}
          </>
        ) : null}
      </Bloco>
    </Raiz>
  )
}

/** A figura do cartão das cadeiras: a janela, as três cadeiras com “?” e as pistas. */
export function CadeirasCartaoFigura({ config }: Readonly<{ config: ConfigCasas }>) {
  const n = config.clues.length
  const fig = lugar(0, 0, 20, 0)
  return (
    <Raiz>
      <Bloco
        largura={1104}
        altura={Math.max(262, 22 + n * 118)}
        estreito={{ largura: 600, altura: 290 + n * 118 }}
        style={{ borderRadius: px(22), background: COR.fundo }}
      >
        <svg
          role="img"
          aria-label="Três cadeiras numa fila. A janela fica à esquerda, perto da primeira cadeira."
          viewBox="0 0 560 262"
          className={fig.className}
          style={{ ...fig.style, width: px(560), height: px(262) }}
        >
          <rect
            x="24"
            y="30"
            width="96"
            height="140"
            rx="8"
            fill="#bfe3ff"
            stroke={COR.tinta}
            strokeWidth="4"
          />
          <path d="M72 30v140M24 100h96" stroke={COR.tinta} strokeWidth="4" />
          <circle cx="98" cy="56" r="11" fill={COR.amarelo} />
          <path
            d="M16 30q16 60 4 140M128 30q-16 60 -4 140"
            stroke="#f368a6"
            strokeWidth="8"
            fill="none"
            strokeLinecap="round"
          />
          {[160, 300, 440].map((x) => (
            <g key={x} stroke={COR.tinta} strokeWidth="4" strokeLinejoin="round">
              <path d={`M${x} 70h90v96h-90zM${x - 10} 166h110v16h-110z`} fill="#c98b4e" />
              <path d={`M${x} 182v58M${x + 90} 182v58`} strokeWidth="7" strokeLinecap="round" />
              <text
                x={x + 45}
                y="138"
                stroke="none"
                fill={COR.ilha}
                textAnchor="middle"
                fontFamily="'Baloo 2', sans-serif"
                fontWeight="800"
                fontSize="56"
              >
                ?
              </text>
            </g>
          ))}
        </svg>
        {config.clues.map((clue, i) => {
          const p = lugar(620, 22 + i * 118, 90, 290 + i * 118)
          return (
            <CartaoDaPista
              // biome-ignore lint/suspicious/noArrayIndexKey: a pista é a ordem do cartão
              key={i}
              clue={clue}
              mode={config.mode}
              estado={null}
              comNome
              className={p.className}
              style={{ ...p.style, width: px(420) }}
            />
          )
        })}
      </Bloco>
    </Raiz>
  )
}
