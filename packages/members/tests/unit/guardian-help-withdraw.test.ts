import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ValidationError } from '@sistemazero/core/errors'
import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import { GuardianConversationSummarySchema } from '@sistemazero/core/support-routing'
import { GuardianHelpService } from '../../src/application/support-routing/guardian-help.service'
import { ContentNotFoundError } from '../../src/domain/course/course.errors'
import { ParentAuthorityUnavailableError } from '../../src/domain/parent-controls/errors'
import type { GuardianAuthorizationAuthority } from '../../src/domain/ports/guardian-authorization.port'
import type { GuardianConversationHeader } from '../../src/domain/ports/guardian-conversation-reader.port'
import type { HelpRouteRecord } from '../../src/domain/ports/support-routing.port'
import { helpErrors } from '../../src/domain/support-routing/support-route'

/** Mesa da família, lote 6: cancelar o pedido entregue e os campos novos do resumo. */
const base = Date.parse('2026-12-16T12:00:00Z')
const actor: ParentProfileActor = { userId: randomUUID(), sessionId: randomUUID() }
const profileId = randomUUID()
const conversationId = randomUUID()
const lessonId = randomUUID()
const expected = { lastMessageSequence: 1, workflowStatus: 'waiting_teacher' as const }

function route(): HelpRouteRecord {
  return {
    conversationId,
    purpose: 'activity_help',
    originKind: 'lesson_section',
    ownerKind: 'platform',
    ownerInstitutionId: null,
    state: 'assigned',
    reason: 'origin_owner',
    policyVersion: 'v1',
    decidedAt: new Date(base),
  }
}

function header(overrides: Partial<GuardianConversationHeader> = {}): GuardianConversationHeader {
  return {
    id: conversationId,
    title: 'O contador não para',
    contextType: 'lesson_section',
    workflowStatus: 'waiting_teacher',
    lastMessageAt: new Date(base),
    createdAt: new Date(base),
    lastMessageSequence: 1,
    lastMessagePreview: 'O contador não para',
    lastMessageRole: 'student',
    courseTitle: 'Desafio do Primeiro Jogo',
    lessonId,
    lessonLabel: 'aula 3',
    teamReplied: false,
    ...overrides,
  }
}

function setup(opts: { allowed?: boolean; down?: boolean; failure?: Error } = {}) {
  const permissions: string[] = []
  const calls: unknown[][] = []
  const authority: GuardianAuthorizationAuthority = {
    authorize: async (request) => {
      if (opts.down) throw new Error('auth fora')
      permissions.push(request.permission)
      const allowed = opts.allowed ?? true
      return {
        ...request,
        allowed,
        authorizationVersion: allowed ? 3 : null,
        validUntil: new Date(base + 1000).toISOString(),
      }
    },
  }
  const service = new GuardianHelpService({
    authority,
    reader: {
      list: async () => ({
        conversations: [
          header(),
          header({ id: randomUUID(), teamReplied: true }),
          // Leitor antigo: sem nenhum campo novo.
          {
            id: randomUUID(),
            title: null,
            contextType: 'general',
            workflowStatus: 'resolved',
            lastMessageAt: new Date(base),
            createdAt: new Date(base),
          },
        ],
        routes: new Map([[conversationId, route()]]),
        hasMore: false,
      }),
      read: async () => {
        throw new Error('não usado')
      },
      requests: async () => [],
    },
    repository: {
      cancel: async () => {
        throw new Error('não usado')
      },
      withdrawConversation: async (...args) => {
        calls.push(args)
        if (opts.failure) throw opts.failure
        return {
          conversation: header({ workflowStatus: 'resolved', lastMessageSequence: 1 }),
          route: route(),
        }
      },
    },
    clock: () => new Date(base),
  })
  return { service, permissions, calls }
}

describe('GuardianHelpService.withdraw', () => {
  test('confere communicate, repassa o estado visto e devolve o resumo resolvido', async () => {
    const h = setup()
    const summary = await h.service.withdraw(actor, profileId, conversationId, { expected })
    expect(h.permissions).toEqual(['communicate'])
    expect(h.calls).toHaveLength(1)
    const [id, seen, by, at, authority] = h.calls[0] as [
      string,
      typeof expected,
      { kind: string; id: string },
      Date,
      { profileId: string; permission: string; authorizationVersion: number },
    ]
    expect(id).toBe(conversationId)
    expect(seen).toEqual(expected)
    expect(by).toEqual({ kind: 'guardian', id: actor.userId })
    expect(at.getTime()).toBe(base)
    expect(authority.profileId).toBe(profileId)
    expect(authority.permission).toBe('communicate')
    expect(summary.workflowStatus).toBe('resolved')
    expect(summary.withdrawable).toBe(false)
    expect(GuardianConversationSummarySchema.safeParse(summary).success).toBe(true)
  })

  test('corpo fora do contrato é 400 antes do Auth e do banco', async () => {
    const h = setup()
    for (const body of [
      undefined,
      {},
      { expected: { lastMessageSequence: -1, workflowStatus: 'waiting_teacher' } },
      { expected: { ...expected, extra: 1 } },
      { expected, profileId },
    ])
      await expect(
        h.service.withdraw(actor, profileId, conversationId, body),
      ).rejects.toBeInstanceOf(ValidationError)
    expect(h.permissions).toEqual([])
    expect(h.calls).toEqual([])
  })

  test('sem communicate (ou outra criança) é 404; Auth fora é indisponível', async () => {
    const refused = setup({ allowed: false })
    await expect(
      refused.service.withdraw(actor, profileId, conversationId, { expected }),
    ).rejects.toBeInstanceOf(ContentNotFoundError)
    expect(refused.calls).toEqual([])
    const down = setup({ down: true })
    await expect(
      down.service.withdraw(actor, profileId, conversationId, { expected }),
    ).rejects.toBeInstanceOf(ParentAuthorityUnavailableError)
    expect(down.calls).toEqual([])
  })

  test('as recusas do repositório chegam com o código (409)', async () => {
    for (const [failure, code] of [
      [helpErrors.version(), 'HELP_VERSION_CONFLICT'],
      [helpErrors.state(), 'HELP_INVALID_STATE'],
    ] as const) {
      const h = setup({ failure })
      const error = await h.service.withdraw(actor, profileId, conversationId, { expected }).then(
        () => null,
        (cause: unknown) => cause as { code?: string },
      )
      expect(error?.code).toBe(code)
    }
  })
})

describe('resumo da conversa para o responsável (campos opcionais)', () => {
  test('preenche prévia, papel, curso, aula e withdrawable; leitor antigo não ganha nada', async () => {
    const h = setup()
    const page = await h.service.conversations(actor, profileId, 0)
    const [first, replied, old] = page.conversations
    expect(first).toMatchObject({
      lastMessagePreview: 'O contador não para',
      lastMessageRole: 'student',
      courseTitle: 'Desafio do Primeiro Jogo',
      lessonId,
      lessonLabel: 'aula 3',
      lastMessageSequence: 1,
      withdrawable: true,
    })
    // Sem rota (conversa anterior ao roteamento) ou com a equipe já respondendo: não cancela.
    expect(replied?.withdrawable).toBe(false)
    expect(old).toBeDefined()
    for (const key of [
      'lastMessagePreview',
      'lastMessageRole',
      'courseTitle',
      'lessonId',
      'lessonLabel',
      'lastMessageSequence',
      'withdrawable',
    ])
      expect(Object.hasOwn(old ?? {}, key)).toBe(false)
    for (const summary of page.conversations)
      expect(GuardianConversationSummarySchema.safeParse(summary).success).toBe(true)
  })
})
