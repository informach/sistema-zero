import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { ActivityManifestSchema } from '../../packages/core/src/activity-manifests/schemas'
import { findBnccSkill } from '../../packages/core/src/bncc'
import { LEARNING_DIFFICULTIES } from '../../packages/core/src/learning-difficulty'
import {
  MISSAO_SABER_BNCC_SOURCES,
  MISSAO_SABER_PEDAGOGICAL_REVIEW,
  missaoSaberPedagogicalReview,
} from '../../packages/core/src/missao-saber/pedagogical-review'
import { destinoDaMissaoSaber, manifestosDaMissaoSaber } from './destinos'
import { formatMissaoSaberJson, repositoryRoot } from './files'
import { pedagogicalReviewContentHash } from './review-content'

/** Inventário de revisão; não aplica dificuldade por idade, ano, tipo ou ordem na trilha. */
export async function createPedagogicalReviewQueue() {
  const root = resolve(
    repositoryRoot,
    'docs/aulas-interativas-tecnico/manifestos-bibliotecas/expansao-missao-saber',
  )
  const rows = []
  const seen = new Set<string>()
  for (const [folder, files] of [
    ['acervo', await manifestosDaMissaoSaber('acervo')],
    ['acervo', await manifestosDaMissaoSaber('avaliacoes')],
    ['laboratorios', await manifestosDaMissaoSaber('laboratorios')],
    ['pecas', ['bibliotecas/missao-saber-pecas.json']],
  ] as const) {
    for (const path of files) {
      const file = `${folder}/${path}`
      const manifest = ActivityManifestSchema.parse(
        JSON.parse(await readFile(destinoDaMissaoSaber(resolve(root, folder), path), 'utf8')),
      )
      if (manifest.kind !== 'library') throw new Error(`Esperada parte de biblioteca: ${file}`)
      for (const activity of manifest.activities) {
        const identity = `${activity.sourceNamespace}:${activity.key}`
        if (seen.has(identity))
          throw new Error(`Identidade duplicada no acervo canônico: ${identity}`)
        seen.add(identity)
        const record = activity.content.record
        const classifications = record?.pedagogicalClassifications ?? []
        const review = missaoSaberPedagogicalReview(activity.sourceNamespace, activity.key)
        if (!review) throw new Error(`Atividade sem revisão de dificuldade e BNCC: ${identity}`)
        if (pedagogicalReviewContentHash(activity.content) !== review.reviewedContentSha256)
          throw new Error(`Conteúdo alterado após a revisão pedagógica: ${identity}`)
        if (JSON.stringify(classifications) !== JSON.stringify(review.classifications))
          throw new Error(`Classificação divergente da curadoria: ${identity}`)
        if (classifications.some((entry) => entry.ageBand !== record?.ageBand))
          throw new Error(`Classificação fora da faixa examinada: ${identity}`)
        const stepKeys = new Set(activity.content.variants[0]?.steps.map((step) => step.key))
        for (const link of review.bncc) {
          if (
            activity.content.variants.some((variant) =>
              link.stepKeys.some((key) => !variant.steps.some((step) => step.key === key)),
            )
          )
            throw new Error(`Evidência BNCC aponta para etapa ausente: ${identity}:${link.code}`)
        }
        const expectedCodes = review.bncc.map((link) => link.code).sort()
        const actualCodes = activity.content.curricularReferences.map((link) => link.code).sort()
        if (JSON.stringify(expectedCodes) !== JSON.stringify(actualCodes))
          throw new Error(`Códigos da ficha divergem da curadoria: ${identity}`)
        const reserved = path.startsWith('avaliacoes-reservadas/')
        if (reserved !== Boolean(review.questionReviews))
          throw new Error(`Revisão de questões incompatível com o uso reservado: ${identity}`)
        if (review.questionReviews) {
          const questions = review.questionReviews
          if (
            questions.length !== stepKeys.size ||
            new Set(questions.map((item) => item.stepKey)).size !== stepKeys.size
          )
            throw new Error(`Banco sem revisão de cada questão: ${identity}`)
          for (const question of questions) {
            if (!stepKeys.has(question.stepKey))
              throw new Error(`Questão revisada ausente: ${identity}:${question.stepKey}`)
            if (!classifications.some((entry) => entry.topic === question.topic))
              throw new Error(
                `Assunto da questão ausente na ficha: ${identity}:${question.stepKey}`,
              )
            const codes = review.bncc
              .filter((link) => link.stepKeys.includes(question.stepKey))
              .map((link) => link.code)
              .sort()
            if (JSON.stringify(codes) !== JSON.stringify([...question.bnccCodes].sort()))
              throw new Error(
                `Vínculos da questão divergem do banco: ${identity}:${question.stepKey}`,
              )
          }
          for (const classification of classifications) {
            const levels = questions
              .filter((question) => question.topic === classification.topic)
              .map((question) => LEARNING_DIFFICULTIES.indexOf(question.difficulty))
            if (
              !levels.length ||
              classification.difficulty.from !== LEARNING_DIFFICULTIES[Math.min(...levels)] ||
              classification.difficulty.to !== LEARNING_DIFFICULTIES[Math.max(...levels)]
            )
              throw new Error(
                `Intervalo do assunto diverge das questões: ${identity}:${classification.topic}`,
              )
          }
        }
        rows.push({
          sourceNamespace: activity.sourceNamespace,
          key: activity.key,
          contentVersion: activity.contentVersion,
          title: activity.content.title,
          libraryNamespace: manifest.sourceNamespace,
          libraryKey: manifest.key,
          file,
          referenceBand: record?.ageBand ?? null,
          primaryArea: record?.primaryArea ?? null,
          secondaryAreas: record?.secondaryAreas ?? [],
          curricularReference: record?.levels ?? null,
          reserved,
          reviewState: classifications.length
            ? classifications.every((value) => value.status === 'reviewed')
              ? 'reviewed'
              : 'proposed'
            : 'pending',
          classifications,
          curricularReferences: activity.content.curricularReferences,
          bnccState: review.bncc.length ? 'mapped' : 'no-direct-match',
          bncc: review.bncc.map((link) => {
            const skill = findBnccSkill(link.code)
            if (!skill) throw new Error(`Código BNCC inexistente: ${link.code}`)
            return {
              ...link,
              document: skill.document,
              printedPage: skill.page,
              sourceDocument: MISSAO_SABER_BNCC_SOURCES[skill.document],
              coverage: 'partial',
            }
          }),
          bnccNote: review.bnccNote,
          contentNotes: review.contentNotes,
          reviewedContentSha256: review.reviewedContentSha256,
          ...(review.questionReviews ? { questionReviews: review.questionReviews } : {}),
        })
      }
    }
  }
  rows.sort((a, b) =>
    `${a.sourceNamespace}:${a.key}`.localeCompare(`${b.sourceNamespace}:${b.key}`, 'en'),
  )
  for (const entry of MISSAO_SABER_PEDAGOGICAL_REVIEW) {
    if (!seen.has(`${entry.sourceNamespace}:${entry.key}`))
      throw new Error(`Revisão sem atividade no acervo: ${entry.sourceNamespace}:${entry.key}`)
  }
  return {
    schemaVersion: 2,
    rubricVersion: 1,
    scope: 'atividade-faixa-tema',
    validation:
      'Revisão editorial do conteúdo completo, com evidências por habilidade e etapa. Não houve validação empírica com aprendizes; classificação não comprova domínio nem autoriza publicação.',
    sources: MISSAO_SABER_BNCC_SOURCES,
    counts: {
      activities: rows.length,
      libraries: new Set(rows.map((row) => `${row.libraryNamespace}:${row.libraryKey}`)).size,
      proposed: rows.filter((row) => row.reviewState === 'proposed').length,
      reviewed: rows.filter((row) => row.reviewState === 'reviewed').length,
      pending: rows.filter((row) => row.reviewState === 'pending').length,
      reserved: rows.filter((row) => row.reserved).length,
      bnccMapped: rows.filter((row) => row.bnccState === 'mapped').length,
      bnccWithoutDirectMatch: rows.filter((row) => row.bnccState === 'no-direct-match').length,
      bnccLinks: rows.reduce((total, row) => total + row.bncc.length, 0),
      questionsReviewed: rows.reduce((total, row) => total + (row.questionReviews?.length ?? 0), 0),
      questionsWithoutDirectMatch: rows.reduce(
        (total, row) =>
          total +
          (row.questionReviews?.filter((question) => !question.bnccCodes.length).length ?? 0),
        0,
      ),
    },
    activities: rows,
  }
}

if (import.meta.main) {
  const path = resolve(
    repositoryRoot,
    'docs/aulas-interativas-tecnico/manifestos-bibliotecas/expansao-missao-saber/revisao-pedagogica.json',
  )
  const queue = await createPedagogicalReviewQueue()
  const expected = formatMissaoSaberJson(queue, path)
  if (process.argv.includes('--check')) {
    if ((await readFile(path, 'utf8')) !== expected)
      throw new Error('Fila de revisão pedagógica desatualizada.')
  } else await writeFile(path, expected)
  console.log(JSON.stringify(queue.counts))
}
