'use client'

import {
  type FaiscaGameConfigOf,
  faiscaNetFoldsCube,
  faiscaNumberWord,
  faiscaTopView,
} from '@sistemazero/core/activity-games'
import {
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useRef,
  useState,
} from 'react'
import { cn } from '../../../lib/cn'
import {
  AcheiTodos,
  AVC_RITMO,
  Bloco,
  BotaoGrande,
  COR,
  lugar,
  px,
  Raiz,
  tamanho,
} from './av-c-comum'
import type { FaiscaAvGameProps } from './faisca-av-kit'

/**
 * 13 · Visto de cima. `cubos3d` com `view`: a construção em 3D (girar, ver de cima) e a malha
 * para pintar a vista de cima. `moldes`: dobrar cada molde de papel e marcar os que viram caixa.
 */

function useDepois() {
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  return (ms: number, fn: () => void) => {
    timers.current.push(setTimeout(fn, ms))
  }
}

const AZUL = '#1b5cf3'
const CINZA_LINHA = '#c9d3e3'
/** As seis faces do cubinho (80 px) e o quanto cada uma clareia ou escurece. */
const FACES: readonly (readonly [string, number])[] = [
  ['', 1],
  ['rotateY(180deg) ', 0.7],
  ['rotateY(90deg) ', 0.8],
  ['rotateY(-90deg) ', 0.8],
  ['rotateX(90deg) ', 1.3],
  ['rotateX(-90deg) ', 0.6],
]
function corDaFace(luz: number) {
  const claro = Math.max(0, luz - 1) * 1.4
  const escuro = Math.max(0, 1 - luz)
  return `linear-gradient(rgba(255,255,255,${claro}), rgba(255,255,255,${claro})), linear-gradient(rgba(15,26,51,${escuro}), rgba(15,26,51,${escuro})), ${AZUL}`
}

