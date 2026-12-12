import {
  FreeToolAccessReadReceiptSchema,
  type FreeToolAccessRequest,
  FreeToolAccessRequestSchema,
} from '@sistemazero/core/creations/free-tool-access'
import {
  STUDIO_SEALED_PARTS_VERSION,
  STUDIO_SEALED_STORAGE_PROTOCOL,
} from '@sistemazero/core/creations/studio-sealed-storage'
import { StudioSealedCommitProofSchema } from '@sistemazero/core/creations/studio-sealed-writer'
import { DomainError } from '@sistemazero/core/errors'
import { LearningDeliveryActorSchema } from '@sistemazero/core/learning-identity'
import { STUDIO_PROJECT_SUPPORTED_FORMAT_VERSION } from '@sistemazero/core/studio/project-format'
import type { CreationSourceMode } from '../../src/domain/ports/creation-source-mode.port'
import type { NativeFreeCreationsRoutesDeps } from '../../src/interfaces/http/routes/native-free-creations.routes'

export const NATIVE_FREE_ID = '11111111-1111-4111-8111-111111111111'
const OTHER_ID = '22222222-2222-4222-8222-222222222222'
const at = '2026-12-03T12:00:00.000Z'
export const nativeFreeActors = {
  learner: LearningDeliveryActorSchema.parse({
    kind: 'learner_profile',
    actor: { userId: OTHER_ID, profileId: NATIVE_FREE_ID, sessionId: OTHER_ID },
    sessionExpiresAt: '2026-12-03T13:00:00.000Z',
  }),
  adult: LearningDeliveryActorSchema.parse({
    kind: 'adult_account',
    accountId: NATIVE_FREE_ID,
    sessionId: OTHER_ID,
    sessionExpiresAt: '2026-12-03T13:00:00.000Z',
  }),
}

/** Exact protocol fixture: 128 distinct sealed parts in both the ticket and measured proof. */
export function maximalNativeStudioConfirmation() {
  const parts = Array.from({ length: 128 }, (_, i) => ({
    protocol: STUDIO_SEALED_STORAGE_PROTOCOL,
    hash: i.toString(16).padStart(64, '0'),
    bytes: 325_000,
    nonce: OTHER_ID,
    gzipSha256: 'f'.repeat(64),
  }))
  const requirements = {
    envelopeVersion: STUDIO_SEALED_PARTS_VERSION,
    projectFormat: STUDIO_PROJECT_SUPPORTED_FORMAT_VERSION,
    materials: 'pinta-region-5',
    programmingLanguage: 'javascript',
  }
  const proof = StudioSealedCommitProofSchema.parse({
    ticket: {
      protocol: STUDIO_SEALED_STORAGE_PROTOCOL,
      baseGeneration: OTHER_ID,
      nonce: OTHER_ID,
      expiresAt: '2026-12-03T12:05:00.000Z',
      scope: {
        userId: NATIVE_FREE_ID,
        accountId: OTHER_ID,
        audience: 'kids',
        itemId: 'p'.repeat(64),
      },
      baseRevision: 2_147_483_646,
      revision: 2_147_483_647,
      itemUpdatedAt: at,
      bytes: 325_000,
      name: '🎨'.repeat(60),
      kind: 'pro',
      requirements,
      parts: parts.map((part) => ({ ...part, source: 'sealed' })),
    },
    receipt: {
      protocol: STUDIO_SEALED_STORAGE_PROTOCOL,
      nonce: OTHER_ID,
      requirements,
      gzipSha256: 'f'.repeat(64),
      jsonSha256: 'e'.repeat(64),
      manifestBytes: 325_000,
    },
    parts,
  })
  return {
    actor: nativeFreeActors.learner,
    input: {
      tool: 'studio',
      catalogAudience: 'kids',
      itemId: 'p'.repeat(64),
      revision: 2_147_483_647,
      studioProof: proof,
      uploadedParts: parts.map((p) => p.hash),
      verifiedPartHashes: parts.map((p) => p.hash),
      verifiedFormatVersion: STUDIO_PROJECT_SUPPORTED_FORMAT_VERSION,
    },
  }
}

