/**
 * Curadoria editorial privada do acervo. Dificuldade é relativa à faixa e ao assunto.
 * Vínculos BNCC documentam trabalho parcial; não significam domínio ou validação no uso.
 * Não reexportar no barrel público nem importar este catálogo no player infantil.
 */
import { z } from 'zod'
import { findBnccSkill } from '../bncc'
import { LearningDifficultySchema, PedagogicalClassificationsSchema } from '../learning-difficulty'
import acervoFinal from './classification-data/acervo-final.json'
import acervoInicial from './classification-data/acervo-inicial.json'
import avaliacoes from './classification-data/avaliacoes.json'
import laboratorios from './classification-data/laboratorios.json'
import pilotoPecas from './classification-data/piloto-pecas.json'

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

export const MISSAO_SABER_PEDAGOGICAL_REVIEW: readonly MissaoSaberPedagogicalReview[] = z
  .array(reviewSchema)
  .parse([...acervoInicial, ...acervoFinal, ...laboratorios, ...pilotoPecas, ...avaliacoes])

const byIdentity = new Map<string, MissaoSaberPedagogicalReview>()
for (const entry of MISSAO_SABER_PEDAGOGICAL_REVIEW) {
  const identity = `${entry.sourceNamespace}:${entry.key}`
  if (byIdentity.has(identity)) throw new Error(`Identidade editorial duplicada: ${identity}`)
  byIdentity.set(identity, entry)
}

/** A revisão é uma cópia: edições na autoria não mudam gerações posteriores. */
export function missaoSaberPedagogicalReview(sourceNamespace: string, key: string) {
  const entry = byIdentity.get(`${sourceNamespace}:${key}`)
  return entry ? structuredClone(entry) : undefined
}

/** Uma atividade pode trabalhar mais de um assunto; ausência nunca vira básico. */
export function missaoSaberPedagogicalClassifications(sourceNamespace: string, key: string) {
  return missaoSaberPedagogicalReview(sourceNamespace, key)?.classifications ?? []
}

/** Compatibilidade para chamadores que só pediam o primeiro recorte. */
export function missaoSaberPedagogicalClassification(sourceNamespace: string, key: string) {
  return missaoSaberPedagogicalClassifications(sourceNamespace, key)[0]
}

/** Apenas códigos e fontes vão à ficha; evidências e soluções ficam na curadoria. */
export function missaoSaberCurricularReferences(sourceNamespace: string, key: string) {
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
