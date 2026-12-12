import { z } from 'zod'
import { AgeBandSchema } from '../age-bands'
import { LEARNING_DIFFICULTIES } from '../learning-difficulty'
import {
  PEDAGOGICAL_OBSERVATION_STATES,
  PEDAGOGICAL_SUPPORT_KINDS,
} from '../pedagogical-observations'
import { GuideReferenceIdSchema } from '../pedagogical-planning'
import { saoPauloDayKey } from '../time'

export const PEDAGOGICAL_AREAS = {
  school: 'Aprendizagens escolares',
  organization: 'Competências cognitivas e organização da aprendizagem',
  socioemotional: 'Competências socioemocionais',
  computing: 'Computação',
  games: 'Conceitos que podem aparecer na criação de jogos',
  tools: 'Habilidades relacionadas às ferramentas de criação',
} as const
export const PedagogicalAreaSchema = z.enum([
  'school',
  'organization',
  'socioemotional',
  'computing',
  'games',
  'tools',
])
const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(
    (v) => !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v,
    'Dia inválido.',
  )
export const PedagogicalIndicatorFiltersSchema = z
  .strictObject({
    from: day,
    to: day,
    band: AgeBandSchema.optional(),
    bandBasis: z.enum(['effective', 'chronological']).default('effective'),
    area: PedagogicalAreaSchema.optional(),
    objectiveRef: GuideReferenceIdSchema.optional(),
    difficulty: z.enum(LEARNING_DIFFICULTIES).optional(),
    tool: z.enum(['pensa', 'molda', 'studio', 'pinta']).optional(),
    contentId: z.string().uuid().optional(),
  })
  .superRefine((v, c) => {
    const span = Date.parse(v.to) - Date.parse(v.from)
    if (span < 0 || span > 365 * 86400000)
      c.addIssue({
        code: 'custom',
        path: ['to'],
        message: 'Escolha um período de até 366 dias, com o fim depois do início.',
      })
    if (v.objectiveRef && !v.band)
      c.addIssue({
        code: 'custom',
        path: ['objectiveRef'],
        message: 'Escolha a faixa de referência do objetivo.',
      })
  })
export type PedagogicalIndicatorFilters = z.infer<typeof PedagogicalIndicatorFiltersSchema>
export const PedagogicalIndicatorMeasureSchema = z
  .strictObject({
    id: z.string(),
    label: z.string(),
    unit: z.enum(['versions', 'projects', 'people', 'observations', 'contents']),
    value: z.number().int().nonnegative().nullable(),
    denominator: z.number().int().nonnegative().nullable(),
    participants: z.number().int().nonnegative().nullable(),
    status: z.enum(['available', 'small_group', 'no_data', 'not_applicable']),
    definition: z.string(),
    basis: z.string(),
  })
  .superRefine((m, ctx) => {
    if (m.status !== 'available') {
      if (m.value !== null || m.denominator !== null || m.participants !== null)
        ctx.addIssue({
          code: 'custom',
          message: 'Medida protegida ou desconhecida não divulga contagens.',
        })
      return
    }
    if (m.value === null || m.denominator === null || m.participants === null) {
      ctx.addIssue({
        code: 'custom',
        message: 'Medida disponível precisa de unidade e base completas.',
      })
      return
    }
    if (
      m.denominator < m.value ||
      (m.unit !== 'contents' &&
        (m.value < m.participants ||
          (m.value > 0 && m.participants < 10) ||
          (m.value === 0 && m.participants !== 0) ||
          (m.unit === 'people' && m.value !== m.participants)))
    )
      ctx.addIssue({
        code: 'custom',
        message: 'A medida não respeita a base ou o piso de pessoas.',
      })
  })
export type PedagogicalIndicatorMeasure = z.infer<typeof PedagogicalIndicatorMeasureSchema>
export const PedagogicalIndicatorGroupSchema = z.strictObject({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  measures: z.array(PedagogicalIndicatorMeasureSchema),
})
export const PedagogicalIndicatorsSchema = z
  .strictObject({
    version: z.literal(1),
    scope: z.enum(['platform', 'courses', 'class']),
    generatedAt: z.string().datetime(),
    window: z.strictObject({ from: day, to: day, timeZone: z.literal('America/Sao_Paulo') }),
    groups: z.array(PedagogicalIndicatorGroupSchema),
    stock: z
      .strictObject({
        asOf: z.string().datetime(),
        description: z.string(),
        measures: z.array(PedagogicalIndicatorMeasureSchema),
      })
      .nullable(),
    coverage: z.strictObject({
      testExclusions: z.enum(['applied', 'unavailable', 'institution_context']),
      notes: z.array(z.string()),
    }),
  })
  .superRefine((report, ctx) => {
    if (
      report.scope !== 'platform' &&
      (report.stock !== null ||
        report.groups.some((g) => g.id === 'usage' || g.id === 'usage_coverage'))
    )
      ctx.addIssue({
        code: 'custom',
        message: 'O recorte de curso ou turma não inclui criação livre ou cadastro global.',
      })
  })
