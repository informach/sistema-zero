/**
 * Trilhas por faixa (lote T5): o que a equipe pedagógica configura na autoria.
 *
 * - **Áreas** (Criação de Jogos, Computação, Matemática...): a trilha é área × faixa. A área tem um
 *   identificador permanente (`slug`): revisões publicadas de atividades guardam o slug, por isso uma
 *   área nunca é apagada nem renomeada no identificador, só arquivada.
 * - **Configurações das faixas:** as idades são fixas; o nome que a criança vê, a cor, a frase, os
 *   anos escolares sugeridos e o guia dos pais são editáveis. O banco guarda só o que mudou.
 * - **Marcações do curso:** faixa, "para todas as idades", área principal, curso de apoio da faixa
 *   anterior, habilidades da BNCC do curso todo e competências socioemocionais.
 */
import { z } from 'zod'
import {
  AGE_BAND_DEFINITIONS,
  AGE_BANDS,
  type AgeBand,
  AgeBandSchema,
  compareAgeBands,
} from '../age-bands'
import { bnccComponentLabel, bnccSkillsForBand, findBnccSkill } from '../bncc'
import { CreatorCapabilitySchema } from '../creator-tools/capabilities'
import { IdentityUuidSchema } from '../identity'
import { INSTITUTION_GRADES, type InstitutionGrade } from '../institutions'
import {
  type PedagogicalClassifications,
  PedagogicalClassificationsSchema,
} from '../learning-difficulty'
import {
  SOCIOEMOTIONAL_SKILL_DEFINITIONS,
  SOCIOEMOTIONAL_SKILLS,
  type SocioemotionalSkill,
} from '../socioemotional'
import { type LearningAreaSlug, LearningAreaSlugSchema } from './area-slug'

// ── Áreas ───────────────────────────────────────────────────────────────────────────────────────

export {
  LEARNING_AREA_SLUG_PATTERN,
  type LearningAreaSlug,
  LearningAreaSlugSchema,
} from './area-slug'

/** Para quem a área tem trilhas: as crianças (e os adultos que aprendem) ou os pais. */
export const LEARNING_AREA_AUDIENCES = ['learners', 'parents'] as const
export type LearningAreaAudience = (typeof LEARNING_AREA_AUDIENCES)[number]

export interface LearningAreaDefinition {
  readonly slug: LearningAreaSlug
  readonly name: string
  /** A primeira e a última faixa em que a área tem trilha. */
  readonly fromBand: AgeBand
  readonly toBand: AgeBand
  readonly audience: LearningAreaAudience
}

/** As áreas da proposta (a migração da T5 grava estas linhas; depois, a equipe edita no admin). */
export const DEFAULT_LEARNING_AREAS: readonly LearningAreaDefinition[] = [
  {
    slug: 'criacao-de-jogos',
    name: 'Criação de Jogos',
    fromBand: 'faisca',
    toBand: 'realizador',
    audience: 'learners',
  },
  {
    slug: 'computacao',
    name: 'Computação',
    fromBand: 'faisca',
    toBand: 'visionario',
    audience: 'learners',
  },
  {
    slug: 'matematica',
    name: 'Matemática',
    fromBand: 'faisca',
    toBand: 'visionario',
    audience: 'learners',
  },
  {
    slug: 'lingua-portuguesa',
    name: 'Língua Portuguesa',
    fromBand: 'faisca',
    toBand: 'visionario',
    audience: 'learners',
  },
  {
    slug: 'ciencias',
    name: 'Ciências',
    fromBand: 'explorador',
    toBand: 'visionario',
    audience: 'learners',
  },
  { slug: 'arte', name: 'Arte', fromBand: 'faisca', toBand: 'visionario', audience: 'learners' },
  {
    slug: 'emocoes-e-convivencia',
    name: 'Emoções e convivência',
    fromBand: 'faisca',
    toBand: 'visionario',
    audience: 'learners',
  },
  {
    slug: 'para-pais',
    name: 'Para pais',
    fromBand: 'realizador',
    toBand: 'realizador',
    audience: 'parents',
  },
]

const AreaNameSchema = z.string().trim().min(2).max(60)

