import { z } from 'zod'
import { AgeBandSchema } from '../age-bands'
import { LearningAreaSlugSchema } from '../band-authoring/area-slug'
import {
  LearnerPedagogicalClassificationsSchema,
  PedagogicalClassificationsSchema,
  toLearnerPedagogicalClassifications,
} from '../learning-difficulty'
import { SocioemotionalSkillSchema } from '../socioemotional'

/**
 * Ficha da atividade (proposta Família, Etapa 3; estudo "Jogos que a criança constrói", seção 6).
 *
 * `levels` é a referência curricular histórica: 0 é a Educação Infantil, 1 a 9 são os anos do
 * Ensino Fundamental e 10 a 12 os do Ensino Médio. Não é dificuldade. O campo permanece para
 * preservar revisões, manifestos e clientes antigos. A dificuldade relativa à faixa e ao tema
 * mora em `pedagogicalClassifications`, sem derivação do ano, da idade ou dos apoios.
 * Nenhuma das marcações decide acesso, licença, promoção da pessoa ou começo.
 *
 * ⚠️ Revisões publicadas guardam os ids das áreas: o catálogo só cresce, nunca retira nem
 * renomeia um id (a revisão antiga deixaria de ser lida).
 */

export const ACTIVITY_LEVEL_MIN = 0
export const ACTIVITY_LEVEL_MAX = 12
export const ACTIVITY_LEVELS = [
  { level: 0, bnccReference: 'Educação Infantil' },
  { level: 1, bnccReference: '1º ano' },
  { level: 2, bnccReference: '2º ano' },
  { level: 3, bnccReference: '3º ano' },
  { level: 4, bnccReference: '4º ano' },
  { level: 5, bnccReference: '5º ano' },
  { level: 6, bnccReference: '6º ano' },
  { level: 7, bnccReference: '7º ano' },
  { level: 8, bnccReference: '8º ano' },
  { level: 9, bnccReference: '9º ano' },
  { level: 10, bnccReference: '1º ano do Ensino Médio' },
  { level: 11, bnccReference: '2º ano do Ensino Médio' },
  { level: 12, bnccReference: '3º ano do Ensino Médio' },
] as const
export const ActivityLevelSchema = z.number().int().min(ACTIVITY_LEVEL_MIN).max(ACTIVITY_LEVEL_MAX)
export type ActivityLevel = z.infer<typeof ActivityLevelSchema>

/** Um nível ou uma faixa contínua (o "Trem dos padrões" é 0–1). */
export const ActivityLevelRangeSchema = z
  .strictObject({ from: ActivityLevelSchema, to: ActivityLevelSchema })
  .refine((range) => range.from <= range.to, {
    path: ['to'],
    message: 'O nível final não pode vir antes do inicial.',
  })
  .readonly()
export type ActivityLevelRange = z.infer<typeof ActivityLevelRangeSchema>

export const ACTIVITY_SUGGESTED_AGE_MIN = 3
export const ACTIVITY_SUGGESTED_AGE_MAX = 17
const age = z.number().int().min(ACTIVITY_SUGGESTED_AGE_MIN).max(ACTIVITY_SUGGESTED_AGE_MAX)
/** Faixa etária SUGERIDA: orienta a escolha, nunca bloqueia nem diagnostica. */
export const ActivitySuggestedAgesSchema = z
  .strictObject({ from: age, to: age })
  .refine((range) => range.from <= range.to, {
    path: ['to'],
    message: 'A idade final não pode vir antes da inicial.',
  })
  .readonly()
export type ActivitySuggestedAges = z.infer<typeof ActivitySuggestedAgesSchema>

export const ACTIVITY_AREA_SUBJECTS = ['computational_thinking', 'mathematics'] as const
export type ActivityAreaSubject = (typeof ACTIVITY_AREA_SUBJECTS)[number]
export const ACTIVITY_AREA_SUBJECT_LABELS: Readonly<Record<ActivityAreaSubject, string>> = {
  computational_thinking: 'Pensamento Computacional',
  mathematics: 'Matemática',
}