/** Transport spy only: writes stop with a typed sentinel; no SQL/Auth/license is claimed. */
export function nativeFreeTransportFixture() {
  const calls: { operation: string; args: readonly unknown[] }[] = []
  const stop =
    (operation: string) =>
    async (...args: readonly unknown[]): Promise<never> => {
      calls.push({ operation, args })
      throw new TransportDispatchRecorded()
    }
  const receipt = FreeToolAccessReadReceiptSchema.parse({
    purpose: 'free_tool_access_read_v1',
    request: {
      purpose: 'free_tool_access_v1',
      actor: nativeFreeActors.learner,
      selection: {
        resource: { kind: 'free_tool', tool: 'studio' },
        operation: 'read_own',
        catalogAudience: 'kids',
      },
    },
    identity: {
      kind: 'learner_profile',
      profileId: NATIVE_FREE_ID,
      creatorAccountSnapshotId: OTHER_ID,
    },
    generationCreatedAt: '2026-01-01T00:00:00.123456Z',
    observationHash: 'e'.repeat(64),
    checkedAt: at,
    validUntil: '2026-12-03T12:00:01.000Z',
  })
  const receiptFor = (request: FreeToolAccessRequest) =>
    FreeToolAccessReadReceiptSchema.parse({
      ...receipt,
      request,
      identity:
        request.actor.kind !== 'adult_account'
          ? {
              kind: 'learner_profile',
              profileId:
                request.actor.kind === 'learner_profile'
                  ? request.actor.actor.profileId
                  : request.actor.profileId,
              creatorAccountSnapshotId: OTHER_ID,
            }
          : { kind: 'adult_account', accountId: request.actor.accountId },
    })
  // Virada, lote V5: o transporte fica escuro fora de `canonical`; a fixture começa virada.
  const source = { mode: 'canonical' as CreationSourceMode, reads: 0 }
  const deps: NativeFreeCreationsRoutesDeps = {
    internalToken: 'free-transport-test-token',
    source: {
      mode: async () => {
        source.reads += 1
        return source.mode
      },
    },
    access: {
      inspect: async (input) => {
        calls.push({ operation: 'inspect', args: [input] })
        const request = FreeToolAccessRequestSchema.parse(input)
        return {
          view: {
            tool: request.selection.resource.tool,
            catalogAudience: request.selection.catalogAudience,
            mode: 'editor',
            canReadOwn: true,
            canExportOwn: true,
            canReserve: true,
            blockedBy: null,
          },
          readReceipt: receiptFor(request),
        }
      },
    },
    creations: {
      list: async (...args) => {
        calls.push({ operation: 'list', args })
        const [actor, input] = args
        return {
          result: { items: [], nextCursor: null },
          readReceipt: receiptFor({
            purpose: 'free_tool_access_v1',
            actor,
            selection: {
              resource: { kind: 'free_tool', tool: input.tool },
              operation: 'read_own',
              catalogAudience: input.catalogAudience,
            },
          }),
        }
      },
      usage: stop('usage'),
      reserve: stop('reserve'),
      confirm: stop('confirm'),
      download: stop('download'),
      remove: stop('remove'),
      numberedIntent: stop('numbered-intent'),
      paletteHead: stop('palette-head'),
      paletteTicket: stop('palette-ticket'),
      studioHead: stop('studio-head'),
      studioTicket: stop('studio-ticket'),
    },
  }
  return { deps, calls, receipt, receiptFor, source }
}

class TransportDispatchRecorded extends DomainError {
  readonly code = 'TRANSPORT_DISPATCH_RECORDED'
  constructor() {
    super('Transporte conferido.')
  }
}
