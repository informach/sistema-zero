/** Regras da curadoria privada, compartilhadas sem carregar os dados de todo o acervo. */
import { z } from 'zod'
import { findBnccSkill } from '../bncc'
import { LearningDifficultySchema, PedagogicalClassificationsSchema } from '../learning-difficulty'

/** Versão editorial adicional à adaptação da fonte, sem alterar o snapshot original. */
export const MISSAO_SABER_CLASSIFICATION_REVISION = 2

export const MISSAO_SABER_BNCC_SOURCES = {
  bncc: 'https://cdn.mec.gov.br/basenacionalcomum.mec.gov.br/images/BNCC_EI_EF_110518_versaofinal_site.pdf',
  computacao:
    'https://basenacionalcomum.mec.gov.br/images/historico/anexo_parecer_cneceb_n_2_2022_bncc_computacao.pdf',
} as const

const text = z.string().trim().min(1)
const knownBnccCode = text.refine(
  (code) => findBnccSkill(code) !== null,
  'Código BNCC inexistente.',
)
const reviewSchema = z
  .strictObject({
    sourceNamespace: text,
    key: text,
    classifications: PedagogicalClassificationsSchema.refine(
      (values) => values.length > 0,
      'A atividade examinada precisa de dificuldade explícita.',
    ),
    bncc: z
      .array(
        z.strictObject({
          code: knownBnccCode,
          evidence: z.string().trim().min(10).max(4_000),
          stepKeys: z.array(text).min(1).max(40),
        }),
      )
      .max(40),
    bnccNote: z.string().trim().min(10).max(4_000),
    contentNotes: z.array(z.string().trim().min(1).max(2_000)).max(20),
    /** Congela o conteúdo examinado. Mudanças de enunciado exigem nova revisão. */
    reviewedContentSha256: z.string().regex(/^[a-f0-9]{64}$/),
    questionReviews: z
      .array(
        z.strictObject({
          stepKey: text,
          topic: text,
          difficulty: LearningDifficultySchema,
          bnccCodes: z.array(knownBnccCode).max(40),
          rationale: z.string().trim().min(10).max(2_000),
        }),
      )
      .max(40)
      .optional(),
  })
  .superRefine((entry, ctx) => {
    const codes = entry.bncc.map((value) => value.code)
    if (new Set(codes).size !== codes.length)
      ctx.addIssue({ code: 'custom', path: ['bncc'], message: 'Código curricular repetido.' })
    for (const [index, link] of entry.bncc.entries()) {
      if (new Set(link.stepKeys).size !== link.stepKeys.length)
        ctx.addIssue({
          code: 'custom',
          path: ['bncc', index, 'stepKeys'],
          message: 'Etapa curricular repetida.',
        })
    }
  })
  .readonly()

export type MissaoSaberPedagogicalReview = z.infer<typeof reviewSchema>

/** Cada entrada escolhe seus dados; validação, identidade e projeções seguem a mesma régua. */
export function createMissaoSaberPedagogicalReviewCatalog(data: unknown) {
  const reviews: readonly MissaoSaberPedagogicalReview[] = z.array(reviewSchema).parse(data)
  const byIdentity = new Map<string, MissaoSaberPedagogicalReview>()
  for (const entry of reviews) {
    const identity = `${entry.sourceNamespace}:${entry.key}`
    if (byIdentity.has(identity)) throw new Error(`Identidade editorial duplicada: ${identity}`)
    byIdentity.set(identity, entry)
  }

  /** A revisão é uma cópia: edições na autoria não mudam gerações posteriores. */
  function review(sourceNamespace: string, key: string) {
    const entry = byIdentity.get(`${sourceNamespace}:${key}`)
    return entry ? structuredClone(entry) : undefined
  }

  /** Uma atividade pode trabalhar mais de um assunto; ausência nunca vira básico. */
  function classifications(sourceNamespace: string, key: string) {
    return review(sourceNamespace, key)?.classifications ?? []
  }

  /** Compatibilidade para chamadores que só pediam o primeiro recorte. */
  function classification(sourceNamespace: string, key: string) {
    return classifications(sourceNamespace, key)[0]
  }

  /** Apenas códigos e fontes vão à ficha; evidências e soluções ficam na curadoria. */
  function curricularReferences(sourceNamespace: string, key: string) {
    const entry = byIdentity.get(`${sourceNamespace}:${key}`)
    return (entry?.bncc ?? []).map(({ code }) => {
      const skill = findBnccSkill(code)
      if (!skill) throw new Error(`Código curricular não encontrado: ${code}`)
      return {
        framework: 'BNCC',
        code,
        sourceDocument: MISSAO_SABER_BNCC_SOURCES[skill.document],
        practice: 'playing' as const,
      }
    })
  }

  return { reviews, review, classifications, classification, curricularReferences }
}
