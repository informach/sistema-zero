import type { AnoFigura } from '@sistemazero/core/activity-games'
import type { CSSProperties, ReactNode } from 'react'
import {
  BolaArte,
  CachorroArte,
  CoelhoArte,
  EstrelaArte,
  GatoArte,
  LuaArte,
  MacaArte,
  MeiaArte,
  PassarinhoArte,
  PeixeArte,
  Rostinho,
  SolArte,
} from '../faisca-arte'

/**
 * As figuras do conteúdo do ano (aulas 19 a 32 e acampamentos 5 a 8 do Explorador), todas numa
 * caixa de 100 × 100: os sólidos e as caixas abertas, as figuras planas e as coisas do dia a dia.
 * As formas de geometria têm contorno firme e medida exata; as
 * coisas e os bichos usam a arte das bibliotecas. Nada aqui conhece a solução.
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
function bloco(
  w: number,
  h: number,
  d: number,
  cores: readonly [string, string, string],
  transparente = true,
) {
  const x = (100 - w - d) / 2
  const y = (100 - h - d) / 2 + d
  return (
    <>
      <path d={`M${x} ${y}l${d} ${-d}h${w}l${-d} ${d}z`} fill={cores[1]} {...traco} />
      <path d={`M${x + w} ${y}l${d} ${-d}v${h}l${-d} ${d}z`} fill={cores[2]} {...traco} />
      <path d={`M${x} ${y}h${w}v${h}h${-w}z`} fill={cores[0]} {...traco} />
      {transparente && (
        <path d={`M${x} ${y + h}l${d} ${-d}h${w}M${x + d} ${y + h - d}v${-h}`} {...oculto} />
      )}
    </>
  )
}
const camisa = (cor: string) => (
  <path d="M34 12q16 12 32 0l26 16-12 20-10-5v45H30V43l-10 5L8 28z" fill={cor} {...traco} />
)
/** A cadeira do teatro, de frente. */
const poltrona = (
  <>
    <path d="M28 78v16M72 78v16" fill="none" {...traco} strokeWidth={6} />
    <rect x="22" y="8" width="56" height="54" rx="14" fill="#ef4444" {...traco} />
    <rect x="18" y="56" width="64" height="24" rx="9" fill="#b91c1c" {...traco} />
  </>
)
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

