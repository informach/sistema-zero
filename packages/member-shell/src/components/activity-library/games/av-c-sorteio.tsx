'use client'

import {
  type FaiscaGameConfigOf,
  faiscaUnluckyDraws,
  faiscaWorstCase,
} from '@sistemazero/core/activity-games'
import { useEffect, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import {
  ANEL,
  AVC_RITMO,
  Bloco,
  BotaoGrande,
  CartasNumero,
  COR,
  capital,
  IconeVoltar,
  lugar,
  numeroF,
  ordinalF,
  px,
  Raiz,
} from './av-c-comum'
import { type FaiscaAvGameProps, useGuardarJeito } from './faisca-av-kit'

/**
 * 11 · As meias no escuro. `build` (criar): montar a caixa em que uma coisa PODE sair e outra
 * NUNCA sai, duas caixas diferentes. `worst`: a gaveta (meias) ou a caixa (bolas) no escuro;
 * “Tirar” e “E se der azar?” penduram no varal o que sai, e a criança escolhe a carta.
 */

type ConfigSorteio = FaiscaGameConfigOf<'sorteio'>
type Coisa = ConfigSorteio['bag'][number]

const MEIA = 'M34 6H66V56L86 68C96 74 92 94 78 94H46C34 94 30 82 34 72Z'
const BOLA = 'M50 8a42 42 0 1 0 .1 0z'
const DESENHO: Record<Coisa, { d: string; f: string; s: string }> = {
  estrela: {
    d: 'M50 6l13 28 30 3-23 21 7 30-27-16-27 16 7-30-23-21 30-3z',
    f: '#ffc02e',
    s: '#b98100',
  },
  lua: { d: 'M60 8a42 42 0 1 0 32 66a34 34 0 1 1-32-66z', f: '#5b7cfa', s: '#1343b8' },
  coracao: {
    d: 'M50 88C20 66 8 50 8 32a20 20 0 0 1 42-10a20 20 0 0 1 42 10c0 18-12 34-42 56z',
    f: '#f368a6',
    s: '#b8306f',
  },
  azul: { d: BOLA, f: '#1b5cf3', s: '#0a2a7a' },
  vermelho: { d: BOLA, f: '#e8443a', s: '#9e2a22' },
}

function nomeDaCoisa(coisa: Coisa, tema?: ConfigSorteio['theme']) {
  if (coisa === 'azul') return tema === 'meias' ? 'meia azul' : 'bola azul'
  if (coisa === 'vermelho') return tema === 'meias' ? 'meia vermelha' : 'bola vermelha'
  return coisa === 'coracao' ? 'coração' : coisa
}
const PLURAL: Record<string, string> = {
  estrela: 'estrelas',
  lua: 'luas',
  coracao: 'corações',
  azul: 'azuis',
  vermelho: 'vermelhas',
}
/** A cor dita sozinha: “azul”, “vermelha”. */
const corDita = (coisa: Coisa) => (coisa === 'vermelho' ? 'vermelha' : coisa)

function Desenho({
  coisa,
  tema,
  tamanho,
}: Readonly<{ coisa: Coisa; tema?: ConfigSorteio['theme']; tamanho: number }>) {
  const meia = tema === 'meias' && (coisa === 'azul' || coisa === 'vermelho')
  const desenho = DESENHO[coisa]
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      style={{ width: px(tamanho), height: px(tamanho), display: 'block' }}
    >
      <path
        d={meia ? MEIA : desenho.d}
        fill={desenho.f}
        stroke={desenho.s}
        strokeWidth="6"
        strokeLinejoin="round"
      />
      {meia ? <path d="M34 20H66" stroke={desenho.s} strokeWidth="6" fill="none" /> : null}
      {!meia && (coisa === 'azul' || coisa === 'vermelho') ? (
        <path
          d="M30 30q10-12 24-12"
          stroke="#fff"
          strokeWidth="7"
          fill="none"
          strokeLinecap="round"
          opacity=".6"
        />
      ) : null}
    </svg>
  )
}

function useDepois() {
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  return {
    depois: (ms: number, fn: () => void) => {
      timers.current.push(setTimeout(fn, ms))
    },
    parar: () => {
      for (const timer of timers.current) clearTimeout(timer)
      timers.current = []
    },
  }
}

