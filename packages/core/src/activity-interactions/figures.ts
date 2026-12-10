import { z } from 'zod'

const label = z.string().trim().min(1).max(160)
const axis = z
  .strictObject({
    label,
    min: z.number().finite(),
    max: z.number().finite(),
    step: z.number().finite().positive(),
  })
  .refine(
    (value) =>
      value.min < value.max &&
      Number.isFinite(value.max - value.min) &&
      Number.isFinite((value.max - value.min) / value.step) &&
      (value.max - value.min) / value.step <= 30,
    'Use um eixo crescente com até 30 intervalos.',
  )
  .readonly()

const common = {
  title: label,
  description: z.string().trim().min(1).max(4_000),
}

/** Dados de desenho públicos, sem HTML, scripts, URLs ou marcação de resposta. */
export const ActivityInteractionFigureSchema = z
  .discriminatedUnion('kind', [
    z
      .strictObject({
        ...common,
        kind: z.literal('graph'),
        x: axis,
        y: axis,
        series: z
          .array(
            z
              .strictObject({
                label,
                points: z
                  .array(z.tuple([z.number().finite(), z.number().finite()]).readonly())
                  .min(2)
                  .max(81)
                  .readonly(),
              })
              .readonly(),
          )
          .min(1)
          .max(3)
          .refine(
            (series) => new Set(series.map((entry) => entry.label)).size === series.length,
            'Use nomes diferentes para as séries.',
          )
          .readonly(),
      })
      .readonly(),
    z
      .strictObject({
        ...common,
        kind: z.literal('nets'),
        nets: z
          .array(
            z
              .strictObject({
                label,
                cells: z
                  .array(
                    z
                      .tuple([z.number().int().min(0).max(5), z.number().int().min(0).max(5)])
                      .readonly(),
                  )
                  .length(6)
                  .refine(
                    (cells) => new Set(cells.map(([x, y]) => `${x},${y}`)).size === 6,
                    'Cada arranjo precisa de seis quadrados diferentes.',
                  )
                  .readonly(),
              })
              .readonly(),
          )
          .min(2)
          .max(3)
          .refine(
            (nets) => new Set(nets.map((entry) => entry.label)).size === nets.length,
            'Use nomes diferentes para os arranjos.',
          )
          .readonly(),
      })
      .readonly(),
  ])
  .superRefine((figure, ctx) => {
    if (
      figure.kind === 'graph' &&
      figure.series.some((series) =>
        series.points.some(
          ([x, y]) => x < figure.x.min || x > figure.x.max || y < figure.y.min || y > figure.y.max,
        ),
      )
    )
      ctx.addIssue({
        code: 'custom',
        path: ['series'],
        message: 'Todos os pontos precisam estar dentro dos eixos do gráfico.',
      })
  })
  .readonly()

export type ActivityInteractionFigure = z.infer<typeof ActivityInteractionFigureSchema>