function caixaComTampa(cor: string) {
  return (
    <g {...traco}>
      <path d="M11 34H89V83Q89 90 81 90H19Q11 90 11 83Z" fill={cor} />
      <path d="M11 37H89V48H11Z" fill={TINTA} stroke="none" opacity=".18" />
      <path d="M7 26L21 11H79L93 26Z" fill={cor} />
      <path d="M12 25L23 13H77L88 25Z" fill="white" stroke="none" opacity=".38" />
      <rect x="5" y="25" width="90" height="16" rx="5" fill={cor} />
      <path d="M14 31H52" stroke="white" strokeWidth="3" opacity=".6" />
      <rect x="34" y="53" width="32" height="15" rx="6" fill="#fff" />
      <path d="M44 60H56" strokeWidth="4" />
    </g>
  )
}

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
  'caixa-vermelha': caixaComTampa('#ff6769'),
  'caixa-azul': caixaComTampa('#46a8ff'),
  'caixa-verde': caixaComTampa('#40ca83'),
  caixa: (
    <>
      {bloco(64, 42, 20, ['#d6a15f', '#f0cd9b', '#a8733a'])}
      <path d="M40 47v42" stroke="#f8e3c0" strokeWidth="8" />
    </>
  ),
  dado: (
    <>
      {bloco(56, 56, 22, ['#ffffff', '#f1f5f9', '#cbd5e1'], false)}
      <ellipse cx="50" cy="22" rx="6" ry="3.5" fill="#dc2626" />
      {[36, 50, 64].map((y) => (
        <ellipse key={y} cx="78" cy={y} rx="3.5" ry="5" fill="#dc2626" />
      ))}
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
      <ellipse cx="50" cy="18" rx="9" ry="4" fill="none" {...traco} />
      <path
        d="M31 48q9 10 21 5t17-2"
        fill="none"
        stroke="white"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </>
  ),
  bola: (
    <>
      <circle cx="50" cy="50" r="38" fill="#f8fafc" {...traco} />
      <path
        d="M50 34l15 11-6 18H41l-6-18zM37 15l13 8 13-8q-13-5-26 0M21 28l2 14-10 8q0-12 8-22M79 28l-2 14 10 8q0-12-8-22M21 73l12-3 7 16q-11-3-19-13M79 73l-12-3-7 16q11-3 19-13"
        fill={TINTA}
      />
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
  maca: <MacaArte className="size-full" />,
  banana: (
    <>
      <path
        d="M18 22c2 36 28 60 64 58 8-1 10-9 3-12C60 62 44 46 35 18c-3-8-18-6-17 4z"
        fill="#ffd43b"
      />
      <path
        d="M18 26c4 34 29 56 64 54 8-1 10-9 3-12 2 6-6 6-14 5C46 70 26 54 18 26z"
        fill="#eab308"
      />
      <path d="M17 20c-2-7 1-11 8-12l7 9c-5-1-11 0-15 3zM84 68c6 1 8 4 6 9l-5 2z" fill="#7a4a21" />
      <Rostinho x={43} y={50} abre={6} raio={2.6} sorriso={3.6} />
    </>
  ),
  uva: (
    <>
      <path d="M50 28V8" stroke="#7a4a21" strokeWidth="6" strokeLinecap="round" />
      <path d="M52 16c8-9 20-8 26-3-5 9-17 12-26 3z" fill="#4cb857" />
      {[
        [32, 36],
        [50, 34],
        [68, 36],
        [41, 53],
        [59, 53],
        [50, 70],
      ].map(([x = 0, y = 0]) => (
        <g key={`${x},${y}`}>
          <circle cx={x} cy={y} r="12" fill="#8b5cf6" />
          <path d={`M${x + 4} ${y - 11.3}a12 12 0 0 1-4 23.3q8-10 4-23.3z`} fill="#6d3fdc" />
          <circle cx={x - 4} cy={y - 4} r="2.8" fill="#d9ccff" />
        </g>
      ))}
    </>
  ),
  laranja: (
    <>
      <circle cx="50" cy="56" r="36" fill="#ff9b3d" />
      <path d="M62 22a36 36 0 0 1-24 68q38-18 24-68z" fill="#f0801c" />
      <path d="M50 22c4-11 15-15 26-12-3 11-14 17-26 12z" fill="#4cb857" />
      <Rostinho x={50} y={54} abre={12} raio={4.4} sorriso={6} />
    </>
  ),
  bolinha: <BolaArte cor="#38bdf8" className="size-full" />,
  moeda: (
    <>
      <circle cx="50" cy="50" r="42" fill="#fde68a" stroke="#b98100" strokeWidth="6" />
      <circle cx="50" cy="50" r="28" fill="#e2e8f0" stroke="#b98100" strokeWidth="4" />
      <text x="50" y="62" textAnchor="middle" fontSize="36" fontWeight="800" fill="#0f172a">
        1
      </text>
    </>
  ),
  flor: (
    <>
      <path d="M50 58v36" stroke="#3a9d4c" strokeWidth="6" strokeLinecap="round" />
      <path d="M51 84c10-1 18-7 20-15-11-2-18 5-20 15z" fill="#4cb857" />
      {[0, 60, 120, 180, 240, 300].map((g) => (
        <ellipse
          key={g}
          cx="50"
          cy="17"
          rx="11"
          ry="14"
          fill={g % 120 === 0 ? '#ff7fb6' : '#f7609f'}
          transform={`rotate(${g} 50 40)`}
        />
      ))}
      <circle cx="50" cy="40" r="15" fill="#ffd43b" />
      <Rostinho x={50} y={38} abre={5.6} raio={2.3} sorriso={3.2} />
    </>
  ),
  lapis: (
    <g transform="rotate(45 50 50)">
      <path d="M37 22h26v46H37z" fill="#ffc53d" />
      <path d="M54 22h9v46h-9z" fill="#eda21e" />
      <path d="M37 14q0-8 8-8h10q8 0 8 8v5H37z" fill="#f77fab" />
      <path d="M37 18h26v7H37z" fill="#cbd5e1" />
      <path d="M37 68h26L50 94z" fill="#fde7c4" />
      <path d="M45 84h10l-5 10z" fill={TINTA} />
    </g>
  ),
  meia: <MeiaArte cor="#4b93f5" className="size-full" />,
  peixe: <PeixeArte className="size-full" />,
  estrela: <EstrelaArte className="size-full" />,
  sol: <SolArte className="size-full" />,
  lua: <LuaArte className="size-full" />,
  gato: <GatoArte className="size-full" />,
  cachorro: <CachorroArte className="size-full" />,
  passaro: <PassarinhoArte className="size-full" />,
  coelho: <CoelhoArte className="size-full" />,
  livro: (
    <>
      <path d="M4 20q0-4 4-4h84q4 0 4 4v64q0 4-4 4H8q-4 0-4-4z" fill="#ef4444" />
      <path
        d="M50 22C38 13 20 13 10 16v62c12-4 28-3 40 6 12-9 28-10 40-6V16c-10-3-28-3-40 6z"
        fill="#fffaf0"
      />
      <path d="M50 22c12-9 30-9 40-6v62c-12-4-28-3-40 6z" fill="#f0e4cd" />
      <path
        d="M19 32c8-2 15-1 21 2M19 46c8-2 15-1 21 2M19 60c8-2 15-1 21 2M81 32c-8-2-15-1-21 2M81 46c-8-2-15-1-21 2M81 60c-8-2-15-1-21 2"
        fill="none"
        stroke="#b9a98a"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </>
  ),
  copo: (
    <>
      <path d="M20 10h60l-7 74q-1 6-7 6H34q-6 0-7-6z" fill="#dff1ff" />
      <path d="M23 40h54l-4 44q-1 6-7 6H34q-6 0-7-6z" fill="#3fb0f0" />
      <path d="M62 40h15l-4 44q-1 6-7 6H52q12-20 10-50z" fill="#2a97e0" />
      <path d="M32 22l4 50" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.7" />
    </>
  ),
  seta: plana('M8 38h46V18l40 32-40 32V62H8z', '#1b5cf3'),
  bandeira: (
    <>
      <path d="M24 94V8" fill="none" {...traco} strokeWidth={6} />
      <path d="M26 12h60L70 32l16 20H26z" fill="#ef4444" {...traco} />
    </>
  ),
  // De cima, para as 4 rodas aparecerem.
  carrinho: (
    <>
      {[
        [14, 16],
        [72, 16],
        [14, 62],
        [72, 62],
      ].map(([x, y]) => (
        <rect key={`${x},${y}`} x={x} y={y} width="14" height="22" rx="5" fill={TINTA} />
      ))}
      <rect x="24" y="5" width="52" height="90" rx="17" fill="#ef4444" {...traco} />
      <path d="M32 34q18-10 36 0l-4 12H36z" fill="#bfe3ff" {...traco} />
      <path d="M36 72h28l4 10q-18 7-36 0z" fill="#bfe3ff" {...traco} />
      <path d="M36 50h28v18H36z" fill="#b91c1c" />
    </>
  ),
  roda: (
    <>
      <circle cx="50" cy="50" r="42" fill={TINTA} />
      <circle cx="50" cy="50" r="24" fill="#cbd5e1" />
      <circle cx="50" cy="50" r="7" fill={TINTA} />
    </>
  ),
  cadeira: poltrona,
  'cadeira-quebrada': (
    <>
      <g transform="rotate(-14 50 60)" opacity="0.45">
        {poltrona}
      </g>
      <path
        d="M14 14l72 72M86 14L14 86"
        fill="none"
        stroke="#dc2626"
        strokeWidth="11"
        strokeLinecap="round"
      />
    </>
  ),
  'pacote-lapis': (
    <>
      {['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#8b5cf6'].map((cor, i) => (
        <g key={cor} transform={`translate(${6 + i * 18} 0)`}>
          <path d="M0 30L8 8l8 22v62H0z" fill="#fde7c4" {...traco} />
          <path d="M0 30h16v62H0z" fill={cor} {...traco} />
          <path d="M5 16L8 8l3 8z" fill={TINTA} />
        </g>
      ))}
      <rect x="2" y="54" width="96" height="22" rx="5" fill="#fff" {...traco} />
    </>
  ),
  'camisa-azul': camisa('#3b82f6'),
  'camisa-verde': camisa('#22c55e'),
  'camisa-vermelha': camisa('#ef4444'),
  'camisa-amarela': camisa('#facc15'),
  // O espelho em pé, de corpo inteiro.
  sala: (
    <g {...traco}>
      <path d="M6 11H94V57L50 94L6 57Z" fill="#c7ecff" />
      <path d="M6 57H94L99 90H1Z" fill="#ffca80" />
      <path d="M26 57L18 90M50 57V90M74 57L82 90M5 72H95M50 11V57" fill="none" stroke="#c38045" />
      <rect x="14" y="20" width="27" height="26" fill={AZUL_CLARO} />
      <path d="M27 20V46M14 33H41" stroke="white" />
      <path d="M61 57V19H84V57Z" fill={AZUL} />
      <circle cx="78" cy="40" r="2" fill="#fff" />
      <path d="M14 76H86M23 68L14 76L23 84M77 68L86 76L77 84" strokeWidth="5" fill="none" />
    </g>
  ),
  corrida: (
    <g {...traco}>
      <path d="M70 86V8" strokeWidth="5" />
      <path d="M70 10H97V37H70Z" fill="#fff" />
      <path
        d="M70 10h9v9h-9zM88 10h9v9h-9zM79 19h9v9h-9zM70 28h9v9h-9zM88 28h9v9h-9z"
        stroke="none"
        fill={TINTA}
      />
      <path d="M4 88H96M31 57L23 72L8 67M31 57L49 66L56 83" fill="none" strokeWidth="8" />
      <path d="M12 43L25 30L43 35L52 46L62 36" fill="none" strokeWidth="6" />
      <path d="M38 34L29 54" stroke="#ee6153" strokeWidth="16" />
      <circle cx="47" cy="17" r="10" fill="#ffca80" />
    </g>
  ),
  regua: (
    <g {...traco} transform="rotate(-39 50 50)">
      <rect x="0" y="30" width="100" height="40" rx="5" fill="#ffcf3b" />
      <path
        d="M10 31v16M20 31v10M30 31v16M40 31v10M50 31v16M60 31v10M70 31v16M80 31v10M90 31v16"
        fill="none"
      />
      <circle cx="12" cy="58" r="4" fill="#fff" />
    </g>
  ),
  trena: (
    <g {...traco}>
      <path d="M7 66H82V85H7Z" fill="#ffda47" />
      <path d="M6 64V91M16 66v9M25 66v6M34 66v9M43 66v6" fill="none" />
      <rect x="56" y="9" width="25" height="19" rx="6" fill={TINTA} />
      <rect x="41" y="17" width="55" height="67" rx="16" fill="#f98d3f" />
      <circle cx="68" cy="48" r="18" fill={AZUL} />
      <circle cx="68" cy="48" r="9" fill="#fff" />
    </g>
  ),
  balanca: (
    <g {...traco}>
      <path d="M6 15H94Q87 35 56 35V43H44V35Q13 35 6 15Z" fill="#bfd6f5" />
      <path d="M11 91L21 48Q22 39 33 39H67Q78 39 79 48L89 91Z" fill="#f45e62" />
      <circle cx="50" cy="65" r="21" fill="#fff" />
      <path d="M36 60l4 1M50 49v4M64 60l-4 1M50 68L42 55" fill="none" />
      <circle cx="50" cy="68" r="3" fill={TINTA} />
    </g>
  ),
  relogio: (
    <g {...traco}>
      <circle cx="50" cy="50" r="45" fill={AZUL} />
      <circle cx="50" cy="50" r="38" fill="#fff" />
      <path d="M50 17v5M50 78v5M17 50h5M78 50h5" fill="none" strokeWidth="4" />
      <path d="M50 50L70 30" strokeWidth="5" stroke="#ff8427" />
      <path d="M50 50L33 40" strokeWidth="7" />
      <circle cx="50" cy="50" r="4" fill={TINTA} />
    </g>
  ),
  espelho: (
    <>
      <path d="M22 96l8-12M78 96l-8-12" fill="none" {...traco} strokeWidth={6} />
      <rect x="22" y="3" width="56" height="86" rx="26" fill="#d98f45" {...traco} />
      <rect
        x="30"
        y="11"
        width="40"
        height="70"
        rx="19"
        fill="#dff1ff"
        {...traco}
        strokeWidth={2}
      />
      <path
        d="M38 48l22-24M42 62l22-24"
        fill="none"
        stroke="#fff"
        strokeWidth="6"
        strokeLinecap="round"
      />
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
  'caixa-vermelha': 'caixa vermelha',
  'caixa-azul': 'caixa azul',
  'caixa-verde': 'caixa verde',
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
  moeda: 'moeda de 1 real',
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
  carrinho: 'carrinho com 4 rodas',
  roda: 'roda',
  cadeira: 'cadeira',
  'cadeira-quebrada': 'cadeira quebrada',
  'pacote-lapis': 'pacote com 5 lápis',
  'camisa-azul': 'camisa azul',
  'camisa-verde': 'camisa verde',
  'camisa-vermelha': 'camisa vermelha',
  'camisa-amarela': 'camisa amarela',
  espelho: 'espelho em pé',
  sala: 'chão da sala',
  corrida: 'corrida',
  regua: 'régua',
  trena: 'trena',
  balanca: 'balança',
  relogio: 'relógio',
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