export function SorteioGameC(props: FaiscaAvGameProps<'sorteio'>) {
  if (props.config.build) return <MontarCaixa {...props} />
  return <NoEscuro {...props} />
}

// ── Montar a caixa (criar) ───────────────────────────────────────────────────────────────

function CaixaAberta() {
  return (
    <svg
      viewBox="0 0 560 420"
      aria-hidden="true"
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <path
        d="M40 92L10 22H180L196 92Z"
        fill="#d9ac6c"
        stroke="#b98a4a"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <path
        d="M520 92L550 22H380L364 92Z"
        fill="#d9ac6c"
        stroke="#b98a4a"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <rect
        x="20"
        y="88"
        width="520"
        height="318"
        rx="26"
        fill="#e8c48f"
        stroke="#b98a4a"
        strokeWidth="7"
      />
      <rect x="44" y="110" width="472" height="250" rx="18" fill="#fff8ee" />
    </svg>
  )
}

type Problema = 'vazia' | 'nunca' | 'sem-talvez' | 'so-talvez' | null

function MontarCaixa({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
  round,
}: FaiscaAvGameProps<'sorteio'>) {
  const build = config.build as NonNullable<ConfigSorteio['build']>
  const travado = disabled || mode === 'still'
  const caixa = play.box ?? []
  const tipos = [...new Set(config.bag)]
  const [guardar, , shake] = useGuardarJeito(config, round, onSay)
  const [problema, setProblema] = useState<Problema>(null)
  const ways = config.ways ?? 2

  function por(coisa: Coisa) {
    if (caixa.length >= build.max) {
      onSay('A caixa está cheia!')
      return
    }
    setProblema(null)
    onPlay({ ...play, box: [...caixa, coisa] })
  }
  function tirarDaCaixa(i: number) {
    setProblema(null)
    onPlay({ ...play, box: caixa.filter((_, j) => j !== i) })
  }
  function conferir() {
    const ok = guardar(
      play,
      { ...play, box: [] },
      round.found.length + 1 < ways ? 'Deu certo! Agora monte OUTRA caixa, diferente.' : undefined,
    )
    if (ok) {
      setProblema(null)
      return
    }
    setProblema(
      !caixa.length
        ? 'vazia'
        : caixa.includes(build.never)
          ? 'nunca'
          : !caixa.includes(build.may)
            ? 'sem-talvez'
            : caixa.every((item) => item === build.may)
              ? 'so-talvez'
              : null,
    )
  }

  const regras = [
    {
      coisa: build.may,
      texto: 'talvez',
      rotulo: `${capital(nomeDaCoisa(build.may))}: pode sair, mas não é certo`,
      ruim: problema === 'sem-talvez' || problema === 'so-talvez',
      risco: false,
    },
    {
      coisa: build.never,
      texto: 'nunca',
      rotulo: `${capital(nomeDaCoisa(build.never))}: impossível`,
      ruim: problema === 'nunca',
      risco: true,
    },
  ]
  const certo = round.found.length > 0 && problema === null

  const fichas = lugar(0, 0, 20, 0)
  const caixaL = lugar(0, 96, 20, 96, 560, 420)
  const bandeja = lugar(600, 96, 68, 540)
  const achadosL = lugar(600, 272, 70, 716)
  const conferirL = lugar(600, 446, 170, 896)

  return (
    <Raiz>
      <Bloco largura={1104} altura={540} estreito={{ largura: 600, altura: 1000 }}>
        <div className={fichas.className} style={{ ...fichas.style, display: 'flex', gap: px(18) }}>
          {regras.map((regra) => (
            <div
              key={regra.texto}
              role="img"
              aria-label={regra.rotulo}
              className={regra.ruim ? 'avc-treme' : undefined}
              style={{
                height: px(80),
                padding: `0 ${px(22)} 0 ${px(10)}`,
                borderRadius: px(26),
                background: regra.ruim ? COR.vermelhoClaro : certo ? COR.verdeClaro : '#fff',
                boxShadow: regra.ruim
                  ? `0 0 0 4px ${COR.vermelho}`
                  : certo
                    ? `0 0 0 4px ${COR.verde}`
                    : `0 0 0 3px ${COR.linha}`,
                display: 'flex',
                alignItems: 'center',
                gap: px(10),
              }}
            >
              <span style={{ position: 'relative', width: px(62), height: px(62) }}>
                <Desenho coisa={regra.coisa} tamanho={62} />
                {regra.risco ? (
                  <svg
                    viewBox="0 0 100 100"
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: px(62),
                      height: px(62),
                    }}
                  >
                    <path
                      d="M14 86L86 14"
                      stroke={COR.vermelho}
                      strokeWidth="12"
                      strokeLinecap="round"
                    />
                  </svg>
                ) : null}
              </span>
              <span style={{ fontWeight: 800, fontSize: px(32), color: COR.tinta }}>
                {regra.texto}
              </span>
            </div>
          ))}
        </div>
        <div
          role="group"
          aria-label={`A caixa: ${caixa.length ? caixa.map((item) => nomeDaCoisa(item)).join(', ') : 'vazia'}`}
          className={caixaL.className}
          style={caixaL.style}
        >
          <CaixaAberta />
          {caixa.map((coisa, i) => {
            const ruim =
              (problema === 'nunca' && coisa === build.never) ||
              (problema === 'so-talvez' && coisa === build.may)
            return (
              <button
                // biome-ignore lint/suspicious/noArrayIndexKey: a posição na caixa é a ordem em que entrou
                key={i}
                type="button"
                aria-label={`${capital(nomeDaCoisa(coisa))} na caixa: tirar`}
                disabled={travado}
                onClick={() => tirarDaCaixa(i)}
                className="avc-aparece"
                style={{
                  position: 'absolute',
                  left: px(58 + (i % 4) * 114),
                  top: px(116 + Math.floor(i / 4) * 116),
                  width: px(104),
                  height: px(104),
                  border: 0,
                  padding: px(6),
                  borderRadius: px(26),
                  background: ruim ? COR.vermelhoClaro : 'transparent',
                  boxShadow: ruim ? `0 0 0 4px ${COR.vermelho}` : 'none',
                }}
              >
                <Desenho coisa={coisa} tamanho={92} />
              </button>
            )
          })}
        </div>
        <div
          role="group"
          aria-label="Coisas para pôr na caixa"
          className={bandeja.className}
          style={{ ...bandeja.style, display: 'flex', gap: px(22) }}
        >
          {tipos.map((coisa) => (
            <button
              key={coisa}
              type="button"
              aria-label={`Pôr ${nomeDaCoisa(coisa)} na caixa`}
              disabled={travado}
              onClick={() => por(coisa)}
              className={cn(
                'avc-btn3d',
                problema === 'sem-talvez' && coisa === build.may && 'avc-treme',
              )}
              style={{
                position: 'relative',
                width: px(140),
                height: px(140),
                border: 0,
                borderRadius: px(32),
                background: '#fff',
                boxShadow: ANEL,
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <Desenho coisa={coisa} tamanho={100} />
              <span
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  right: px(-8),
                  top: px(-8),
                  width: px(44),
                  height: px(44),
                  borderRadius: '50%',
                  background: COR.ilha,
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <svg viewBox="0 0 24 24" style={{ width: px(26), height: px(26) }}>
                  <path
                    d="M12 5v14M5 12h14"
                    stroke="#fff"
                    strokeWidth="3.6"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </button>
          ))}
        </div>
        <div
          role="group"
          aria-label="Caixas certas"
          className={achadosL.className}
          style={{ ...achadosL.style, display: 'flex', gap: px(24) }}
        >
          {Array.from({ length: ways }, (_, j) => {
            const achado = round.found[j]
            const box = achado?.mechanic === 'sorteio' ? (achado.box ?? []) : null
            const ordenada = box ? tipos.flatMap((tipo) => box.filter((item) => item === tipo)) : []
            const contagem = tipos
              .map((tipo) => [tipo, ordenada.filter((item) => item === tipo).length] as const)
              .filter(([, n]) => n > 0)
              .map(([tipo, n]) => `${n} ${n > 1 ? PLURAL[tipo] : nomeDaCoisa(tipo)}`)
              .join(' e ')
            return (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: a vaga é a ordem da caixa
                key={j}
                role="img"
                aria-label={box ? `Caixa ${j + 1}: ${contagem}` : `Caixa ${j + 1}: vazia`}
                className={cn(
                  box && (shake === j || marks.has(`achado-${j}`) ? 'avc-treme' : 'avc-aparece'),
                )}
                style={{
                  position: 'relative',
                  width: px(218),
                  height: px(150),
                  borderRadius: px(26),
                  background: box ? '#fff' : 'rgba(255,255,255,.55)',
                  border: box ? `4px solid ${COR.verde}` : `3px dashed ${COR.linha}`,
                  boxSizing: 'border-box',
                }}
              >
                {box ? (
                  <>
                    <svg
                      viewBox="0 0 210 146"
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        width: px(210),
                        height: px(146),
                      }}
                    >
                      <rect
                        x="18"
                        y="20"
                        width="174"
                        height="110"
                        rx="16"
                        fill="#e8c48f"
                        stroke="#b98a4a"
                        strokeWidth="5"
                      />
                      <rect x="30" y="30" width="150" height="90" rx="10" fill="#fff8ee" />
                    </svg>
                    {ordenada.map((coisa, k) => (
                      <span
                        // biome-ignore lint/suspicious/noArrayIndexKey: a miniatura é a posição
                        key={k}
                        style={{
                          position: 'absolute',
                          left: px(34 + (k % 4) * 36),
                          top: px(36 + Math.floor(k / 4) * 40),
                        }}
                      >
                        <Desenho coisa={coisa} tamanho={34} />
                      </span>
                    ))}
                  </>
                ) : (
                  <span
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'grid',
                      placeItems: 'center',
                      fontWeight: 800,
                      fontSize: px(52),
                      color: COR.linha,
                    }}
                  >
                    ?
                  </span>
                )}
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: px(-10),
                    top: px(-10),
                    width: px(40),
                    height: px(40),
                    borderRadius: '50%',
                    background: box ? COR.verde : COR.linha,
                    color: '#fff',
                    fontWeight: 800,
                    fontSize: px(22),
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  {j + 1}
                </span>
              </div>
            )
          })}
        </div>
        {mode === 'play' ? (
          <div className={conferirL.className} style={conferirL.style}>
            <BotaoGrande
              rotulo="Conferir a caixa"
              tom="ilha"
              fonte={32}
              disabled={travado}
              onClick={conferir}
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
                  style={{ width: px(30), height: px(30) }}
                >
                  <path
                    d="M5 12.5l4.5 4.5L19 7.5"
                    stroke={COR.ilha}
                    strokeWidth="3.4"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              Conferir
            </BotaoGrande>
          </div>
        ) : null}
      </Bloco>
    </Raiz>
  )
}

