'use client'

import type { ActivityInteractionFigure } from '@sistemazero/core/activity-interactions'
import { usePecasDoKids } from '@sistemazero/ui/kids'
import { useId } from 'react'
import { ExploradorFigura } from './explorador-simulado/figuras'

const number = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 4 })
const lineStyles = ['', '8 5', '2 4']
const lineNames = ['linha contínua', 'linha tracejada', 'linha pontilhada']

/** A figura só recebe dados públicos; cores e tipos de linha também funcionam sem cor. */
export function ActivityInteractionFigureView({
  figure,
}: Readonly<{ figure: ActivityInteractionFigure }>) {
  const id = useId()
  const kids = usePecasDoKids()
  return (
    <figure
      className={
        kids
          ? 'kz-figura-da-atividade'
          : 'space-y-4 rounded-3xl border-2 border-border bg-card p-4 sm:p-5'
      }
    >
      <figcaption className={kids ? 'kz-titulo' : 'sz-display text-xl font-semibold'}>
        {figure.title}
      </figcaption>
      {figure.kind === 'explorador' ? (
        <div className="mx-auto aspect-[520/300] w-full max-w-2xl">
          <ExploradorFigura figure={figure} />
        </div>
      ) : figure.kind === 'illustration' ? (
        <Illustration figure={figure} id={id} />
      ) : figure.kind === 'graph' ? (
        <Graph figure={figure} id={id} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            {figure.nets.map((net) => (
              <div key={net.label} className="space-y-2 rounded-2xl bg-muted/40 p-3">
                <p className="font-semibold">Arranjo {net.label}</p>
                <svg
                  viewBox={`0 0 200 ${Math.max(150, 50 + 30 * Math.max(...net.cells.map(([, y]) => y)))}`}
                  role="img"
                  aria-label={`Arranjo ${net.label}; seis quadrados, posições na descrição em texto`}
                  className="mx-auto w-full max-w-64 text-primary"
                >
                  {net.cells.map(([x, y]) => (
                    <rect
                      key={`${x},${y}`}
                      x={10 + 30 * x}
                      y={10 + 30 * y}
                      width="30"
                      height="30"
                      fill="currentColor"
                      fillOpacity="0.12"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                  ))}
                </svg>
              </div>
            ))}
          </div>
          <details className="rounded-2xl border border-border p-3 text-sm">
            <summary className="min-h-11 cursor-pointer content-center font-semibold focus-visible:outline-2 focus-visible:outline-ring">
              Ler os arranjos em texto
            </summary>
            <p className="mt-2 leading-relaxed">
              {figure.description} As posições (coluna, linha) começam em (0, 0), no canto superior
              esquerdo; colunas crescem para a direita e linhas para baixo.
            </p>
            {figure.nets.map((net) => (
              <p key={net.label} className="mt-3 leading-relaxed">
                {net.label}: {net.cells.map(([x, y]) => `(${x}, ${y})`).join('; ')}.
              </p>
            ))}
          </details>
        </>
      )}
    </figure>
  )
}

const illustrationColors = {
  ink: 'var(--sz-ink)',
  primary: 'var(--sz-action)',
  teal: 'var(--kz-teal)',
  amber: 'var(--kz-laranja)',
  blue: 'var(--kz-azul)',
  violet: 'var(--kz-roxo)',
  green: 'var(--kz-verde)',
  red: 'var(--kz-vermelho)',
  paper: 'var(--sz-card)',
} as const

function Illustration({
  figure,
  id,
}: Readonly<{ figure: Extract<ActivityInteractionFigure, { kind: 'illustration' }>; id: string }>) {
  return (
    <>
      <svg
        viewBox={`0 0 ${figure.width} ${figure.height}`}
        role="img"
        aria-labelledby={`${id}-title ${id}-description`}
        className="mx-auto block w-full max-w-3xl overflow-hidden rounded-2xl bg-[var(--sz-card)]"
      >
        <title id={`${id}-title`}>{figure.title}</title>
        <desc id={`${id}-description`}>{figure.description}</desc>
        {figure.elements.map((element, index) => {
          const color = illustrationColors[element.color]
          const key = `element-${index}`
          if (element.shape === 'text')
            return (
              <text
                key={key}
                x={element.origin[0]}
                y={element.origin[1]}
                fill={color}
                fontSize={element.size}
                fontWeight="700"
                fontFamily="inherit"
              >
                {element.text}
              </text>
            )
          if (element.shape === 'line')
            return (
              <polyline
                key={key}
                points={element.points.map(([x, y]) => `${x},${y}`).join(' ')}
                fill="none"
                stroke={color}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={element.dashed ? '8 6' : undefined}
              />
            )
          const style = { fill: element.outline ? 'none' : color, stroke: color, strokeWidth: 3 }
          if (element.shape === 'circle')
            return (
              <circle
                key={key}
                cx={element.center[0]}
                cy={element.center[1]}
                r={element.radius}
                {...style}
              />
            )
          if (element.shape === 'rect')
            return (
              <rect
                key={key}
                x={element.origin[0]}
                y={element.origin[1]}
                width={element.width}
                height={element.height}
                {...style}
              />
            )
          return (
            <polygon
              key={key}
              points={element.points.map(([x, y]) => `${x},${y}`).join(' ')}
              strokeLinejoin="round"
              {...style}
            />
          )
        })}
      </svg>
      <details className="rounded-2xl border border-border p-3 text-sm">
        <summary className="min-h-11 cursor-pointer content-center font-semibold focus-visible:outline-2 focus-visible:outline-ring">
          Ler a descrição do desenho
        </summary>
        <p className="mt-2 whitespace-pre-line leading-relaxed">{figure.description}</p>
      </details>
    </>
  )
}

