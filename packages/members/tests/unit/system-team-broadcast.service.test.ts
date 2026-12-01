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
import { ConversationDeliveryLifecycleUnavailableError } from '../../src/domain/conversations/conversation-delivery-lifecycle'
import { StaffConversationAuthorityUnavailableError } from '../../src/domain/conversations/staff-conversation-authorization'
import type {
  PrepareSystemTeamBroadcast,
  SystemTeamBroadcastProfile,
} from '../../src/domain/conversations/system-team-broadcast'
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
    profile: SystemTeamBroadcastProfile = {
      profileId: randomUUID(),
      creatorAccountSnapshotId: randomUUID(),
      status: 'active',
      admissionState: 'ready',
      detailsVersion: 1,
      createdAt: '2026-11-29T00:00:00.123456Z',
      custody: { kind: 'family_account', familyId: randomUUID() },
    },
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
    directory = {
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
    service = new SystemTeamBroadcastService(authority, directory, lifecycle, repository, clock)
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
    calls,
    setTime: (value: number) => {
      time = value
    },
  }
}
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
  expect(f.calls).toEqual(['directory', 'append'])
})
test('worker lê propósito persistido e fonte factual antes da transação, sem consultar sessão da equipe', async () => {
  const f = fixture()
  expect(await f.service.deliverNext()).toEqual([
    { profileId: f.profile.profileId, status: 'delivered', reason: null },
  ])
  expect(f.calls).toEqual(['pending', 'lifecycle', 'deliver'])
  const empty = new SystemTeamBroadcastService(
    f.authority,
    f.directory,
    f.lifecycle,
    { ...f.repository, pending: async () => null },
    f.clock,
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
  )
  await expect(expired.list(f.actor)).rejects.toBeInstanceOf(
    StaffConversationAuthorityUnavailableError,
  )
})
