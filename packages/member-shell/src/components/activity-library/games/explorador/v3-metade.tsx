'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import { exploradorMetadeArea } from '@sistemazero/core/activity-games/explorador/v3'
import type { CSSProperties, ReactNode } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import { em, I3_TEXTO, I3Botao, I3Cartas, I3Figura, I3Texto, useRetrato } from './i3-pecas'
import { PlacaConferir } from './placa-conferir'
import type { ExploradorGameProps } from './tipos'
import { V3_COR, V3Camada, V3Palco, V3Porque } from './v3-pecas'

/**
 * V11 · Metade do retângulo (protótipo `V11-Metade`). Objeto: o retângulo 4 × 3 na malha (tocar
 * conta os quadradinhos), “Cortar na diagonal”, o triângulo de cima vai sobre o outro (arrastar,
 * tocar nele ou “Virar e pôr em cima”: encaixam), as cartas 6, 12, 7, 3 e o porquê. Desenho: o
 * triângulo torto (ponta no ponto 1 de 4) e a placa do Dedé; “Cortar na linha da ponta” faz dois
 * retângulos; tocar em cada um vira o pedaço de fora sobre o de dentro; com os dois, as cartas.
 * Brinquedo do cartão: o 5 × 4 com a ponta no ponto 3, cortar e virar os dois pedaços.
 */

type Config = FaiscaGameConfigOf<'metade'>

const PRIMEIRO = 'Primeiro diga: vale sempre ou não vale?'
const PISCA = 'fg-m3-pisca'
const PAPEL = '#fffbea'

/** As medidas do retângulo por rodada e formato (as de `L()` no protótipo, no palco). */
function geo(config: Config, emPe: boolean) {
  if (config.stage === 'brinquedo')
    return emPe
      ? { cel: 44, ox: 73, oy: 36, sh: 0, lab: 30 }
      : { cel: 72, ox: 128, oy: 38, sh: 0, lab: 40 }
  return emPe
    ? { cel: 52, ox: 79, oy: 46, sh: 14, lab: 30 }
    : { cel: 88, ox: 132, oy: 48, sh: 24, lab: 40 }
}

/** Os quadradinhos que a diagonal corta (do canto de cima, à esquerda, ao de baixo, à direita). */
function cortados(nx: number, ny: number): [number, number][] {
  const out: [number, number][] = []
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++)
      if ((ny * i) / nx < j + 1 && (ny * (i + 1)) / nx > j) out.push([i, j])
  return out
}

