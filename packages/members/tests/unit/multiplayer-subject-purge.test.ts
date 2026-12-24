import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  LEARNER_REMOVAL_GRACE_MS,
  type LearnerRemovalPurpose,
  learnerRemovalPurposeHash,
} from '@sistemazero/core/account-removal/learner'
import {
  AdultRemovalPurposeRequestSchema,
  canonicalAdultRemovalPurpose,
} from '@sistemazero/core/account-removal/purpose'
import type { SubjectPurgeCommand } from '@sistemazero/core/multiplayer/subject-purge'
import { sha256Hex } from '@sistemazero/core/security'
import { AdultRemovalPeerService } from '../../src/application/account-removal/adult-removal-peer.service'
import { LearnerRemovalPeerService } from '../../src/application/account-removal/learner-removal-peer.service'
import { PurgeUserDataService } from '../../src/application/admin/purge-user-data/purge-user-data.service'
import {
  MultiplayerPurgeUnavailableError,
  type MultiplayerSubjectPurge,
} from '../../src/domain/account-removal/multiplayer-purge'
import type { UserDataPurgeRepository } from '../../src/domain/ports/user-data-purge-repository.port'
import { createMultiplayerSubjectPurgeHttpGateway } from '../../src/infrastructure/gateways/multiplayer-subject-purge-http.gateway'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { silentLogger } from '../fakes/in-memory'

// MP-55: as três exclusões do Members só terminam com o recibo do Multiplayer.

function recorder(fail = false) {
  const order: string[] = []
  const commands: SubjectPurgeCommand[] = []
  const multiplayer: MultiplayerSubjectPurge = {
    async purge(command) {
      order.push('multiplayer')
      commands.push(command)
      if (fail) throw new MultiplayerPurgeUnavailableError()
    },
  }
  return { order, commands, multiplayer }
}

async function failure(operation: Promise<unknown>) {
  try {
    await operation
  } catch (error) {
    return error
  }
  throw new Error('Deveria ter falhado.')
}

describe('exclusão da conta pelo painel (purga legada)', () => {
  function repo(order: string[]): UserDataPurgeRepository {
    return {
      purgeForUser: async () => {
        order.push('members')
      },
      isFenced: async () => true,
    } as unknown as UserDataPurgeRepository
  }

  test('Multiplayer fora: nada é apagado aqui e o pedido responde 503', async () => {
    const r = recorder(true)
    const service = new PurgeUserDataService(
      repo(r.order),
      () => new Date(),
      randomUUID,
      r.multiplayer,
    )
    const error = await failure(
      service.execute({ userId: randomUUID(), profileIds: [randomUUID()] }),
    )
    expect(error).toBeInstanceOf(MultiplayerPurgeUnavailableError)
    expect(r.order).toEqual(['multiplayer'])
    expect(buildErrorResponse({ code: 'UNKNOWN', error, logger: silentLogger }).status).toBe(503)
  })

  test('primeiro o Multiplayer (conta e crianças), depois os dados daqui; a finalização repete', async () => {
    const r = recorder()
    const account = randomUUID()
    const child = randomUUID()
    const service = new PurgeUserDataService(
      repo(r.order),
      () => new Date(),
      randomUUID,
      r.multiplayer,
    )
    await service.execute({ userId: account, profileIds: [child, account] })
    await service.finalize({ userId: account, profileIds: [child] })
    expect(r.order).toEqual(['multiplayer', 'members', 'multiplayer', 'members'])
    expect(r.commands[0]).toEqual({
      accountId: account,
      profileIds: [child],
      source: 'account_purge',
    })
  })
})

describe('par Members da exclusão da criança', () => {
  const profileId = randomUUID()
  const operationId = randomUUID()
  const requestedAt = Date.parse('2026-12-01T12:00:00.000Z')
  const record = {
    operationId,
    target: { kind: 'learner_profile' as const, profileId },
    requestedBy: randomUUID(),
    requestedAt: new Date(requestedAt).toISOString(),
    eraseAfter: new Date(requestedAt + LEARNER_REMOVAL_GRACE_MS).toISOString(),
  }
  const purposeHash = learnerRemovalPurposeHash(record)
  const now = new Date(requestedAt + LEARNER_REMOVAL_GRACE_MS + 60_000)
  const purpose = (confirmed: boolean): LearnerRemovalPurpose => ({
    source: 'auth-learner-removal-purpose-v1',
    request: { purpose: 'learner_removal_purpose_v1', operationId, target: record.target },
    confirmation: confirmed ? { record, purposeHash } : null,
    checkedAt: now.toISOString(),
    validUntil: new Date(now.getTime() + 2000).toISOString(),
  })
  const request = {
    purpose: 'learner_removal_peer_v1' as const,
    namespace: 'members' as const,
    operationId,
    target: record.target,
    expectedPurposeHash: purposeHash,
  }
  const peer = (r: ReturnType<typeof recorder>, confirmed = true) =>
    new LearnerRemovalPeerService(
      { read: async () => purpose(confirmed) },
      {
        purge: async () => {
          r.order.push('members')
          return { ok: true } as never
        },
      },
      () => new Date(now.getTime() + 10),
      r.multiplayer,
    )

  test('sem confirmação, nem aqui nem no Multiplayer nada é apagado', async () => {
    const r = recorder()
    await failure(peer(r, false).purge(request))
    expect(r.order).toEqual([])
  })

  test('Multiplayer fora: o recibo não sai (o Auth repete o par)', async () => {
    const r = recorder(true)
    const error = await failure(peer(r).purge(request))
    expect(error).toBeInstanceOf(MultiplayerPurgeUnavailableError)
    expect(r.order).toEqual(['members', 'multiplayer'])
  })

  test('confirmado: o perfil da criança sai também no Multiplayer, sem a conta', async () => {
    const r = recorder()
    await peer(r).purge(request)
    expect(r.commands).toEqual([
      { accountId: null, profileIds: [profileId], source: 'learner_removal' },
    ])
  })
})

