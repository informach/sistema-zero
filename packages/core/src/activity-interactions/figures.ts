import { z } from 'zod'
import { ExploradorFigureValuesSchema, exploradorDesenhoSchema } from './explorador-figuras'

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

const illustrationPoint = z
  .tuple([z.number().finite().min(0).max(1000), z.number().finite().min(0).max(1000)])
  .readonly()
const illustrationColor = z.enum([
  'ink',
  'primary',
  'teal',
  'amber',
  'blue',
  'violet',
  'green',
  'red',
  'paper',
])
const illustrationStyle = { color: illustrationColor, outline: z.boolean() }
/** Primitivas públicas: sem HTML, caminhos SVG arbitrários, URLs, eventos ou gabarito. */
export const ActivityIllustrationElementSchema = z
  .discriminatedUnion('shape', [
    z.strictObject({
      shape: z.literal('circle'),
      center: illustrationPoint,
      radius: z.number().finite().positive().max(500),
      ...illustrationStyle,
    }),
    z.strictObject({
      shape: z.literal('rect'),
      origin: illustrationPoint,
      width: z.number().finite().positive().max(1000),
      height: z.number().finite().positive().max(1000),
      ...illustrationStyle,
    }),
    z.strictObject({
      shape: z.literal('polygon'),
      points: z.array(illustrationPoint).min(3).max(24).readonly(),
      ...illustrationStyle,
    }),
    z.strictObject({
      shape: z.literal('line'),
      points: z.array(illustrationPoint).min(2).max(40).readonly(),
      color: illustrationColor,
      dashed: z.boolean(),
    }),
    z.strictObject({
      shape: z.literal('text'),
      origin: illustrationPoint,
      text: z.string().trim().min(1).max(100),
      size: z.number().int().min(12).max(60),
      color: illustrationColor,
    }),
  ])
  .readonly()

/** Dados de desenho públicos, sem HTML, scripts, URLs ou marcação de resposta. */
export const ActivityInteractionFigureSchema = z
  .discriminatedUnion('kind', [
    z
      .strictObject({
        ...common,
        kind: z.literal('illustration'),
        width: z.number().int().min(200).max(1000),
        height: z.number().int().min(150).max(1000),
        elements: z.array(ActivityIllustrationElementSchema).min(1).max(256).readonly(),
      })
      .readonly(),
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
    /** Desenho das provas do Explorador, feito em código pelo player (`explorador-figuras.ts`). */
    z
      .strictObject({
        ...common,
        kind: z.literal('explorador'),
        desenho: exploradorDesenhoSchema,
        valores: ExploradorFigureValuesSchema,
      })
      .readonly(),
  ])
  .superRefine((figure, ctx) => {
    if (figure.kind === 'illustration') {
      for (const [index, element] of figure.elements.entries()) {
        const points =
          'points' in element
            ? element.points
            : 'center' in element
              ? [element.center]
              : [element.origin]
        const outside =
          points.some(([x, y]) => x > figure.width || y > figure.height) ||
          (element.shape === 'rect' &&
            (element.origin[0] + element.width > figure.width ||
              element.origin[1] + element.height > figure.height)) ||
          (element.shape === 'circle' &&
            (element.center[0] - element.radius < 0 ||
              element.center[1] - element.radius < 0 ||
              element.center[0] + element.radius > figure.width ||
              element.center[1] + element.radius > figure.height))
        if (outside)
          ctx.addIssue({
            code: 'custom',
            path: ['elements', index],
            message: 'O desenho precisa caber na área da ilustração.',
          })
      }
    }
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