// ── No escuro: tirar, o azar e a carta ───────────────────────────────────────────────────

function Gaveta() {
  const meias = [
    ['M70 176h22v26l10 8c6 5 2 16-8 16H76c-8 0-10-6-6-12z', '#3b4f9e'],
    ['M130 180h22v24l10 8c6 5 2 14-8 14h-18c-8 0-10-6-6-12z', '#7a2a30'],
    ['M196 174h22v28l10 8c6 5 2 14-8 14h-18c-8 0-10-6-6-12z', '#3b4f9e'],
    ['M262 180h22v24l10 8c6 5 2 14-8 14h-18c-8 0-10-6-6-12z', '#7a2a30'],
    ['M322 176h22v26l10 8c6 5 2 14-8 14h-18c-8 0-10-6-6-12z', '#3b4f9e'],
  ] as const
  return (
    <svg viewBox="0 0 420 340" aria-hidden="true" style={{ width: '100%', height: '100%' }}>
      <rect
        x="20"
        y="10"
        width="380"
        height="318"
        rx="22"
        fill="#b98a4a"
        stroke="#7a5428"
        strokeWidth="7"
      />
      <rect
        x="40"
        y="28"
        width="340"
        height="96"
        rx="12"
        fill="#d9ac6c"
        stroke="#7a5428"
        strokeWidth="5"
      />
      <rect x="182" y="66" width="56" height="16" rx="8" fill="#7a5428" />
      <path
        d="M10 160H410L396 316H24Z"
        fill="#d9ac6c"
        stroke="#7a5428"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <path d="M34 168H386L376 238H44Z" fill="#1b1430" />
      <g opacity=".55">
        {meias.map(([d, f]) => (
          <path key={d} d={d} fill={f} />
        ))}
      </g>
      <rect x="176" y="262" width="68" height="18" rx="9" fill="#7a5428" />
      <circle cx="210" cy="206" r="40" fill="#fff" opacity=".12" />
    </svg>
  )
}