/** Áreas tiradas dos objetos de conhecimento da BNCC (estudo, seção 6). */
export const ACTIVITY_AREAS = [
  {
    id: 'pc-padroes-classificacao',
    subject: 'computational_thinking',
    label: 'Padrões e classificação',
  },
  {
    id: 'pc-algoritmos-sequencia',
    subject: 'computational_thinking',
    label: 'Algoritmos e sequência',
  },
  { id: 'pc-repeticao', subject: 'computational_thinking', label: 'Repetição' },
  { id: 'pc-logica-decisoes', subject: 'computational_thinking', label: 'Lógica e decisões' },
  {
    id: 'pc-decomposicao-reuso',
    subject: 'computational_thinking',
    label: 'Decomposição, generalização e reúso',
  },
  { id: 'pc-dados-organizados', subject: 'computational_thinking', label: 'Dados organizados' },
  {
    id: 'pc-programacao-depuracao',
    subject: 'computational_thinking',
    label: 'Programação e depuração',
  },
  { id: 'pc-codigos-maquinas', subject: 'computational_thinking', label: 'Códigos e máquinas' },
  {
    id: 'ma-contagem-numeracao',
    subject: 'mathematics',
    label: 'Contagem e sistema de numeração',
  },
  { id: 'ma-operacoes-calculo', subject: 'mathematics', label: 'Operações e cálculo' },
  {
    id: 'ma-fracoes-decimais',
    subject: 'mathematics',
    label: 'Frações, decimais e porcentagem',
  },
  {
    id: 'ma-padroes-igualdade',
    subject: 'mathematics',
    label: 'Padrões, sequências e igualdade',
  },
  { id: 'ma-localizacao-caminhos', subject: 'mathematics', label: 'Localização e caminhos' },
  { id: 'ma-formas-transformacoes', subject: 'mathematics', label: 'Formas e transformações' },
  { id: 'ma-medidas', subject: 'mathematics', label: 'Medidas' },
  { id: 'ma-tempo-dinheiro', subject: 'mathematics', label: 'Tempo e dinheiro' },
  { id: 'ma-acaso-chances', subject: 'mathematics', label: 'Acaso e chances' },
  { id: 'ma-dados-graficos', subject: 'mathematics', label: 'Dados, tabelas e gráficos' },
] as const satisfies readonly { id: string; subject: ActivityAreaSubject; label: string }[]
type AreaId = (typeof ACTIVITY_AREAS)[number]['id']
export const ActivityAreaIdSchema = z.enum(
  ACTIVITY_AREAS.map((area) => area.id) as [AreaId, ...AreaId[]],
)
export type ActivityAreaId = z.infer<typeof ActivityAreaIdSchema>
export const ACTIVITY_SECONDARY_AREAS_MAX = 2

/**
 * Trilhas por faixa (T5): a faixa da atividade, a área da trilha (o slug permanente das áreas da
 * autoria, diferente das áreas de conhecimento acima) e as competências socioemocionais. Opcionais:
 * as revisões publicadas antes continuam válidas (sem faixa, a atividade só entra em trilha quando a
 * equipe der uma).
 */
const ActivityBandFields = {
  ageBand: AgeBandSchema.optional(),
  pedagogicalClassifications: PedagogicalClassificationsSchema.optional(),
  learningArea: LearningAreaSlugSchema.optional(),
  socioSkills: z
    .array(SocioemotionalSkillSchema)
    .max(6)
    .refine((skills) => new Set(skills).size === skills.length, 'Cada competência aparece uma vez.')
    .readonly()
    .optional(),
}

/**
 * A ficha. Área principal e até duas secundárias, que podem ser de outra disciplina (um caminho
 * na malha com laço é Matemática e Computação ao mesmo tempo). Opcional no conteúdo: revisões
 * publicadas antes da ficha continuam válidas, sem nível.
 */
export const ActivityRecordSchema = z
  .strictObject({
    levels: ActivityLevelRangeSchema,
    suggestedAges: ActivitySuggestedAgesSchema.nullable(),
    primaryArea: ActivityAreaIdSchema,
    secondaryAreas: z.array(ActivityAreaIdSchema).max(ACTIVITY_SECONDARY_AREAS_MAX).readonly(),
    ...ActivityBandFields,
  })
  .superRefine((record, ctx) => {
    const seen = new Set<string>([record.primaryArea])
    for (const [index, area] of record.secondaryAreas.entries()) {
      if (seen.has(area))
        ctx.addIssue({
          code: 'custom',
          path: ['secondaryAreas', index],
          message: 'Cada área aparece uma vez só (e a principal não se repete nas secundárias).',
        })
      seen.add(area)
    }
  })
  .readonly()
export type ActivityRecord = z.infer<typeof ActivityRecordSchema>

/**
 * Ficha em autoria: a área principal pode faltar enquanto a equipe preenche. A prévia aponta a
 * falta pelo nome; a publicação exige a ficha inteira (`ActivityRecordSchema`) ou nenhuma.
 */
