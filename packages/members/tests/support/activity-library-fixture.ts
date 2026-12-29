import { randomUUID } from 'node:crypto'
import {
  type ActivityDraftContent,
  ActivityDraftContentSchema,
  type ActivityLibraryView,
  type ActivityMaterialAudience,
  type ActivityPublicationContent,
  ActivityPublicationContentSchema,
  type EditorialCriterionObservation,
} from '@sistemazero/core/activity-library'
import { sha256Hex } from '@sistemazero/core/security'
import type { DrizzleActivityLibraryRepository } from '../../src/infrastructure/persistence/drizzle/activity-library.repository'

/**
 * Montagem sintética de bibliotecas de atividades pelo fluxo REAL de autoria (P1-10): material
 * reservado e confirmado, rascunho, prévia sem diagnóstico, aprovação editorial por outra pessoa
 * da equipe, publicação da revisão e da biblioteca. Usada pela prova P1-10 e pelo Members de
 * teste da P1-05, que precisa de uma biblioteca publicada de verdade para a entrega da compra.
 * Nada aqui fabrica autoridade: cada passo passa pelas mesmas travas e conferências do serviço.
 */
export type ActivityLibraryActors = { author: string; reviewer: string }

export function activityLibraryFixture(
  repo: DrizzleActivityLibraryRepository,
  { author, reviewer }: ActivityLibraryActors,
) {
  const materialObjects = new Map<string, Uint8Array>()
  async function material(audience: ActivityMaterialAudience, project?: unknown) {
    const text = project === undefined ? null : JSON.stringify(project)
    const sha256 = sha256Hex(text ?? randomUUID())
    const bytes = text === null ? 1024 : Buffer.byteLength(text)
    const mime = text === null ? 'application/pdf' : 'application/json'
    if (text !== null) materialObjects.set(sha256, new TextEncoder().encode(text))
    const reserved = await repo.reserveMaterial(author, {
      requestId: randomUUID(),
      sha256,
      mime,
      bytes,
      audience,
      title: `Material ${audience}`,
      licenseRef: 'CC-BY-4.0',
      licenseNote: 'Produzido pela equipe para a prova.',
    })
    await repo.confirmMaterial({
      materialId: reserved.id,
      sha256,
      mime,
      bytes,
    })
    return { materialId: reserved.id, sha256 }
  }

  async function variant(audience: 'home' | 'professional', criterionId: string) {
    const project = (blocks: unknown[]) => ({
      formatVersion: 2,
      name: randomUUID(),
      files: { 'index.html': '', 'style.css': '', 'script.js': '' },
      blocksState: { blocks: { blocks } },
    })
    const baseline = {
      kind: 'project',
      tool: 'studio',
      ...(await material('learner', project([]))),
      formatVersion: '2',
    }
    const solution = {
      ...baseline,
      ...(await material('reviewer', project([{ type: 'sz_frame_start' }]))),
    }
    const projectStepId = randomUUID()
    return {
      id: randomUUID(),
      title: audience === 'home' ? 'Construção em casa' : 'Turma com mediação',
      audience,
      devices: ['desktop'],
      format: 'complete',
      authorialContribution: 'A criança adiciona uma regra ao projeto base.',
      requiredChanges: ['Criar a regra que altera a ação.'],
      baseline,
      solution,
      estimatedMinutes: 25,
      prerequisites: [],
      supports: ['Dividir a regra em duas partes.'],
      alternatives: ['Retomar o mesmo projeto depois.'],
      studioObjectives: [
        {
          id: 'inicio',
          label: 'O jogo tem o bloco de início.',
          rule: { type: 'usesBlock', blockType: 'sz_frame_start' },
        },
      ],
      steps: [
        {
          id: projectStepId,
          title: 'Construir a regra',
          learnerDocument: { kind: 'learner_document', ...(await material('learner')) },
          workspace: {
            kind: 'project',
            tool: 'studio',
            start: { kind: 'material', project: baseline },
            importFromSteps: [],
          },
          criterionIds: [criterionId],
          assets: [],
        },
        {
          id: randomUUID(),
          title: 'Experimentar o que criou',
          learnerDocument: { kind: 'learner_document', ...(await material('learner')) },
          workspace: { kind: 'playtest', projectStepId },
          criterionIds: [criterionId],
          assets: [],
        },
      ],
    }
  }

  async function content(title = 'Regra que muda o jogo'): Promise<ActivityPublicationContent> {
    const criterionId = randomUUID()
    return ActivityPublicationContentSchema.parse({
      title,
      description: 'Atividade sintética da prova P1-10, sem conteúdo curricular real.',
      objectives: [
        {
          id: randomUUID(),
          observableResult: 'O projeto responde à regra que a criança construiu.',
          criterionIds: [criterionId],
        },
      ],
      criteria: [
        {
          id: criterionId,
          statement: 'A regra autoral muda uma ação observável do projeto.',
          verification: 'native_check',
          scope: 'artifact',
          requiresAuthorialChange: true,
          ruleRef: 'studio-objective:inicio',
        },
      ],
      skillsPracticed: ['p110-skill'],
      curricularReferences: [
        { framework: 'BNCC', code: 'p110-code', sourceDocument: 'p110-curriculum-document' },
      ],
      startingInstructions: 'Abra o projeto base para construir sua regra.',
      playtestProcedure: ['Execute o projeto e observe a regra criada.'],
      homeGuide: { kind: 'home_guide', ...(await material('guardian')) },
      professionalGuide: { kind: 'professional_guide', ...(await material('professional')) },
      variants: [await variant('home', criterionId), await variant('professional', criterionId)],
    })
  }

  async function library(curriculumFramework: string | null = 'BNCC') {
    const slug = `p110-${randomUUID().slice(0, 8)}`
    return repo.createLibrary(author, {
      requestId: randomUUID(),
      slug,
      title: `Biblioteca ${slug}`,
      description: 'Biblioteca livre criada pela prova.',
      curriculumFramework,
    })
  }

  async function draftWith(lib: ActivityLibraryView, body: ActivityDraftContent) {
    const created = await repo.createDraft(author, {
      requestId: randomUUID(),
      libraryId: lib.id,
      title: body.title,
    })
    return repo.saveDraft(author, {
      requestId: randomUUID(),
      draftId: created.id,
      expectedVersion: created.version,
      content: body,
    })
  }

  function observations(
    body: ActivityPublicationContent,
    baseline: EditorialCriterionObservation['baseline'] = 'not_met',
  ): EditorialCriterionObservation[] {
    return body.variants.flatMap((v) =>
      body.criteria.map((c) => ({
        variantId: v.id,
        criterionId: c.id,
        baseline,
        solution: 'met' as const,
        note: '',
      })),
    )
  }

  async function approvedPreview(lib: ActivityLibraryView, body?: ActivityPublicationContent) {
    const publication = body ?? (await content())
    const draft = await draftWith(lib, ActivityDraftContentSchema.parse(publication))
    const preview = await repo.preview(author, {
      requestId: randomUUID(),
      draftId: draft.id,
      expectedVersion: draft.version,
    })
    if (preview.issues.length > 0)
      throw new Error(
        `A prévia sintética tem diagnóstico: ${preview.issues.map((i) => i.code).join(', ')}`,
      )
    const review = await repo.recordReview(reviewer, {
      requestId: randomUUID(),
      previewId: preview.id,
      contentSha256: preview.contentSha256,
      decision: 'approved',
      summary: 'Lacuna autoral real e solução que cumpre o critério.',
      criteria: observations(publication),
    })
    return { publication, draft, preview, review }
  }

  async function publishApproved(lib: ActivityLibraryView, body?: ActivityPublicationContent) {
    const approved = await approvedPreview(lib, body)
    const revision = await repo.publish(author, {
      requestId: randomUUID(),
      draftId: approved.draft.id,
      expectedVersion: approved.draft.version,
      expectedCurrentRevisionId: null,
      previewId: approved.preview.id,
      contentSha256: approved.preview.contentSha256,
      reviewId: approved.review.id,
    })
    return { ...approved, revision }
  }

  /** Biblioteca publicada com uma atividade vigente: o que a venda exige para entregar. */
  async function publishedLibrary(body?: ActivityPublicationContent) {
    const lib = await library()
    const activity = await publishApproved(lib, body)
    const published = await repo.changeLibraryState(author, {
      requestId: randomUUID(),
      libraryId: lib.id,
      expectedVersion: lib.version,
      action: 'publish',
    })
    return { library: published, activity }
  }

  return {
    materialObjects,
    material,
    variant,
    content,
    library,
    draftWith,
    observations,
    approvedPreview,
    publishApproved,
    publishedLibrary,
  }
}