function CaixaFechada({ largura = 420 }: Readonly<{ largura?: number }>) {
  return (
    <svg
      viewBox="0 0 420 340"
      aria-hidden="true"
      style={{ width: px(largura), height: px((largura * 340) / 420), display: 'block' }}
    >
      <path
        d="M30 90L100 30H390L320 90Z"
        fill="#d9ac6c"
        stroke="#b98a4a"
        strokeWidth="7"
        strokeLinejoin="round"
      />
      <path
        d="M320 90L390 30V250L320 318Z"
        fill="#c99a5a"
        stroke="#b98a4a"
        strokeWidth="7"
        strokeLinejoin="round"
      />
      <rect
        x="30"
        y="90"
        width="290"
        height="228"
        rx="10"
        fill="#e8c48f"
        stroke="#b98a4a"
        strokeWidth="7"
      />
      <ellipse cx="236" cy="58" rx="64" ry="20" fill="#1b1430" />
      <text
        x="175"
        y="222"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="110"
        fill="#b98a4a"
      >
        ?
      </text>
    </svg>
  )
}

/** Quem fez o par (ou as duas cores): os índices que ficam verdes no varal. */
function bons(tiradas: readonly Coisa[], worst: ConfigSorteio['worst']): Set<number> {
  const bom = new Set<number>()
  if (worst === 'cores') {
    const a = tiradas.indexOf(tiradas[0] as Coisa)
    const b = tiradas.findIndex((item) => item !== tiradas[0])
    if (b >= 0) {
      bom.add(a)
      bom.add(b)
    }
    return bom
  }
  for (let j = 0; j < tiradas.length; j++) {
    const i = tiradas.slice(0, j).indexOf(tiradas[j] as Coisa)
    if (i >= 0) {
      bom.add(i)
      bom.add(j)
      break
    }
  }
  return bom
}

