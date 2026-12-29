import type { ActivityInteractionFigure } from '@sistemazero/core/activity-interactions'
import { ExploradorFigura } from './index'

type FiguraDesenhada = Extract<ActivityInteractionFigure, { kind: 'illustration' }>
type FiguraDaProva = Extract<ActivityInteractionFigure, { kind: 'explorador' | 'illustration' }>

/** As mesmas cores da ilustração no player de atividades (`activity-interaction-figure`). */
const CORES: Readonly<Record<FiguraDesenhada['elements'][number]['color'], string>> = {
  ink: '#20334b',
  primary: 'var(--primary)',
  teal: '#0b6b74',
  amber: '#a34a00',
  blue: '#1b5cf3',
  violet: '#7036a7',
  green: '#0b7a3e',
  red: '#a3271f',
  paper: '#fafbf7',
}
const pontos = (lista: readonly (readonly number[])[]) =>
  lista.map(([x, y]) => `${x},${y}`).join(' ')

/** A figura da questão na moldura da prova: a de Matemática (520 × 300) ou a de Computação. */
export function FiguraDaProva({ figure }: Readonly<{ figure: FiguraDaProva }>) {
  if (figure.kind === 'explorador') return <ExploradorFigura figure={figure} />
  return (
    <svg
      viewBox={`0 0 ${figure.width} ${figure.height}`}
      role="img"
      aria-label={figure.description}
      style={{ display: 'block', width: '100%', height: '100%' }}
    >
      {figure.elements.map((e, i) => {
        const key = `forma-${i}`
        const cor = CORES[e.color]
        if (e.shape === 'text')
          return (
            <text
              key={key}
              x={e.origin[0]}
              y={e.origin[1]}
              fill={cor}
              fontSize={e.size}
              fontWeight="700"
              fontFamily="inherit"
            >
              {e.text}
            </text>
          )
        if (e.shape === 'line')
          return (
            <polyline
              key={key}
              points={pontos(e.points)}
              fill="none"
              stroke={cor}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={e.dashed ? '8 6' : undefined}
            />
          )
        const traco = { fill: e.outline ? 'none' : cor, stroke: cor, strokeWidth: 3 }
        if (e.shape === 'circle')
          return <circle key={key} cx={e.center[0]} cy={e.center[1]} r={e.radius} {...traco} />
        if (e.shape === 'rect')
          return (
            <rect
              key={key}
              x={e.origin[0]}
              y={e.origin[1]}
              width={e.width}
              height={e.height}
              {...traco}
            />
          )
        return <polygon key={key} points={pontos(e.points)} strokeLinejoin="round" {...traco} />
      })}
    </svg>
  )
}
