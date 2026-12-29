import { schoolTabletCompletion as coreSchoolTabletCompletion } from '@sistemazero/core/institutions'
import { playbackLessonStructure } from '@sistemazero/core/learning'
import type { LessonWithContent } from '../course/course'
import type { CreationSourceMode } from '../ports/creation-source-mode.port'

type TabletSection = Parameters<typeof coreSchoolTabletCompletion>[1][number]

/**
 * C2 (Sistema Zero Escola): se a aula conclui no tablet da escola. A régua mora no core
 * (`schoolTabletCompletion`), a mesma do aviso da atividade no tablet (K3); aqui ela recebe a aula
 * do catálogo. A trava genérica do E6 saiu: a regra real da aula decide no gravador nativo.
 */
export function schoolTabletCompletion(
  lesson: Pick<LessonWithContent, 'blocks'>,
  sections: readonly TabletSection[],
  options: SchoolTabletCompletionOptions = {},
): boolean {
  return coreSchoolTabletCompletion(lesson.blocks, sections, options)
}

type SchoolTabletCompletionOptions = NonNullable<Parameters<typeof coreSchoolTabletCompletion>[2]>

/**
 * C3: os rascunhos da aula (Estúdio, Pinta e Molda) no tablet. O perfil de origem institucional
 * (conta criadora nula) guarda no armazenamento canônico desde o C1. O perfil criado pela família e
 * ligado à escola (`link_existing`) tem a fonte das criações na conta: o C1 recusa
 * (`CREATION_HISTORY_UNAVAILABLE`) enquanto a fonte global for a antiga, e o desenho não prevê
 * ativar a fonte canônica só para um perfil ("não habilitar dois gravadores por perfil"). A escolha
 * mais restritiva: o tablet diz a verdade (o editor não abre e a aula não promete concluir).
 *
 * Virada, lote V8: com a fonte global em `canonical` a recusa não existe mais. O C1 passa a régua
 * (`assertLessonCreationSource`) para todo contexto, a admissão do crachá diz `canonical` e este
 * perfil lê e grava os rascunhos canônicos dele no tablet (`available`). Em `legacy` e na pausa, a
 * recusa de antes. Prova: `tests/db/virada-v8.test.ts`.
 */
export type SchoolTabletLessonDrafts = 'available' | 'family_profile'
export function schoolTabletLessonDrafts(
  identity: { creatorAccountSnapshotId: string | null },
  /**
   * Revisão do C3: o modo da fonte global das criações. Quando ela vira canônica, o perfil da família
   * também guarda no armazenamento canônico (a mesma regra da admissão do crachá).
   */
  creationSource: CreationSourceMode,
): SchoolTabletLessonDrafts {
  return identity.creatorAccountSnapshotId === null || creationSource === 'canonical'
    ? 'available'
    : 'family_profile'
}

/** Revisão do C3: a régua do cartão da professora para quem entra com o perfil da família. */
export function familyProfileTabletLessonDrafts(
  creationSource: CreationSourceMode,
): 'open' | 'closed' {
  return creationSource === 'canonical' ? 'open' : 'closed'
}

/**
 * Revisão do C2: a mesma conta a partir da estrutura GUARDADA da aula (como o catálogo a publica),
 * para o cartão da professora (A3) e para a leitura da aula do crachá. Nunca a partir da vista do
 * aluno, que tira a intenção das partes, o critério das partes trancadas e os blocos fora do
 * alcance.
 */
export function schoolLessonTabletCompletion(
  lesson: Pick<LessonWithContent, 'id' | 'title' | 'blocks'>,
  stored: Parameters<typeof playbackLessonStructure>[1],
  options: SchoolTabletCompletionOptions = {},
): boolean {
  return schoolTabletCompletion(lesson, playbackLessonStructure(lesson, stored).sections, options)
}