/** Criar área: o slug é escolhido uma vez e nunca muda. */
export const LearningAreaCreateSchema = z
  .strictObject({
    slug: LearningAreaSlugSchema,
    name: AreaNameSchema,
    fromBand: AgeBandSchema,
    toBand: AgeBandSchema,
    audience: z.enum(LEARNING_AREA_AUDIENCES),
  })
  .superRefine((area, ctx) => {
    const issue = learningAreaSpanIssue(area)
    if (issue) ctx.addIssue({ code: 'custom', path: ['toBand'], message: issue })
  })
export type LearningAreaCreate = z.infer<typeof LearningAreaCreateSchema>

/** Mudar área: nome, faixas, posição e arquivar (o público e o slug não mudam). */
export const LearningAreaPatchSchema = z
  .strictObject({
    name: AreaNameSchema.optional(),
    fromBand: AgeBandSchema.optional(),
    toBand: AgeBandSchema.optional(),
    sortOrder: z.number().int().min(0).max(999).optional(),
    archived: z.boolean().optional(),
  })
  .refine((patch) => Object.keys(patch).length > 0, 'Diga o que muda.')
export type LearningAreaPatch = z.infer<typeof LearningAreaPatchSchema>

export function learningAreaSpanIssue(area: {
  fromBand: AgeBand
  toBand: AgeBand
  audience: LearningAreaAudience
}): string | null {
  if (compareAgeBands(area.fromBand, area.toBand) > 0)
    return 'A última faixa não pode vir antes da primeira.'
  if (area.audience === 'parents' && area.fromBand !== 'realizador')
    return 'As trilhas para pais ficam só na faixa Realizador.'
  return null
}

export interface LearningAreaView {
  readonly slug: LearningAreaSlug
  readonly name: string
  readonly fromBand: AgeBand
  readonly toBand: AgeBand
  readonly audience: LearningAreaAudience
  readonly sortOrder: number
  readonly archived: boolean
}

/** A área existe na faixa (tem trilha possível nela). */
export function learningAreaCoversBand(
  area: Pick<LearningAreaView, 'fromBand' | 'toBand'>,
  band: AgeBand,
): boolean {
  return compareAgeBands(area.fromBand, band) <= 0 && compareAgeBands(band, area.toBand) <= 0
}

// ── Configurações das faixas ────────────────────────────────────────────────────────────────────

export const AGE_BAND_COLOR_PATTERN = /^#[0-9a-f]{6}$/
/** `null` em qualquer campo = volta ao padrão do core. */
export const AgeBandSettingsPatchSchema = z
  .strictObject({
    displayName: z.string().trim().min(2).max(30).nullable().optional(),
    color: z
      .string()
      .regex(AGE_BAND_COLOR_PATTERN, 'Cor no formato #rrggbb.')
      .nullable()
      .optional(),
    phrase: z.string().trim().min(10).max(200).nullable().optional(),
    suggestedGrades: z
      .array(z.enum(INSTITUTION_GRADES))
      .max(INSTITUTION_GRADES.length)
      .refine((grades) => new Set(grades).size === grades.length, 'Cada ano aparece uma vez.')
      .nullable()
      .optional(),
    /** O curso que é o guia da faixa para pais e professores; `null` tira. */
    guideCourseId: IdentityUuidSchema.nullable().optional(),
  })
  .refine((patch) => Object.keys(patch).length > 0, 'Diga o que muda.')
export type AgeBandSettingsPatch = z.infer<typeof AgeBandSettingsPatchSchema>

/** O que o banco guarda para uma faixa (só o que mudou; `null` = o padrão do core). */
export interface AgeBandSettingsOverride {
  readonly displayName: string | null
  readonly color: string | null
  readonly phrase: string | null
  readonly suggestedGrades: readonly InstitutionGrade[] | null
  readonly guideCourseId: string | null
}

export interface AgeBandSettingsView {
  readonly band: AgeBand
  readonly displayName: string
  readonly ageLabel: string
  readonly minAge: number
  readonly maxAge: number | null
  readonly color: string
  readonly phrase: string
  readonly suggestedGrades: readonly InstitutionGrade[]
  readonly guideCourseId: string | null
}

/**
 * `GET /members/age-bands`: as faixas como as telas mostram (os nomes e cores editáveis), as
 * ferramentas que cada faixa libera hoje (a política da autoria, ou o padrão do core) e as áreas em
 * uso. As telas validam a resposta por este contrato.
 */