export type PedagogicalIndicators = z.infer<typeof PedagogicalIndicatorsSchema>
export interface PedagogicalMeasureSpec {
  id: string
  label: string
  unit: PedagogicalIndicatorMeasure['unit']
  definition: string
  basis: string
  partition?: string
}
/** Only numeric controlled aggregates cross this boundary; no learner records or free text. */
export type PedagogicalMeasureCounts = {
  id: string
  populationPeople: number
  filteredPeople: number
  outsidePeople: number
  value: number
  denominator: number
  selectedPeople: number
  complementPeople: number
}
const safe = (n: number) => n === 0 || n >= 10
/** The complement counts owners of the remaining units, including owners present on both sides. */
export function protectPedagogicalMeasures(
  specs: readonly PedagogicalMeasureSpec[],
  counts: readonly PedagogicalMeasureCounts[],
): PedagogicalIndicatorMeasure[] {
  const rows = new Map(counts.map((r) => [r.id, r]))
  const result = specs.map((spec) => {
    const { partition: _partition, ...publicSpec } = spec,
      r = rows.get(spec.id)
    if (!r || r.populationPeople === 0)
      return {
        ...publicSpec,
        value: null,
        denominator: null,
        participants: null,
        status: 'no_data' as const,
      }
    const eligible = r.populationPeople >= 10 && safe(r.filteredPeople) && safe(r.outsidePeople)
    if (!eligible || !safe(r.selectedPeople) || !safe(r.complementPeople))
      return {
        ...publicSpec,
        value: null,
        denominator: null,
        participants: null,
        status: 'small_group' as const,
      }
    return {
      ...publicSpec,
      value: r.value,
      denominator: r.denominator,
      participants: r.selectedPeople,
      status: 'available' as const,
    }
  })
  // Hiding every cell of an unsafe partition also prevents total minus visible cells disclosure.
  const unsafe = new Set(
    specs
      .filter((s, i) => s.partition && result[i]?.status === 'small_group')
      .map((s) => s.partition),
  )
  return result.map((m, i) =>
    specs[i]?.partition && unsafe.has(specs[i]?.partition)
      ? { ...m, value: null, denominator: null, participants: null, status: 'small_group' }
      : m,
  )
}
export const PEDAGOGICAL_INDICATOR_UNIT_LABELS = {
  versions: 'versões salvas',
  projects: 'projetos',
  people: 'pessoas',
  observations: 'observações',
  contents: 'conteúdos',
} as const

const observedBasis =
  'Observações atuais do recorte; correções substituem a versão anterior, sem duplicar a observação.'