/** Uma peça de papel (um triângulo) que pode virar por cima do vizinho. */
function Peca({
  x,
  y,
  w,
  h,
  d,
  cor,
  linha,
  virada,
  z = 5,
  pisca,
}: Readonly<{
  x: number
  y: number
  w: number
  h: number
  d: string
  cor: string
  linha?: boolean
  virada?: boolean
  z?: number
  pisca?: boolean
}>) {
  return (
    <span
      aria-hidden="true"
      className={cn(pisca && PISCA)}
      style={{
        ...em(x, y, w, h),
        zIndex: z,
        pointerEvents: 'none',
        transform: virada ? 'rotate(180deg)' : 'none',
        transformOrigin: '50% 50%',
        transition: 'transform .6s ease',
      }}
    >
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${w} ${h}`}
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{ display: 'block', overflow: 'visible' }}
      >
        <path
          d={d}
          fill={cor}
          stroke={linha ? '#0f1a33' : 'none'}
          strokeWidth="3"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </span>
  )
}

export function MetadeGame({
  config,
  play,
  disabled: travado,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'metade'>) {
  const [medida, emPe] = useRetrato()
  const disabled = travado || mode === 'still'
  const toy = mode === 'toy'
  const decidir = onDecide ?? onPlay
  const { base: nx, altura: ny } = config
  const todo = nx * ny
  const area = exploradorMetadeArea(config)
  const G = geo(config, emPe)
  const W = nx * G.cel
  const H = ny * G.cel
  const X = G.ox
  const Y = G.oy
  const placaAberta = config.stage === 'desenho' && play.veredito === null
  const drag = useFaiscaDrag((item, alvo) => {
    if (item === 'tri' && alvo === 'encaixe') virar()
  })

  // ── Objeto: contar, cortar na diagonal, virar ──
  const contar = () => {
    if (play.cortou) {
      onSay(play.virou[0] ? 'Escolha nas cartas.' : 'Agora ponha um triângulo em cima do outro.')
      return
    }
    if (play.contados >= todo) {
      onSay(`São ${todo} quadradinhos. Agora corte na diagonal.`)
      return
    }
    const contados = play.contados + 1
    onPlay({ ...play, contados })
    if (contados === todo) onSay(`${todo} quadradinhos no retângulo! Agora corte na diagonal.`)
  }
  function virar() {
    if (!play.cortou) {
      onSay('Primeiro corte na diagonal.')
      return
    }
    if (play.virou[0]) {
      onSay('Já está em cima. Escolha nas cartas.')
      return
    }
    onPlay({ ...play, virou: [true, false] })
    onSay('Encaixou certinho! Quantos quadradinhos de área tem um triângulo?')
  }
  const cortar = () => {
    if (config.stage === 'objeto') {
      if (play.cortou) {
        onSay('Já está cortado.')
        return
      }
      onPlay({ ...play, cortou: true })
      onSay('Dois triângulos! Ponha o de cima sobre o outro: arraste ou toque em Virar.')
      return
    }
    if (placaAberta) {
      onSay(PRIMEIRO)
      return
    }
    if (play.cortou) {
      onSay('Já está cortado. Toque em cada pedaço.')
      return
    }
    onPlay({ ...play, cortou: true })
    onSay('Dois retângulos! Toque em cada um para virar o pedaço de fora.')
  }
  const escolher = (n: number) => {
    if (config.stage === 'objeto' && play.escolha === area) {
      onSay('Agora escolha embaixo: por que é a metade?')
      return
    }
    decidir({ ...play, escolha: n })
  }

  // ── Desenho e brinquedo: cortar na linha da ponta e virar os pedaços ──
  const virarPeca = (k: 0 | 1 | -1) => {
    if (placaAberta) {
      onSay(PRIMEIRO)
      return
    }
    if (!play.cortou || k === -1) {
      onSay('Primeiro corte o retângulo na linha da ponta.')
      return
    }
    if (play.virou[k]) {
      onSay('Esse pedaço já virou.')
      return
    }
    const virou: [boolean, boolean] = [play.virou[0], play.virou[1]]
    virou[k] = true
    onPlay({ ...play, virou })
    if (!(virou[0] && virou[1])) {
      onSay('Encaixou: o pedaço de fora cobre o de dentro. Vire o outro.')
      return
    }
    if (config.stage === 'brinquedo')
      onSay(`Metade de ${todo}: ${area}!${toy ? ' Volte ao cartão e escolha.' : ''}`)
    else onSay('Os dois encaixaram! Qual é a área do triângulo torto?')
  }
  const responder = (veredito: 'certo' | 'errado') => {
    if (veredito === 'certo') decidir({ ...play, veredito })
    else {
      onPlay({ ...play, veredito })
      onSay('Então prove: corte o retângulo na linha da ponta.')
    }
  }

  // ── O desenho ──
  const L = emPe
    ? {
        acao: { x: 8, y: 256, w: 350, h: 60, fs: 22 },
        perg: { x: 8, y: 328, w: 350, fs: 18 },
        cartas: { x: 8, y: 376, w: 80, h: 76, fs: 36, gap: 10 },
        placa: { x: 8, y: 256, w: 350 },
        nfs: 20,
        lfs: 20,
      }
    : {
        acao: { x: 596, y: 58, w: 480, h: 84, fs: 30 },
        perg: { x: 596, y: 178, w: 520, fs: 26 },
        cartas: { x: 596, y: 258, w: 120, h: 100, fs: 50, gap: 16 },
        placa: { x: 24, y: 428, w: 1104 },
        nfs: 32,
        lfs: 30,
      }
  const grade: string[] = []
  for (let i = 1; i < nx; i++) grade.push(`M${X + i * G.cel} ${Y} V${Y + H}`)
  for (let j = 1; j < ny; j++) grade.push(`M${X} ${Y + j * G.cel} H${X + W}`)
  const marca =
    config.stage === 'objeto' && marks.has('cortados')
      ? cortados(nx, ny)
          .map(([i, j]) => `M${X + i * G.cel} ${Y + j * G.cel} h${G.cel} v${G.cel} h-${G.cel} Z`)
          .join(' ')
      : ''
  const SW = emPe ? 366 : 1152
  const papel = (
    <svg
      aria-hidden="true"
      width={SW}
      height={552}
      viewBox={`0 0 ${SW} 552`}
      style={{ ...em(0, 0), pointerEvents: 'none', zIndex: 3 }}
    >
      <rect x={X} y={Y} width={W} height={H} fill={PAPEL} />
      {marca ? <path className={PISCA} d={marca} fill="#ffe08a" /> : null}
      <path d={grade.join(' ')} stroke="#d8c98f" strokeWidth="2" fill="none" />
      <rect
        className={cn(marks.has('tudo') && PISCA)}
        x={X}
        y={Y}
        width={W}
        height={H}
        fill="none"
        stroke="#0f1a33"
        strokeWidth={emPe ? 4 : 5}
      />
    </svg>
  )
  const rotulos = (
    <>
      <I3Texto
        tamanho={L.lfs}
        cor={V3_COR.ilha}
        style={{ ...em(X, Y + H + 6, W), textAlign: 'center', zIndex: 8 }}
      >
        {nx}
      </I3Texto>
      <span
        aria-hidden="true"
        className={cn(marks.has('altura') && PISCA)}
        style={{
          ...em(X - G.lab - 4, Y, G.lab, H),
          ...I3_TEXTO,
          display: 'grid',
          placeItems: 'center',
          fontSize: L.lfs,
          color: V3_COR.ilha,
          zIndex: 8,
        }}
      >
        {ny}
      </span>
    </>
  )
  const pecas: ReactNode[] = []
  const alvos: ReactNode[] = []
  const linhas: string[] = []
  let acao: Readonly<{ txt: string; fazer: () => void }> | null = null
  let perg = ''
  let cartas: readonly number[] | undefined
  const alvo = (
    key: string,
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    fazer: () => void,
  ) =>
    alvos.push(
      <button
        key={key}
        type="button"
        aria-label={label}
        disabled={disabled}
        onClick={fazer}
        className="border-0 bg-transparent p-0"
        style={{
          ...em(x, y, w, h),
          borderRadius: 6,
          cursor: disabled ? 'default' : 'pointer',
          zIndex: 10,
        }}
      />,
    )

  if (config.stage === 'objeto') {
    for (let k = 0; k < play.contados; k++)
      pecas.push(
        <span
          key={`n${k}`}
          aria-hidden="true"
          style={{
            ...em(X + (k % nx) * G.cel, Y + Math.floor(k / nx) * G.cel, G.cel, G.cel),
            ...I3_TEXTO,
            display: 'grid',
            placeItems: 'center',
            fontSize: L.nfs,
            color: V3_COR.funda,
            zIndex: 8,
            pointerEvents: 'none',
          }}
        >
          {k + 1}
        </span>,
      )
    if (!play.cortou) {
      alvo('ret', X, Y, W, H, 'Retângulo: toque para contar os quadradinhos', contar)
      acao = { txt: 'Cortar na diagonal', fazer: cortar }
    } else {
      linhas.push(`M${X} ${Y} L${X + W} ${Y + H}`)
      pecas.push(
        <Peca
          key="baixo"
          x={X}
          y={Y}
          w={W}
          h={H}
          d={`M0 0 L0 ${H} L${W} ${H} Z`}
          cor="rgba(243,104,166,.55)"
          linha
        />,
      )
      if (play.virou[0]) {
        pecas.push(
          <Peca
            key="cima"
            x={X}
            y={Y}
            w={W}
            h={H}
            d={`M0 0 L${W} 0 L${W} ${H} Z`}
            cor="rgba(109,59,245,.45)"
            linha
            virada
            z={6}
          />,
        )
        perg = 'Quantos quadradinhos de área tem um triângulo?'
        cartas = config.cartas
      } else {
        const b = drag.bind('tri', disabled)
        const arrasto: CSSProperties = b.style
          ? { transform: b.style.transform, zIndex: 30 }
          : { zIndex: 11 }
        alvos.push(
          <span
            key="encaixe"
            data-fg-drop="encaixe"
            aria-hidden="true"
            style={{ ...em(X, Y, W, H), zIndex: 9 }}
          />,
          <button
            key="tri"
            type="button"
            aria-label="Triângulo de cima: arraste ou toque para virar sobre o outro"
            disabled={disabled}
            onPointerDown={b.onPointerDown}
            onPointerMove={b.onPointerMove}
            onPointerUp={b.onPointerUp}
            onPointerCancel={b.onPointerCancel}
            onClick={drag.tap(virar)}
            className="border-0 bg-transparent p-0"
            style={{
              ...em(X + G.sh, Y - G.sh, W, H),
              clipPath: 'polygon(0 0, 100% 0, 100% 100%)',
              cursor: disabled ? 'default' : 'grab',
              touchAction: 'none',
              ...arrasto,
            }}
          >
            <svg
              width={W}
              height={H}
              viewBox={`0 0 ${W} ${H}`}
              aria-hidden="true"
              style={{ display: 'block', overflow: 'visible' }}
            >
              <path
                d={`M0 0 L${W} 0 L${W} ${H} Z`}
                fill="rgba(109,59,245,.45)"
                stroke="#0f1a33"
                strokeWidth="3"
                strokeLinejoin="round"
              />
            </svg>
          </button>,
        )
        acao = { txt: 'Virar e pôr em cima', fazer: virar }
      }
    }
  } else {
    // O triângulo torto: base embaixo, ponta em cima no ponto `ponta`.
    const A = (config.ponta ?? 1) * G.cel
    const wl = A
    const wr = W - A
    linhas.push(`M${X + A} ${Y} L${X} ${Y + H} L${X + W} ${Y + H} Z`)
    const dentro = marks.has('dentro')
    const direita = marks.has('direita')
    pecas.push(
      <Peca
        key="dentro-esq"
        x={X}
        y={Y}
        w={wl}
        h={H}
        d={`M${wl} 0 L${wl} ${H} L0 ${H} Z`}
        cor="rgba(243,104,166,.6)"
        pisca={dentro}
      />,
      <Peca
        key="dentro-dir"
        x={X + A}
        y={Y}
        w={wr}
        h={H}
        d={`M0 0 L0 ${H} L${wr} ${H} Z`}
        cor="rgba(243,104,166,.6)"
        pisca={dentro || direita}
      />,
    )
    if (play.cortou) {
      linhas.push(`M${X + A} ${Y - 10} V${Y + H + 10}`)
      pecas.push(
        <Peca
          key="fora-esq"
          x={X}
          y={Y}
          w={wl}
          h={H}
          d={`M0 0 L${wl} 0 L0 ${H} Z`}
          cor="rgba(109,59,245,.45)"
          linha
          virada={play.virou[0]}
          z={6}
        />,
        <Peca
          key="fora-dir"
          x={X + A}
          y={Y}
          w={wr}
          h={H}
          d={`M0 0 L${wr} 0 L${wr} ${H} Z`}
          cor="rgba(109,59,245,.45)"
          linha
          virada={play.virou[1]}
          z={6}
          pisca={direita}
        />,
      )
      // O pedaço estreito ganha alvo mais largo para fora do retângulo (56 px no mínimo).
      const ext = wl < 56 ? 60 - wl : 0
      alvo('esq', X - ext, Y, wl + ext, H, 'Retângulo da esquerda: virar o pedaço de fora', () =>
        virarPeca(0),
      )
      alvo('dir', X + A, Y, wr, H, 'Retângulo da direita: virar o pedaço de fora', () =>
        virarPeca(1),
      )
    } else {
      alvo('ret', X, Y, W, H, 'Retângulo com o triângulo torto', () => virarPeca(-1))
      if (!placaAberta) acao = { txt: 'Cortar na linha da ponta', fazer: cortar }
    }
    if (config.stage === 'desenho' && play.virou[0] && play.virou[1]) {
      perg = 'Qual é a área do triângulo torto?'
      cartas = config.cartas
    }
    if (config.stage === 'brinquedo')
      perg = 'Corte na linha da ponta e vire os dois pedaços de fora.'
  }

  const traco = (
    <svg
      aria-hidden="true"
      width={SW}
      height={552}
      viewBox={`0 0 ${SW} 552`}
      style={{ ...em(0, 0), pointerEvents: 'none', zIndex: 7 }}
    >
      {linhas.map((d, k) =>
        k === 0 && config.stage !== 'objeto' ? (
          <path key={d} d={d} stroke="#0f1a33" strokeWidth="3" fill="none" strokeLinejoin="round" />
        ) : (
          <path
            key={d}
            d={d}
            stroke="#cf3f36"
            strokeWidth={emPe ? 4 : 5}
            strokeDasharray="10 7"
            fill="none"
            strokeLinecap="round"
          />
        ),
      )}
    </svg>
  )

  return (
    <V3Palco medida={medida} emPe={emPe}>
      {papel}
      {pecas}
      {traco}
      {rotulos}
      {alvos}
      {acao ? (
        <I3Botao
          label={acao.txt}
          onClick={acao.fazer}
          disabled={disabled}
          fonte={L.acao.fs}
          style={{ ...em(L.acao.x, L.acao.y, L.acao.w, L.acao.h), zIndex: 20 }}
        >
          {acao.txt}
        </I3Botao>
      ) : null}
      {perg ? (
        <I3Texto
          nunito
          tamanho={L.perg.fs}
          style={{
            ...em(L.perg.x, L.perg.y, L.perg.w),
            lineHeight: 1.25,
            ...(emPe ? { textAlign: 'center' as const } : {}),
          }}
        >
          {perg}
        </I3Texto>
      ) : null}
      {cartas ? (
        <div style={{ ...em(L.cartas.x, L.cartas.y), zIndex: 30 }}>
          <I3Cartas
            options={cartas}
            value={play.escolha}
            marks={marks}
            disabled={disabled}
            label={perg}
            onPick={escolher}
            w={L.cartas.w}
            h={L.cartas.h}
            fonte={L.cartas.fs}
            gap={L.cartas.gap}
          />
        </div>
      ) : null}
      {placaAberta && config.placa ? (
        <V3Camada x={L.placa.x} y={L.placa.y} w={L.placa.w} z={35}>
          <PlacaConferir placa={config.placa} disabled={disabled} onResponder={responder} />
        </V3Camada>
      ) : null}
      {config.stage === 'objeto' ? (
        <V3Porque
          porque={config.porque}
          escolha={play.porque}
          marks={marks}
          emPe={emPe}
          disabled={disabled}
          onEscolher={(i) => decidir({ ...play, porque: i })}
        />
      ) : null}
    </V3Palco>
  )
}

/** O cartão: o retângulo com o triângulo torto dentro (sem a malha completa). */
export function figuraMetade(config: Config): ReactNode {
  if (!config.card) return null
  const { base: nx, altura: ny } = config
  const todo = nx * ny
  const desenho = (cel: boolean) => {
    const [cl, ox, oy] = cel ? ([28, 101, 100] as const) : ([40, 790, 52] as const)
    const w = nx * cl
    const hh = ny * cl
    const a = (config.ponta ?? 1) * cl
    const linhas = cel
      ? [
          `Um retângulo tem ${todo} quadradinhos.`,
          'Um triângulo tem a mesma base',
          'e a mesma altura. Quantos',
          'quadradinhos de área tem o triângulo?',
        ]
      : [
          `Um retângulo tem ${todo} quadradinhos. Um triângulo tem`,
          'a mesma base e a mesma altura.',
          'Quantos quadradinhos de área tem o triângulo?',
        ]
    const ticks: ReactNode[] = []
    for (let i = 1; i < nx; i++)
      ticks.push(
        <path
          key={`b${i}`}
          d={`M${ox + i * cl} ${oy + hh} v${cel ? -8 : -10}`}
          stroke="#d8c98f"
          strokeWidth="2"
        />,
      )
    for (let j = 1; j < ny; j++)
      ticks.push(
        <path
          key={`a${j}`}
          d={`M${ox} ${oy + j * cl} h${cel ? 8 : 10}`}
          stroke="#d8c98f"
          strokeWidth="2"
        />,
      )
    return (
      <>
        {linhas.map((l, i) => (
          <text
            key={l}
            x={cel ? 171 : 40}
            y={cel ? 20 + i * 19 : 82 + i * 44}
            textAnchor={cel ? 'middle' : 'start'}
            style={{
              fontFamily: 'var(--font-nunito, Nunito), sans-serif',
              fontWeight: 900,
              fontSize: cel ? 15 : 24,
              fill: i === linhas.length - 1 ? '#3a1a9e' : '#0f1a33',
            }}
          >
            {l}
          </text>
        ))}
        <rect x={ox} y={oy} width={w} height={hh} fill={PAPEL} stroke="#0f1a33" strokeWidth="3" />
        {ticks}
        <path
          d={`M${ox + a} ${oy} L${ox} ${oy + hh} L${ox + w} ${oy + hh} Z`}
          fill="#f9b8d4"
          stroke="#0f1a33"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      </>
    )
  }
  return (
    <I3Figura
      label={`Um retângulo tem ${todo} quadradinhos. Um triângulo tem a mesma base e a mesma altura. Quantos quadradinhos de área tem o triângulo? Desenho: o retângulo de ${nx} por ${ny} com um triângulo torto dentro, de base embaixo e ponta em cima.`}
      largo={desenho(false)}
      retrato={desenho(true)}
    />
  )
}
