import { canonicalJson } from '@sistemazero/core/creations'
import {
  type FreeToolAccessReadReceipt,
  FreeToolAccessReadReceiptSchema,
} from '@sistemazero/core/creations/free-tool-access'
import {
  type LearningDeliveryActor,
  LearningDeliveryActorSchema,
  type LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, sql } from 'drizzle-orm'
import { AccessDeniedError } from '../../../domain/entitlement/entitlement.errors'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import { creationSubjectGenerations } from './creation-subject-generation.schema'
import type { Database } from './db'
import { learningAudience, learningSubjectCoordinates } from './learning-subject-coordinates'
import type { PintaCausalActor } from './pinta-causal-scope'
import { DrizzlePintaCausalRepository } from './pinta-causal-units.repository'
import { SupportPintaReadScope } from './support-pinta-read'

type CatalogAudience = 'kids' | 'adult'
type Page = { catalogAudience: CatalogAudience; epoch?: string; cursor?: string }
type Pinned = { catalogAudience: CatalogAudience; epoch: string; itemId: string; revision: number }

/** A janela da leitura, como a da autorização das ferramentas livres. */
const WINDOW_MS = 2000

/**
 * Virada, lote V7a: a leitura de suporte do grafo canônico do Pinta (o BFF manda `support: true`
 * só para a sessão de suporte, só nas leituras). Como na porta V1, o Members confia no member-shell
 * para o sujeito; a identidade canônica sai da âncora do sujeito e a leitura é só leitura
 * (`SupportPintaReadScope`). O recibo devolvido é o mesmo das ferramentas livres (`read_own`), para
 * o BFF projetar os endereços pelo sujeito. Nunca grava; nenhuma reserva, atestado ou bilhete.
 */
export class DrizzleSupportPintaCausalReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  private async run<T>(
    input: LearningDeliveryActor,
    catalogAudience: CatalogAudience,
    work: (repository: DrizzlePintaCausalRepository, actor: PintaCausalActor) => Promise<T>,
  ): Promise<{ result: T; readReceipt: FreeToolAccessReadReceipt }> {
    const started = this.clock().getTime(),
      actor = LearningDeliveryActorSchema.parse(input)
    // This legacy support boundary carries no current regular-profile ownership proof.
    if (actor.kind === 'owned_learner_profile')
      throw new AccessDeniedError('Use a autorização própria deste perfil.')
    const kind = actor.kind,
      subjectId = actor.kind === 'learner_profile' ? actor.actor.profileId : actor.accountId
    if ((kind === 'learner_profile') !== (catalogAudience === 'kids'))
      throw new AccessDeniedError('A ferramenta não corresponde ao sujeito.')
    const [anchor] = await this.db
      .select({
        creator: creationSubjectGenerations.creatorAccountSnapshotId,
        birth: sql<string>`to_char(${creationSubjectGenerations.authCreatedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
      })
      .from(creationSubjectGenerations)
      .where(
        and(
          eq(creationSubjectGenerations.subjectKind, kind),
          eq(creationSubjectGenerations.subjectId, subjectId),
        ),
      )
      .limit(1)
    if (!anchor)
      throw new AccessDeniedError('Este perfil ainda não tem criações no armazenamento novo.')
    const creator = anchor.creator
    let identity: LearningStorageIdentity
    if (kind === 'adult_account') identity = { kind, accountId: subjectId }
    else if (creator === null)
      // A sessão de suporte é de uma conta da família: o perfil da escola (sem conta criadora) não
      // é lido por esta porta.
      throw new AccessDeniedError('Este perfil é de uma escola: o suporte da família não o lê.')
    else identity = { kind, profileId: subjectId, creatorAccountSnapshotId: creator }
    const repository = new DrizzlePintaCausalRepository(
      this.db,
      this.clock,
      SupportPintaReadScope.capture(identity),
    )
    const result = await work(repository, {
      ...learningSubjectCoordinates(identity),
      audience: learningAudience(kind),
    })
    const end = Math.min(started + WINDOW_MS, Date.parse(actor.sessionExpiresAt)),
      now = this.clock().getTime()
    if (!Number.isFinite(end) || now < started || now >= end)
      throw new LearningIdentityUnavailableError()
    const selection = {
      resource: { kind: 'free_tool' as const, tool: 'pinta' as const },
      operation: 'read_own' as const,
      catalogAudience,
    }
    const readReceipt = FreeToolAccessReadReceiptSchema.parse({
      purpose: 'free_tool_access_read_v1',
      request: { purpose: 'free_tool_access_v1', actor, selection },
      identity,
      generationCreatedAt: anchor.birth,
      observationHash: sha256Hex(
        canonicalJson({ source: 'free-tool-support-read-v1', identity, selection }),
      ),
      checkedAt: new Date(started).toISOString(),
      validUntil: new Date(end).toISOString(),
    })
    return { result, readReceipt }
  }

  page(actor: LearningDeliveryActor, input: Page & { reader: number }) {
    const { catalogAudience, ...command } = structuredClone(input)
    return this.run(actor, catalogAudience, (repository, a) => repository.page(a, command))
  }
  archivePage(actor: LearningDeliveryActor, input: Page) {
    const { catalogAudience, ...command } = structuredClone(input)
    return this.run(actor, catalogAudience, (repository, a) => repository.archivePage(a, command))
  }
  galleryPage(actor: LearningDeliveryActor, input: Page) {
    const { catalogAudience, ...command } = structuredClone(input)
    return this.run(actor, catalogAudience, (repository, a) => repository.galleryPage(a, command))
  }
  item(actor: LearningDeliveryActor, input: Pinned & { reader: number }) {
    const { catalogAudience, ...command } = structuredClone(input)
    return this.run(actor, catalogAudience, (repository, a) => repository.item(a, command))
  }
  archiveItem(actor: LearningDeliveryActor, input: Pinned) {
    const { catalogAudience, ...command } = structuredClone(input)
    return this.run(actor, catalogAudience, (repository, a) => repository.archiveItem(a, command))
  }
  galleryItem(
    actor: LearningDeliveryActor,
    input: { catalogAudience: CatalogAudience; itemId: string; revision: number },
  ) {
    const { catalogAudience, ...command } = structuredClone(input)
    return this.run(actor, catalogAudience, (repository, a) => repository.galleryItem(a, command))
  }
  status(
    actor: LearningDeliveryActor,
    input: { catalogAudience: CatalogAudience; opId: string; cursor?: string },
  ) {
    const { catalogAudience, ...command } = structuredClone(input)
    return this.run(actor, catalogAudience, (repository, a) => repository.status(a, command))
  }
}
