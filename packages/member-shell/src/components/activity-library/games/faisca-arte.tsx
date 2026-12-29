import { type ReactNode, useId } from 'react'
import { cn } from '../../../lib/cn'
import { ZAPPY_SRC } from '../../lesson-ui/mascot'

/**
 * As figuras das bibliotecas em flat 2D, no jeito dos personagens da plataforma: rosto simples,
 * sombra chapada de um lado, brilho do outro e, quando ajuda a entender, um pedaço de cenário. Só
 * desenho: quem dá o nome (o `aria-label`) é o botão ou a figura que as usa.
 */
type ArteProps = Readonly<{ className?: string }>

const TINTA = '#26304d'

function Figura({
  className,
  box = '0 0 100 100',
  children,
}: Readonly<{ className?: string; box?: string; children: ReactNode }>) {
  return (
    <svg viewBox={box} className={cn('size-12', className)} aria-hidden="true">
      {children}
    </svg>
  )
}

/** Olhos com brilho, bochechas e sorriso: o mesmo rosto em todas as figuras. */
export function Rostinho({
  x = 50,
  y = 50,
  abre = 11,
  raio = 4.6,
  sorriso = 7,
  bochecha = '#fb7185',
}: Readonly<{
  x?: number
  y?: number
  abre?: number
  raio?: number
  sorriso?: number
  bochecha?: string
}>) {
  return (
    <g>
      {[-1, 1].map((lado) => (
        <g key={lado}>
          <circle cx={x + lado * abre} cy={y} r={raio} fill={TINTA} />
          <circle
            cx={x + lado * abre + raio * 0.3}
            cy={y - raio * 0.35}
            r={raio * 0.36}
            fill="#fff"
          />
          <ellipse
            cx={x + lado * (abre + raio * 1.5)}
            cy={y + raio * 1.7}
            rx={raio * 0.95}
            ry={raio * 0.6}
            fill={bochecha}
            opacity="0.55"
          />
        </g>
      ))}
      {sorriso ? (
        <path
          d={`M${x - sorriso} ${y + raio * 1.5} q${sorriso} ${sorriso * 1.05} ${sorriso * 2} 0 z`}
          fill="#7f1d3a"
          stroke={TINTA}
          strokeWidth={raio * 0.5}
          strokeLinejoin="round"
        />
      ) : null}
    </g>
  )
}

/** O montinho de terra das quatro figuras da plantinha: o que muda é só o que cresceu. */
function Terra({ children }: Readonly<{ children?: ReactNode }>) {
  return (
    <>
      {children}
      <path d="M8 92 q4 -24 42 -24 t42 24 z" fill="#8a5a33" />
      <path d="M50 68 q38 0 42 24 h-30 q6 -16 -12 -24 z" fill="#704626" />
      <ellipse cx="28" cy="82" rx="4" ry="2.4" fill="#b98352" />
      <ellipse cx="66" cy="80" rx="3.4" ry="2" fill="#b98352" />
      <ellipse cx="46" cy="88" rx="3" ry="1.8" fill="#b98352" />
    </>
  )
}

function Folha({
  x,
  y,
  lado,
  t = 1,
}: Readonly<{ x: number; y: number; lado: 1 | -1; t?: number }>) {
  return (
    <g transform={`translate(${x} ${y}) scale(${lado * t} ${t})`}>
      <path d="M0 0 q4 -18 26 -16 q-2 20 -26 16 z" fill="#4cc36a" />
      <path d="M0 0 q14 -6 26 -16 q-2 20 -26 16 z" fill="#2f9e4f" />
    </g>
  )
}

export function SementeArte({ className }: ArteProps) {
  return (
    <Figura className={className}>
      <Terra />
      <ellipse cx="50" cy="60" rx="17" ry="20" fill="#d99a4e" />
      <path d="M52 40 q15 4 15 20 q0 17 -13 20 q8 -20 -2 -40 z" fill="#b97a33" />
      <Rostinho x={49} y={58} abre={6} raio={3} sorriso={4} />
    </Figura>
  )
}

export function BrotoArte({ className }: ArteProps) {
  return (
    <Figura className={className}>
      <Terra>
        <path
          d="M50 74 q-3 -14 0 -26"
          stroke="#2f9e4f"
          strokeWidth="6"
          strokeLinecap="round"
          fill="none"
        />
        <Folha x={50} y={50} lado={1} />
        <Folha x={50} y={50} lado={-1} />
      </Terra>
    </Figura>
  )
}

export function PlantaArte({ className }: ArteProps) {
  return (
    <Figura className={className}>
      <Terra>
        <path
          d="M50 74 q-4 -28 0 -54"
          stroke="#2f9e4f"
          strokeWidth="6.5"
          strokeLinecap="round"
          fill="none"
        />
        <Folha x={49} y={62} lado={1} t={1.05} />
        <Folha x={49} y={54} lado={-1} t={1.05} />
        <Folha x={49} y={38} lado={1} t={0.9} />
        <Folha x={49} y={32} lado={-1} t={0.8} />
        <ellipse cx="50" cy="15" rx="8" ry="10" fill="#4cc36a" />
        <path d="M50 4 q6 4 4 14 h-8 q-2 -10 4 -14 z" fill="#f472b6" />
      </Terra>
    </Figura>
  )
}

export function FlorArte({ className }: ArteProps) {
  return (
    <Figura className={className}>
      <Terra>
        <path
          d="M50 76 q-3 -16 0 -34"
          stroke="#2f9e4f"
          strokeWidth="6.5"
          strokeLinecap="round"
          fill="none"
        />
        <Folha x={50} y={68} lado={1} t={0.85} />
        <Folha x={50} y={66} lado={-1} t={0.85} />
        {[0, 60, 120, 180, 240, 300].map((giro) => (
          <ellipse
            key={giro}
            cx="50"
            cy="15"
            rx="11"
            ry="13"
            fill={giro > 0 && giro < 200 ? '#e0418c' : '#f472b6'}
            transform={`rotate(${giro} 50 32)`}
          />
        ))}
        <circle cx="50" cy="32" r="14" fill="#ffd34d" />
        <path d="M54 18.6 a14 14 0 0 1 0 26.8 q8 -13 0 -26.8 z" fill="#f2b01e" />
        <Rostinho x={49} y={30} abre={5.2} raio={2.5} sorriso={3.6} />
      </Terra>
    </Figura>
  )
}