export const AgeBandsCatalogSchema = z.strictObject({
  bands: z.array(
    z.strictObject({
      band: AgeBandSchema,
      displayName: z.string(),
      ageLabel: z.string(),
      minAge: z.number().int(),
      maxAge: z.number().int().nullable(),
      color: z.string(),
      phrase: z.string(),
      suggestedGrades: z.array(z.enum(INSTITUTION_GRADES)),
      guideCourseId: z.string().nullable(),
      /** As ferramentas da faixa em vigor (`bandTools`): o que a faixa libera, sem o já ganho. */
      capabilities: z.array(CreatorCapabilitySchema),
    }),
  ),
  areas: z.array(
    z.strictObject({
      slug: z.string(),
      name: z.string(),
      fromBand: AgeBandSchema,
      toBand: AgeBandSchema,
      audience: z.enum(LEARNING_AREA_AUDIENCES),
      sortOrder: z.number().int(),
      archived: z.boolean(),
    }),
  ),
})
export type AgeBandsCatalog = z.infer<typeof AgeBandsCatalogSchema>

export function ageBandSettingsView(
  band: AgeBand,
  override: AgeBandSettingsOverride | null,
): AgeBandSettingsView {
  const base = AGE_BAND_DEFINITIONS[band]
  return {
    band,
    displayName: override?.displayName ?? base.defaultName,
    ageLabel: base.ageLabel,
    minAge: base.minAge,
    maxAge: base.maxAge,
    color: override?.color ?? base.defaultColor,
    phrase: override?.phrase ?? base.defaultPhrase,
    suggestedGrades: override?.suggestedGrades ?? base.suggestedGrades,
    guideCourseId: override?.guideCourseId ?? null,
  }
}

/** As sete faixas, na ordem, com o que estiver mudado. */
export function ageBandSettingsViews(
  overrides: ReadonlyMap<AgeBand, AgeBandSettingsOverride>,
): AgeBandSettingsView[] {
  return AGE_BANDS.map((band) => ageBandSettingsView(band, overrides.get(band) ?? null))
}

// ── Marcações do curso ──────────────────────────────────────────────────────────────────────────

export const COURSE_BNCC_CODES_MAX = 20

/** O código existe no catálogo oficial gerado (`@sistemazero/core/bncc`). */
export const CatalogBnccCodeSchema = z
  .string()
  .refine((code) => findBnccSkill(code) !== null, 'Habilidade fora do catálogo da BNCC.')

export const CourseBandMarkingsSchema = z.strictObject({
  /** Ausente preserva a classificação existente; vazio remove a marcação, sem inferir nível. */
  pedagogicalClassifications: PedagogicalClassificationsSchema.optional(),
  /** A faixa do curso; `null` = ainda sem faixa (não aparece em trilha para as crianças). */
  ageBand: AgeBandSchema.nullable(),
  /** Aparece em "Para todas as idades" de qualquer faixa e pode entrar em qualquer trilha. */
  allAges: z.boolean(),
  primaryArea: LearningAreaSlugSchema.nullable(),
  /** Curso de uma faixa anterior, oferecido como apoio na aula para quem travar. */
  supportCourseId: IdentityUuidSchema.nullable(),
  /** As habilidades do curso todo (as das aulas entram sozinhas). */
  bnccCodes: z
    .array(CatalogBnccCodeSchema)
    .max(COURSE_BNCC_CODES_MAX)
    .refine((codes) => new Set(codes).size === codes.length, 'Cada habilidade aparece uma vez.'),
  socioSkills: z
    .array(z.enum(SOCIOEMOTIONAL_SKILLS))
    .max(SOCIOEMOTIONAL_SKILLS.length)
    .refine(
      (skills) => new Set(skills).size === skills.length,
      'Cada competência aparece uma vez.',
    ),
})
export type CourseBandMarkings = z.infer<typeof CourseBandMarkingsSchema>

/** Uma habilidade da BNCC do curso e de onde ela vem (do curso todo ou de aulas). */
export interface CourseBnccRefView {
  readonly code: string
  readonly text: string
  readonly from: 'course' | 'lessons'
  /** As posições das aulas que a trabalham (vazia quando vem do curso todo). */
  readonly lessons: readonly number[]
}

