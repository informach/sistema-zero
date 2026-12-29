import { describe, expect, test } from 'bun:test'
import {
  canonicalGuardianSubjectContext,
  type GuardianSubjectContextFrame,
  type GuardianSubjectContextRequest,
  GuardianSubjectContextRequestSchema,
  GuardianSubjectContextSchema,
} from '@sistemazero/core/guardian-subject-context'
import { sha256Hex } from '@sistemazero/core/security'
import { ContentNotFoundError } from '../../src/domain/course/course.errors'
import { ParentAuthorityUnavailableError } from '../../src/domain/parent-controls/errors'
import { GuardianSubjectContext } from '../../src/domain/parent-controls/guardian-subject-context'

const id = (digit: string) =>
  `${digit.repeat(8)}-${digit.repeat(4)}-${digit.repeat(4)}-${digit.repeat(4)}-${digit.repeat(12)}`
const started = Date.parse('2026-12-03T12:00:00.000Z')
function request() {
  return GuardianSubjectContextRequestSchema.parse({
    purpose: 'guardian_subject_context_v1',
    operationId: id('1'),
    actor: { userId: id('2'), sessionId: id('3') },
    profileId: id('4'),
    action: 'write_controls',
    checkedAt: new Date(started).toISOString(),
    validUntil: new Date(started + 2000).toISOString(),
    sessionExpiresAt: new Date(started + 60000).toISOString(),
  })
}
/** Fonte de protocolo sintética; não representa prova Auth/SQL real. */
function frame(input: GuardianSubjectContextRequest, denied = false): GuardianSubjectContextFrame {
  const payload = {
    source: 'auth-guardian-subject-context-v1',
    request: input,
    decision: denied
      ? { state: 'denied' }
      : {
          state: 'resolved',
          profile: {
            profileId: input.profileId,
            creatorAccountSnapshotId: id('5'),
            status: 'active',
            admissionState: 'pending',
            detailsVersion: 1,
            createdAt: '2026-12-01T12:00:00.123456Z',
            custody: { kind: 'family_account', familyId: id('6') },
            registrationKind: 'custody',
          },
          authority: {
            kind: 'guardianship',
            permission: 'manage_consents',
            role: 'companion',
            authorizationVersion: 1,
            authorityDecisionRef: id('7'),
          },
        },
    checkedAt: input.checkedAt,
    validUntil: input.validUntil,
  }
  return GuardianSubjectContextSchema.parse({
    ...payload,
    snapshotHash: sha256Hex(canonicalGuardianSubjectContext(payload)),
  })
}

describe('contexto nominal da guarda atual', () => {
  test('preserva A distinto do autorizador B e a geração factual pending', async () => {
    const context = await GuardianSubjectContext.resolve(request(), {
      authority: { read: async (input) => frame(input) },
      clock: () => new Date(started),
    })
    context.assertAction('write_controls')
    expect(context.identity).toEqual({
      kind: 'learner_profile',
      profileId: id('4'),
      creatorAccountSnapshotId: id('5'),
    })
    expect(context.authorizerAccountId).toBe(id('2'))
    expect(context.authCreatedAtUTC6).toBe('2026-12-01T12:00:00.123456Z')
    expect(context.domain).toBe('parent_controls')
    const exposed = context.request
    Reflect.set(exposed.actor, 'userId', id('9'))
    expect(context.request.actor.userId).toBe(id('2'))
  })
  test('trocar operação no eco, mesmo com hash válido, é indisponibilidade', async () => {
    await expect(
      GuardianSubjectContext.resolve(request(), {
        clock: () => new Date(started),
        authority: { read: async (input) => frame({ ...input, operationId: id('9') }) },
      }),
    ).rejects.toBeInstanceOf(ParentAuthorityUnavailableError)
  })
  test('hash divergente e erro de transporte não expõem conteúdo privado', async () => {
    await expect(
      GuardianSubjectContext.resolve(request(), {
        clock: () => new Date(started),
        authority: { read: async (input) => ({ ...frame(input), snapshotHash: '0'.repeat(64) }) },
      }),
    ).rejects.toBeInstanceOf(ParentAuthorityUnavailableError)
    let failure: unknown
    try {
      await GuardianSubjectContext.resolve(request(), {
        clock: () => new Date(started),
        authority: {
          read: async () => {
            throw new Error('SQL params contato restrito')
          },
        },
      })
    } catch (error) {
      failure = error
    }
    expect(failure).toBeInstanceOf(ParentAuthorityUnavailableError)
    expect(JSON.stringify(failure)).not.toContain('contato restrito')
    expect(failure instanceof Error && failure.cause).toBeUndefined()
  })
  test('negação comprovada difere de fonte indisponível', async () => {
    await expect(
      GuardianSubjectContext.resolve(request(), {
        clock: () => new Date(started),
        authority: { read: async (input) => frame(input, true) },
      }),
    ).rejects.toBeInstanceOf(ContentNotFoundError)
    await expect(
      GuardianSubjectContext.resolve(request(), {
        clock: () => new Date(started),
        authority: {
          read: async () => {
            throw new ContentNotFoundError('Rota ausente')
          },
        },
      }),
    ).rejects.toBeInstanceOf(ParentAuthorityUnavailableError)
  })
  test('recuo observado dentro da RPC encerra contexto mesmo após relógio recuperar', async () => {
    let now = started
    await expect(
      GuardianSubjectContext.resolve(request(), {
        clock: () => new Date(now),
        authority: {
          read: async (input, window) => {
            now = started + 30
            window.clock()
            now = started + 20
            try {
              window.clock()
            } catch {
              /* Fonte sintética tenta ocultar erro; o latch deve resistir. */
            }
            now = started + 40
            return frame(input)
          },
        },
      }),
    ).rejects.toBeInstanceOf(ParentAuthorityUnavailableError)
  })
  test('prazo original e ação exata não podem reabrir após recusa', async () => {
    let now = started
    const deps = {
      clock: () => new Date(now),
      authority: { read: async (input: GuardianSubjectContextRequest) => frame(input) },
    }
    const expired = await GuardianSubjectContext.resolve(request(), deps)
    now += 2000
    expect(() => expired.assertCurrent()).toThrow(ParentAuthorityUnavailableError)
    now = started
    expect(() => expired.assertCurrent()).toThrow(ParentAuthorityUnavailableError)
    const wrongAction = await GuardianSubjectContext.resolve(request(), deps)
    expect(() => wrongAction.assertAction('read_controls')).toThrow(ParentAuthorityUnavailableError)
    expect(() => wrongAction.assertAction('write_controls')).toThrow(
      ParentAuthorityUnavailableError,
    )
  })
})