export const PEDAGOGICAL_OBSERVATION_MEASURES: readonly PedagogicalMeasureSpec[] = [
  {
    id: 'observations',
    label: 'Observações registradas',
    unit: 'observations',
    definition: 'Registros humanos na data observada. Não são deduzidos de uso ou conclusão.',
    basis: observedBasis,
  },
  {
    id: 'observed_people',
    label: 'Pessoas com observação',
    unit: 'people',
    definition:
      'Identidades canônicas distintas com uma observação neste recorte. Não é uma taxa de cobertura de todos os matriculados.',
    basis: 'Pessoas com registro no período, sem misturar com o cadastro atual.',
  },
  ...PEDAGOGICAL_OBSERVATION_STATES.map((state, i) => ({
    id: `state_${i}`,
    label: state,
    unit: 'observations' as const,
    partition: 'states',
    definition:
      'Estado assinado pelo observador nesta situação e objetivo; não é um nível geral da pessoa.',
    basis: observedBasis,
  })),
  ...(['decision', 'operation'] as const).flatMap((kind) =>
    (['learner', 'shared', 'other'] as const).map((who) => ({
      id: `${kind}_${who}`,
      label: `${kind === 'decision' ? 'Decisão' : 'Operação do aparelho'}: ${who === 'learner' ? 'aluno' : who === 'shared' ? 'compartilhada' : 'outra pessoa'}`,
      unit: 'observations' as const,
      partition: kind,
      definition:
        'Decisão e operação são registradas separadamente. Ajuda para operar o aparelho não reduz automaticamente a autonomia.',
      basis: observedBasis,
    })),
  ),
  ...Object.entries(PEDAGOGICAL_SUPPORT_KINDS).map(([key, label]) => ({
    id: `support_${key}`,
    label: `Apoio: ${label}`,
    unit: 'observations' as const,
    partition: 'supports',
    definition:
      'Apoio indicado explicitamente pelo observador; um registro pode conter vários apoios. Ausência de classificação não significa nenhum apoio.',
    basis: observedBasis,
  })),
  {
    id: 'transfers',
    label: 'Comparações entre situações',
    unit: 'observations',
    definition:
      'Registros com outra situação e ação descritas pelo observador. O número não comprova transferência de aprendizagem.',
    basis: observedBasis,
  },
  {
    id: 'difficulty_known',
    label: 'Dificuldade da tarefa registrada',
    unit: 'observations',
    definition:
      'Classificação explícita da tarefa dentro da faixa e do tema. Não é dificuldade ou capacidade da pessoa.',
    basis: observedBasis,
  },
  {
    id: 'supports_known',
    label: 'Apoios classificados',
    unit: 'observations',
    definition:
      'Registros com categorias explícitas de apoio. Registros anteriores sem categorias continuam desconhecidos.',
    basis: observedBasis,
  },
  {
    id: 'tool_known',
    label: 'Ferramenta da tarefa registrada',
    unit: 'observations',
    definition:
      'Ferramenta indicada pelo observador; não é inferida a partir do curso ou do projeto de casa.',
    basis: observedBasis,
  },
  {
    id: 'reference_known',
    label: 'Referência do guia reconhecida',
    unit: 'observations',
    definition:
      'Edição, fonte e referência reconhecidas pelo catálogo atual. Não mede o domínio do objetivo.',
    basis: observedBasis,
  },
]
export function observationIndicatorGroups(measures: PedagogicalIndicatorMeasure[]) {
  const learning = new Set([
    'observations',
    'observed_people',
    ...PEDAGOGICAL_OBSERVATION_STATES.map((_, i) => `state_${i}`),
  ])
  const coverage = new Set(['difficulty_known', 'supports_known', 'tool_known', 'reference_known'])
  return [
    {
      id: 'learning',
      title: 'Aprendizagem observada',
      description:
        'O que um professor registrou em uma situação. Os estados não são uma nota global, nem resultados automáticos do uso da plataforma.',
      measures: measures.filter((m) => learning.has(m.id)),
    },
    {
      id: 'conditions',
      title: 'Condições da experiência',
      description:
        'Apoios, participação nas decisões, operação do aparelho e comparações entre situações. São condições descritas por uma pessoa, sem julgamento automático de qualidade.',
      measures: measures.filter((m) => !learning.has(m.id) && !coverage.has(m.id)),
    },
    {
      id: 'observation_coverage',
      title: 'Cobertura dos registros humanos',
      description:
        'O que foi explicitamente documentado. Dados antigos sem estas informações não são tratados como zero ou classificados por suposição.',
      measures: measures.filter((m) => coverage.has(m.id)),
    },
  ]
}

export const PedagogicalContentQuerySchema = z.strictObject({
  q: z.string().trim().max(120).optional(),
  selected: z.string().uuid().optional(),
})
export type PedagogicalContentQuery = z.infer<typeof PedagogicalContentQuerySchema>
export const PedagogicalContentOptionsSchema = z.strictObject({
  items: z.array(z.strictObject({ id: z.string().uuid(), label: z.string().max(600) })).max(20),
  hasMore: z.boolean(),
})
export type PedagogicalContentOptions = z.infer<typeof PedagogicalContentOptionsSchema>

export function initialPedagogicalIndicatorFilters(raw: Record<string, unknown>, now: Date) {
  const to = saoPauloDayKey(now),
    from = new Date(Date.parse(to) - 29 * 86400000).toISOString().slice(0, 10)
  const defaults = { from, to, bandBasis: 'effective' as const }
  const parsed = PedagogicalIndicatorFiltersSchema.safeParse({ ...defaults, ...raw })
  return {
    filters: parsed.success ? parsed.data : defaults,
    error: parsed.success
      ? ''
      : 'Os filtros do endereço não são válidos. Revise o recorte antes de aplicar.',
  }
}
