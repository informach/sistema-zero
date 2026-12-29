import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ForbiddenError } from '@sistemazero/core/http'
import {
  type ConversationDeliveryLifecycleRequest,
  canonicalConversationDeliveryLifecycle,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import {
  canonicalStaffRecipientDirectorySnapshot,
  type ResolvedStaffConversationAuthorization,
  type StaffConversationRequest,
  type StaffRecipientDirectoryRecord,
} from '@sistemazero/core/staff'
import { SystemTeamBroadcastService } from '../../src/application/teacher-threads/system-team-broadcast.service'
import type { BroadcastEligibilityReader } from '../../src/domain/conversations/broadcast-eligibility'
import { ConversationDeliveryLifecycleUnavailableError } from '../../src/domain/conversations/conversation-delivery-lifecycle'
import { StaffConversationAuthorityUnavailableError } from '../../src/domain/conversations/staff-conversation-authorization'
import type {
  PrepareSystemTeamBroadcast,
  SystemTeamBroadcastProfile,
} from '../../src/domain/conversations/system-team-broadcast'
import type { StaffRecipientDirectorySource } from '../../src/domain/ports/staff-recipient-directory.port'
import type { SystemTeamBroadcastRepository } from '../../src/domain/ports/system-team-broadcast-repository.port'

const base = Date.parse('2026-12-01T00:00:00Z')
function fixture() {
  let time = base
  const actor = { userId: randomUUID(), sessionId: randomUUID() },
    calls: string[] = [],
    command: PrepareSystemTeamBroadcast = {
      id: randomUUID(),
      title: 'Olá, criadores',
      body: 'Vamos criar?',
      authorName: 'Equipe',
      audience: { kind: 'kids' },
    },
    profile = {
      profileId: randomUUID(),
      creatorAccountSnapshotId: randomUUID(),
      status: 'active',
      admissionState: 'ready',
      detailsVersion: 1,
      createdAt: '2026-11-29T00:00:00.123456Z',
      custody: { kind: 'family_account', familyId: randomUUID() },
    } satisfies SystemTeamBroadcastProfile,
    clock = () => new Date(time),
    proof = (request: StaffConversationRequest): ResolvedStaffConversationAuthorization => ({
      state: 'resolved',
      request,
      role: 'staff',
      userVersion: 0,
      checkedAt: new Date(base).toISOString(),
      validUntil: new Date(base + 2000).toISOString(),
    }),
    records: StaffRecipientDirectoryRecord[] = [
      {
        profileId: profile.profileId,
        profile: { ...profile, displayName: 'Criador', familyState: 'active' },
      },
    ],
    page = { total: 1, nextCursor: null },
    pending: ConversationDeliveryLifecycleRequest = {
      purpose: 'conversation_delivery',
      operationId: command.id,
      profileIds: [profile.profileId],
    },
    repository: SystemTeamBroadcastRepository = {
      prepared: async () => {
        calls.push('prepared')
        return command
      },
      deliveryAudience: async () => {
        calls.push('audience')
        return command.audience
      },
      list: async () => {
        calls.push('list')
        return { items: [], nextCursor: null }
      },
      detail: async () => {
        throw new Error('Detalhe não configurado neste teste.')
      },
      prepare: async () => {
        calls.push('prepare')
      },
      append: async () => {
        calls.push('append')
      },
      preview: async () => ({
        id: command.id,
        state: 'draft',
        manifestHash: 'a'.repeat(64),
        recipients: 1,
        pending: 1,
        delivered: 0,
        cancelled: 0,
        read: 0,
      }),
      confirm: async () => {
        calls.push('confirm')
      },
      cancel: async () => {
        calls.push('cancel')
      },
      pending: async () => {
        calls.push('pending')
        return pending
      },
      deliver: async () => {
        calls.push('deliver')
        return [{ profileId: profile.profileId, status: 'delivered', reason: null }]
      },
    },
    authority = {
      read: async (request: StaffConversationRequest) => {
        calls.push('authority')
        return proof(request)
      },
    },
    directory: StaffRecipientDirectorySource = {
      read: async (request: import('@sistemazero/core/staff').StaffRecipientDirectoryRequest) => {
        calls.push('directory')
        return {
          source: 'staff-recipient-directory-v1' as const,
          request,
          operator: proof({ actor: request.actor, action: 'read' }),
          records,
          page,
          snapshotHash: sha256Hex(canonicalStaffRecipientDirectorySnapshot({ records, page })),
        }
      },
    },
    lifecycle = {
      read: async (request: ConversationDeliveryLifecycleRequest) => {
        calls.push('lifecycle')
        const facts = [{ profileId: profile.profileId, profile }]
        return {
          source: 'auth-conversation-delivery-lifecycle-v1' as const,
          request,
          records: facts,
          checkedAt: new Date(base).toISOString(),
          validUntil: new Date(base + 2000).toISOString(),
          snapshotHash: sha256Hex(
            canonicalConversationDeliveryLifecycle({ request, records: facts }),
          ),
        }
      },
    },
    eligibility: BroadcastEligibilityReader = {
      read: async (request) => {
        calls.push('eligibility')
        return {
          source: 'members-broadcast-license-v1',
          request,
          records: request.profileIds.map((profileId) => ({ profileId, state: 'eligible' })),
          checkedAt: clock().toISOString(),
          validUntil: new Date(clock().getTime() + 2000).toISOString(),
        }
      },
    },
    service = new SystemTeamBroadcastService(
      authority,
      directory,
      lifecycle,
      repository,
      clock,
      eligibility,
    )
  return {
    actor,
    command,
    profile,
    clock,
    proof,
    records,
    page,
    pending,
    repository,
    authority,
    directory,
    lifecycle,
    service,
    eligibility,
    calls,
    setTime: (value: number) => {
      time = value
    },
  }
}
test('preparação percorre o diretório inteiro, sela a seleção elegível e retoma sem ampliar a coorte', async () => {
  const f = fixture(),
    seed = f.records[0]
  if (!seed?.profile) throw new Error('Perfil factual esperado')
  const profileSeed = seed.profile,
    records = Array.from({ length: 61 }, () => {
      const profileId = randomUUID()
      return { ...seed, profileId, profile: { ...profileSeed, profileId } }
    }).sort((a, b) => a.profileId.localeCompare(b.profileId))
  const last = records[60],
    boundary = records[49]
  if (!last || !boundary) throw new Error('Página esperada')
  const excluded = last.profileId,
    cursor = boundary.profileId,
    searchCalls: string[] = []
  let saved: PrepareSystemTeamBroadcast | null = null
  const appended: string[][] = []
  f.repository.prepared = async () => saved
  f.repository.prepare = async (_authority, command) => {
    saved = structuredClone(command)
  }
  f.repository.append = async (_directory, command) => {
    appended.push([...command.profileIds])
  }
  f.directory.read = async (request) => {
    const selected =
      request.query.kind === 'select'
        ? request.query.profileIds.map((profileId) => {
            const row = records.find((row) => row.profileId === profileId)
            if (!row) throw new Error('Seleção desconhecida')
            return row
          })
        : request.query.after
          ? records.slice(50)
          : records.slice(0, 50)
    if (request.query.kind === 'search') searchCalls.push(request.query.after ?? 'first')
    const page = {
      total: request.query.kind === 'select' ? selected.length : 61,
      nextCursor: request.query.kind === 'search' && !request.query.after ? cursor : null,
    }
    return {
      source: 'staff-recipient-directory-v1',
      request,
      operator: f.proof({ actor: f.actor, action: 'read' }),
      records: selected,
      page,
      snapshotHash: sha256Hex(
        canonicalStaffRecipientDirectorySnapshot({ records: selected, page }),
      ),
    }
  }
  f.eligibility.read = async (request) => ({
    source: 'members-broadcast-license-v1',
    request,
    records: request.profileIds.map((profileId) => ({
      profileId,
      state: profileId === excluded ? 'license_ended' : 'eligible',
    })),
    checkedAt: f.clock().toISOString(),
    validUntil: new Date(f.clock().getTime() + 2000).toISOString(),
  })
  f.repository.detail = async () => ({
    id: f.command.id,
    authorId: f.actor.userId,
    authorName: f.command.authorName,
    title: f.command.title,
    audience: f.command.audience,
    state: 'draft',
    createdAt: f.clock().toISOString(),
    confirmedAt: null,
    cancelledAt: null,
    isAuthor: true,
    recipients: 60,
    pending: 60,
    delivered: 0,
    cancelled: 0,
    read: 0,
    preparation: { expectedRecipients: 60, complete: true },
    body: f.command.body,
    manifestHash: 'a'.repeat(64),
    items: [],
    matchingRecipients: 60,
    nextCursor: null,
  })
  const input = {
    id: f.command.id,
    title: f.command.title,
    body: f.command.body,
    audience: f.command.audience,
  }
  await f.service.prepareAudience(f.actor, input, f.command.authorName)
  const sealed = await f.repository.prepared(
    f.proof({ actor: f.actor, action: 'manage' }),
    f.command.id,
  )
  expect(sealed?.selection?.profileIds).toEqual(
    records
      .filter((row) => row.profileId !== excluded)
      .map((row) => row.profileId)
      .sort(),
  )
  expect(appended.map((ids) => ids.length)).toEqual([50, 10])
  expect(searchCalls).toEqual(['first', cursor])
  await f.service.prepareAudience(f.actor, input, 'Nome alterado depois do aceite')
  expect(searchCalls).toEqual(['first', cursor])
  expect(appended.slice(2)).toEqual(appended.slice(0, 2))
  expect(sealed?.authorName).toBe(f.command.authorName)
})
test('comandos estritos recusam autoridade/origem extras e lote inválido antes das fontes', async () => {
  const f = fixture()
  for (const input of [
    { ...f.command, authority: f.proof({ actor: f.actor, action: 'manage' }) },
    { ...f.command, body: '' },
  ])
    await expect(f.service.prepare(f.actor, input)).rejects.toThrow()
  for (const profileIds of [
    [],
    [f.profile.profileId, f.profile.profileId],
    Array.from({ length: 51 }, () => randomUUID()),
  ])
    await expect(
      f.service.appendSelected(f.actor, { broadcastId: f.command.id, profileIds }),
    ).rejects.toThrow()
  await expect(
    f.service.confirm(f.actor, {
      broadcastId: f.command.id,
      expectedManifestHash: 'a'.repeat(64),
      expectedRecipients: 1,
      allowDeleted: true,
    }),
  ).rejects.toThrow()
  expect(f.calls).toEqual([])
})
test('própria sessão/ação atual precede armazenamento; resposta de outro operador ou negação não escreve', async () => {
  const f = fixture(),
    swapped = new SystemTeamBroadcastService(
      {
        read: async (request) =>
          f.proof({ ...request, actor: { ...request.actor, sessionId: randomUUID() } }),
      },
      f.directory,
      f.lifecycle,
      f.repository,
      f.clock,
      f.eligibility,
    )
  await expect(swapped.prepare(f.actor, f.command)).rejects.toBeInstanceOf(
    StaffConversationAuthorityUnavailableError,
  )
  const denied = new SystemTeamBroadcastService(
    { read: async (request) => ({ state: 'denied', request }) },
    f.directory,
    f.lifecycle,
    f.repository,
    f.clock,
    f.eligibility,
  )
  await expect(
    denied.confirm(f.actor, {
      broadcastId: f.command.id,
      expectedManifestHash: 'a'.repeat(64),
      expectedRecipients: 1,
    }),
  ).rejects.toBeInstanceOf(ForbiddenError)
  expect(f.calls).toEqual([])
  await f.service.prepare(f.actor, f.command)
  expect(f.calls).toEqual(['authority', 'prepare'])
})
test('comando e ator são capturados antes da rede; mutação externa não muda a autoria ou conteúdo', async () => {
  const f = fixture(),
    entered = Promise.withResolvers<void>(),
    release = Promise.withResolvers<void>()
  let observed: PrepareSystemTeamBroadcast | undefined
  const service = new SystemTeamBroadcastService(
      {
        read: async (request) => {
          entered.resolve()
          await release.promise
          return f.proof(request)
        },
      },
      f.directory,
      f.lifecycle,
      {
        ...f.repository,
        prepare: async (proof, command) => {
          expect(proof.request.actor.userId).not.toBe(f.actor.userId)
          observed = command
        },
      },
      f.clock,
      f.eligibility,
    ),
    work = service.prepare(f.actor, f.command)
  await entered.promise
  f.actor.userId = randomUUID()
  f.command.body = 'Mudou depois'
  release.resolve()
  await work
  expect(observed?.body).toBe('Vamos criar?')
})
test('diretório atual é correlacionado com seleção/operador e nunca vira fallback vazio', async () => {
  const f = fixture(),
    other = randomUUID(),
    service = new SystemTeamBroadcastService(
      f.authority,
      {
        read: async (request) => {
          const response = await f.directory.read(request)
          const records = response.records.map((row) => ({
            profileId: other,
            profile: row.profile ? { ...row.profile, profileId: other } : null,
          }))
          return {
            ...response,
            request: { ...request, query: { kind: 'select', profileIds: [other] } },
            records,
            snapshotHash: sha256Hex(
              canonicalStaffRecipientDirectorySnapshot({ records, page: f.page }),
            ),
          }
        },
      },
      f.lifecycle,
      f.repository,
      f.clock,
      f.eligibility,
    )
  await expect(
    service.appendSelected(f.actor, {
      broadcastId: f.command.id,
      profileIds: [f.profile.profileId],
    }),
  ).rejects.toBeInstanceOf(StaffConversationAuthorityUnavailableError)
  expect(f.calls).toEqual(['directory'])
  f.calls.length = 0
  await f.service.appendSelected(f.actor, {
    broadcastId: f.command.id,
    profileIds: [f.profile.profileId],
  })
  expect(f.calls).toEqual(['directory', 'authority', 'prepared', 'eligibility', 'append'])
})
test('worker lê propósito persistido e fonte factual antes da transação, sem consultar sessão da equipe', async () => {
  const f = fixture()
  expect(await f.service.deliverNext()).toEqual([
    { profileId: f.profile.profileId, status: 'delivered', reason: null },
  ])
  expect(f.calls).toEqual(['pending', 'lifecycle', 'audience', 'eligibility', 'deliver'])
  const empty = new SystemTeamBroadcastService(
    f.authority,
    f.directory,
    f.lifecycle,
    { ...f.repository, pending: async () => null },
    f.clock,
    f.eligibility,
  )
  f.calls.length = 0
  expect(await empty.deliverNext()).toEqual([])
  expect(f.calls).toEqual([])
})
test('falha factual preserva a pendência; expiração ao retornar não é reportada como sucesso', async () => {
  const f = fixture(),
    unavailable = new SystemTeamBroadcastService(
      f.authority,
      f.directory,
      {
        read: async () => {
          throw new ConversationDeliveryLifecycleUnavailableError()
        },
      },
      f.repository,
      f.clock,
      f.eligibility,
    )
  await expect(unavailable.deliverNext()).rejects.toBeInstanceOf(
    ConversationDeliveryLifecycleUnavailableError,
  )
  expect(f.calls).toEqual(['pending'])
  const expired = new SystemTeamBroadcastService(
    f.authority,
    f.directory,
    f.lifecycle,
    {
      ...f.repository,
      deliver: async () => {
        f.setTime(base + 2000)
        return []
      },
    },
    f.clock,
    f.eligibility,
  )
  await expect(expired.deliverNext()).rejects.toBeInstanceOf(
    ConversationDeliveryLifecycleUnavailableError,
  )
})
test('consultas validam cursor, limite, status e campos extras antes de acessar Auth', async () => {
  const f = fixture()
  for (const query of [
    { limit: 101 },
    { limit: 0 },
    { state: 'unknown' },
    { before: { createdAt: '2026-12-01T00:00:00.001Z', id: f.command.id } },
    { actor: f.actor },
  ])
    await expect(f.service.list(f.actor, query)).rejects.toThrow()
  for (const query of [
    { after: 'not-a-uuid' },
    { limit: 101 },
    { status: 'failed' },
    { creatorAccountSnapshotId: f.profile.creatorAccountSnapshotId },
  ])
    await expect(f.service.detail(f.actor, f.command.id, query)).rejects.toThrow()
  expect(f.calls).toEqual([])
  expect(await f.service.list(f.actor)).toEqual({ items: [], nextCursor: null })
  expect(f.calls).toEqual(['authority', 'list'])
})
test('consulta captura filtro antes da rede e conserva prazo até o retorno', async () => {
  const f = fixture(),
    entered = Promise.withResolvers<void>(),
    release = Promise.withResolvers<void>(),
    query = { state: 'draft', limit: 10 }
  let selected: unknown
  const service = new SystemTeamBroadcastService(
      {
        read: async (request) => {
          entered.resolve()
          await release.promise
          return f.proof(request)
        },
      },
      f.directory,
      f.lifecycle,
      {
        ...f.repository,
        list: async (proof, input) => {
          expect(proof.request.action).toBe('read')
          selected = input
          return { items: [], nextCursor: null }
        },
      },
      f.clock,
      f.eligibility,
    ),
    work = service.list(f.actor, query)
  await entered.promise
  query.state = 'cancelled'
  query.limit = 100
  release.resolve()
  await work
  expect(selected).toEqual({ state: 'draft', limit: 10 })
  const expired = new SystemTeamBroadcastService(
    f.authority,
    f.directory,
    f.lifecycle,
    {
      ...f.repository,
      list: async () => {
        f.setTime(base + 2000)
        return { items: [], nextCursor: null }
      },
    },
    f.clock,
    f.eligibility,
  )
  await expect(expired.list(f.actor)).rejects.toBeInstanceOf(
    StaffConversationAuthorityUnavailableError,
  )
})