/** “duas bolas vermelhas e três azuis” */
function descreverConteudo(config: ConfigSorteio) {
  const tipos = [...new Set(config.bag)]
  const palavra = config.theme === 'meias' ? 'meias' : 'bolas'
  return tipos
    .map((tipo, k) => {
      const n = config.bag.filter((item) => item === tipo).length
      const cor = n > 1 ? PLURAL[tipo] : corDita(tipo)
      return k === 0
        ? `${numeroF(n)} ${n > 1 ? palavra : palavra.slice(0, -1)} ${cor}`
        : `${numeroF(n)} ${cor}`
    })
    .join(' e ')
}

function NoEscuro({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: FaiscaAvGameProps<'sorteio'>) {
  const travado = disabled || mode === 'still'
  const meias = config.theme === 'meias'
  const pior = faiscaWorstCase(config)
  const azarSeq = faiscaUnluckyDraws(config)
  // Tirar segue a ordem do azar e depois o que sobrou na gaveta.
  const sobra = [...config.bag]
  for (const item of azarSeq) {
    const k = sobra.indexOf(item)
    if (k >= 0) sobra.splice(k, 1)
  }
  const ordem = [...azarSeq, ...sobra]
  const limite = Math.min(config.bag.length, pior + 1, 5)
  const [andando, setAndando] = useState(false)
  const [giro, setGiro] = useState(0)
  const [verErro, setVerErro] = useState<number | null>(null)
  const { depois, parar } = useDepois()
  const playRef = useRef(play)
  playRef.current = play
  const cartaMarcada = [...marks].find((mark) => mark.startsWith('carta-'))
  useEffect(() => {
    setVerErro(cartaMarcada ? Number(cartaMarcada.slice('carta-'.length)) : null)
  }, [cartaMarcada])

  const tiradas: readonly Coisa[] =
    verErro !== null ? azarSeq.slice(0, Math.min(verErro, pior)) : play.draws
  const ruim = verErro !== null && verErro < pior
  const bom = ruim ? new Set<number>() : bons(tiradas, config.worst)

  function tirar() {
    if (andando) return
    setVerErro(null)
    const atuais = play.draws
    if (atuais.length >= limite) {
      onSay('Devolva tudo para tirar de novo.')
      return
    }
    const coisa = ordem[atuais.length] as Coisa
    const novas = [...atuais, coisa]
    setGiro((g) => g + 1)
    onPlay({ ...play, draws: novas })
    const k = novas.length
    const agora = bons(novas, config.worst).size > 0
    const antes = bons(atuais, config.worst).size > 0
    if (config.worst === 'cores') {
      if (agora && !antes) onSay(`As duas cores! Na ${ordinalF(k)}.`)
      else onSay(`${capital(corDita(coisa))}.`)
      return
    }
    if (agora && !antes) onSay(`Par! Saiu na ${ordinalF(k)}. E se der azar?`)
    else
      onSay(
        `${capital(corDita(coisa))}.${k === 2 && novas[0] !== novas[1] ? ' Uma de cada cor!' : ''}`,
      )
  }

  function azar() {
    if (andando) return
    setVerErro(null)
    parar()
    setAndando(true)
    onPlay({ ...play, draws: [] })
    onSay('O pior jeito: veja o azar.')
    const n = azarSeq.length
    azarSeq.forEach((coisa, i) => {
      depois(AVC_RITMO.inicio + i * AVC_RITMO.passo, () => {
        onPlay({ ...playRef.current, draws: azarSeq.slice(0, i + 1) })
        setGiro((g) => g + 1)
        const num = capital(numeroF(i + 1))
        let fala = `${num}: ${corDita(coisa)}.`
        if (config.worst === 'cores') {
          if (i === n - 2) fala = `${num}: ${corDita(coisa)}. Que azar!`
          if (i === n - 1) fala = `${num}: só sobrou ${corDita(coisa)}!`
        } else {
          if (i === n - 2) fala = `${num}: ${corDita(coisa)}. Que azar, uma de cada!`
          if (i === n - 1)
            fala = `${num}: ${[...new Set(config.bag)].map(corDita).join(' ou ')}, sempre faz par!`
        }
        onSay(fala)
      })
    })
    depois(AVC_RITMO.inicio + n * AVC_RITMO.passo + 500, () => {
      setAndando(false)
      const fim = mode === 'toy' ? 'Escolha no cartão.' : 'Escolha a carta.'
      const ultima = azarSeq[n - 1] as Coisa
      onSay(
        config.worst === 'cores'
          ? `Com azar, a ${corDita(ultima)} só sai na ${ordinalF(n)}! ${fim}`
          : `Com azar, o par só sai na ${ordinalF(n)}. ${fim}`,
      )
    })
  }

  function devolver() {
    if (andando) return
    setVerErro(null)
    onPlay({ ...play, draws: [] })
  }

  const usados: Record<string, number> = {}
  for (const item of tiradas) usados[item] = (usados[item] ?? 0) + 1
  const vistos: Record<string, number> = {}
  const dentro = [...config.bag]
    .sort((a, b) => [...new Set(config.bag)].indexOf(a) - [...new Set(config.bag)].indexOf(b))
    .map((coisa) => {
      vistos[coisa] = (vistos[coisa] ?? 0) + 1
      return { coisa, saiu: (vistos[coisa] ?? 0) <= (usados[coisa] ?? 0) }
    })

  const gavetaL = lugar(0, 10, 90, 0, 420, 340)
  const botoes = lugar(0, 378, 35, 360)
  const varal = lugar(456, 0, 0, 470, 600, 210)
  const cartasL = lugar(470, 228, 10, 700)
  const parL = lugar(950, 236, 470, 706)
  const dentroL = lugar(470, 240, 104, 700)
  const conteudo = descreverConteudo(config)

  return (
    <Raiz>
      <Bloco largura={1104} altura={480} estreito={{ largura: 600, altura: meias ? 870 : 800 }}>
        <button
          type="button"
          aria-label={
            meias
              ? `Gaveta escura com ${conteudo}. Toque para tirar uma.`
              : `Caixa fechada com ${conteudo}. Toque para tirar uma.`
          }
          disabled={travado || andando}
          onClick={tirar}
          className={cn(gavetaL.className, giro % 2 === 1 && 'avc-treme')}
          style={{ ...gavetaL.style, border: 0, padding: 0, background: 'transparent' }}
        >
          {meias ? <Gaveta /> : <CaixaFechada />}
        </button>
        <div
          className={botoes.className}
          style={{ ...botoes.style, display: 'flex', gap: px(16), zIndex: 3 }}
        >
          <BotaoGrande
            rotulo="Tirar uma"
            altura={88}
            fonte={30}
            disabled={travado || andando}
            onClick={tirar}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" style={{ width: px(38), height: px(38) }}>
              <path
                d="M7 14V6a2 2 0 0 1 4 0v6M11 11V5a2 2 0 0 1 4 0v7M15 11a2 2 0 0 1 4 0v4a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-3l-2-4a2 2 0 0 1 3-2l2 2"
                stroke={COR.tinta}
                strokeWidth="2.2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Tirar
          </BotaoGrande>
          <BotaoGrande
            rotulo="E se der azar?"
            tom="ilha"
            altura={88}
            disabled={travado || andando}
            onClick={azar}
          >
            E se der azar?
          </BotaoGrande>
          <BotaoGrande
            rotulo="Devolver tudo"
            tom="branco"
            altura={88}
            largura={88}
            disabled={travado || andando}
            onClick={devolver}
          >
            <IconeVoltar />
          </BotaoGrande>
        </div>
        <div
          role="group"
          aria-label={`Varal com o que saiu: ${tiradas.length ? tiradas.map((item) => nomeDaCoisa(item, config.theme)).join(', ') : 'nada'}`}
          className={varal.className}
          style={{
            ...varal.style,
            borderRadius: px(28),
            background: 'rgba(255,255,255,.7)',
            boxShadow: `inset 0 0 0 3px ${COR.linha}`,
          }}
        >
          <svg
            viewBox="0 0 600 60"
            aria-hidden="true"
            style={{ position: 'absolute', left: 0, top: 0, width: px(600), height: px(60) }}
          >
            <path d="M14 22Q300 52 586 22" stroke="#8a5a2b" strokeWidth="5" fill="none" />
            <circle cx="14" cy="22" r="8" fill="#8a5a2b" />
            <circle cx="586" cy="22" r="8" fill="#8a5a2b" />
          </svg>
          {tiradas.map((coisa, i) => {
            const verde = bom.has(i)
            return (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: a posição no varal é a ordem em que saiu
                key={`${i}-${coisa}`}
                className="avc-cai"
                style={{
                  position: 'absolute',
                  left: px(14 + i * 116),
                  top: px(30),
                  width: px(112),
                  height: px(166),
                  borderRadius: px(24),
                  background: ruim ? COR.vermelhoClaro : verde ? COR.verdeClaro : 'transparent',
                  boxShadow: ruim
                    ? `0 0 0 4px ${COR.vermelho}`
                    : verde
                      ? `0 0 0 4px ${COR.verde}`
                      : 'none',
                }}
              >
                <span
                  style={{
                    position: 'absolute',
                    left: px(50),
                    top: 0,
                    width: px(12),
                    height: px(26),
                    borderRadius: px(4),
                    background: COR.amarelo,
                    boxShadow: `0 0 0 2px ${COR.amareloEscuro}`,
                  }}
                />
                <span style={{ position: 'absolute', left: px(6), top: px(22) }}>
                  <Desenho coisa={coisa} tema={config.theme} tamanho={100} />
                </span>
                <span
                  style={{
                    position: 'absolute',
                    left: px(36),
                    bottom: px(6),
                    width: px(40),
                    height: px(40),
                    borderRadius: '50%',
                    background: COR.tinta,
                    color: '#fff',
                    fontWeight: 800,
                    fontSize: px(22),
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  {i + 1}
                </span>
              </span>
            )
          })}
        </div>
        {meias && mode === 'play' && config.options?.length ? (
          <>
            <div className={cartasL.className} style={cartasL.style}>
              <CartasNumero
                opcoes={config.options}
                valor={play.answer ?? null}
                disabled={travado || andando}
                marks={marks}
                tamanho={136}
                gap={22}
                onPick={(answer) => (onDecide ?? onPlay)({ ...play, answer })}
              />
            </div>
            <svg
              viewBox="0 0 120 150"
              aria-hidden="true"
              className={parL.className}
              style={{ ...parL.style, width: px(110), height: px(138) }}
            >
              <g transform="translate(-6 10) scale(.8)">
                <path
                  d={MEIA}
                  fill="#1b5cf3"
                  stroke="#0a2a7a"
                  strokeWidth="6"
                  strokeLinejoin="round"
                />
              </g>
              <g transform="translate(40 10) scale(.8)">
                <path
                  d={MEIA}
                  fill="#1b5cf3"
                  stroke="#0a2a7a"
                  strokeWidth="6"
                  strokeLinejoin="round"
                />
              </g>
              <circle cx="60" cy="118" r="22" fill={COR.verde} />
              <path
                d="M49 118l8 8 14-15"
                stroke="#fff"
                strokeWidth="5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </>
        ) : null}
        {meias ? null : (
          <div
            role="img"
            aria-label={`Dentro da caixa: ${conteudo}`}
            className={dentroL.className}
            style={{
              ...dentroL.style,
              height: px(84),
              borderRadius: px(42),
              background: 'rgba(255,255,255,.9)',
              boxShadow: `inset 0 0 0 3px ${COR.linha}`,
              display: 'flex',
              alignItems: 'center',
              gap: px(12),
              padding: `0 ${px(22)}`,
            }}
          >
            {dentro.map((item, k) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: a bola é a posição na fileira
                key={k}
                style={{ opacity: item.saiu ? 0.25 : 1, transition: 'opacity .3s ease' }}
              >
                <Desenho coisa={item.coisa} tema={config.theme} tamanho={60} />
              </span>
            ))}
          </div>
        )}
      </Bloco>
    </Raiz>
  )
}

/** A figura do cartão: a caixa fechada → o que tem dentro. */
export function SorteioCartaoFigura({ config }: Readonly<{ config: ConfigSorteio }>) {
  const tipos = [...new Set(config.bag)]
  const bolas = tipos.flatMap((tipo) => config.bag.filter((item) => item === tipo))
  const caixa = lugar(150, 16, 165, 0)
  const seta = lugar(470, 101, 270, 240)
  const painel = lugar(580, 56, 100, 330)
  return (
    <Raiz>
      <Bloco
        largura={1104}
        altura={262}
        estreito={{ largura: 600, altura: 500 }}
        papel="img"
        rotulo={`Uma caixa fechada. Dentro dela há ${descreverConteudo(config)}.`}
        style={{ borderRadius: px(22), background: COR.fundo }}
      >
        <span className={caixa.className} style={caixa.style}>
          <CaixaFechada largura={286} />
        </span>
        <svg
          viewBox="0 0 60 60"
          aria-hidden="true"
          className={cn(seta.className)}
          style={{ ...seta.style, width: px(60), height: px(60) }}
        >
          <path
            className="avc-so-largo"
            d="M2 30h50M34 12l20 18-20 18"
            stroke={COR.ilha}
            strokeWidth="8"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            className="avc-so-estreito"
            d="M30 2v50M12 34l18 20 18-20"
            stroke={COR.ilha}
            strokeWidth="8"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <div
          className={painel.className}
          style={{
            ...painel.style,
            width: px(400),
            height: px(150),
            borderRadius: px(30),
            background: '#fff',
            border: `4px dashed ${COR.linha}`,
            boxSizing: 'border-box',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: px(12),
          }}
        >
          {bolas.map((coisa, k) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a bola é a posição na fileira
            <Desenho key={k} coisa={coisa} tema={config.theme} tamanho={62} />
          ))}
        </div>
      </Bloco>
    </Raiz>
  )
}
