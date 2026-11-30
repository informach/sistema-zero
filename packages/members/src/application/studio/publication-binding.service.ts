import { createHash, randomUUID } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  PublicationBindingCandidateSchema,
  StudioPublicationProvenanceSchema,
  studioPublicationOwnerMaterial,
} from '@sistemazero/core/multiplayer'
import type {
  StoredPublicationBinding,
  StudioProfileOwnershipPort,
  StudioPublicationBindingRepository,
  StudioPublicationProofPort,
  StudioRevisionProofPort,
} from '../../domain/ports/studio-publication-binding.port'
import { PublicationOwnershipUnresolvedError } from '../../domain/studio/publication-binding.errors'

/** Revalidates the live sources on each call. A saved mapping is not an entitlement or cache grant. */
export class PublicationEvidenceService {
  constructor(
    private readonly deps: {
      source: StudioPublicationProofPort
      revisions: StudioRevisionProofPort
      profiles: StudioProfileOwnershipPort
    },
  ) {}
  async verify(rawPublicationId: string, revision: string) {
    const publicationId = IdentityUuidSchema.parse(rawPublicationId)
    // Existing publication stores address exact immutable revisions by SHA-256.
    if (!/^[a-f0-9]{64}$/.test(revision))
      throw new PublicationOwnershipUnresolvedError('revision-unverified')
    let source: unknown
    try {
      source = await this.deps.source.read(publicationId)
    } catch (error) {
      if (error instanceof PublicationOwnershipUnresolvedError) throw error
      throw new PublicationOwnershipUnresolvedError('source-unavailable')
    }
    const parsed = StudioPublicationProvenanceSchema.safeParse(source)
    if (!parsed.success || parsed.data.publicationId !== publicationId)
      throw new PublicationOwnershipUnresolvedError('source-unresolved')
    const proof = parsed.data
    if (proof.authorIdentity !== 'profile')
      throw new PublicationOwnershipUnresolvedError('account-identity')
    let profileVerified = false
    try {
      profileVerified = await this.deps.profiles.verifyProfileOwnership(
        proof.accountId,
        proof.authorId,
      )
    } catch {
      throw new PublicationOwnershipUnresolvedError('source-unavailable')
    }
    if (profileVerified !== true)
      throw new PublicationOwnershipUnresolvedError('profile-unverified')
    const ownerHash = createHash('sha256')
      .update(studioPublicationOwnerMaterial(proof.authorId, proof.accountId))
      .digest('hex')
    let published: Awaited<ReturnType<StudioRevisionProofPort['read']>>
    try {
      published = await this.deps.revisions.read({ publicationId, revision, ownerHash })
    } catch {
      throw new PublicationOwnershipUnresolvedError('source-unavailable')
    }
    if (
      !published ||
      published.publicationId !== publicationId ||
      published.revision !== revision ||
      !/^[a-f0-9]{64}$/.test(published.sourceHash) ||
      !/^[a-f0-9]{64}$/.test(published.artifactHash)
    )
      throw new PublicationOwnershipUnresolvedError('revision-unverified')
    const binding = PublicationBindingCandidateSchema.parse({
      publicationId,
      revision,
      accountId: proof.accountId,
      profileId: proof.authorId,
      audience: proof.audience,
      space: proof.space,
    })
    const receiptHash = createHash('sha256')
      .update(canonicalJson({ version: 1, proof, revision: published }))
      .digest('hex')
    return { binding, receiptHash }
  }
}

/** Persists only evidence revalidated through all three live authorities. */
export class PublicationBindingService {
  private readonly evidence: PublicationEvidenceService
  constructor(
    private readonly deps: ConstructorParameters<typeof PublicationEvidenceService>[0] & {
      bindings: StudioPublicationBindingRepository
      now?: () => Date
      newId?: () => string
    },
  ) {
    this.evidence = new PublicationEvidenceService(deps)
  }
  async resolvePublicationBinding(publicationId: string, revision: string) {
    return (await this.resolveWithReceipt(publicationId, revision)).binding
  }
  async resolveWithReceipt(
    publicationId: string,
    revision: string,
  ): Promise<StoredPublicationBinding> {
    const verified = await this.evidence.verify(publicationId, revision)
    return this.deps.bindings.bindVerified({
      ...verified,
      receiptId: (this.deps.newId ?? randomUUID)(),
      createdAt: (this.deps.now ?? (() => new Date()))(),
    })
  }
}