describe('par Members da remoção adulta V2', () => {
  const at = Date.parse('2026-12-20T12:00:00.000Z')
  const accountId = randomUUID()
  const operationId = randomUUID()
  const request = AdultRemovalPurposeRequestSchema.parse({
    purpose: 'adult_removal_purpose_v2',
    operationId,
    target: { kind: 'adult_account', accountId },
  })
  const confirmation = {
    operationId,
    caseId: randomUUID(),
    target: request.target,
    state: 'confirmed' as const,
    purposeHash: '1'.repeat(64),
    confirmedAt: new Date(at - 1000).toISOString(),
    counts: {
      profiles: 1,
      guardianships: 1,
      financialFamilies: 1,
      memberships: 1,
      adultInstitutionLinks: 0,
    },
    captureHash: '2'.repeat(64),
    scopeHash: '3'.repeat(64),
    fencedAccountVersion: 1,
  }
  const purpose = {
    source: 'auth-adult-removal-purpose-v2' as const,
    request,
    confirmation,
    checkedAt: new Date(at).toISOString(),
    validUntil: new Date(at + 2000).toISOString(),
    snapshotHash: sha256Hex(canonicalAdultRemovalPurpose({ request, confirmation })),
  }
  const peerRequest = {
    purpose: 'adult_removal_peer_v2' as const,
    namespace: 'members' as const,
    operationId,
    target: request.target,
    expectedPurposeHash: '1'.repeat(64),
  }
  const peer = (r: ReturnType<typeof recorder>) =>
    new AdultRemovalPeerService(
      { read: async () => purpose as never },
      {
        purge: async () => {
          r.order.push('members')
          return { ok: true } as never
        },
      } as never,
      () => new Date(at + 10),
      r.multiplayer,
    )

  test('Multiplayer fora: o recibo não sai (o Auth repete o par)', async () => {
    const r = recorder(true)
    expect(await failure(peer(r).purge(peerRequest))).toBeInstanceOf(
      MultiplayerPurgeUnavailableError,
    )
    expect(r.order).toEqual(['members', 'multiplayer'])
  })

  test('só a conta adulta sai no Multiplayer: as crianças da família não entram', async () => {
    const r = recorder()
    await peer(r).purge(peerRequest)
    expect(r.commands).toEqual([{ accountId, profileIds: [], source: 'adult_removal' }])
  })
})

describe('pedido HTTP ao Multiplayer', () => {
  test('sem URL não chama nada; resposta de erro ou rede caída viram 503 de domínio', async () => {
    let calls = 0
    const counting = (async () => {
      calls++
      return new Response('{}', { status: 503 })
    }) as unknown as typeof fetch
    const command: SubjectPurgeCommand = {
      accountId: randomUUID(),
      profileIds: [],
      source: 'account_purge',
    }
    await createMultiplayerSubjectPurgeHttpGateway({
      url: undefined,
      token: 't'.repeat(40),
      fetchImpl: counting,
    }).purge(command)
    expect(calls).toBe(0)
    expect(
      await failure(
        createMultiplayerSubjectPurgeHttpGateway({
          url: 'http://multiplayer.internal:3019',
          token: 't'.repeat(40),
          fetchImpl: counting,
        }).purge(command),
      ),
    ).toBeInstanceOf(MultiplayerPurgeUnavailableError)
    expect(calls).toBe(1)
    expect(
      await failure(
        createMultiplayerSubjectPurgeHttpGateway({
          url: 'http://multiplayer.internal:3019',
          token: undefined,
          fetchImpl: counting,
        }).purge(command),
      ),
    ).toBeInstanceOf(MultiplayerPurgeUnavailableError)
    expect(calls).toBe(1)
  })
})