export interface CourseBandMarkingsView {
  readonly courseId: string
  readonly pedagogicalClassifications?: PedagogicalClassifications
  readonly ageBand: AgeBand | null
  readonly allAges: boolean
  readonly primaryArea: LearningAreaSlug | null
  readonly supportCourse: {
    readonly id: string
    readonly title: string
    readonly ageBand: AgeBand | null
  } | null
  /** A BNCC efetiva: as do curso e as das aulas, sem repetir (a do curso vence). */
  readonly bncc: readonly CourseBnccRefView[]
  readonly socioSkills: readonly SocioemotionalSkill[]
}

/** A BNCC efetiva: as habilidades do curso todo, depois as das aulas que ainda não apareceram. */
export function effectiveCourseBncc(
  courseCodes: readonly string[],
  lessonRefs: readonly { code: string; text: string; lessonPosition: number }[],
): CourseBnccRefView[] {
  const out: CourseBnccRefView[] = courseCodes.map((code) => ({
    code,
    text: findBnccSkill(code)?.text ?? code,
    from: 'course',
    lessons: [],
  }))
  const seen = new Set(courseCodes)
  const byCode = new Map<string, { text: string; lessons: number[] }>()
  for (const ref of lessonRefs) {
    if (seen.has(ref.code)) continue
    const entry = byCode.get(ref.code) ?? { text: ref.text, lessons: [] }
    if (!entry.lessons.includes(ref.lessonPosition)) entry.lessons.push(ref.lessonPosition)
    byCode.set(ref.code, entry)
  }
  for (const [code, entry] of byCode)
    out.push({
      code,
      text: entry.text,
      from: 'lessons',
      lessons: entry.lessons.sort((a, b) => a - b),
    })
  return out
}

// ── Cobertura da BNCC por faixa (T6c) ───────────────────────────────────────────────────────────

export interface BandCoverageItem {
  readonly kind: 'course' | 'activity'
  readonly id: string
  readonly title: string
}

/** Um item de uma trilha da faixa com as habilidades que trabalha. */
export interface BandCoverageFact extends BandCoverageItem {
  readonly bnccCodes: readonly string[]
  readonly socioSkills: readonly string[]
}

export interface BandCoverageView {
  readonly band: AgeBand
  readonly components: readonly {
    readonly component: string
    readonly label: string
    readonly total: number
    readonly covered: number
    readonly skills: readonly {
      readonly code: string
      readonly text: string
      readonly items: readonly BandCoverageItem[]
    }[]
  }[]
  readonly socio: readonly {
    readonly skill: SocioemotionalSkill
    readonly label: string
    readonly items: readonly BandCoverageItem[]
  }[]
}

/**
 * A cobertura da faixa: cada habilidade da BNCC dos anos de referência da faixa
 * (`bnccSkillsForBand`) e cada competência socioemocional, com os itens das trilhas da faixa que a
 * trabalham. Os códigos fora da faixa que um item traz não contam aqui.
 */
export function bandCoverageView(
  band: AgeBand,
  facts: readonly BandCoverageFact[],
): BandCoverageView {
  const itemsFor = (has: (fact: BandCoverageFact) => boolean): BandCoverageItem[] => {
    const seen = new Set<string>()
    return facts.filter(has).flatMap(({ kind, id, title }) => {
      const key = `${kind}:${id}`
      if (seen.has(key)) return []
      seen.add(key)
      return [{ kind, id, title }]
    })
  }
  const byComponent = new Map<string, { code: string; text: string; items: BandCoverageItem[] }[]>()
  // A etapa entra na chave: o EI03EF (escuta e fala) e o EF12EF (Educação Física) não se misturam.
  for (const skill of bnccSkillsForBand(band)) {
    const key = `${skill.code.slice(0, 2)}:${skill.component}`
    const list = byComponent.get(key) ?? []
    list.push({
      code: skill.code,
      text: skill.text,
      items: itemsFor((fact) => fact.bnccCodes.includes(skill.code)),
    })
    byComponent.set(key, list)
  }
  const components = [...byComponent.entries()]
    .map(([key, skills]) => ({
      component: key,
      label: bnccComponentLabel(skills[0]?.code ?? key),
      total: skills.length,
      covered: skills.filter((skill) => skill.items.length > 0).length,
      skills,
    }))
    .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'))
  return {
    band,
    components,
    socio: SOCIOEMOTIONAL_SKILLS.map((skill) => ({
      skill,
      label: SOCIOEMOTIONAL_SKILL_DEFINITIONS[skill].label,
      items: itemsFor((fact) => fact.socioSkills.includes(skill)),
    })),
  }
}

export * from './band-names'
