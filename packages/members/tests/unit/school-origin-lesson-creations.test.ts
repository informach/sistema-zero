import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { SchoolOriginLessonCreationAccess } from '../../src/application/creations/school-origin-lesson-creation-access'
import { LearningExecutionService } from '../../src/application/learning/learning-execution.service'
import { SchoolOriginLessonCreationsService } from '../../src/application/school-access/school-origin-lesson-creations.service'
import type { Course, LessonWithContent } from '../../src/domain/course/course'
import {
  SchoolOriginCreationSourceRequiredError,
  SchoolOriginProfileNotAdmittedError,
} from '../../src/domain/creations/creation.errors'
import type { AuthorizedLessonCreationContext } from '../../src/domain/creations/lesson-creation-context'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'

/**
 * C3b: os rascunhos da aula em casa do perfil que a família assumiu da escola. A autorização só
 * passa a origem institucional já admitida, decidida pela fonte (nunca pelo navegador); o serviço
 * monta um pedido por operação, com a aula de origem, e nunca admite.
 */
async function rejection(work: Promise<unknown>) {
  try {
    await work
    return null
  } catch (error) {
    return error
  }
}
const profileId = randomUUID(),
  accountId = randomUUID(),
  blockId = randomUUID(),
  lessonId = randomUUID()
const homeActor = {
  kind: 'learner_profile' as const,
  actor: { userId: accountId, profileId, sessionId: randomUUID() },
  sessionExpiresAt: '2026-12-05T13:10:00.000Z',
}
const institutional = {
  kind: 'learner_profile' as const,
  profileId,
  creatorAccountSnapshotId: null,
  provenance: {
    kind: 'institution' as const,
    institutionId: randomUUID(),
    registrationId: randomUUID(),
  },
}
function request(actor: unknown = homeActor, options: { withoutLesson?: true } = {}) {
  return {
    purpose: 'lesson_creation_access_v1',
    actor,
    selection: {
      operation: 'read_own',
      tool: 'lesson-molda',
      blockId,
      ...(options.withoutLesson ? {} : { lessonId }),
    },
  }
}

describe('C3b: a autorização dos rascunhos da aula em casa', () => {
  function compose(options: { identity?: unknown; admitted?: boolean } = {}) {
    const calls: string[] = [],
      creation = {
        marker: 'creation-context',
        // Revisão do C3b: o contexto passa ao gravador marcado para nunca admitir.
        requirePriorAdmission: () => {
          calls.push('prior')
        },
      }
    const context = {
      identity: options.identity ?? institutional,
      selection: request().selection,
      creationContext: (operation: string) => {
        calls.push(`creation:${operation}`)
        return creation
      },
      assertCurrent: () => {
        calls.push('current')
        return 0
      },
    } as unknown as AuthorizedLessonCreationContext
    const access = new SchoolOriginLessonCreationAccess({
      inner: {
        authorize: async () => {
          calls.push('inner')
          return context
        },
      },
      admission: {
        assertAdmitted: async (received) => {
          calls.push(received === (creation as unknown) ? 'admission' : 'admission:other')
          if (options.admitted === false) throw new SchoolOriginProfileNotAdmittedError()
        },
      },
    })
    return { access, calls, context }
  }

  test('a origem institucional admitida passa, com a admissão lida antes de devolver', async () => {
    const { access, calls, context } = compose()
    expect(await access.authorize(request())).toBe(context)
    // Revisão do C3b: o contexto é marcado para nunca admitir antes de ler a admissão.
    expect(calls).toEqual(['inner', 'creation:read_own', 'prior', 'admission', 'current'])
  })

  test('o perfil criado pela família recusa com o código, sem ler a admissão', async () => {
    const { access, calls } = compose({
      identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: accountId },
    })
    expect(await rejection(access.authorize(request()))).toBeInstanceOf(
      SchoolOriginCreationSourceRequiredError,
    )
    expect(calls).toEqual(['inner'])
  })

  test('sem admissão, recusa (o caminho de casa nunca admite)', async () => {
    const { access } = compose({ admitted: false })
    expect(await rejection(access.authorize(request()))).toBeInstanceOf(
      SchoolOriginProfileNotAdmittedError,
    )
  })

  test('crachá, conta, outro perfil na fonte ou pedido sem a aula recusam antes ou depois da fonte', async () => {
    const badge = {
      kind: 'school_student',
      school: {
        purpose: 'school_learning_scope_v1',
        profileId,
        sessionId: randomUUID(),
        institutionId: randomUUID(),
      },
      sessionExpiresAt: '2026-12-05T13:10:00.000Z',
    }
    const adult = {
      kind: 'adult_account',
      accountId,
      sessionId: randomUUID(),
      sessionExpiresAt: '2026-12-05T13:10:00.000Z',
    }
    for (const input of [
      request(badge),
      request(adult),
      request(homeActor, { withoutLesson: true }),
    ]) {
      const { access, calls } = compose()
      expect(await rejection(access.authorize(input))).toBeInstanceOf(
        LearningIdentityUnavailableError,
      )
      expect(calls).toEqual([])
    }
    const other = compose({ identity: { ...institutional, profileId: randomUUID() } })
    expect(await rejection(other.access.authorize(request()))).toBeInstanceOf(
      LearningIdentityUnavailableError,
    )
    expect(other.calls).toEqual(['inner'])
  })
})