const OLHO = (
  <svg viewBox="0 0 100 100" aria-hidden="true" style={{ width: px(46), height: px(46) }}>
    <path d="M14 50q36-34 72 0q-36 34-72 0z" fill="#fff" stroke={COR.tinta} strokeWidth="7" />
    <circle cx="50" cy="50" r="12" fill={COR.tinta} />
    <path
      d="M50 4v14M38 10l12 10 12-10"
      stroke={COR.tinta}
      strokeWidth="6"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

function BotaoGirar({
  direita,
  disabled,
  onClick,
}: Readonly<{ direita: boolean; disabled: boolean; onClick: () => void }>) {
  return (
    <BotaoGrande
      rotulo={direita ? 'Girar para a direita' : 'Girar para a esquerda'}
      tom="tinta"
      largura={88}
      altura={88}
      disabled={disabled}
      onClick={onClick}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" style={{ width: px(50), height: px(50) }}>
        <path
          d={direita ? 'M20 12a8 8 0 1 1-3-6.2M20 4v5h-5' : 'M4 12a8 8 0 1 0 3-6.2M4 4v5h5'}
          stroke="#fff"
          strokeWidth="2.8"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </BotaoGrande>
  )
}

export function VistaDeCimaGameC({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
}: FaiscaAvGameProps<'cubos3d'>) {
  const travado = disabled || mode === 'still'
  const toy = mode === 'toy'
  const [ang, setAng] = useState(-35)
  const [cima, setCima] = useState(false)
  const [suave, setSuave] = useState(true)
  const [locais, setLocais] = useState<{ sobra: string[]; falta: string[] } | null>(null)
  const giro = useRef<{ x: number; a: number } | null>(null)
  const pintadas = (play.painted ?? []).map(([x, z]) => `${x},${z}`)
  const U = 80

  function girar(d: number) {
    setSuave(true)
    setAng((a) => a + d)
  }
  function verCima() {
    setSuave(true)
    if (!cima) {
      setCima(true)
      setAng((a) => Math.round(a / 360) * 360)
      onSay('É assim que eu vejo lá de cima. A faixa amarela é a frente.')
    } else {
      setCima(false)
      setAng((a) => a - 35)
    }
  }
  function pintar(x: number, z: number) {
    const painted = play.painted ?? []
    const tem = painted.some(([a, b]) => a === x && b === z)
    setLocais(null)
    onPlay({
      ...play,
      painted: tem
        ? painted.filter(([a, b]) => !(a === x && b === z))
        : [...painted, [x, z] as const],
    })
  }
  function conferirBrinquedo() {
    const quer = faiscaTopView(config.cubes)
    if (!pintadas.length) {
      onSay('Pinte as casas que têm cubinho, vistas de cima.')
      return
    }
    const sobra = pintadas.filter((k) => !quer.includes(k))
    const falta = quer.filter((k) => !pintadas.includes(k))
    if (!sobra.length && !falta.length) {
      setLocais(null)
      onSay('Isso! Agora volte ao cartão e escolha.')
      return
    }
    setLocais({ sobra, falta })
    if (sobra.length && falta.length)
      onSay('Tem casa a mais e casa faltando. Gire para ver de cima!')
    else if (falta.length)
      onSay(
        `${falta.length === 1 ? 'Falta uma casa' : 'Faltam casas'}, até lá atrás. Gire para ver de cima!`,
      )
    else
      onSay(
        sobra.length === 1
          ? 'Essa casa vermelha está vazia lá. Gire para ver de cima!'
          : 'As casas vermelhas estão vazias lá. Gire para ver de cima!',
      )
  }

  const arrastar = {
    onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
      if (travado) return
      event.currentTarget.setPointerCapture?.(event.pointerId)
      giro.current = { x: event.clientX, a: ang }
      setSuave(false)
    },
    onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
      const g = giro.current
      if (!g) return
      setAng(g.a + (event.clientX - g.x) * 0.6)
    },
    onPointerUp() {
      giro.current = null
      setSuave(true)
    },
    onPointerCancel() {
      giro.current = null
      setSuave(true)
    },
  }

  const tilt = cima ? -90 : -28
  const transicao = suave ? 'transform .6s ease, top .6s ease' : 'none'
  const cena = lugar(0, 0, 0, 0)
  const cenaTam = tamanho(600, 528, 600, 440)
  const mundo = lugar(300, cima ? 260 : 286, 300, cima ? 214 : 240)
  const controles = lugar(624, 12, 55, 456)
  const malha = lugar(712, 132, 128, 574)
  const conferirL = lugar(780, 520, 190, 960)
  const quantos = config.cubes.length

  return (
    <Raiz>
      <Bloco
        largura={1104}
        altura={toy ? 620 : 530}
        estreito={{ largura: 600, altura: toy ? 1060 : 960 }}
      >
        <div
          role="img"
          aria-label={`Construção de ${faiscaNumberWord(quantos)} cubinhos${cima ? ', vista de cima' : ''}. Arraste para girar.`}
          {...arrastar}
          className={cn(cena.className, cenaTam.className)}
          style={{
            ...cena.style,
            ...cenaTam.style,
            perspective: px(1300),
            perspectiveOrigin: '50% 30%',
            overflow: 'hidden',
            borderRadius: px(28),
            background:
              'radial-gradient(ellipse at 30% 60%, #ffffff 0%, #e6ecf7 60%, #d3dcec 100%)',
            cursor: travado ? 'default' : 'grab',
            touchAction: 'none',
          }}
        >
          <div
            className={mundo.className}
            style={{
              ...mundo.style,
              width: 0,
              height: 0,
              transformStyle: 'preserve-3d',
              transform: `scale3d(1.25,1.25,1.25) rotateX(${tilt}deg) rotateY(${ang}deg)`,
              transition: transicao,
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: px(-130),
                top: px(-130),
                width: px(260),
                height: px(260),
                transform: `translateY(${px(40)}) rotateX(90deg)`,
                background: `repeating-linear-gradient(0deg, transparent 0 ${px(78)}, rgba(15,26,51,.14) ${px(78)} ${px(80)}), repeating-linear-gradient(90deg, transparent 0 ${px(78)}, rgba(15,26,51,.14) ${px(78)} ${px(80)}), #f3f6fb`,
                backgroundPosition: `${px(10)} ${px(10)}`,
                borderRadius: px(14),
                boxShadow: `0 0 0 4px ${CINZA_LINHA}`,
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: px(-130),
                top: px(128),
                width: px(260),
                height: px(20),
                transformOrigin: `${px(130)} ${px(-128)}`,
                transform: `translateY(${px(40)}) rotateX(90deg)`,
                background: COR.amarelo,
                borderRadius: `0 0 ${px(10)} ${px(10)}`,
                boxShadow: `0 0 0 3px ${COR.amareloEscuro}`,
              }}
            />
            {config.cubes.map(([x, y, z]) => (
              <div
                key={`${x},${y},${z}`}
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: 0,
                  height: 0,
                  transformStyle: 'preserve-3d',
                  transform: `translate3d(${px((x - 1) * U)}, ${px(-y * U)}, ${px((z - 1) * U)})`,
                }}
              >
                {FACES.map(([giroFace, luz]) => (
                  <div
                    key={giroFace || 'frente'}
                    style={{
                      position: 'absolute',
                      left: px(-40),
                      top: px(-40),
                      width: px(80),
                      height: px(80),
                      boxSizing: 'border-box',
                      borderRadius: px(6),
                      backfaceVisibility: 'hidden',
                      border: '3px solid rgba(15,26,51,.4)',
                      transform: `${giroFace}translateZ(${px(40)})`,
                      background: corDaFace(luz),
                    }}
                  />
                ))}
              </div>
            ))}
          </div>
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: px(16),
              bottom: px(14),
              display: 'flex',
              alignItems: 'center',
              gap: px(8),
              padding: `${px(8)} ${px(14)}`,
              borderRadius: 999,
              background: 'rgba(255,255,255,.85)',
              fontWeight: 800,
              fontSize: px(20),
              color: COR.tinta,
              pointerEvents: 'none',
            }}
          >
            <svg viewBox="0 0 24 24" style={{ width: px(28), height: px(28) }}>
              <path
                d="M8 13V5a2 2 0 0 1 4 0v6M12 10V4a2 2 0 0 1 4 0v7M16 10a2 2 0 0 1 4 0v4a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-3l-2-4a2 2 0 0 1 3-2l2 2"
                stroke={COR.tinta}
                strokeWidth="2"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Arraste para girar
          </div>
        </div>
        <div
          className={controles.className}
          style={{ ...controles.style, display: 'flex', gap: px(14) }}
        >
          <BotaoGirar direita={false} disabled={travado} onClick={() => girar(-90)} />
          <BotaoGirar direita disabled={travado} onClick={() => girar(90)} />
          <BotaoGrande
            rotulo={cima ? 'Ver de lado' : 'Ver de cima'}
            largura={286}
            altura={88}
            disabled={travado}
            onClick={verCima}
          >
            {OLHO}
            {cima ? 'Ver de lado' : 'Ver de cima'}
          </BotaoGrande>
        </div>
        <div
          role="group"
          aria-label="Malha para pintar a vista de cima"
          className={malha.className}
          style={{ ...malha.style, width: px(344), height: px(372) }}
        >
          {[0, 1, 2].flatMap((z) =>
            [0, 1, 2].map((x) => {
              const k = `${x},${z}`
              const on = pintadas.includes(k)
              const sobra = on && (marks.has(`casa-${k}`) || (locais?.sobra.includes(k) ?? false))
              const falta = !on && (locais?.falta.includes(k) ?? false)
              return (
                <button
                  key={k}
                  type="button"
                  aria-label={`Casa da fileira ${z + 1}, coluna ${x + 1}${on ? ', pintada' : ''}`}
                  aria-pressed={on}
                  disabled={travado}
                  onClick={() => pintar(x, z)}
                  className={cn(sobra ? 'avc-treme' : falta ? 'avc-pisca3' : undefined)}
                  style={{
                    position: 'absolute',
                    left: px(x * 118),
                    top: px(z * 118),
                    width: px(108),
                    height: px(108),
                    border: 0,
                    borderRadius: px(16),
                    background: sobra ? '#e8443a' : on ? AZUL : '#fff',
                    boxShadow: falta
                      ? `0 0 0 6px ${COR.amarelo}, 0 6px 0 6px ${COR.amareloEscuro}`
                      : sobra
                        ? `0 0 0 4px ${COR.vermelhoEscuro}`
                        : `0 0 0 3px ${CINZA_LINHA}, 0 6px 0 3px ${COR.cinzaEscuro}`,
                    transition: 'background .15s ease',
                  }}
                />
              )
            }),
          )}
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 0,
              top: px(350),
              width: px(344),
              height: px(20),
              borderRadius: px(10),
              background: COR.amarelo,
              boxShadow: `0 0 0 3px ${COR.amareloEscuro}`,
            }}
          />
        </div>
        {toy ? (
          <div className={conferirL.className} style={conferirL.style}>
            <BotaoGrande
              rotulo="Conferir a vista"
              tom="tinta"
              fonte={32}
              disabled={travado}
              onClick={conferirBrinquedo}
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
                    stroke={COR.tinta}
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

// ── O cartão: a construção em perspectiva, o olho e a vista que falta ────────────────────

function iso(
  cubes: readonly (readonly [number, number, number])[],
  ox: number,
  oy: number,
  a: number,
) {
  const c = a * Math.cos(Math.PI / 6)
  const s = a * 0.5
  const P = (x: number, y: number, z: number) => [ox + (x - z) * c, oy + (x + z) * s - y * a]
  const pts = (lista: readonly (readonly [number, number, number])[]) =>
    lista
      .map(([x, y, z]) =>
        P(x, y, z)
          .map((v) => v.toFixed(1))
          .join(','),
      )
      .join(' ')
  const partes: { pontos: string; cor: string; traco: string; largura: number }[] = [
    {
      pontos: pts([
        [0, 0, 0],
        [3, 0, 0],
        [3, 0, 3],
        [0, 0, 3],
      ]),
      cor: '#f3f6fb',
      traco: '#9aa9c2',
      largura: 3,
    },
    {
      pontos: pts([
        [0, 0, 3],
        [3, 0, 3],
        [3, 0, 3.32],
        [0, 0, 3.32],
      ]),
      cor: COR.amarelo,
      traco: COR.amareloEscuro,
      largura: 2,
    },
  ]
  const linhas = [1, 2].flatMap((k) => [
    pts([
      [k, 0, 0],
      [k, 0, 3],
    ]),
    pts([
      [0, 0, k],
      [3, 0, k],
    ]),
  ])
  const ordem = [...cubes].sort((p, q) => p[0] + p[2] - (q[0] + q[2]) || p[1] - q[1])
  for (const [x, y, z] of ordem) {
    const topo = [
      [x, y + 1, z],
      [x + 1, y + 1, z],
      [x + 1, y + 1, z + 1],
      [x, y + 1, z + 1],
    ] as const
    const direita = [
      [x + 1, y, z],
      [x + 1, y + 1, z],
      [x + 1, y + 1, z + 1],
      [x + 1, y, z + 1],
    ] as const
    const esquerda = [
      [x, y, z + 1],
      [x + 1, y, z + 1],
      [x + 1, y + 1, z + 1],
      [x, y + 1, z + 1],
    ] as const
    for (const [lista, cor] of [
      [topo, '#8fb0ff'],
      [direita, '#1343b8'],
      [esquerda, AZUL],
    ] as const)
      partes.push({ pontos: pts(lista), cor, traco: COR.tinta, largura: 3 })
  }
  return (
    <>
      {partes.slice(0, 1).map((p) => (
        <polygon
          key={p.pontos}
          points={p.pontos}
          fill={p.cor}
          stroke={p.traco}
          strokeWidth={p.largura}
          strokeLinejoin="round"
        />
      ))}
      {linhas.map((l) => (
        <polyline key={l} points={l} fill="none" stroke={CINZA_LINHA} strokeWidth="2" />
      ))}
      {partes.slice(1).map((p, i) => (
        <polygon
          // biome-ignore lint/suspicious/noArrayIndexKey: a ordem é a do desenho (de trás para a frente)
          key={i}
          points={p.pontos}
          fill={p.cor}
          stroke={p.traco}
          strokeWidth={p.largura}
          strokeLinejoin="round"
        />
      ))}
    </>
  )
}

export function VistaCartaoFigura({ config }: Readonly<{ config: FaiscaGameConfigOf<'cubos3d'> }>) {
  const desenho = (
    <>
      {iso(config.cubes, 420, 70, 50)}
      <g transform="translate(640 40)">
        <circle cx="70" cy="50" r="44" fill="#fff" stroke={COR.tinta} strokeWidth="4" />
        <path d="M40 50q30-28 60 0q-30 28-60 0z" fill="#fff" stroke={COR.tinta} strokeWidth="4" />
        <circle cx="70" cy="50" r="10" fill={COR.tinta} />
        <path
          d="M70 110v60M52 152l18 20 18-20"
          stroke={COR.tinta}
          strokeWidth="7"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <rect
        x="800"
        y="44"
        width="174"
        height="174"
        rx="18"
        fill="#fff"
        stroke={CINZA_LINHA}
        strokeWidth="4"
        strokeDasharray="10 8"
      />
      <text
        x="887"
        y="156"
        textAnchor="middle"
        fontFamily="'Baloo 2', sans-serif"
        fontWeight="800"
        fontSize="80"
        fill={CINZA_LINHA}
      >
        ?
      </text>
    </>
  )
  return (
    <Raiz>
      <Bloco
        largura={1104}
        altura={262}
        estreito={{ largura: 600, altura: 300 }}
        papel="img"
        rotulo={`Uma construção de ${faiscaNumberWord(config.cubes.length)} cubinhos sobre uma base de 3 por 3 casas. A faixa amarela marca a frente.`}
        style={{ borderRadius: px(22), background: '#eef2f8' }}
      >
        <svg
          viewBox="0 0 1104 262"
          aria-hidden="true"
          className="avc-so-largo"
          style={{ width: px(1104), height: px(262) }}
        >
          {desenho}
        </svg>
        <svg
          viewBox="240 0 760 262"
          aria-hidden="true"
          className="avc-so-estreito"
          style={{ width: px(600), height: px(300) }}
        >
          {desenho}
        </svg>
      </Bloco>
    </Raiz>
  )
}

// ── Moldes ───────────────────────────────────────────────────────────────────────────────

type Casa = readonly [number, number]
type Dado = readonly [number, number, number, number, number, number]
/** Rolar o cubo uma casa (a face de baixo é a que cai no papel), como o núcleo faz. */
function rolar(dado: Dado, dx: number, dy: number): Dado {
  const [baixo, cima, norte, sul, leste, oeste] = dado
  if (dx === 1) return [leste, oeste, norte, sul, cima, baixo]
  if (dx === -1) return [oeste, leste, norte, sul, baixo, cima]
  if (dy === 1) return [sul, norte, baixo, cima, leste, oeste]
  return [norte, sul, cima, baixo, leste, oeste]
}

/** Cada casa do molde: o caminho de dobras desde a base e a face do cubo em que ela cai. */
function dobrasDoMolde(net: readonly Casa[]) {
  const chave = ([x, y]: Casa) => `${x},${y}`
  const todas = new Set(net.map(chave))
  const vizinhos = ([x, y]: Casa) =>
    (
      [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const
    ).filter(([dx, dy]) => todas.has(`${x + dx},${y + dy}`))
  const base = [...net].sort((a, b) => vizinhos(b).length - vizinhos(a).length)[0] as Casa
  const caminho = new Map<string, { passos: [number, number][]; dado: Dado }>()
  caminho.set(chave(base), { passos: [], dado: [0, 1, 2, 3, 4, 5] })
  const fila: Casa[] = [base]
  while (fila.length) {
    const atual = fila.shift() as Casa
    const daqui = caminho.get(chave(atual))
    if (!daqui) continue
    for (const [dx, dy] of vizinhos(atual)) {
      const prox: Casa = [atual[0] + dx, atual[1] + dy]
      if (caminho.has(chave(prox))) continue
      caminho.set(chave(prox), {
        passos: [...daqui.passos, [dx, dy]],
        dado: rolar(daqui.dado, dx, dy),
      })
      fila.push(prox)
    }
  }
  const faces = net.map((casa) => caminho.get(chave(casa))?.dado[0] ?? -1)
  const batem = net.map((_, i) => faces.filter((f) => f === faces[i]).length > 1)
  const xs = net.map(([x]) => x)
  const ys = net.map(([, y]) => y)
  const centro: [number, number] = [
    (Math.min(...xs) + Math.max(...xs)) / 2 - base[0],
    (Math.min(...ys) + Math.max(...ys)) / 2 - base[1],
  ]
  return { base, caminho, batem, centro, chave }
}

function dobra(dx: number, dy: number, th: number) {
  if (dx === 1) return `translateX(${px(38)}) rotateY(${th}deg) translateX(${px(38)}) `
  if (dx === -1) return `translateX(${px(-38)}) rotateY(${-th}deg) translateX(${px(-38)}) `
  if (dy === -1) return `translateY(${px(-38)}) rotateX(${th}deg) translateY(${px(-38)}) `
  return `translateY(${px(38)}) rotateX(${-th}deg) translateY(${px(38)}) `
}

export function MoldesGameC({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
  round,
}: FaiscaAvGameProps<'moldes'>) {
  const travado = disabled || mode === 'still'
  const [prontos, setProntos] = useState<ReadonlySet<number>>(new Set())
  const depois = useDepois()
  const playRef = useRef(play)
  playRef.current = play
  const n = config.nets.length

  function dobrar(i: number, abrir: boolean) {
    const atual = playRef.current
    const folded = abrir
      ? atual.folded.filter((k) => k !== i)
      : atual.folded.includes(i)
        ? atual.folded
        : [...atual.folded, i]
    setProntos((antes) => {
      const novo = new Set(antes)
      novo.delete(i)
      return novo
    })
    onPlay({ ...atual, folded })
    if (abrir) return
    depois(AVC_RITMO.dobra, () => {
      if (!playRef.current.folded.includes(i)) return
      setProntos((antes) => new Set(antes).add(i))
      const net = config.nets[i] ?? []
      onSay(
        faiscaNetFoldsCube(net as [number, number][])
          ? 'Fechou! Virou caixa.'
          : 'Duas partes no mesmo lugar! E ficou um lado aberto.',
      )
    })
  }

  // O servidor marcou um molde que não fecha: ele dobra sozinho para mostrar.
  const marcados = [...marks].filter((mark) => mark.startsWith('molde-')).join(' ')
  // biome-ignore lint/correctness/useExhaustiveDependencies: só quando chegam marcas novas
  useEffect(() => {
    for (const mark of marcados.split(' ').filter(Boolean)) {
      const i = Number(mark.slice('molde-'.length))
      if (!playRef.current.folded.includes(i)) dobrar(i, false)
    }
  }, [marcados])

  function marcar(i: number) {
    const marked = play.marked.includes(i)
      ? play.marked.filter((k) => k !== i)
      : [...play.marked, i]
    onPlay({ ...play, marked })
  }

  const larguraCartao = n <= 3 ? 348 : 264
  const passo = (1104 - larguraCartao * n) / Math.max(n - 1, 1) + larguraCartao

  return (
    <Raiz>
      <Bloco
        largura={1104}
        altura={mode === 'play' ? 640 : 530}
        estreito={{ largura: 600, altura: n * 316 + (mode === 'play' ? 110 : 0) }}
      >
        {config.nets.map((net, i) => {
          const dobrado = play.folded.includes(i)
          const pronto = dobrado && prontos.has(i)
          const marcado = play.marked.includes(i)
          const errado = marks.has(`molde-${i}`)
          const th = dobrado ? 90 : 0
          const { caminho, batem, centro, chave } = dobrasDoMolde(net as Casa[])
          const fecha = faiscaNetFoldsCube(net as [number, number][])
          const cartao = lugar(i * passo, 0, 0, i * 316)
          const cartaoTam = tamanho(larguraCartao, 520, 600, 300)
          const area = lugar(0, 0, 0, 0)
          const areaTam = tamanho(larguraCartao, 400, 380, 300)
          const origem = lugar(larguraCartao / 2, 196, 190, 150)
          const botoes = lugar(20, 412, 400, 40)
          const mundo = dobrado
            ? `scale3d(1.5,1.5,1.5) rotateX(-28deg) rotateY(-38deg) translate3d(0px, 0px, ${px(38)})`
            : `scale3d(1,1,1) rotateX(0deg) rotateY(0deg) translate3d(${px(-centro[0] * 76)}, ${px(-centro[1] * 76)}, 0px)`
          return (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: o molde é a posição
              key={i}
              className={cn(cartao.className, cartaoTam.className, errado && 'avc-treme')}
              style={{
                ...cartao.style,
                ...cartaoTam.style,
                borderRadius: px(30),
                background: errado
                  ? COR.vermelhoClaro
                  : marcado
                    ? '#e3f6ea'
                    : 'rgba(255,255,255,.7)',
                boxShadow: errado
                  ? `0 0 0 5px ${COR.vermelho}`
                  : marcado
                    ? `0 0 0 5px ${COR.verde}`
                    : `0 0 0 3px ${CINZA_LINHA}`,
              }}
            >
              <div
                role="img"
                aria-label={`Molde ${i + 1}${dobrado ? ', dobrado' : ', aberto'}${pronto ? (fecha ? ': fechou a caixa' : ': duas partes no mesmo lugar') : ''}`}
                className={cn(area.className, areaTam.className)}
                style={{
                  ...area.style,
                  ...areaTam.style,
                  perspective: px(900),
                  perspectiveOrigin: '50% 40%',
                }}
              >
                <div
                  className={cn(origem.className, 'avc-encolhe')}
                  style={{ ...origem.style, width: 0, height: 0, transformStyle: 'preserve-3d' }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      width: 0,
                      height: 0,
                      transformStyle: 'preserve-3d',
                      transform: mundo,
                      transition: 'transform 1.2s ease',
                    }}
                  >
                    {net.map((casa, k) => {
                      const passos = caminho.get(chave(casa as Casa))?.passos ?? []
                      const transform = passos.map(([dx, dy]) => dobra(dx, dy, th)).join('')
                      const choca = pronto && !fecha && (batem[k] ?? false)
                      const faixa = casa[1] === 1
                      const estilo: CSSProperties = {
                        position: 'absolute',
                        left: px(-38),
                        top: px(-38),
                        width: px(76),
                        height: px(76),
                        boxSizing: 'border-box',
                        transform: transform || 'none',
                        transformStyle: 'preserve-3d',
                        transition: 'transform 1.2s ease, background .3s',
                        background: choca ? '#ff8a80' : faixa ? '#fff3c4' : '#ffe7a3',
                        border: `3px solid ${choca ? COR.vermelhoEscuro : COR.amareloEscuro}`,
                      }
                      return (
                        <div
                          key={chave(casa as Casa)}
                          className={choca ? 'avc-pisca' : undefined}
                          style={estilo}
                        />
                      )
                    })}
                  </div>
                </div>
              </div>
              <div
                className={cn(botoes.className, 'avc-col-e')}
                style={{ ...botoes.style, display: 'flex', gap: px(16) }}
              >
                <BotaoGrande
                  rotulo={`${dobrado ? 'Abrir' : 'Dobrar'} molde ${i + 1}`}
                  largura={180}
                  fonte={28}
                  disabled={travado}
                  onClick={() => dobrar(i, dobrado)}
                >
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    style={{ width: px(40), height: px(40) }}
                  >
                    <path
                      d="M3 15h8v6H3zM13 15h8v6h-8z"
                      fill="#fff"
                      stroke={COR.tinta}
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M13 13V5h8"
                      stroke={COR.tinta}
                      strokeWidth="1.8"
                      fill="#fff"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M8 11a6 6 0 0 1 6-6"
                      stroke={COR.tinta}
                      strokeWidth="2"
                      fill="none"
                      strokeLinecap="round"
                    />
                  </svg>
                  {dobrado ? 'Abrir' : 'Dobrar'}
                </BotaoGrande>
                {mode === 'play' ? (
                  <button
                    type="button"
                    aria-label={
                      marcado
                        ? `Molde ${i + 1} marcado: vira caixa`
                        : `Marcar molde ${i + 1}: vira caixa`
                    }
                    aria-pressed={marcado}
                    disabled={travado}
                    onClick={() => marcar(i)}
                    className="avc-btn3d"
                    style={{
                      width: px(92),
                      height: px(84),
                      border: 0,
                      borderRadius: px(26),
                      background: marcado ? COR.verde : '#fff',
                      boxShadow: marcado
                        ? `0 ${px(8)} 0 ${COR.verdeEscuro}`
                        : `0 0 0 3px ${CINZA_LINHA}, 0 ${px(8)} 0 3px ${COR.cinzaEscuro}`,
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      style={{ width: px(50), height: px(50) }}
                    >
                      <rect
                        x="3"
                        y="3"
                        width="18"
                        height="18"
                        rx="5"
                        fill="#fff"
                        stroke={COR.tinta}
                        strokeWidth="2"
                      />
                      <path
                        d="M7 12.5l3.5 3.5L17 8.5"
                        stroke={marcado ? COR.verde : '#dfe6f1'}
                        strokeWidth="3.2"
                        fill="none"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                ) : null}
              </div>
            </div>
          )
        })}
        {mode === 'play' ? (
          <div
            className={lugar(1104 - 260, 548, 340, n * 316 + 10).className}
            style={lugar(1104 - 260, 548, 340, n * 316 + 10).style}
          >
            <AcheiTodos round={round} play={play} disabled={travado} />
          </div>
        ) : null}
      </Bloco>
    </Raiz>
  )
}
