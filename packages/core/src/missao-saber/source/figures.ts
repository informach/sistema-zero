/** Contrato das figuras da fonte autoral informach/informach-apps@e26917c. */
import { z } from 'zod'

const axis = z
  .object({
    label: z.string().min(1),
    min: z.number().finite(),
    max: z.number().finite(),
    step: z.number().finite().positive(),
  })
  .refine((a) => a.min < a.max && (a.max - a.min) / a.step <= 30, 'Invalid axis range')
const point = z.tuple([z.number().finite(), z.number().finite()])
export const figureSchema = z
  .discriminatedUnion('kind', [
    z.object({
      kind: z.literal('graph'),
      title: z.string().min(1),
      description: z.string().min(1),
      x: axis,
      y: axis,
      series: z
        .array(z.object({ label: z.string().min(1), points: z.array(point).min(2).max(81) }))
        .min(1)
        .max(3),
    }),
    z.object({
      kind: z.literal('nets'),
      title: z.string().min(1),
      description: z.string().min(1),
      nets: z
        .array(
          z.object({
            label: z.string().min(1),
            cells: z
              .array(z.tuple([z.number().int().min(0).max(5), z.number().int().min(0).max(5)]))
              .length(6)
              .refine(
                (cells) => new Set(cells.map((c) => c.join(','))).size === 6,
                'Duplicate cell',
              ),
          }),
        )
        .min(2)
        .max(3),
    }),
  ])
  .superRefine((figure, ctx) => {
    if (
      figure.kind === 'graph' &&
      figure.series.some((s) =>
        s.points.some(
          ([x, y]) => x < figure.x.min || x > figure.x.max || y < figure.y.min || y > figure.y.max,
        ),
      )
    )
      ctx.addIssue({ code: 'custom', message: 'Point outside graph' })
  })
export type ItemFigureData = z.infer<typeof figureSchema>