/** As quatro horas do dia são a MESMA paisagem: mudam o céu e o lugar do sol. */
function Paisagem({
  className,
  ceu,
  chao,
  frente,
  children,
}: Readonly<{
  className?: string
  ceu: string
  chao: readonly [string, string]
  /** O que fica na frente do chão. */
  frente?: ReactNode
  children: ReactNode
}>) {
  const id = useId()
  return (
    <Figura className={className}>
      <clipPath id={id}>
        <rect x="4" y="4" width="92" height="92" rx="20" />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <rect width="100" height="100" fill={ceu} />
        {children}
        <path d="M0 76 q30 -18 56 -4 t50 -4 v40 h-110 z" fill={chao[0]} />
        <path d="M0 88 q40 -12 100 0 v20 h-100 z" fill={chao[1]} />
        {frente}
      </g>
    </Figura>
  )
}

function Sol({
  x,
  y,
  r,
  cor = '#ffd02e',
}: Readonly<{ x: number; y: number; r: number; cor?: string }>) {
  return (
    <g>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((giro) => (
        <rect
          key={giro}
          x={x - r * 0.12}
          y={y - r * 1.6}
          width={r * 0.24}
          height={r * 0.4}
          rx={r * 0.12}
          fill={cor}
          transform={`rotate(${giro} ${x} ${y})`}
        />
      ))}
      <circle cx={x} cy={y} r={r} fill={cor} />
      <Rostinho x={x} y={y - r * 0.12} abre={r * 0.38} raio={r * 0.17} sorriso={r * 0.27} />
    </g>
  )
}

const Nuvem = ({ x, y, cor = '#fff' }: Readonly<{ x: number; y: number; cor?: string }>) => (
  <path
    d={`M${x} ${y} h26 a7 7 0 0 0 -2 -14 a10 10 0 0 0 -18 -2 a8 8 0 0 0 -6 16 z`}
    fill={cor}
    opacity="0.9"
  />
)

/** O Zappy sentado à mesa: a refeição diz se é o começo ou o fim do dia. */
function ZappyNaMesa({ x, children }: Readonly<{ x: number; children: ReactNode }>) {
  return (
    <>
      <image href={ZAPPY_SRC.happy} x={x} y="24" width="54" height="54" />
      <rect x={x - 6} y="72" width="66" height="8" rx="4" fill="#a5672f" />
      <path d={`M${x + 2} 80 v18 M${x + 52} 80 v18`} stroke="#85501f" strokeWidth="6" />
      {children}
    </>
  )
}

export function ManhaArte({ className }: ArteProps) {
  return (
    <Paisagem
      className={className}
      ceu="#ffd9a8"
      chao={['#8fd06a', '#6bb84c']}
      frente={
        <ZappyNaMesa x={42}>
          {/* A caneca de leite com café e o pão. */}
          <path d="M60 56 h15 v12 q0 4 -4 4 h-7 q-4 0 -4 -4 z" fill="#fff" />
          <path d="M75 59 q7 0 7 5 t-8 5" stroke="#fff" strokeWidth="3" fill="none" />
          <ellipse cx="67.5" cy="57" rx="7.5" ry="2.2" fill="#9a6238" />
          <path d="M40 72 q-2 -11 9 -11 t9 11 z" fill="#e2a04f" />
          <path d="M45 64 l3 4 M51 63 l3 4" stroke="#b97530" strokeWidth="2" />
        </ZappyNaMesa>
      }
    >
      <rect width="100" height="42" fill="#a9ddf7" />
      <Sol x={22} y={60} r={16} />
      <Nuvem x={60} y={22} />
    </Paisagem>
  )
}
export function MeioDiaArte({ className }: ArteProps) {
  return (
    <Paisagem className={className} ceu="#5fc3f5" chao={['#7ccc55', '#5cb03c']}>
      <Sol x={50} y={36} r={18} />
      <Nuvem x={8} y={62} />
      <Nuvem x={66} y={64} />
    </Paisagem>
  )
}
export function TardeArte({ className }: ArteProps) {
  return (
    <Paisagem
      className={className}
      ceu="#ff9d5c"
      chao={['#6fa04e', '#527f39']}
      frente={
        <ZappyNaMesa x={6}>
          {/* O prato de sopa do jantar. */}
          <path d="M16 60 h34 q-2 12 -12 12 h-10 q-10 0 -12 -12 z" fill="#fff" />
          <ellipse cx="33" cy="60" rx="17" ry="4" fill="#ffe7c2" />
          <ellipse cx="33" cy="60" rx="13" ry="2.6" fill="#e2703a" />
          <path d="M54 71 L60 55" stroke="#dbe3ee" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="61" cy="53" rx="3.4" ry="4.6" fill="#dbe3ee" />
        </ZappyNaMesa>
      }
    >
      <rect width="100" height="34" fill="#f57f8c" />
      <Sol x={80} y={62} r={16} cor="#ffb72e" />
      <Nuvem x={62} y={26} cor="#ffd6c2" />
    </Paisagem>
  )
}
export function NoiteArte({ className }: ArteProps) {
  return (
    <Paisagem className={className} ceu="#2b2f6b" chao={['#355c4d', '#26463a']}>
      <path d="M62 14 a24 24 0 1 0 14 40 a19 19 0 0 1 -14 -40 z" fill="#ffe9a3" />
      <path
        d="M44 38 q3 3 6 0 M46 48 q4 3 8 0"
        stroke={TINTA}
        strokeWidth="2.6"
        strokeLinecap="round"
        fill="none"
      />
      {[
        [18, 22, 3],
        [84, 22, 3.4],
        [22, 52, 2.4],
        [86, 54, 2.4],
      ].map(([x, y, r]) => (
        <circle key={`${x}`} cx={x} cy={y} r={r} fill="#fff6d1" />
      ))}
    </Paisagem>
  )
}

/** O ninho de gravetos: atrás de quem está nele e na frente dos pés. */
export function NinhoArte({ className }: ArteProps) {
  return (
    <Figura className={className} box="0 0 120 60">
      <path d="M6 14 h108 q-6 42 -54 42 t-54 -42 z" fill="#a5672f" />
      <path d="M66 14 h48 q-6 42 -54 42 q26 -10 6 -42 z" fill="#85501f" />
      <path
        d="M12 24 q24 10 44 0 t48 2 M18 36 q22 10 42 0 t40 0 M30 47 q16 7 30 0 t26 0"
        stroke="#c98a4b"
        strokeWidth="3.6"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M2 14 l14 6 M118 12 l-14 7 M34 8 l10 8 M86 7 l-8 9"
        stroke="#85501f"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <ellipse cx="60" cy="14" rx="55" ry="8" fill="#c98a4b" />
      <ellipse cx="60" cy="15" rx="44" ry="4.6" fill="#6b3f18" />
    </Figura>
  )
}

