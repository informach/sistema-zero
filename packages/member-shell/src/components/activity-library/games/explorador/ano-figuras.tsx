import type { AnoFigura } from '@sistemazero/core/activity-games'
import type { CSSProperties, ReactNode } from 'react'

/**
 * As figuras do conteúdo do ano (aulas 19 a 32 e acampamentos 5 a 8 do Explorador), todas numa
 * caixa de 100 × 100: os sólidos e as caixas abertas, as figuras planas e as coisas do dia a dia.
 * Desenho plano, de contorno firme, como o das outras peças. Nada aqui conhece a solução.
 */

const TINTA = '#0f1a33'
const AZUL = '#3b82f6'
const AZUL_CLARO = '#93c5fd'
const AZUL_ESCURO = '#1d4ed8'
const traco = {
  stroke: TINTA,
  strokeWidth: 3,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const
const oculto = { ...traco, strokeWidth: 2, strokeDasharray: '5 5', fill: 'none' } as const

/** Uma caixa em perspectiva, com as arestas de trás tracejadas (dá para contar as faces). */
function bloco(w: number, h: number, d: number, cores: readonly [string, string, string]) {
  const x = (100 - w - d) / 2
  const y = (100 - h - d) / 2 + d
  return (
    <>
      <path d={`M${x} ${y}l${d} ${-d}h${w}l${-d} ${d}z`} fill={cores[1]} {...traco} />
      <path d={`M${x + w} ${y}l${d} ${-d}v${h}l${-d} ${d}z`} fill={cores[2]} {...traco} />
      <path d={`M${x} ${y}h${w}v${h}h${-w}z`} fill={cores[0]} {...traco} />
      <path d={`M${x} ${y + h}l${d} ${-d}h${w}M${x + d} ${y + h - d}v${-h}`} {...oculto} />
    </>
  )
}
const quadrados = (
  l: number,
  casas: readonly (readonly [number, number])[],
  x: number,
  y: number,
) =>
  casas.map(([cx, cy]) => (
    <rect
      key={`${cx},${cy}`}
      x={x + cx * l}
      y={y + cy * l}
      width={l}
      height={l}
      fill={AZUL_CLARO}
      {...traco}
    />
  ))
const bicho = (cor: string, orelhas: ReactNode, focinho: ReactNode) => (
  <>
    {orelhas}
    <circle cx="50" cy="56" r="33" fill={cor} {...traco} />
    <circle cx="38" cy="50" r="4.5" fill={TINTA} />
    <circle cx="62" cy="50" r="4.5" fill={TINTA} />
    {focinho}
  </>
)
const letra = (d: string) => (
  <path
    d={d}
    fill="none"
    stroke="#6d3bf5"
    strokeWidth="15"
    strokeLinejoin="round"
    strokeLinecap="round"
  />
)
const plana = (d: string, cor: string) => <path d={d} fill={cor} {...traco} />

const DESENHOS: Readonly<Record<AnoFigura, ReactNode>> = {
  cubo: bloco(56, 56, 22, [AZUL, AZUL_CLARO, AZUL_ESCURO]),
  paralelepipedo: bloco(70, 38, 20, ['#22c55e', '#86efac', '#15803d']),
  piramide: (
    <>
      <path d="M50 10L12 74l28 16z" fill="#fbbf24" {...traco} />
      <path d="M50 10L40 90l48-18z" fill="#f59e0b" {...traco} />
      <path d="M12 74l48-16 28 14M60 58L50 10" {...oculto} />
    </>
  ),
  cone: (
    <>
      <path d="M50 8L16 78a34 12 0 0 0 68 0z" fill="#fb923c" {...traco} />
      <path d="M16 78a34 12 0 0 1 68 0" {...oculto} />
    </>
  ),
  cilindro: (
    <>
      <path d="M20 22v56a30 12 0 0 0 60 0V22z" fill="#a78bfa" {...traco} />
      <ellipse cx="50" cy="22" rx="30" ry="12" fill="#ddd6fe" {...traco} />
      <path d="M20 78a30 12 0 0 1 60 0" {...oculto} />
    </>
  ),
  esfera: (
    <>
      <circle cx="50" cy="50" r="38" fill="#f472b6" {...traco} />
      <path d="M12 50a38 12 0 0 0 76 0" fill="none" {...traco} strokeWidth={2} />
      <path d="M12 50a38 12 0 0 1 76 0" {...oculto} />
    </>
  ),
  'planta-cubo': quadrados(
    23,
    [
      [1, 0],
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
      [1, 2],
    ],
    4,
    15,
  ),
  'planta-paralelepipedo': (
    <>
      <path d="M18 34h30v32H18zM68 34h30v32H68z" fill="#86efac" {...traco} />
      <path d="M2 34h16v32H2zM48 34h20v32H48z" fill="#22c55e" {...traco} />
      <path d="M18 16h30v18H18zM18 66h30v18H18z" fill="#bbf7d0" {...traco} />
    </>
  ),
  'planta-piramide': (
    <>
      <path d="M34 34h32v32H34z" fill="#f59e0b" {...traco} />
      <path
        d="M34 34L50 4l16 30zM34 66l16 30 16-30zM34 34L4 50l30 16zM66 34l30 16-30 16z"
        fill="#fde68a"
        {...traco}
      />
    </>
  ),
  'planta-cone': (
    <>
      <path d="M50 4L16 58a62 62 0 0 0 68 0z" fill="#fed7aa" {...traco} />
      <circle cx="50" cy="83" r="14" fill="#fb923c" {...traco} />
    </>
  ),
  'planta-cilindro': (
    <>
      <path d="M10 30h80v40H10z" fill="#ddd6fe" {...traco} />
      <circle cx="50" cy="16" r="13" fill="#a78bfa" {...traco} />
      <circle cx="50" cy="84" r="13" fill="#a78bfa" {...traco} />
    </>
  ),
  triangulo: plana('M50 14L90 84H10z', '#34d399'),
  quadrado: plana('M18 18h64v64H18z', '#60a5fa'),
  retangulo: plana('M6 28h88v44H6z', '#fbbf24'),
  trapezio: plana('M32 24h36l26 52H6z', '#f472b6'),
  paralelogramo: plana('M30 26h64L70 74H6z', '#a78bfa'),
  losango: plana('M50 8l34 42-34 42-34-42z', '#fb923c'),
  pentagono: plana('M50 10l40 30-15 47H25L10 40z', '#2dd4bf'),
  hexagono: plana('M28 14h44l22 36-22 36H28L6 50z', '#f87171'),
  circulo: <circle cx="50" cy="50" r="38" fill="#fde047" {...traco} />,
  caixa: (
    <>
      {bloco(64, 42, 20, ['#d6a15f', '#f0cd9b', '#a8733a'])}
      <path d="M40 47v42" stroke="#f8e3c0" strokeWidth="8" />
    </>
  ),
  dado: (
    <>
      {bloco(56, 56, 22, ['#ffffff', '#f1f5f9', '#cbd5e1'])}
      {[
        [25, 48],
        [53, 76],
        [39, 62],
        [53, 48],
        [25, 76],
      ].map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r="4.5" fill="#dc2626" />
      ))}
    </>
  ),
  lata: (
    <>
      <path d="M22 18v64a28 10 0 0 0 56 0V18z" fill="#cbd5e1" {...traco} />
      <path d="M22 36a28 10 0 0 0 56 0v28a28 10 0 0 1-56 0z" fill="#ef4444" {...traco} />
      <ellipse cx="50" cy="18" rx="28" ry="10" fill="#e2e8f0" {...traco} />
    </>
  ),
  bola: (
    <>
      <circle cx="50" cy="50" r="38" fill="#f8fafc" {...traco} />
      <path d="M50 34l15 11-6 18H41l-6-18z" fill={TINTA} />
      <path d="M50 34V13M65 45l21-7M59 63l12 18M41 63L29 81M35 45l-21-7" fill="none" {...traco} />
    </>
  ),
  chapeu: (
    <>
      <path d="M50 6L22 80a28 9 0 0 0 56 0z" fill="#ec4899" {...traco} />
      <path d="M40 34l22 8M32 56l38 10" stroke="#fde047" strokeWidth="6" strokeLinecap="round" />
      <circle cx="50" cy="8" r="6" fill="#fde047" {...traco} />
    </>
  ),
  maca: (
    <>
      <path
        d="M50 30c-10-8-36-6-36 22 0 22 18 40 28 40 5 0 6-2 8-2s3 2 8 2c10 0 28-18 28-40 0-28-26-30-36-22z"
        fill="#ef4444"
        {...traco}
      />
      <path d="M50 30c0-10 3-16 9-21" fill="none" {...traco} />
      <path d="M56 20c6-9 16-10 22-8-3 8-12 13-22 8z" fill="#22c55e" {...traco} />
    </>
  ),
  banana: (
    <path
      d="M18 24c4 34 28 56 62 52 6-1 8-8 2-10C58 62 42 46 34 20c-3-8-17-6-16 4z"
      fill="#fde047"
      {...traco}
    />
  ),
  uva: (
    <>
      <path d="M50 26V8M50 14c8-8 18-6 22-2-4 8-14 10-22 2z" fill="#22c55e" {...traco} />
      {[
        [32, 36],
        [50, 34],
        [68, 36],
        [41, 52],
        [59, 52],
        [50, 69],
      ].map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r="11" fill="#8b5cf6" {...traco} />
      ))}
    </>
  ),
  laranja: (
    <>
      <circle cx="50" cy="55" r="35" fill="#fb923c" {...traco} />
      <path d="M50 22c4-10 14-14 24-12-2 10-12 16-24 12z" fill="#22c55e" {...traco} />
    </>
  ),
  bolinha: (
    <>
      <circle cx="50" cy="50" r="34" fill="#38bdf8" {...traco} />
      <path
        d="M32 42c3-9 10-14 18-14"
        fill="none"
        stroke="#fff"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </>
  ),
  flor: (
    <>
      <path d="M50 58v36M50 82c10-2 16-8 18-14-10-2-16 4-18 14z" fill="#22c55e" {...traco} />
      {[0, 72, 144, 216, 288].map((g) => (
        <circle
          key={g}
          cx="50"
          cy="22"
          r="13"
          fill="#f472b6"
          {...traco}
          transform={`rotate(${g} 50 40)`}
        />
      ))}
      <circle cx="50" cy="40" r="10" fill="#fde047" {...traco} />
    </>
  ),
  lapis: (
    <g transform="rotate(45 50 50)">
      <path d="M38 10h24v58L50 92 38 68z" fill="#fbbf24" {...traco} />
      <path d="M38 10h24v12H38z" fill="#f472b6" {...traco} />
      <path d="M38 68h24L50 92z" fill="#fde7c4" {...traco} />
      <path d="M46 84h8l-4 8z" fill={TINTA} />
    </g>
  ),
  meia: (
    <>
      <path d="M36 10h30v40l18 16c8 8 0 22-12 22-8 0-12-3-18-8L36 62z" fill="#60a5fa" {...traco} />
      <path d="M36 10h30v12H36z" fill="#ffffff" {...traco} />
    </>
  ),
  peixe: (
    <>
      <path d="M66 50l26-22v44z" fill="#fb923c" {...traco} />
      <ellipse cx="42" cy="50" rx="34" ry="24" fill="#fdba74" {...traco} />
      <circle cx="26" cy="44" r="4.5" fill={TINTA} />
      <path d="M46 32c8 10 8 26 0 36" fill="none" {...traco} />
    </>
  ),
  estrela: plana('M50 8l13 27 30 4-22 21 5 30-26-14-26 14 5-30L7 39l30-4z', '#fde047'),
  sol: (
    <>
      <path
        d="M50 4v14M50 82v14M4 50h14M82 50h14M17 17l10 10M73 73l10 10M17 83l10-10M73 27l10-10"
        fill="none"
        {...traco}
        strokeWidth={6}
      />
      <circle cx="50" cy="50" r="24" fill="#fb923c" {...traco} />
    </>
  ),
  lua: plana('M64 9A42 42 0 1 0 91 62 35 35 0 1 1 64 9z', '#a5b4fc'),
  gato: bicho(
    '#fb923c',
    <path d="M20 44l2-32 24 14zM80 44l-2-32-24 14z" fill="#fb923c" {...traco} />,
    <path
      d="M45 62h10l-5 6zM50 68v5M50 73c-4 5-10 4-12 0M50 73c4 5 10 4 12 0M8 60h16M76 60h16"
      fill="none"
      {...traco}
      strokeWidth={2.5}
    />,
  ),
  cachorro: bicho(
    '#d6a15f',
    <path
      d="M24 34C8 30 6 56 14 68c8 2 14-12 14-22zM76 34c16-4 18 22 10 34-8 2-14-12-14-22z"
      fill="#8a5a2b"
      {...traco}
    />,
    <>
      <ellipse cx="50" cy="66" rx="15" ry="12" fill="#fde7c4" {...traco} strokeWidth={2.5} />
      <ellipse cx="50" cy="61" rx="6" ry="4.5" fill={TINTA} />
    </>,
  ),
  passaro: (
    <>
      <path d="M84 40l14 6-14 8z" fill="#f59e0b" {...traco} />
      <path d="M12 66L2 48l24 8z" fill="#0284c7" {...traco} />
      <ellipse cx="46" cy="58" rx="34" ry="24" fill="#38bdf8" {...traco} />
      <circle cx="70" cy="42" r="19" fill="#38bdf8" {...traco} />
      <circle cx="75" cy="38" r="4.5" fill={TINTA} />
      <path d="M28 54c10-6 24-4 28 6-8 10-22 8-28-6z" fill="#0284c7" {...traco} />
    </>
  ),
  coelho: bicho(
    '#e2e8f0',
    <path
      d="M34 34C20 14 26 0 34 2c10 2 12 20 12 28zM66 34C80 14 74 0 66 2c-10 2-12 20-12 28z"
      fill="#e2e8f0"
      {...traco}
    />,
    <path d="M45 62h10l-5 6zM50 68v8M44 78h12v8H44z" fill="#fff" {...traco} strokeWidth={2.5} />,
  ),
  livro: (
    <>
      <path
        d="M50 22C38 12 20 12 8 16v62c12-4 30-4 42 6 12-10 30-10 42-6V16c-12-4-30-4-42 6z"
        fill="#f8fafc"
        {...traco}
      />
      <path
        d="M50 22v62M18 32c8-2 16-1 22 2M18 46c8-2 16-1 22 2M82 32c-8-2-16-1-22 2M82 46c-8-2-16-1-22 2"
        fill="none"
        {...traco}
        strokeWidth={2.5}
      />
    </>
  ),
  copo: (
    <>
      <path d="M20 10h60l-8 80H28z" fill="#e0f2fe" {...traco} />
      <path d="M23 40h54l-5 50H28z" fill="#38bdf8" {...traco} />
    </>
  ),
  seta: plana('M8 38h46V18l40 32-40 32V62H8z', '#1b5cf3'),
  bandeira: (
    <>
      <path d="M24 94V8" fill="none" {...traco} strokeWidth={6} />
      <path d="M26 12h60L70 32l16 20H26z" fill="#ef4444" {...traco} />
    </>
  ),
  'letra-a': letra('M20 88L50 12l30 76M31 62h38'),
  'letra-f': letra('M30 88V14h46M30 50h34'),
  'letra-f-espelhada': letra('M70 88V14H24M70 50H36'),
}

