import { randomUUID } from 'node:crypto'
import {
  canonicalHistoryIdentityRecords,
  canonicalLearningEventDeliveryLifecycle,
  type HistoryIdentityInspectionRequest,
  HistoryIdentityInspectionSchema,
  type LearningEventDeliveryLifecycleRequest,
  LearningEventDeliveryLifecycleSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { HistoryIdentitySourceUnavailableError } from '../../src/domain/conversations/history-identity-source'
import type { HistoryIdentitySource } from '../../src/domain/ports/history-identity-source.port'
import type { LearningEventDeliveryLifecycleSource } from '../../src/domain/ports/learning-event-delivery-lifecycle.port'

/**
 * Auth sintético declarado para a ancoragem do lote V3, com a forma real das duas fontes: a
 * inspeção do histórico (até 200 ids, os campos e o hash que o Auth monta) e o ciclo de vida de um
 * sujeito, cada um com janela de 2 s. Não é aceite do Auth real.
 */
export type AnchoringAuthSubject =
  | { kind: 'adult'; id: string; createdAt: string; status?: 'active' | 'suspended' }
  | {
      kind: 'profile'
      id: string
      creator: string
      createdAt: string
      status?: 'active' | 'archived'
      /** Simula fatos em conflito: o ciclo de vida diz outro criador. */
      lifecycleCreator?: string
      /**
       * O registro que o Auth calcula. Padrão: `legacy_private` no ativo e `unproven` no arquivado;
       * `unproven` num perfil ativo é a conta inativa ou o histórico de responsável sem custódia.
       */
      registration?: 'legacy_private' | 'unproven'
    }
  /** O mesmo UUID é conta e perfil no Auth. */
  | { kind: 'both'; id: string; createdAt: string }

export function creationAnchoringAuthFake(options: {
  clock: () => Date
  /** Ids que derrubam a inspeção inteira (como um perfil da escola que o Members não conhece). */
  failIds?: ReadonlySet<string>
}) {
  const subjects = new Map<string, AnchoringAuthSubject>()
  const calls = { inspections: [] as number[], lifecycleReads: 0 }
  const window = () => {
    const now = options.clock().getTime()
    return {
      checkedAt: new Date(now).toISOString(),
      validUntil: new Date(now + 2000).toISOString(),
    }
  }
  const identities: HistoryIdentitySource = {
    async inspect(request: HistoryIdentityInspectionRequest) {
      calls.inspections.push(request.ids.length)
      if (request.ids.some((id) => options.failIds?.has(id)))
        throw new HistoryIdentitySourceUnavailableError()
      const records = request.ids.map((id) => {
        const subject = subjects.get(id)
        const account =
          subject?.kind === 'adult' || subject?.kind === 'both'
            ? {
                id,
                createdAt: subject.createdAt,
                status: subject.kind === 'adult' ? (subject.status ?? 'active') : 'active',
                version: 1,
                removalMarked: false,
              }
            : null
        const profile =
          subject?.kind === 'profile'
            ? {
                id,
                recordCreatorAccountId: subject.creator,
                createdAt: subject.createdAt,
                status: subject.status ?? 'active',
                detailsVersion: 1,
              }
            : subject?.kind === 'both'
              ? {
                  id,
                  recordCreatorAccountId: id,
                  createdAt: subject.createdAt,
                  status: 'active',
                  detailsVersion: 1,
                }
              : null
        const creation =
          subject?.kind === 'profile'
            ? {
                profileId: id,
                creatorAccountId: subject.creator,
                requestId: randomUUID(),
                createdAt: subject.createdAt,
              }
            : null
        return { id, account, profile, creation }
      })
      return HistoryIdentityInspectionSchema.parse({
        request,
        operator: {
          state: 'resolved',
          request: { actor: request.actor, action: 'manage' },
          role: 'admin',
          userVersion: 1,
          ...window(),
        },
        records,
        snapshotHash: sha256Hex(canonicalHistoryIdentityRecords(records)),
      })
    },
  }
  const lifecycle: LearningEventDeliveryLifecycleSource = {
    async read(request: LearningEventDeliveryLifecycleRequest) {
      calls.lifecycleReads++
      const records = request.subjects.map((wanted) => {
        if (wanted.kind === 'adult_account') {
          const subject = subjects.get(wanted.accountId)
          return {
            kind: 'adult_account' as const,
            accountId: wanted.accountId,
            account:
              subject?.kind === 'adult' || subject?.kind === 'both'
                ? {
                    active: subject.kind === 'both' || (subject.status ?? 'active') === 'active',
                    createdAt: subject.createdAt,
                  }
                : null,
          }
        }
        const subject = subjects.get(wanted.profileId)
        if (subject?.kind !== 'profile' && subject?.kind !== 'both')
          return { kind: 'learner_profile' as const, profileId: wanted.profileId, profile: null }
        const archived = subject.kind === 'profile' && subject.status === 'archived'
        return {
          kind: 'learner_profile' as const,
          profileId: wanted.profileId,
          profile: {
            profileId: wanted.profileId,
            creatorAccountSnapshotId:
              subject.kind === 'profile'
                ? (subject.lifecycleCreator ?? subject.creator)
                : subject.id,
            status: archived ? ('archived' as const) : ('active' as const),
            admissionState: 'ready' as const,
            detailsVersion: 1,
            createdAt: subject.createdAt,
            custody: null,
            // O Auth só dá `legacy_private` a perfil ativo; o arquivado sai `unproven`.
            registrationKind:
              archived || (subject.kind === 'profile' && subject.registration === 'unproven')
                ? ('unproven' as const)
                : ('legacy_private' as const),
          },
        }
      })
      const raw = {
        source: 'auth-learning-event-delivery-lifecycle-v1' as const,
        request,
        records,
        ...window(),
      }
      return LearningEventDeliveryLifecycleSchema.parse({
        ...raw,
        snapshotHash: sha256Hex(canonicalLearningEventDeliveryLifecycle(raw)),
      })
    },
  }
  return {
    add(...list: AnchoringAuthSubject[]) {
      for (const subject of list) subjects.set(subject.id, subject)
    },
    identities,
    lifecycle,
    calls,
  }
}