export function OvosArte({ className }: ArteProps) {
  return (
    <Figura className={className}>
      {[
        [30, '#fff3dc', -8],
        [70, '#ffe6c2', 8],
        [50, '#fffaf0', 0],
      ].map(([x, cor, giro]) => (
        <g key={`${x}`} transform={`rotate(${giro} ${x} 50)`}>
          <path
            d={`M${x} 24 q17 8 17 30 q0 18 -17 18 t-17 -18 q0 -22 17 -30 z`}
            fill={String(cor)}
            stroke="#e3c79a"
            strokeWidth="2"
          />
          <circle cx={Number(x) - 5} cy="46" r="2.4" fill="#e9b872" />
          <circle cx={Number(x) + 6} cy="38" r="2" fill="#e9b872" />
        </g>
      ))}
      <path d="M8 60 h84 q-4 32 -42 32 t-42 -32 z" fill="#a5672f" />
      <path d="M58 60 h34 q-4 32 -42 32 q22 -8 8 -32 z" fill="#85501f" />
      <path
        d="M14 70 q18 8 34 0 t38 0 M24 81 q14 6 26 0 t26 -1"
        stroke="#c98a4b"
        strokeWidth="3.6"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M4 60 h92" stroke="#c98a4b" strokeWidth="7" strokeLinecap="round" />
    </Figura>
  )
}

/** Os ovinhos da borboleta: três bolinhas brancas em cima de uma folha (o ninho é de passarinho). */
export function OvinhosNaFolhaArte({ className }: ArteProps) {
  return (
    <Figura className={className}>
      <path d="M8 84 q8 -8 16 -14" stroke="#4f8a22" strokeWidth="7" strokeLinecap="round" />
      <path
        d="M18 76 C10 38 42 10 92 12 C94 60 64 92 18 76 z"
        fill="#7cc23c"
        stroke="#4f8a22"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M18 76 C44 74 78 54 92 12 C94 60 64 92 18 76 z" fill="#5fa52c" />
      <path
        d="M20 74 Q54 56 88 16 M36 64 L34 42 M52 52 L52 28 M40 62 L62 70 M56 49 L78 52"
        stroke="#4f8a22"
        strokeWidth="2.6"
        strokeLinecap="round"
        fill="none"
      />
      {[
        [40, 50],
        [55, 40],
        [58, 57],
      ].map(([x, y]) => (
        <g key={`${x}`}>
          <circle cx={x} cy={y} r="8" fill="#fffaf0" stroke="#c9d3df" strokeWidth="2" />
          <circle cx={Number(x) - 2.6} cy={Number(y) - 2.8} r="2.2" fill="#fff" />
        </g>
      ))}
    </Figura>
  )
}

export function LagartaArte({ className }: ArteProps) {
  return (
    <Figura className={className}>
      <path
        d="M6 84 q44 -14 88 0"
        stroke="#7a5230"
        strokeWidth="7"
        strokeLinecap="round"
        fill="none"
      />
      {[
        [84, 66, 11],
        [70, 60, 13],
        [55, 64, 14],
      ].map(([x, y, r], i) => (
        <g key={`${x}`}>
          <circle cx={x} cy={y} r={r} fill={i % 2 ? '#a7dc4f' : '#7cc23c'} />
          <path
            d={`M${Number(x) - 3} ${Number(y) + Number(r) - 1} v5 M${Number(x) + 4} ${Number(y) + Number(r) - 1} v5`}
            stroke="#4f8a22"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
        </g>
      ))}
      <path
        d="M22 32 q-4 -12 -10 -14 M40 32 q4 -12 10 -14"
        stroke="#4f8a22"
        strokeWidth="3.4"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="12" cy="17" r="4" fill="#f59e0b" />
      <circle cx="50" cy="17" r="4" fill="#f59e0b" />
      <circle cx="31" cy="54" r="24" fill="#a7dc4f" />
      <path d="M40 32 a24 24 0 0 1 -4 45 q14 -20 4 -45 z" fill="#8bca3f" />
      <Rostinho x={30} y={51} abre={9} raio={4.2} sorriso={6} />
    </Figura>
  )
}

export function CasuloArte({ className }: ArteProps) {
  return (
    <Figura className={className}>
      <path
        d="M4 18 q46 -12 92 2"
        stroke="#7a5230"
        strokeWidth="8"
        strokeLinecap="round"
        fill="none"
      />
      <Folha x={76} y={18} lado={1} t={0.8} />
      <path d="M50 14 v14" stroke="#c9b27a" strokeWidth="4" />
      <path d="M50 24 q24 10 22 38 q-2 26 -22 32 q-20 -6 -22 -32 q-2 -28 22 -38 z" fill="#d9bd7c" />
      <path d="M52 25 q22 10 20 37 q-2 26 -22 32 q20 -30 2 -69 z" fill="#bd9b56" />
      <path
        d="M31 44 q18 10 38 0 M28 58 q22 12 44 0 M31 74 q18 10 38 0"
        stroke="#a5824198"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M38 60 q4 4 8 0 M54 60 q4 4 8 0"
        stroke={TINTA}
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="50" cy="69" r="2.4" fill={TINTA} />
    </Figura>
  )
}

export function BorboletaArte({ className }: ArteProps) {
  return (
    <Figura className={className}>
      {[-1, 1].map((lado) => (
        <g key={lado} transform={`translate(50 0) scale(${lado} 1)`}>
          <path d="M4 44 q4 -34 30 -34 q18 2 12 24 q-6 20 -42 22 z" fill="#a06bf0" />
          <path d="M4 52 q30 -2 34 18 q0 20 -16 18 q-16 -6 -18 -36 z" fill="#f472b6" />
          <circle cx="29" cy="28" r="8" fill="#ffd34d" />
          <circle cx="23" cy="70" r="6" fill="#ffe3ef" />
        </g>
      ))}
      <path
        d="M46 22 q-4 -12 -12 -14 M54 22 q4 -12 12 -14"
        stroke={TINTA}
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      <rect x="44" y="36" width="12" height="48" rx="6" fill="#5b4632" />
      <circle cx="50" cy="30" r="13" fill="#8a6a4a" />
      <Rostinho x={50} y={28} abre={5} raio={2.6} sorriso={3.6} />
    </Figura>
  )
}