function Graph({
  figure,
  id,
}: Readonly<{ figure: Extract<ActivityInteractionFigure, { kind: 'graph' }>; id: string }>) {
  const px = (x: number) => 54 + ((x - figure.x.min) * 382) / (figure.x.max - figure.x.min)
  const py = (y: number) => 258 - ((y - figure.y.min) * 222) / (figure.y.max - figure.y.min)
  const ticks = (axis: typeof figure.x) =>
    Array.from(
      { length: Math.floor((axis.max - axis.min) / axis.step) + 1 },
      (_, index) => axis.min + index * axis.step,
    )
  return (
    <>
      <div className="overflow-x-auto rounded-2xl bg-muted/30 p-2">
        <svg
          viewBox="0 0 480 306"
          role="img"
          aria-labelledby={`${id}-title ${id}-description`}
          className="mx-auto w-full min-w-72 max-w-2xl text-foreground"
        >
          <title id={`${id}-title`}>{figure.title}</title>
          <desc id={`${id}-description`}>{figure.description}</desc>
          {ticks(figure.x).map((x) => (
            <g key={x}>
              <path d={`M ${px(x)} 36 V 258`} className="stroke-border" />
              <text x={px(x)} y="280" fontSize="12" textAnchor="middle" fill="currentColor">
                {number(x)}
              </text>
            </g>
          ))}
          {ticks(figure.y).map((y) => (
            <g key={y}>
              <path d={`M 54 ${py(y)} H 436`} className="stroke-border" />
              <text x="45" y={py(y) + 4} fontSize="12" textAnchor="end" fill="currentColor">
                {number(y)}
              </text>
            </g>
          ))}
          <path
            d={`M 54 ${py(Math.max(figure.y.min, Math.min(0, figure.y.max)))} H 436 M ${px(Math.max(figure.x.min, Math.min(0, figure.x.max)))} 36 V 258`}
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <text x="244" y="303" textAnchor="middle" fontSize="13" fill="currentColor">
            {figure.x.label}
          </text>
          <text x="54" y="20" fontSize="13" fill="currentColor">
            {figure.y.label}
          </text>
          {figure.series.map((series, index) => (
            <polyline
              key={series.label}
              points={series.points.map(([x, y]) => `${px(x)},${py(y)}`).join(' ')}
              fill="none"
              className={index === 1 ? 'stroke-foreground' : 'stroke-primary'}
              strokeWidth="3"
              strokeDasharray={lineStyles[index]}
            />
          ))}
        </svg>
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm" aria-label="Legenda do gráfico">
        {figure.series.map((series, index) => (
          <li key={series.label}>
            <strong>{series.label}</strong>: {lineNames[index]}
          </li>
        ))}
      </ul>
      <details className="rounded-2xl border border-border p-3 text-sm">
        <summary className="min-h-11 cursor-pointer content-center font-semibold focus-visible:outline-2 focus-visible:outline-ring">
          Ler descrição e tabela do gráfico
        </summary>
        <p className="my-3 leading-relaxed">{figure.description}</p>
        <div className="flex flex-wrap gap-6 overflow-x-auto">
          {figure.series.map((series) => (
            <table key={series.label} className="border-collapse text-left tabular-nums">
              <caption className="pb-2 text-left font-semibold">Série {series.label}</caption>
              <thead>
                <tr>
                  <th scope="col" className="border-b border-border py-2 pr-8">
                    {figure.x.label}
                  </th>
                  <th scope="col" className="border-b border-border py-2">
                    {figure.y.label}
                  </th>
                </tr>
              </thead>
              <tbody>
                {series.points.map(([x, y], index) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: coordenadas podem repetir; a posição distingue cada ponto da série estática.
                  <tr key={`${index}-${x}-${y}`}>
                    <td className="py-1 pr-8">{number(x)}</td>
                    <td className="py-1">{number(y)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </div>
      </details>
    </>
  )
}
