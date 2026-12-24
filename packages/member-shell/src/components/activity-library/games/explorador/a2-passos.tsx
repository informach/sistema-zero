'use client'

import { aulaPassosTexto } from '@sistemazero/core/activity-games/explorador/a2'
import { useEffect, useState } from 'react'
import { cn } from '../../../../lib/cn'
import {
  A2_BALOO,
  A2_COR,
  A2_PACE,
  A2Bolinhas,
  A2Prancha,
  a2Maiuscula,
  a2Ordinal,
  a2Palavra,
  useA2Arrasto,
  useA2Depois,
} from './a2-comum'
import type { ExploradorGameProps } from './tipos'

/**
 * A06 · Do começo até o destino (protótipo `A06-Passos`). Uma fileira de pedras no rio, a Debinha
 * na pedra do começo (com a bandeirinha) e a placa “avance N” com os pezinhos. Arrastar a Debinha
 * (ou tocar na pedra) até onde ela chega: ela pula pedra por pedra, “um passo, dois passos”, com um
 * arco e um selo de bolinhas em cada pulo, e só então confere. Errou: a pedra treme, a bandeirinha
 * do começo pisca (`comeco`, contou o começo) ou os selos a mais ficam vermelhos (`passou`); depois
 * de um tempo ela volta para o começo. Os dois momentos mudam só a config (pedras, começo, passos).
 */

type Props = ExploradorGameProps<'aula_passos'>
/** A Debinha flat 2D do vídeo da aula (`scripts/cursos/estudio/ilustra-das-atividades.ts`). */
const DEBINHA = '/ilustra/debinha-flat-pulando.webp'
const ALTURA = 552

function Pe() {
  return (
    <svg width="44" height="44" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M9 21c-2.4 0-3.4-2-3.1-4.6.3-2.6 1.3-6.4 3.6-6.4s2.7 3.2 2.3 6.2C11.5 19.2 10.9 21 9 21z"
        fill={A2_COR.degrau}
      />
      <circle cx="7.4" cy="6.6" r="1.4" fill={A2_COR.degrau} />
      <circle cx="10.4" cy="5.4" r="1.5" fill={A2_COR.degrau} />
      <circle cx="13.4" cy="6" r="1.4" fill={A2_COR.degrau} />
      <circle cx="15.6" cy="8" r="1.2" fill={A2_COR.degrau} />
    </svg>
  )
}

function Arvore({ x, y, e = 1 }: Readonly<{ x: number; y: number; e?: number }>) {
  return (
    <g transform={`translate(${x} ${y}) scale(${e})`}>
      <path d="M-6 0V-52H6V0Z" fill="#96653f" />
      <circle cx="-20" cy="-52" r="24" fill="#359f70" />
      <circle cx="20" cy="-52" r="24" fill="#359f70" />
      <circle cx="0" cy="-70" r="32" fill="#5cc06d" />
      <ellipse cx="-10" cy="-84" rx="9" ry="5" fill="#98e27c" />
    </g>
  )
}

function Taboa({ x, y }: Readonly<{ x: number; y: number }>) {
  return (
    <g transform={`translate(${x} ${y})`} strokeLinecap="round" fill="none">
      <path d="M0 0L-9 -64M4 0L13 -80M1 0L-24 -34M4 0L30 -40" stroke="#1c8a5a" strokeWidth="5" />
      <path d="M-9 -62V-84M13 -78V-100" stroke="#b5653b" strokeWidth="11" />
    </g>
  )
}

/** O lugar do vídeo: céu, morros, árvores, o rio raso e a margem de cá. Só enfeite. */
function Rio() {
  return (
    <svg
      aria-hidden="true"
      width="1152"
      height={ALTURA}
      viewBox={`0 0 1152 ${ALTURA}`}
      className="absolute inset-0"
    >
      <path d="M0 0H1152V320H0Z" fill="#bdeaff" />
      <circle cx="1062" cy="66" r="42" fill="#fff0a6" />
      <circle cx="1062" cy="66" r="34" fill="#ffce54" />
      <path
        d="M560 74a20 20 0 0 1 20-20a28 28 0 0 1 52-4a22 22 0 0 1 34 24Z M812 104a15 15 0 0 1 15-15a22 22 0 0 1 40-3a17 17 0 0 1 27 18Z"
        fill="#fffdf4"
      />
      <path d="M0 226C160 176 330 190 520 236C720 262 900 158 1152 190V320H0Z" fill="#93dcae" />
      <path d="M0 258C220 220 420 236 620 262C820 276 980 226 1152 244V320H0Z" fill="#b6ea92" />
      <Arvore x={702} y={262} e={0.72} />
      <Arvore x={1006} y={258} e={0.86} />
      <Arvore x={1094} y={272} e={1.16} />
      <path d="M0 284C200 270 380 302 576 286C780 270 960 300 1152 284V320H0Z" fill="#f4dfa8" />
      <path
        d="M0 290 C 200 276, 380 308, 576 292 C 780 276, 960 306, 1152 290 V 492 C 960 506, 780 480, 576 494 C 380 508, 200 480, 0 494 Z"
        fill="#9fd3f2"
      />
      <path
        d="M190 322 h70 M300 474 h90 M640 318 h80 M900 474 h70 M1010 326 h60"
        stroke="#e8f6ff"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M0 486 C 200 474, 380 502, 576 488 C 780 474, 960 500, 1152 486 V 552 H 0 Z"
        fill="#f4dfa8"
      />
      <path
        d="M0 494 C 200 482, 380 510, 576 496 C 780 482, 960 508, 1152 494 V 552 H 0 Z"
        fill="#a8df86"
      />
      <path
        d="M150 528v-10m7 10l5-8m-19 8l-5-8M430 534v-10m7 10l5-8m-19 8l-5-8M720 526v-10m7 10l5-8m-19 8l-5-8M980 534v-10m7 10l5-8m-19 8l-5-8"
        stroke="#3fa65c"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <Taboa x={1108} y={508} />
      <Taboa x={24} y={512} />
    </svg>
  )
}

