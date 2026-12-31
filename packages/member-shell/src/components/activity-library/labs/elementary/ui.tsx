/** Adaptado de informach-apps/apps/missao-saber elementary/ui.tsx; fonte e26917c48774e10cd3587b060056de831790f597. Interface com componentes e tokens do Sistema Zero. */
'use client'
import type { Point } from '@sistemazero/core/activity-labs/client/elementary/geometry'
import type { ReactNode } from 'react'
import { useId } from 'react'
import { BotaoDaBancada } from '../botao-da-bancada'

export const buttonClass =
  'min-h-11 min-w-11 rounded-2xl border-2 border-border bg-card px-3 py-2 font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground disabled:cursor-not-allowed disabled:opacity-40'
export const panelClass = 'sz-lab-painel rounded-2xl border-2 border-border bg-card p-4'
/** These numbers identify fixed ruler ticks, board cells, or object slots. */
export function positions(count: number): number[] {
  return Array.from({ length: count }, (_, position) => position)
}
export function NumberControl({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  disabled = false,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (value: number) => void
  disabled?: boolean
}) {
  const id = useId()
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}: {value}
      </label>
      <div className="flex items-center gap-2">
        <BotaoDaBancada
          variant="outline"
          type="button"
          className={buttonClass}
          onClick={() => onChange(Math.max(min, value - step))}
          disabled={disabled || value <= min}
          aria-label={`Diminuir ${label}`}
        >
          −
        </BotaoDaBancada>
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(Number(event.target.value))}
          className="min-h-11 min-w-0 flex-1 accent-[var(--primary)]"
        />
        <BotaoDaBancada
          variant="outline"
          type="button"
          className={buttonClass}
          onClick={() => onChange(Math.min(max, value + step))}
          disabled={disabled || value >= max}
          aria-label={`Aumentar ${label}`}
        >
          +
        </BotaoDaBancada>
      </div>
    </div>
  )
}
export function Options({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
}) {
  const id = useId()
  return (
    <label htmlFor={id} className="block text-sm font-semibold">
      {label}
      <select
        id={id}
        className="mt-2 block min-h-11 w-full rounded-2xl border-2 border-border bg-card p-2 text-foreground"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}
export function Output({ children }: { children: ReactNode }) {
  return (
    <p
      className="rounded-2xl bg-muted/40 p-3 text-sm leading-relaxed"
      role="status"
      aria-live="polite"
    >
      {children}
    </p>
  )
}
export function Plane({
  points,
  lines = [],
  polygons = [],
  extent = 10,
  description,
  horizontalAxis = 'x',
  minimum = -extent,
  showCoordinates = true,
}: {
  points: { point: Point; label: string; filled?: boolean }[]
  lines?: Point[][]
  polygons?: Point[][]
  extent?: number
  description: string
  horizontalAxis?: 'x' | 'y'
  minimum?: number
  showCoordinates?: boolean
}) {
  const size = 300
  const unit = 260 / (extent - minimum)
  const px = (x: number) => 20 + (x - minimum) * unit
  const py = (y: number) => 280 - (y - minimum) * unit
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="mx-auto w-full max-w-md rounded-2xl bg-card"
      role="img"
      aria-label={description}
    >
      {showCoordinates && (
        <text x={285} y={py(0) - 4} fontSize={12} fill="var(--foreground)">
          {horizontalAxis}
        </text>
      )}
      {showCoordinates && (
        <text x={px(0) + 5} y={14} fontSize={12} fill="var(--foreground)">
          {horizontalAxis === 'x' ? 'y' : 'x'}
        </text>
      )}
      {Array.from({ length: extent - minimum + 1 }, (_, index) => index + minimum).map((value) => (
        <g key={value}>
          <line
            x1={px(value)}
            y1={20}
            x2={px(value)}
            y2={280}
            stroke={value === 0 ? 'var(--foreground)' : 'var(--border)'}
            strokeWidth={value === 0 ? 2 : 1}
          />
          <line
            x1={20}
            y1={py(value)}
            x2={280}
            y2={py(value)}
            stroke={value === 0 ? 'var(--foreground)' : 'var(--border)'}
            strokeWidth={value === 0 ? 2 : 1}
          />
          {showCoordinates && (extent <= 6 || value % 2 === 0) && (
            <>
              <text
                x={px(value)}
                y={295}
                textAnchor="middle"
                fontSize={10}
                fill="var(--foreground)"
              >
                {value}
              </text>
              <text x={4} y={py(value) + 3} fontSize={10} fill="var(--foreground)">
                {value}
              </text>
            </>
          )}
        </g>
      ))}
      {polygons
        .map((polygon, index) => ({ polygon, index }))
        .map(({ polygon, index }) => (
          <polygon
            key={index}
            points={polygon.map((point) => `${px(point.x)},${py(point.y)}`).join(' ')}
            fill={
              index === 0
                ? 'color-mix(in srgb, var(--primary) 18%, var(--card))'
                : 'color-mix(in srgb, var(--sz-yellow, var(--sun)) 20%, var(--card))'
            }
            fillOpacity={0.6}
            stroke={index === 0 ? 'var(--primary)' : 'var(--sz-yellow, var(--sun))'}
            strokeWidth={2}
            strokeDasharray={index === 0 ? undefined : '6 3'}
          />
        ))}
      {lines
        .map((line, position) => ({ line, position }))
        .map(({ line, position }) => (
          <polyline
            key={position}
            points={line.map((point) => `${px(point.x)},${py(point.y)}`).join(' ')}
            fill="none"
            stroke="var(--primary)"
            strokeWidth={3}
          />
        ))}
      {points.map(({ point, label, filled }) => (
        <g key={label}>
          <circle
            cx={px(point.x)}
            cy={py(point.y)}
            r={5}
            fill={filled ? 'var(--sz-yellow, var(--sun))' : 'var(--primary)'}
            stroke="var(--card)"
            strokeWidth={1}
          />
          <text
            x={px(point.x) + 7}
            y={py(point.y) - 7}
            fill="var(--foreground)"
            fontWeight="bold"
            fontSize={12}
          >
            {label}
          </text>
        </g>
      ))}
    </svg>
  )
}