describe('C3b: o serviço dos rascunhos da aula em casa', () => {
  function compose() {
    const calls: Array<{ op: string; request: unknown; input?: unknown }> = []
    const result = (value: unknown) => ({
      result: value,
      privateAuthority: () => ({ identity: institutional, generationCreatedAt: 'g' }),
    })
    const record =
      (op: string, value: unknown = null) =>
      async (input: unknown, extra?: unknown) => {
        calls.push({ op, request: input, ...(extra === undefined ? {} : { input: extra }) })
        return result(value) as never
      }
    const service = new SchoolOriginLessonCreationsService({
      creations: {
        get: record('get'),
        download: record('download'),
        reserve: record('reserve', { reservation: { ok: true }, intent: null }),
        intent: record('intent', { state: 'expired', operationId: randomUUID() }),
        confirm: record('confirm', { result: { ok: true }, intent: null, retirement: null }),
        remove: record('remove', { result: { ok: true }, retirement: null }),
      },
    })
    return { service, calls }
  }
  const target = { actor: homeActor, tool: 'lesson-molda' as const, blockId, lessonId }

  test('cada operação monta o próprio pedido, com a aula de origem e a sessão do perfil', async () => {
    const { service, calls } = compose()
    expect(await service.read(target)).toEqual({ item: null })
    await service.download(target)
    await service.reserve(target, { pedido: 1 })
    await service.intent(target, randomUUID())
    await service.confirm(target, { prova: 1 })
    await service.remove(target, { baseRevision: 2, maxFormatVersion: 2 })
    expect(calls.map((call) => call.op)).toEqual([
      'get',
      'download',
      'reserve',
      'intent',
      'confirm',
      'remove',
    ])
    expect(
      calls.map(
        (call) => (call.request as { selection: { operation: string } }).selection.operation,
      ),
    ).toEqual([
      'read_own',
      'export_own',
      'reserve',
      'inspect_accepted',
      'confirm_accepted',
      'remove_own',
    ])
    for (const call of calls)
      expect(call.request).toMatchObject({
        purpose: 'lesson_creation_access_v1',
        actor: homeActor,
        selection: { tool: 'lesson-molda', blockId, lessonId },
      })
  })

  test('o crachá, a conta e o pedido sem a aula não entram', async () => {
    const { service, calls } = compose()
    const adult = {
      kind: 'adult_account',
      accountId,
      sessionId: randomUUID(),
      sessionExpiresAt: '2026-12-05T13:10:00.000Z',
    }
    expect(await rejection(service.read({ ...target, actor: adult } as never))).not.toBeNull()
    expect(
      await rejection(service.read({ ...target, lessonId: undefined } as never)),
    ).not.toBeNull()
    expect(calls).toEqual([])
  })
})

describe('C3b: a leitura da aula em casa diz qual escritor guarda os rascunhos', () => {
  const course = { id: randomUUID(), slug: 'jornada', audience: 'kids' } as Course
  function open(creator: string | null, admitted?: boolean) {
    const admissions: unknown[] = []
    const service = new LearningExecutionService({
      // Revisão do C3b: a admissão de casa lida pela sessão do perfil (só leitura).
      ...(admitted === undefined
        ? {}
        : {
            schoolOriginAdmission: {
              admitted: async (context: unknown) => {
                admissions.push(context)
                return admitted
              },
            },
          }),
      authorization: {
        lesson: async (_actor: unknown, _storage: unknown, id: string) => ({
          context: {
            kind: 'learner_profile',
            scope: { identity: { profileId, creatorAccountSnapshotId: creator } },
          },
          course,
          lesson: {
            id,
            courseId: course.id,
            isPublished: true,
            blocks: [],
          } as unknown as LessonWithContent,
          commerceAccessSource: null,
          privileged: false,
          assertCurrent: () => Date.now(),
        }),
      },
      progress: { read: async () => ({ completedLessonIds: [], modules: [] }) },
      view: { read: async (_context: unknown, item: LessonWithContent) => ({ id: item.id }) },
      content: { getStructure: async () => null },
      clock: () => new Date(),
    } as unknown as ConstructorParameters<typeof LearningExecutionService>[0])
    const home = {
      actor: { userId: profileId, accountId, privileged: false },
      storage: { resolve: async () => ({}) as never },
    }
    const result = service.open(home as never, course.slug, lessonId) as Promise<{
      lessonDraftSource?: string
    }>
    return result.then((view) => ({ view, admissions }))
  }

  test('o perfil de origem da escola já admitido usa o escritor canônico; o da família não recebe o campo', async () => {
    const school = await open(null, true)
    expect(school.view.lessonDraftSource).toBe('canonical')
    expect(school.admissions).toEqual([
      {
        kind: 'learner_profile',
        scope: { identity: { profileId, creatorAccountSnapshotId: null } },
      },
    ])
    const family = await open(accountId, true)
    expect('lessonDraftSource' in family.view).toBe(false)
    expect(family.admissions).toEqual([])
  })

  test('revisão do C3b: sem a admissão, o perfil da escola fica em preparo (nunca o escritor que recusaria)', async () => {
    expect((await open(null, false)).view.lessonDraftSource).toBe('school_origin_preparing')
    // Sem a porta montada, o mais restritivo.
    expect((await open(null)).view.lessonDraftSource).toBe('school_origin_preparing')
  })
})