export function PassosJogo({ config, play, disabled, marks, onDecide, onSay }: Props) {
  const { pedras: n, inicio, passos } = config
  const gap = n <= 6 ? 176 : Math.floor(1092 / n)
  const largura = Math.min(130, gap - 14)
  const cx = (i: number) => 576 - ((n - 1) * gap) / 2 + i * gap
  const pe = (i: number) => ({ x: cx(i) - 65, y: 228 })
  const { depois } = useA2Depois()
  /** Os pulos na tela: onde ela está, quantos passos já deu e o ponto no ar. */
  const [pulo, setPulo] = useState<{
    em: number
    feitos: number
    ar?: { x: number; y: number }
  } | null>(null)
  const [voltou, setVoltou] = useState(false)
  const [piscaComeco, setPiscaComeco] = useState(false)
  const errou = play.pedra !== null && marks.has(`pedra-${play.pedra}`)
  // Depois do erro (o porquê na tela), ela volta para o começo.
  useEffect(() => {
    if (!errou) return
    const timer = setTimeout(() => setVoltou(true), A2_PACE.volta)
    return () => clearTimeout(timer)
  }, [errou])
  useEffect(() => {
    if (play.pedra === null) setVoltou(false)
  }, [play.pedra])

  const parada = play.pedra !== null && !voltou ? play.pedra : inicio
  const onde = pulo ? (pulo.ar ?? pe(pulo.em)) : pe(parada)
  const feitos = pulo ? pulo.feitos : Math.max(0, parada - inicio)
  const pedir = `Avance ${a2Palavra(passos)} espaços: leve a Debinha até onde ela chega.`

  function ir(k: number) {
    if (disabled || pulo) return
    if (k === inicio) {
      setPiscaComeco(true)
      depois(() => setPiscaComeco(false), 1200)
      onSay('Essa é a pedra do começo. Aqui ela ainda não deu nenhum passo.')
      return
    }
    if (k < inicio) {
      onDecide?.({ mechanic: 'aula_passos', pedra: k })
      return
    }
    setVoltou(false)
    setPulo({ em: inicio, feitos: 0 })
    onSay('Vamos ver. Começo...')
    const P = A2_PACE.passo
    for (let j = 1; j <= k - inicio; j++) {
      depois(
        () =>
          setPulo({
            em: inicio + j - 1,
            feitos: j - 1,
            ar: { x: (cx(inicio + j - 1) + cx(inicio + j)) / 2 - 65, y: 138 },
          }),
        Math.max(0, P * j - P * 0.42),
      )
      depois(() => {
        setPulo({ em: inicio + j, feitos: j })
        onSay(`${a2Maiuscula(aulaPassosTexto(j))}!`)
      }, P * j)
    }
    depois(
      () => {
        setPulo(null)
        onDecide?.({ mechanic: 'aula_passos', pedra: k })
      },
      P * (k - inicio) + P * 0.84,
    )
  }
  /** Em que pedra a Debinha cai se for solta agora. */
  function alvoDe(_: string, dx: number, dy: number): number | null {
    const c = onde.x + dx + 65
    const m = onde.y + dy + 85
    let k = -1
    for (let i = 0; i < n; i++) if (Math.abs(c - cx(i)) < gap / 2) k = i
    return k < 0 || m < 188 || m > 588 ? null : k
  }
  const drag = useA2Arrasto((item, dx, dy) => {
    const k = alvoDe(item, dx, dy)
    if (k === null) {
      onSay('Solte a Debinha em cima de uma pedra.')
      return
    }
    ir(k)
  })
  const aceso = drag.previa(alvoDe)
  const arrastando = drag.arrasto !== null

  return (
    <A2Prancha altura={ALTURA} label="As pedras do rio">
      <Rio />

      <button
        type="button"
        aria-label={`Avance ${a2Palavra(passos)} espaços`}
        onClick={() => onSay(pedir)}
        className="absolute flex items-center gap-1 rounded-[26px] border-0 bg-white"
        style={{
          left: 24,
          top: 18,
          height: 84,
          padding: '0 18px 0 14px',
          boxShadow: `0 0 0 3px ${A2_COR.borda}, 0 7px 0 3px ${A2_COR.borda}`,
          zIndex: 8,
        }}
      >
        <svg width="46" height="46" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M4 12h13M12 6l6 6-6 6"
            stroke={A2_COR.main}
            strokeWidth="3.2"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {Array.from({ length: passos }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: pezinhos iguais, um por passo
          <Pe key={i} />
        ))}
        <span
          className="ml-1.5 text-[26px] font-extrabold"
          style={{ fontFamily: A2_BALOO, color: A2_COR.degrau }}
        >
          {passos}
        </span>
      </button>

      {Array.from({ length: feitos }, (_, idx) => {
        const j = idx + 1
        const a = cx(inicio + j - 1) + 14
        const b = cx(inicio + j) - 14
        const passou = !pulo && marks.has('passou') && !voltou && j > passos
        return (
          <div key={`passo-${j}`}>
            <svg
              aria-hidden="true"
              width="100"
              height="80"
              viewBox="0 0 100 80"
              preserveAspectRatio="none"
              className="pointer-events-none absolute"
              style={{ left: a, top: 174, width: b - a, zIndex: 4 }}
            >
              <path
                d="M3 78 Q50 -10 97 78"
                stroke={A2_COR.main}
                strokeWidth="5"
                fill="none"
                strokeDasharray="10 8"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <span
              aria-hidden="true"
              className="fg-a2-aparece absolute rounded-[20px]"
              style={{
                left: (a + b) / 2 - 36,
                top: 134,
                width: 72,
                height: 72,
                zIndex: 6,
                background: passou ? A2_COR.vermelhoClaro : '#fff',
                boxShadow: `0 0 0 3px ${passou ? A2_COR.vermelho : A2_COR.main}`,
              }}
            >
              <A2Bolinhas n={j} tamanho={72} />
            </span>
          </div>
        )
      })}

      {Array.from({ length: n }, (_, i) => {
        const chegou = !pulo && !voltou && play.pedra === i && i === inicio + passos
        const errada = !pulo && !voltou && errou && play.pedra === i
        return (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: as pedras da fileira são fixas
            key={i}
            type="button"
            data-fg-alvo={aceso === i ? '' : undefined}
            aria-label={`${a2Maiuscula(a2Ordinal(i))} pedra${i === inicio ? ', o começo' : ''}`}
            disabled={disabled}
            onClick={() => ir(i)}
            className={cn('absolute border-0 bg-transparent p-0', errada && 'fg-wrong')}
            style={{ left: cx(i) - largura / 2, top: 382, width: largura, height: 84, zIndex: 3 }}
          >
            <svg
              width="100%"
              height="84"
              viewBox="0 0 130 84"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <ellipse cx="65" cy="62" rx="60" ry="18" fill="rgba(15,26,51,.16)" />
              <path
                d="M8 52 C 6 26, 34 12, 65 12 C 98 12, 126 26, 122 52 C 118 66, 12 66, 8 52 Z"
                fill={
                  chegou ? A2_COR.ouro : errada ? '#f4b4ad' : i === inicio ? '#c9d3e3' : '#b3bccc'
                }
                stroke={chegou ? '#b98100' : errada ? A2_COR.vermelho : '#7f8aa0'}
                strokeWidth="5"
              />
              <ellipse cx="46" cy="28" rx="18" ry="6" fill="#fff" opacity=".35" />
            </svg>
          </button>
        )
      })}

      <svg
        aria-hidden="true"
        width="44"
        height="168"
        viewBox="0 0 44 168"
        className={cn(
          'pointer-events-none absolute',
          (piscaComeco || (marks.has('comeco') && !voltou && !pulo)) && 'fg-wrong',
        )}
        style={{ left: cx(inicio) - 78, top: 232, zIndex: 5, transformOrigin: '6px 166px' }}
      >
        <path d="M6 166 V6" stroke="#5f4a2e" strokeWidth="5" strokeLinecap="round" />
        <path d="M8 6 L40 16 L8 28 Z" fill="#ff8a3d" />
      </svg>

      <button
        type="button"
        aria-label="Debinha. Arraste até a pedra onde ela chega."
        disabled={disabled}
        {...drag.bind('debinha', disabled || pulo !== null)}
        onClick={drag.toque(() => onSay('Arraste a Debinha, ou toque na pedra onde ela chega.'))}
        className="absolute touch-none border-0 bg-transparent p-0"
        style={{
          left: onde.x,
          top: onde.y,
          width: 130,
          height: 170,
          zIndex: arrastando ? 50 : 20,
          cursor: 'grab',
          transform: arrastando
            ? `translate(${drag.arrasto?.dx ?? 0}px, ${drag.arrasto?.dy ?? 0}px) scale(1.08)`
            : undefined,
          transition: arrastando ? 'none' : 'left .26s ease, top .26s ease',
        }}
      >
        <img
          src={DEBINHA}
          alt=""
          draggable={false}
          className="pointer-events-none h-[170px] w-[130px] object-contain object-bottom"
        />
      </button>
    </A2Prancha>
  )
}