/** O nome falado de cada figura (o `aria-label` do que não tem texto escrito). */
export const ANO_NOME: Readonly<Record<AnoFigura, string>> = {
  // Os sólidos dizem o que se vê, nunca o nome: o nome é a resposta.
  cubo: 'sólido com 6 faces quadradas iguais',
  paralelepipedo: 'sólido com 6 faces retangulares',
  piramide: 'sólido com uma ponta e 4 triângulos',
  cone: 'sólido com uma ponta e 1 círculo',
  cilindro: 'sólido com 2 círculos',
  esfera: 'sólido redondo por todos os lados',
  'planta-cubo': 'caixa aberta com 6 quadrados',
  'planta-paralelepipedo': 'caixa aberta com 6 retângulos',
  'planta-piramide': 'caixa aberta com 1 quadrado e 4 triângulos',
  'planta-cone': 'caixa aberta com 1 círculo e uma parte curva',
  'planta-cilindro': 'caixa aberta com 2 círculos e 1 retângulo',
  triangulo: 'figura de 3 lados',
  quadrado: 'figura de 4 lados iguais',
  retangulo: 'figura comprida de 4 lados',
  trapezio: 'figura de 4 lados, um par de lados na mesma direção',
  paralelogramo: 'figura inclinada de 4 lados',
  losango: 'figura de 4 lados em pé na ponta',
  pentagono: 'figura de 5 lados',
  hexagono: 'figura de 6 lados',
  circulo: 'figura redonda',
  caixa: 'caixa de papelão',
  dado: 'dado',
  lata: 'lata',
  bola: 'bola',
  chapeu: 'chapéu de festa',
  maca: 'maçã',
  banana: 'banana',
  uva: 'uva',
  laranja: 'laranja',
  bolinha: 'bolinha',
  flor: 'flor',
  lapis: 'lápis',
  meia: 'meia',
  peixe: 'peixe',
  estrela: 'estrela',
  sol: 'sol',
  lua: 'lua',
  gato: 'gato',
  cachorro: 'cachorro',
  passaro: 'passarinho',
  coelho: 'coelho',
  livro: 'livro',
  copo: 'copo',
  seta: 'seta',
  bandeira: 'bandeira',
  'letra-a': 'letra A',
  'letra-f': 'letra F',
  'letra-f-espelhada': 'letra F virada',
}

export function FiguraDoAno({
  nome,
  lado = 72,
  gira = 0,
  style,
}: Readonly<{ nome: AnoFigura; lado?: number; gira?: number; style?: CSSProperties }>) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={lado}
      height={lado}
      aria-hidden="true"
      style={{
        overflow: 'visible',
        flexShrink: 0,
        transform: gira ? `rotate(${gira}deg)` : undefined,
        ...style,
      }}
    >
      {DESENHOS[nome]}
    </svg>
  )
}