export const ActivityDraftRecordSchema = z
  .strictObject({
    levels: ActivityLevelRangeSchema,
    suggestedAges: ActivitySuggestedAgesSchema.nullable(),
    primaryArea: ActivityAreaIdSchema.nullable(),
    secondaryAreas: z.array(ActivityAreaIdSchema).max(ACTIVITY_SECONDARY_AREAS_MAX).readonly(),
    ...ActivityBandFields,
  })
  .readonly()
export type ActivityDraftRecord = z.infer<typeof ActivityDraftRecordSchema>

/** Onde o código curricular é exercitado: ao jogar a atividade ou ao construir o jogo. */
export const ACTIVITY_CURRICULAR_PRACTICES = ['playing', 'building'] as const
export const ActivityCurricularPracticeSchema = z.enum(ACTIVITY_CURRICULAR_PRACTICES)
export type ActivityCurricularPractice = z.infer<typeof ActivityCurricularPracticeSchema>

export function activityArea(id: ActivityAreaId) {
  const area = ACTIVITY_AREAS.find((item) => item.id === id)
  if (!area) throw new RangeError(`Área desconhecida: ${id}`)
  return area
}

export function activityLevelReference(level: ActivityLevel) {
  const entry = ACTIVITY_LEVELS.find((item) => item.level === level)
  if (!entry) throw new RangeError(`Nível desconhecido: ${level}`)
  return entry.bnccReference
}

/** Rótulo histórico para leitores legados; telas novas usam referência curricular ou dificuldade. */
export function activityLevelsLabel(range: ActivityLevelRange) {
  return range.from === range.to ? `Nível ${range.from}` : `Níveis ${range.from} a ${range.to}`
}

/** "referência BNCC: 2º ano" ou "Educação Infantil a 1º ano": só para adultos. */
export function activityLevelsReference(range: ActivityLevelRange) {
  const from = activityLevelReference(range.from)
  return range.from === range.to ? from : `${from} a ${activityLevelReference(range.to)}`
}

/** "6 a 8 anos" ou "7 anos": sempre apresentado como sugestão. */
export function activitySuggestedAgesLabel(ages: ActivitySuggestedAges) {
  return ages.from === ages.to ? `${ages.from} anos` : `${ages.from} a ${ages.to} anos`
}

/**
 * Projeção da ficha para adultos (guia de mediação): nível com a referência BNCC, idade como
 * sugestão e as áreas pelo nome. Nada que decida acesso.
 */
export const ActivityRecordViewSchema = z.strictObject({
  pedagogicalClassifications: LearnerPedagogicalClassificationsSchema.optional(),
  levels: z.strictObject({
    from: ActivityLevelSchema,
    to: ActivityLevelSchema,
    label: z.string().max(40),
    bnccReference: z.string().max(80),
  }),
  suggestedAges: z.strictObject({ from: age, to: age, label: z.string().max(40) }).nullable(),
  areas: z
    .array(
      z.strictObject({
        id: ActivityAreaIdSchema,
        label: z.string().max(80),
        subject: z.enum(ACTIVITY_AREA_SUBJECTS),
        subjectLabel: z.string().max(80),
        primary: z.boolean(),
      }),
    )
    .min(1)
    .max(1 + ACTIVITY_SECONDARY_AREAS_MAX),
})
export type ActivityRecordView = z.infer<typeof ActivityRecordViewSchema>

export function toActivityRecordView(record: ActivityRecord): ActivityRecordView {
  const classifications = toLearnerPedagogicalClassifications(
    record.pedagogicalClassifications,
    record.ageBand ?? null,
  )
  const area = (id: ActivityAreaId, primary: boolean) => {
    const item = activityArea(id)
    return {
      id,
      label: item.label,
      subject: item.subject,
      subjectLabel: ACTIVITY_AREA_SUBJECT_LABELS[item.subject],
      primary,
    }
  }
  return ActivityRecordViewSchema.parse({
    ...(classifications.length > 0 ? { pedagogicalClassifications: classifications } : {}),
    levels: {
      from: record.levels.from,
      to: record.levels.to,
      label: activityLevelsLabel(record.levels),
      bnccReference: activityLevelsReference(record.levels),
    },
    suggestedAges: record.suggestedAges
      ? { ...record.suggestedAges, label: activitySuggestedAgesLabel(record.suggestedAges) }
      : null,
    areas: [area(record.primaryArea, true), ...record.secondaryAreas.map((id) => area(id, false))],
  })
}