/** O pintinho de frente (também o passarinho que come a minhoca). */
export function PintinhoArte({
  className,
  boca = 'sorriso',
}: ArteProps & Readonly<{ boca?: 'sorriso' | 'aberta' }>) {
  return (
    <Figura className={className}>
      <path
        d="M40 86 v8 M34 95 h12 M60 86 v8 M54 95 h12"
        stroke="#f08a1d"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M46 14 q-2 -10 -8 -10 M50 14 v-12 M54 14 q2 -9 8 -9"
        stroke="#f2b01e"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="50" cy="52" r="38" fill="#ffd94a" />
      <path d="M64 16.7 a38 38 0 0 1 -14 73.3 q30 -26 14 -73.3 z" fill="#f7c229" />
      <path
        d="M13 50 q-10 12 2 24 q10 -4 8 -18 z M87 50 q10 12 -2 24 q-10 -4 -8 -18 z"
        fill="#f2b01e"
      />
      <Rostinho x={50} y={44} abre={16} raio={5.4} sorriso={0} />
      {boca === 'aberta' ? (
        <path
          d="M38 54 l12 -8 l12 8 l-12 16 z"
          fill="#f08a1d"
          stroke="#c4620b"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M41 52 h18 l-9 10 z"
          fill="#f08a1d"
          stroke="#c4620b"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}
    </Figura>
  )
}

/** O passarinho dos ninhos. */
export function PassarinhoArte({ className }: ArteProps) {
  return (
    <Figura className={className}>
      <path d="M78 62 l20 -8 l-4 12 l4 10 z" fill="#1d6fd1" />
      <path d="M46 14 q-4 -12 4 -12 q0 6 4 11 z" fill="#1d6fd1" />
      <path d="M40 88 v7 M56 88 v7" stroke="#f08a1d" strokeWidth="4.6" strokeLinecap="round" />
      <ellipse cx="48" cy="52" rx="37" ry="39" fill="#46a6f2" />
      <ellipse cx="42" cy="68" rx="24" ry="21" fill="#ffe9c7" />
      <path d="M62 46 q30 2 24 24 q-22 10 -30 -6 z" fill="#1d6fd1" />
      <Rostinho x={40} y={38} abre={13} raio={5} sorriso={0} />
      <path
        d="M31 45 h18 l-9 11 z"
        fill="#ffb01f"
        stroke="#c4620b"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </Figura>
  )
}

export function MacaArte({ className }: ArteProps) {
  return (
    <Figura className={className}>
      <path
        d="M50 28 q0 -14 6 -20"
        stroke="#7a4a21"
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M56 20 q8 -16 28 -12 q-6 18 -28 12 z" fill="#4cb857" />
      <path
        d="M50 30 q-16 -12 -30 0 q-16 16 -4 40 q12 24 26 22 q8 -3 16 0 q14 2 26 -22 q12 -24 -4 -40 q-14 -12 -30 0 z"
        fill="#ef4444"
      />
      <path d="M72 25.6 q28 8 16 42 q-12 26 -30 24.4 q30 -22 14 -66.4 z" fill="#cf2b35" />
      <ellipse cx="29" cy="46" rx="6" ry="10" fill="#ff9d95" transform="rotate(20 29 46)" />
    </Figura>
  )
}

/** Estrela, lua e sol do sorteio, do colar e do trem: a cor diz qual é, o rosto dá vida. */
export function EstrelaArte({
  className,
  cor = '#ffc928',
}: ArteProps & Readonly<{ cor?: string }>) {
  return (
    <Figura className={className}>
      <path
        d="M50 8 l12.5 26 l28.5 4 l-20.6 20.2 l4.9 28.4 l-25.3 -13.4 l-25.3 13.4 l4.9 -28.4 l-20.6 -20.2 l28.5 -4 z"
        fill={cor}
        stroke={cor}
        strokeWidth="8"
        strokeLinejoin="round"
      />
      <path
        d="M50 8 l12.5 26 l28.5 4 l-20.6 20.2 l4.9 28.4 l-25.3 -13.4 z"
        fill="#000"
        opacity="0.1"
      />
      <Rostinho x={50} y={47} abre={11} raio={4.6} sorriso={6} />
    </Figura>
  )
}

export function LuaArte({ className, cor = '#7f8cf5' }: ArteProps & Readonly<{ cor?: string }>) {
  return (
    <Figura className={className}>
      <path d="M62 8 a44 44 0 1 0 30 58 a36 36 0 0 1 -30 -58 z" fill={cor} />
      <path d="M92 66 a44 44 0 0 1 -76 14 q42 10 76 -14 z" fill="#000" opacity="0.12" />
      <path
        d="M20 46 q4 5 9 0 M39 50 q4 5 9 0"
        stroke={TINTA}
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M27 63 q6 6 12 1" stroke={TINTA} strokeWidth="4" strokeLinecap="round" fill="none" />
    </Figura>
  )
}

export function SolArte({ className, cor = '#ffc928' }: ArteProps & Readonly<{ cor?: string }>) {
  return (
    <Figura className={className}>
      <Sol x={50} y={50} r={28} cor={cor} />
    </Figura>
  )
}

export function CoracaoArte({
  className,
  cor = '#f0447c',
}: ArteProps & Readonly<{ cor?: string }>) {
  return (
    <Figura className={className}>
      <path
        d="M50 90 q-42 -28 -42 -54 q2 -24 24 -24 q12 0 18 12 q6 -12 18 -12 q22 0 24 24 q0 26 -42 54 z"
        fill={cor}
      />
      <path d="M72 12.4 q19 3 20 23.6 q0 26 -42 54 q42 -40 22 -77.6 z" fill="#000" opacity="0.12" />
      <Rostinho x={50} y={42} abre={13} raio={4.8} sorriso={6.5} />
    </Figura>
  )
}

export function GatoArte({ className }: ArteProps) {
  return (
    <Figura className={className}>
      <path d="M14 46 L16 10 L42 24 z M86 46 L84 10 L58 24 z" fill="#f08a3c" />
      <path d="M21 32 L22 18 L34 26 z M79 32 L78 18 L66 26 z" fill="#ffc0cb" />
      <ellipse cx="50" cy="56" rx="40" ry="35" fill="#f9a257" />
      <path d="M66 24 a40 35 0 0 1 -14 67 q30 -22 14 -67 z" fill="#f08a3c" />
      <path
        d="M50 21 v12 M39 23 l3 11 M61 23 l-3 11"
        stroke="#c9641c"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <ellipse cx="50" cy="70" rx="17" ry="13" fill="#fff1e0" />
      <Rostinho x={50} y={52} abre={17} raio={5.6} sorriso={0} />
      <path d="M45 62 h10 l-5 6 z" fill="#e0567a" />
      <path
        d="M50 68 q-6 8 -11 3 M50 68 q6 8 11 3"
        stroke={TINTA}
        strokeWidth="2.8"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M8 60 l16 3 M8 72 l16 -2 M92 60 l-16 3 M92 72 l-16 -2"
        stroke="#c9641c"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </Figura>
  )
}

export function CachorroArte({ className }: ArteProps) {
  return (
    <Figura className={className}>
      <ellipse cx="50" cy="52" rx="35" ry="37" fill="#d9a066" />
      <path d="M64 18 a35 37 0 0 1 -12 71 q28 -24 12 -71 z" fill="#c08648" />
      <path
        d="M20 18 q-20 6 -14 40 q4 12 14 6 q10 -20 8 -42 z M80 18 q20 6 14 40 q-4 12 -14 6 q-10 -20 -8 -42 z"
        fill="#8a5a33"
      />
      <ellipse cx="50" cy="66" rx="20" ry="17" fill="#fff1e0" />
      <Rostinho x={50} y={46} abre={15} raio={5.6} sorriso={0} />
      <ellipse cx="50" cy="58" rx="8" ry="5.6" fill={TINTA} />
      <path d="M43 70 h14 q0 14 -7 14 t-7 -14 z" fill="#f0567a" />
      <path
        d="M50 63 v6 M38 68 q6 5 12 0 q6 5 12 0"
        stroke={TINTA}
        strokeWidth="2.8"
        strokeLinecap="round"
        fill="none"
      />
    </Figura>
  )
}

export function CoelhoArte({ className }: ArteProps) {
  return (
    <Figura className={className}>
      <ellipse cx="34" cy="26" rx="10" ry="25" fill="#e8ecf6" transform="rotate(-8 34 26)" />
      <ellipse cx="66" cy="26" rx="10" ry="25" fill="#d3daea" transform="rotate(8 66 26)" />
      <ellipse cx="34" cy="28" rx="4.6" ry="17" fill="#ffb8c9" transform="rotate(-8 34 28)" />
      <ellipse cx="66" cy="28" rx="4.6" ry="17" fill="#ffb8c9" transform="rotate(8 66 28)" />
      <ellipse cx="50" cy="66" rx="35" ry="30" fill="#f3f6fc" />
      <path d="M66 39.3 a35 30 0 0 1 -14 56.7 q28 -20 14 -56.7 z" fill="#d9e0ef" />
      <Rostinho x={50} y={61} abre={15} raio={5.2} sorriso={0} />
      <path d="M46 69 h8 l-4 5 z" fill="#f0567a" />
      <path
        d="M50 74 v3 M42 77 q4 4 8 0 q4 4 8 0"
        stroke={TINTA}
        strokeWidth="2.6"
        strokeLinecap="round"
        fill="none"
      />
      <rect
        x="46"
        y="80"
        width="8"
        height="8"
        rx="2"
        fill="#fff"
        stroke="#c4cde0"
        strokeWidth="1.6"
      />
    </Figura>
  )
}

export function PeixeArte({ className }: ArteProps) {
  return (
    <Figura className={className}>
      <path d="M74 50 l22 -20 q-6 20 0 40 z" fill="#1f86d6" />
      <path d="M40 22 q14 -18 28 4 z M44 78 q10 16 22 -2 z" fill="#1f86d6" />
      <ellipse cx="44" cy="50" rx="38" ry="28" fill="#3fb0f0" />
      <path d="M50 22.4 q32 4 32 27.6 q-2 24 -34 28 q24 -26 2 -55.6 z" fill="#2a97e0" />
      <path
        d="M56 38 q8 12 0 24 M68 40 q6 10 0 20"
        stroke="#8fd6fb"
        strokeWidth="3.6"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M40 54 q12 -4 12 8 q-10 6 -12 -8 z" fill="#1f86d6" />
      <circle cx="24" cy="44" r="7" fill="#fff" />
      <circle cx="22.5" cy="44" r="4" fill={TINTA} />
      <path d="M12 58 q6 5 12 0" stroke={TINTA} strokeWidth="3" strokeLinecap="round" fill="none" />
    </Figura>
  )
}

export function SapoArte({ className }: ArteProps) {
  return (
    <Figura className={className} box="0 0 100 80">
      <ellipse cx="14" cy="70" rx="13" ry="8" fill="#2f9e4f" />
      <ellipse cx="86" cy="70" rx="13" ry="8" fill="#2f9e4f" />
      <circle cx="29" cy="22" r="16" fill="#4cc36a" />
      <circle cx="71" cy="22" r="16" fill="#3fb35c" />
      <ellipse cx="50" cy="49" rx="42" ry="29" fill="#4cc36a" />
      <path d="M64 21.6 q28 6 28 27.4 q-2 26 -38 29 q30 -24 10 -56.4 z" fill="#3fb35c" />
      <ellipse cx="50" cy="62" rx="24" ry="13" fill="#d7f3c0" />
      {[29, 71].map((x) => (
        <g key={x}>
          <circle cx={x} cy="21" r="10" fill="#fff" />
          <circle cx={x} cy="22" r="5.6" fill={TINTA} />
          <circle cx={x + 2} cy="19.5" r="2" fill="#fff" />
        </g>
      ))}
      <path
        d="M28 46 q22 18 44 0"
        stroke={TINTA}
        strokeWidth="3.6"
        strokeLinecap="round"
        fill="none"
      />
      <ellipse cx="20" cy="46" rx="5" ry="3.2" fill="#fb7185" opacity="0.6" />
      <ellipse cx="80" cy="46" rx="5" ry="3.2" fill="#fb7185" opacity="0.6" />
    </Figura>
  )
}

/** O barco e a água dele; os sapos sentam por cima. */
export function BarcoArte({ className }: ArteProps) {
  return (
    <Figura className={className} box="0 0 320 84">
      <path d="M26 10 h268 q-14 58 -62 58 h-144 q-48 0 -62 -58 z" fill="#f2793b" />
      <path d="M190 10 h104 q-14 58 -62 58 h-60 q36 -20 18 -58 z" fill="#d45c22" />
      <path d="M34 30 h252" stroke="#ffd9b8" strokeWidth="7" strokeLinecap="round" />
      <rect x="16" y="3" width="288" height="13" rx="6.5" fill="#a5531f" />
      <path
        d="M0 66 q20 -14 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 v18 h-320 z"
        fill="#4fb7f0"
      />
      <path
        d="M0 76 q20 -10 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 v8 h-320 z"
        fill="#2f9ade"
      />
    </Figura>
  )
}

export function MinhocaArte({ className }: ArteProps) {
  return (
    <Figura className={className} box="0 0 100 64">
      <path
        d="M10 50 q14 -34 30 -10 t30 -8"
        stroke="#e06a94"
        strokeWidth="20"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M10 47 q14 -34 30 -10 t30 -8"
        stroke="#f590b2"
        strokeWidth="13"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="76" cy="26" r="18" fill="#f590b2" />
      <Rostinho x={77} y={23} abre={7} raio={3.2} sorriso={4.6} />
    </Figura>
  )
}

export function MelanciaArte({ className }: ArteProps) {
  return (
    <Figura className={className} box="0 0 100 78">
      <ellipse cx="50" cy="40" rx="46" ry="35" fill="#46b356" />
      <path d="M64 6.6 q32 6 32 33.4 q-4 34 -42 35 q32 -30 10 -68.4 z" fill="#35974a" />
      <path
        d="M22 13 q-12 26 2 55 M40 6 q-7 34 2 68 M62 6 q9 34 -2 68 M80 14 q11 26 -4 54"
        stroke="#1f6e35"
        strokeWidth="5.6"
        strokeLinecap="round"
        fill="none"
      />
      <Rostinho x={50} y={36} abre={13} raio={5} sorriso={7} />
    </Figura>
  )
}

/** O monstrinho das pistas. As pistas falam da cor, dos olhos e dos chifres: só isso muda. */
export function MonstrinhoArte({
  cor,
  olhos,
  chifres,
  boca = true,
  className,
}: ArteProps &
  Readonly<{ cor: 'azul' | 'verde' | 'rosa'; olhos: number; chifres: boolean; boca?: boolean }>) {
  const [luz, base, sombra] = {
    azul: ['#8cc4ff', '#4b93f5', '#2f74d8'],
    verde: ['#95e59a', '#45bd63', '#2c9a4b'],
    rosa: ['#ffa8cd', '#f2589b', '#d03a7e'],
  }[cor] as [string, string, string]
  return (
    <Figura className={className}>
      {chifres ? (
        <>
          <path
            d="M26 30 q-14 -8 -10 -26 q16 4 24 18 z M74 30 q14 -8 10 -26 q-16 4 -24 18 z"
            fill="#ffd34d"
          />
          <path
            d="M20 14 l8 -2 M80 14 l-8 -2"
            stroke="#e0a312"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
        </>
      ) : null}
      <path
        d="M10 60 q-10 6 -4 16 M90 60 q10 6 4 16"
        stroke={sombra}
        strokeWidth="8"
        strokeLinecap="round"
        fill="none"
      />
      <ellipse cx="34" cy="92" rx="11" ry="6" fill={sombra} />
      <ellipse cx="66" cy="92" rx="11" ry="6" fill={sombra} />
      <path d="M50 16 q40 0 40 42 q0 34 -14 34 h-52 q-14 0 -14 -34 q0 -42 40 -42 z" fill={base} />
      <path
        d="M64 18.5 q26 8 26 39.5 q0 34 -14 34 h-18 q26 -30 6 -73.5 z"
        fill={sombra}
        opacity="0.75"
      />
      <ellipse cx="50" cy="78" rx="20" ry="12" fill={luz} />
      <circle cx="22" cy="60" r="4" fill={luz} />
      <circle cx="78" cy="66" r="3.4" fill={luz} />
      {(olhos === 1 ? [50] : [33, 67]).map((x) => (
        <g key={x}>
          <circle cx={x} cy="42" r={olhos === 1 ? 17 : 13} fill="#fff" />
          <circle cx={x} cy="43" r={olhos === 1 ? 8.5 : 6.8} fill={TINTA} />
          <circle cx={x + 3} cy="39.5" r={olhos === 1 ? 3 : 2.4} fill="#fff" />
        </g>
      ))}
      {boca ? (
        <>
          <path
            d="M36 65 h28 q-2 13 -14 13 t-14 -13 z"
            fill="#7f1d3a"
            stroke={TINTA}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path d="M42 66 h7 l-3.5 6 z M52 66 h7 l-3.5 6 z" fill="#fff" />
        </>
      ) : null}
    </Figura>
  )
}

export function CasaArte({
  className,
  telhado = '#e5533d',
}: ArteProps & Readonly<{ telhado?: string }>) {
  return (
    <Figura className={className}>
      <rect x="18" y="42" width="64" height="48" rx="5" fill="#fff0d6" />
      <path d="M56 42 h26 v43 a5 5 0 0 1 -5 5 h-21 z" fill="#f2d9b0" />
      <rect x="66" y="16" width="11" height="22" rx="2" fill="#b9653a" />
      <path d="M50 8 L94 46 q-4 6 -10 3 L50 22 L16 49 q-6 3 -10 -3 z" fill={telhado} />
      <path d="M50 22 L82 48 H18 z" fill={telhado} opacity="0.85" />
      <path d="M40 90 v-22 a10 10 0 0 1 20 0 v22 z" fill="#8a5a33" />
      <circle cx="55" cy="74" r="2" fill="#ffd34d" />
      <circle cx="50" cy="40" r="6" fill="#bfe6fb" stroke="#fff" strokeWidth="3" />
    </Figura>
  )
}

export function PedraArte({ className }: ArteProps) {
  return (
    <Figura className={className}>
      <path
        d="M10 84 q-6 -30 18 -46 q14 -22 36 -12 q30 14 28 52 q-2 10 -14 10 h-54 q-12 0 -14 -4 z"
        fill="#9aa5b8"
      />
      <path d="M64 26 q30 14 28 52 q-2 10 -14 10 h-22 q30 -24 8 -62 z" fill="#7a8599" />
      <path
        d="M26 52 q6 -10 16 -14"
        stroke="#cdd5e2"
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M44 62 l8 8 l-4 10"
        stroke="#7a8599"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
    </Figura>
  )
}

/**
 * O saquinho de pano: a boca franzida, o laço e o corpo redondo. As peças entram por `children`,
 * em cima do corpo; `segredo` mostra o "?" de quem não dá para ver por dentro.
 */
export function SaquinhoArte({
  cor = 'roxo',
  segredo = false,
  className,
}: ArteProps & Readonly<{ cor?: 'roxo' | 'verde'; segredo?: boolean }>) {
  const [luz, base, sombra] = (
    cor === 'roxo' ? ['#c3a5fa', '#a67ff0', '#8258d6'] : ['#8fdcb0', '#55bd86', '#35996a']
  ) as [string, string, string]
  return (
    <Figura className={className} box="0 0 240 230">
      <path
        d="M72 46 q-8 -26 -26 -40 q28 12 40 0 q16 14 34 2 q18 12 34 -2 q12 12 40 0 q-18 14 -26 40 z"
        fill={luz}
      />
      <path d="M74 40 h92 q62 40 62 112 q0 70 -108 70 t-108 -70 q0 -72 62 -112 z" fill={base} />
      <path
        d="M150 40 h16 q62 40 62 112 q0 70 -108 70 q92 -34 30 -182 z"
        fill={sombra}
        opacity="0.55"
      />
      <path
        d="M86 60 q-30 24 -40 58 M112 58 q-6 14 -8 26"
        stroke={luz}
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />
      <rect x="62" y="34" width="116" height="18" rx="9" fill="#ffd34d" />
      <path d="M120 44 q-34 -22 -38 2 q4 22 38 -2 q34 -22 38 2 q-4 22 -38 -2 z" fill="#f2b01e" />
      <circle cx="120" cy="44" r="8" fill="#ffd34d" />
      {segredo ? (
        <text
          x="120"
          y="176"
          textAnchor="middle"
          fontWeight="800"
          fontSize="100"
          fill="#fff"
          opacity="0.9"
          style={{ fontFamily: "var(--font-baloo, 'Baloo 2'), sans-serif" }}
        >
          ?
        </text>
      ) : null}
    </Figura>
  )
}

/** A cobrinha deitada: rabo, gomos do mesmo tamanho (é por eles que se mede) e a cabeça com rosto. */
export const COBRINHA_COR = {
  verde: ['#4fc46c', '#36a653', '#c9f2c2'],
  laranja: ['#ff9b45', '#ea7a1f', '#ffe1c2'],
} as const

export function CobrinhaGomo({
  cor,
  parte,
  className,
}: ArteProps & Readonly<{ cor: keyof typeof COBRINHA_COR; parte: 'rabo' | 'meio' | 'cabeca' }>) {
  const [base, sombra, luz] = COBRINHA_COR[cor]
  return (
    <svg
      viewBox="0 0 34 48"
      className={cn('size-full', className)}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {parte === 'rabo' ? (
        <>
          <path d="M34 8 v32 q-22 0 -34 -16 q12 -16 34 -16 z" fill={base} />
          <path d="M34 28 v12 q-22 0 -34 -16 q14 8 34 4 z" fill={sombra} />
          <path
            d="M22 13 q-4 9 0 14"
            stroke={luz}
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
        </>
      ) : parte === 'meio' ? (
        <>
          <rect y="8" width="34" height="32" fill={base} />
          <rect y="30" width="34" height="10" fill={sombra} />
          <path
            d="M17 11 q-5 8 0 15"
            stroke={luz}
            strokeWidth="4.6"
            strokeLinecap="round"
            fill="none"
          />
          <path d="M0.5 9 v30" stroke={sombra} strokeWidth="1.6" />
        </>
      ) : (
        <>
          <path d="M0 8 q6 -7 16 -7 q18 2 18 23 t-18 23 q-10 0 -16 -7 z" fill={base} />
          <path d="M0 31 q18 6 33.5 -3 q-2 19 -17.5 19 q-10 0 -16 -7 z" fill={sombra} />
          <circle cx="17" cy="13" r="6" fill="#fff" />
          <circle cx="18.5" cy="13" r="3.2" fill={TINTA} />
          <circle cx="19.6" cy="11.6" r="1.1" fill="#fff" />
          <path
            d="M20 29 q6 3 11 -3"
            stroke={TINTA}
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
          <ellipse cx="13" cy="25" rx="3.4" ry="2.2" fill="#fb7185" opacity="0.7" />
        </>
      )}
    </svg>
  )
}

/** A curva da cobrinha enrolada: dois gomos, o do fim da fileira de cima e o do começo da de baixo. */
export function CobrinhaCurva({
  cor,
  className,
}: ArteProps & Readonly<{ cor: keyof typeof COBRINHA_COR }>) {
  const [base, sombra, luz] = COBRINHA_COR[cor]
  return (
    <svg
      viewBox="0 0 34 96"
      className={cn('size-full', className)}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path d="M0 8 h4 a29 40 0 0 1 0 80 h-4 v-32 a8 8 0 0 0 0 -16 z" fill={base} />
      <path d="M0 30 q9 0 11 9 l-4 5 a8 8 0 0 0 -7 -4 z" fill={sombra} />
      <path d="M0 78 h4 q20 0 28 -22 a29 40 0 0 1 -28 32 h-4 z" fill={sombra} />
      <path
        d="M12 15 q12 6 14 20"
        stroke={luz}
        strokeWidth="4.6"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M0.5 9 v30 M8 48 h25 M0.5 57 v30" stroke={sombra} strokeWidth="1.6" />
    </svg>
  )
}

/** Um bonequinho de busto (os passageiros). */
export function GenteArte({ indice, className }: ArteProps & Readonly<{ indice: number }>) {
  const roupas = ['#f0569b', '#2f9ade', '#f2793b', '#8b64ea', '#3fae62', '#e5ab1a']
  const peles = ['#f6c79d', '#a5673f', '#e3a678', '#7c4a2d']
  const cabelos = ['#5b3420', '#2b2230', '#c9782e', '#2b2230', '#8a4b22']
  const roupa = roupas[indice % roupas.length] ?? '#2f9ade'
  const pele = peles[indice % peles.length] ?? '#f6c79d'
  const cabelo = cabelos[indice % cabelos.length] ?? '#2b2230'
  return (
    <Figura className={className} box="0 0 80 96">
      {indice % 2 === 0 ? <path d="M12 34 q-4 30 6 34 h44 q10 -4 6 -34 z" fill={cabelo} /> : null}
      <path d="M8 96 q0 -34 32 -34 t32 34 z" fill={roupa} />
      <rect x="33" y="50" width="14" height="18" rx="7" fill={pele} />
      <circle cx="40" cy="34" r="25" fill={pele} />
      <path d="M14 34 q-2 -30 26 -30 t26 30 q-8 -4 -12 -16 q-14 12 -40 16 z" fill={cabelo} />
      <Rostinho x={40} y={36} abre={9} raio={3.6} sorriso={5} />
    </Figura>
  )
}

export function LocomotivaArte({ className }: ArteProps) {
  return (
    <Figura className={className} box="0 0 110 100">
      <rect x="8" y="14" width="40" height="58" rx="6" fill="#2f7fd8" />
      <rect x="2" y="8" width="52" height="11" rx="5.5" fill="#e5533d" />
      <rect x="16" y="26" width="24" height="20" rx="5" fill="#d5efff" />
      <rect x="44" y="40" width="54" height="32" rx="12" fill="#4b9bf0" />
      <path d="M44 60 h54 a12 12 0 0 1 -12 12 h-42 z" fill="#2f7fd8" />
      <path d="M72 40 l-4 -18 h22 l-4 18 z" fill="#e5533d" />
      <rect x="64" y="17" width="30" height="8" rx="4" fill="#ffd34d" />
      <Rostinho x={84} y={52} abre={6.5} raio={3} sorriso={4} />
      <rect x="4" y="70" width="98" height="9" rx="4.5" fill="#26304d" />
      {[24, 54, 84].map((x) => (
        <g key={x}>
          <circle cx={x} cy="84" r="13" fill="#26304d" />
          <circle cx={x} cy="84" r="6" fill="#ffd34d" />
        </g>
      ))}
    </Figura>
  )
}

export function OnibusArte({ className }: ArteProps) {
  return (
    <Figura className={className}>
      <rect x="6" y="20" width="88" height="56" rx="12" fill="#ffc02e" />
      <path d="M6 60 h88 v4 a12 12 0 0 1 -12 12 h-64 a12 12 0 0 1 -12 -12 z" fill="#e39a10" />
      {[14, 40, 66].map((x) => (
        <rect key={x} x={x} y="29" width="20" height="19" rx="4" fill="#d5efff" />
      ))}
      {[28, 72].map((x) => (
        <g key={x}>
          <circle cx={x} cy="77" r="12" fill="#26304d" />
          <circle cx={x} cy="77" r="5.5" fill="#cdd5e2" />
        </g>
      ))}
    </Figura>
  )
}

const CRIANCA_PELE = ['#f6c79d', '#a5673f', '#e3a678', '#7c4a2d', '#f9d6b8', '#c48655'] as const
const CRIANCA_CABELO = ['#5b3420', '#2b2230', '#c9782e', '#2b2230', '#8a4b22', '#3b2414'] as const
const CRIANCA_ROUPA = [
  '#f2793b',
  '#3fae62',
  '#f0569b',
  '#8b64ea',
  '#e5ab1a',
  '#2f9ade',
  '#e0567a',
] as const

/**
 * A criança de corpo inteiro, numa caixa de 64 × 72: rosto, cabelo (muda com o `indice`), roupa e
 * tênis. É só o grupo, para entrar em qualquer desenho maior.
 */
export function CriancaCorpo({ indice, roupa }: Readonly<{ indice: number; roupa?: string }>) {
  const cor = roupa ?? CRIANCA_ROUPA[indice % CRIANCA_ROUPA.length] ?? '#2f9ade'
  const pele = CRIANCA_PELE[indice % CRIANCA_PELE.length] ?? '#f6c79d'
  const cabelo = CRIANCA_CABELO[indice % CRIANCA_CABELO.length] ?? '#2b2230'
  const jeito = indice % 3
  return (
    <g>
      {jeito === 0 ? (
        <path d="M14 22 q-3 18 3 22 h30 q6 -4 3 -22 z" fill={cabelo} />
      ) : jeito === 2 ? (
        <>
          <circle cx="11" cy="16" r="7" fill={cabelo} />
          <circle cx="53" cy="16" r="7" fill={cabelo} />
        </>
      ) : null}
      <path d="M22 58 h8 v11 h-10 q-1 -4 2 -5 z M34 58 h8 v6 q3 1 2 5 h-10 z" fill="#3a4a70" />
      <path
        d="M18 42 q-8 4 -7 13 M46 42 q8 4 7 13"
        stroke={pele}
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M32 36 q16 0 17 14 v12 h-34 v-12 q1 -14 17 -14 z" fill={cor} />
      <path d="M39 37 q9 2 10 13 v12 h-11 q6 -12 1 -25 z" fill="#000" opacity="0.12" />
      <circle cx="32" cy="22" r="18" fill={pele} />
      <path
        d="M13.4 22 q-2 -20 18.6 -20.5 q20.6 0.5 18.6 20.5 q-6 -3 -8 -11 q-10 8 -29.2 11 z"
        fill={cabelo}
      />
      <Rostinho x={32} y={23} abre={7} raio={2.7} sorriso={3.8} />
    </g>
  )
}

/** Uma figura pronta dentro de outro desenho: `x`, `y` e `lado` na medida do desenho de fora. */
export function Encaixada({
  x,
  y,
  lado,
  children,
}: Readonly<{ x: number; y: number; lado: number; children: ReactNode }>) {
  return (
    <svg x={x} y={y} width={lado} height={lado} viewBox="0 0 100 100" aria-hidden="true">
      {children}
    </svg>
  )
}

export function UrsoArte({ className }: ArteProps) {
  return (
    <Figura className={className}>
      <circle cx="21" cy="26" r="16" fill="#9a6234" />
      <circle cx="79" cy="26" r="16" fill="#834f27" />
      <circle cx="21" cy="26" r="8" fill="#e8b98a" />
      <circle cx="79" cy="26" r="8" fill="#e8b98a" />
      <ellipse cx="50" cy="55" rx="39" ry="36" fill="#a86d3b" />
      <path d="M66 22.2 a39 36 0 0 1 -14 68.8 q30 -24 14 -68.8 z" fill="#8f5829" />
      <ellipse cx="50" cy="69" rx="19" ry="15" fill="#f3d6b3" />
      <Rostinho x={50} y={48} abre={16} raio={5.4} sorriso={0} />
      <ellipse cx="50" cy="62" rx="7.5" ry="5.4" fill={TINTA} />
      <path
        d="M50 67 v5 M40 72 q5 6 10 0 q5 6 10 0"
        stroke={TINTA}
        strokeWidth="2.8"
        strokeLinecap="round"
        fill="none"
      />
    </Figura>
  )
}

/** A bola do sorteio: cor chapada, sombra e brilho. */
export function BolaArte({ className, cor }: ArteProps & Readonly<{ cor: string }>) {
  return (
    <Figura className={className}>
      <circle cx="50" cy="50" r="42" fill={cor} />
      <path d="M64 10.4 a42 42 0 0 1 -28 79.2 q48 -18 28 -79.2 z" fill="#000" opacity="0.16" />
      <ellipse
        cx="34"
        cy="30"
        rx="13"
        ry="8"
        fill="#fff"
        opacity="0.6"
        transform="rotate(-32 34 30)"
      />
    </Figura>
  )
}

/** A meia da gaveta: punho, calcanhar e ponta de outro tom e duas listras. */
export function MeiaArte({ className, cor }: ArteProps & Readonly<{ cor: string }>) {
  return (
    <Figura className={className}>
      <path
        d="M34 18 h32 v36 l19 12 q10 7 5 18 q-5 10 -16 10 h-28 q-14 0 -15 -14 q0 -5 3 -10 z"
        fill={cor}
      />
      <path d="M31 80 q0 -12 14 -14 q8 14 -4 27 q-9 -3 -10 -13 z" fill="#000" opacity="0.18" />
      <path d="M85 66 q10 7 5 18 q-5 10 -16 10 q-2 -18 11 -28 z" fill="#000" opacity="0.18" />
      <path d="M34 34 h32 M34 45 h32" stroke="#fff" strokeWidth="5" opacity="0.75" />
      <rect x="29" y="6" width="42" height="16" rx="7" fill="#fff" />
      <path
        d="M39 9 v10 M50 9 v10 M61 9 v10"
        stroke="#cfd8e8"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </Figura>
  )
}
