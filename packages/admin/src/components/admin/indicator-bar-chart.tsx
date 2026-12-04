'use client'

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@sistemazero/ui/table'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

/**
 * Gráfico de barras de uma série só (Indicadores, Lote 13), no padrão do dataviz: uma cor, um
 * eixo, grade discreta, ponta arredondada de 4px, dica ao passar o mouse e a tabela com os mesmos
 * números logo abaixo (quem não enxerga a cor ou usa leitor de tela lê a tabela). Ponto sem número
 * (grupo com menos de 10 pessoas) fica sem barra e a tabela diz por quê.
 */
const SERIES = '#257de0'
const NEUTRAL = '#888888'

export interface BarPoint {
  label: string
  value: number | null
  /** O texto da tabela e da dica (ex.: "120 minutos", "Menos de 10"). */
  display: string
}

function ChartTooltip({
  active,
  payload,
  label,
  measure,
}: {
  active?: boolean
  payload?: { payload?: BarPoint }[]
  label?: string | number
  measure: string
}) {
  const point = payload?.[0]?.payload
  if (!active || !point) return null
  return (
    <div className="rounded-md border border-border bg-card px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-card-foreground">{label}</p>
      <p className="text-muted-foreground">
        {measure}: <span className="font-medium text-card-foreground">{point.display}</span>
      </p>
    </div>
  )
}

export function IndicatorBarChart({
  points,
  measure,
  categoryHeader,
}: {
  points: BarPoint[]
  /** O que a barra mede (o nome da coluna de valor). */
  measure: string
  /** O nome da coluna de categoria na tabela (ex.: "Semana"). */
  categoryHeader: string
}) {
  return (
    <div className="space-y-3">
      <div aria-hidden className="h-[220px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid
              vertical={false}
              stroke={NEUTRAL}
              strokeOpacity={0.2}
              strokeDasharray="4 4"
            />
            <XAxis
              dataKey="label"
              tick={{ fill: NEUTRAL, fontSize: 11 }}
              tickLine={false}
              axisLine={{ stroke: NEUTRAL, strokeOpacity: 0.4 }}
              interval="preserveStartEnd"
              minTickGap={8}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: NEUTRAL, fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              width={44}
            />
            <Tooltip
              cursor={{ fill: NEUTRAL, fillOpacity: 0.08 }}
              content={<ChartTooltip measure={measure} />}
            />
            <Bar dataKey="value" fill={SERIES} radius={[4, 4, 0, 0]} maxBarSize={32} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{categoryHeader}</TableHead>
            <TableHead className="text-right">{measure}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {points.map((point) => (
            <TableRow key={point.label}>
              <TableCell>{point.label}</TableCell>
              <TableCell className="text-right tabular-nums">{point.display}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
