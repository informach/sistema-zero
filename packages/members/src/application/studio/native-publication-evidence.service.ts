import { createHash, randomUUID } from 'node:crypto'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { LearningEventDeliveryLifecycleRequestSchema } from '@sistemazero/core/learning-identity'
import {
  NativePublicationBindingEvidenceV2Schema,
  NativeStudioPublicationProvenanceSchema,
  PublicationBindingEvidenceV2Schema,
  PublicationBindingV2Schema,
  publicationBindingEvidenceV2Material,
  studioPublicationOwnerMaterial,
} from '@sistemazero/core/multiplayer'
import { captureLearningEventLifecycle } from '../../domain/learning/learning-event-lifecycle'
import type { LearningEventDeliveryLifecycleSource } from '../../domain/ports/learning-event-delivery-lifecycle.port'
import type { NativeStudioPublicationProofPort } from '../../domain/ports/native-publication-proof.port'
import type { StudioRevisionProofPort } from '../../domain/ports/studio-publication-binding.port'
import { PublicationOwnershipUnresolvedError } from '../../domain/studio/publication-binding.errors'

const candidateSchema = PublicationBindingV2Schema.omit({ ownershipVersion: true })

/** Evidence for a new native binding. Neither this result nor its digest grants execution. */
export class NativePublicationEvidenceService {
  constructor(
    private readonly deps: {
      source: NativeStudioPublicationProofPort
      revisions: StudioRevisionProofPort
      lifecycle: LearningEventDeliveryLifecycleSource
      clock: () => Date
      newId?: () => string
    },
  ) {}

  async verify(rawId: string, revision: string) {
    const publicationId = IdentityUuidSchema.parse(rawId)
    if (!/^[a-f0-9]{64}$/.test(revision))
      throw new PublicationOwnershipUnresolvedError('revision-unverified')
    let last = this.deps.clock().getTime()
    const observe = () => {
      const now = this.deps.clock().getTime()
      if (!Number.isFinite(last) || !Number.isFinite(now) || now < last)
        throw new PublicationOwnershipUnresolvedError('source-unavailable')
      last = now
      return now
    }
    observe()
    let rawSource: unknown
    try {
      rawSource = await this.deps.source.read(publicationId)
    } catch (error) {
      if (error instanceof PublicationOwnershipUnresolvedError) throw error
      throw new PublicationOwnershipUnresolvedError('source-unavailable')
    }
    observe()
    const parsed = NativeStudioPublicationProvenanceSchema.safeParse(rawSource)
    if (!parsed.success || parsed.data.publication.publicationId !== publicationId)
      throw new PublicationOwnershipUnresolvedError('source-unresolved')
    const { publication: proof, origin } = parsed.data
    if (Date.parse(origin.acceptedAt) > observe())
      throw new PublicationOwnershipUnresolvedError('source-unresolved')
    const identity = origin.identity
    const author =
      identity.kind === 'learner_profile'
        ? { kind: 'learner_profile' as const, profileId: identity.profileId }
        : { kind: 'adult_account' as const, accountId: identity.accountId }
    const ownerHash = createHash('sha256')
      .update(studioPublicationOwnerMaterial(proof.authorId, proof.accountId))
      .digest('hex')
    let published: Awaited<ReturnType<StudioRevisionProofPort['read']>>
    try {
      published = await this.deps.revisions.read({ publicationId, revision, ownerHash })
    } catch {
      throw new PublicationOwnershipUnresolvedError('source-unavailable')
    }
    observe()
    if (
      !published ||
      published.publicationId !== publicationId ||
      published.revision !== revision ||
      !/^[a-f0-9]{64}$/.test(published.sourceHash) ||
      !/^[a-f0-9]{64}$/.test(published.artifactHash)
    )
      throw new PublicationOwnershipUnresolvedError('revision-unverified')
    const checked = PublicationBindingEvidenceV2Schema.safeParse({
      version: 2,
      author,
      proof,
      origin,
      artifact: {
        publicationId,
        revision,
        ownerHash,
        sourceHash: published.sourceHash,
        artifactHash: published.artifactHash,
      },
    })
    const binding = candidateSchema.safeParse({
      version: 2,
      publicationId,
      revision,
      author,
      artifactOwnerHash: ownerHash,
      audience: proof.audience,
      space: proof.space,
    })
    if (!checked.success || !binding.success)
      throw new PublicationOwnershipUnresolvedError('source-unresolved')
    const capturedEvidence = checked.data
    const request = LearningEventDeliveryLifecycleRequestSchema.parse({
      purpose: 'learning_event_delivery_lifecycle',
      operationId: (this.deps.newId ?? randomUUID)(),
      subjects: [author],
    })
    Object.freeze(request.subjects)
    const deadline = observe() + 2000
    const clock = () => new Date(observe())
    let captured: ReturnType<typeof captureLearningEventLifecycle>
    try {
      const facts = await this.deps.lifecycle.read(request, { deadline, clock })
      captured = captureLearningEventLifecycle(facts, request, clock)
    } catch {
      throw new PublicationOwnershipUnresolvedError('source-unavailable')
    }
    const assertCurrent = () => {
      try {
        const at = captured.assertCurrent()
        if (at >= deadline) throw new Error('A janela original terminou.')
        return at
      } catch {
        throw new PublicationOwnershipUnresolvedError('source-unavailable')
      }
    }
    assertCurrent()
    const record = captured.facts.records[0]
    let generationCreatedAt: string
    if (identity.kind === 'learner_profile') {
      if (
        record?.kind !== 'learner_profile' ||
        !record.profile ||
        record.profile.status !== 'active' ||
        record.profile.admissionState !== 'ready' ||
        record.profile.registrationKind === 'unproven' ||
        record.profile.createdAt !== origin.learnerProfileCreatedAt ||
        record.profile.creatorAccountSnapshotId !== identity.creatorAccountSnapshotId
      )
        throw new PublicationOwnershipUnresolvedError('subject-unverified')
      generationCreatedAt = record.profile.createdAt
    } else {
      if (
        record?.kind !== 'adult_account' ||
        !record.account?.active ||
        record.account.createdAt > origin.acceptedAt
      )
        throw new PublicationOwnershipUnresolvedError('subject-unverified')
      generationCreatedAt = record.account.createdAt
    }
    const evidence = NativePublicationBindingEvidenceV2Schema.parse({
      ...capturedEvidence,
      subjectGenerationCreatedAt: generationCreatedAt,
    })
    const receiptHash = createHash('sha256')
      .update(publicationBindingEvidenceV2Material(evidence))
      .digest('hex')
    assertCurrent()
    return {
      binding: binding.data,
      evidence,
      receiptHash,
      identity,
      generationCreatedAt,
      assertCurrent,
    }
  }
}
