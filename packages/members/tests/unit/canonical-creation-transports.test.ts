/**
 * Virada, lote V5: os transportes canônicos de todo sujeito ficam escuros antes da V7. Pela borda
 * real do Members (o `onError` global), toda rota nova recusa com a semântica do V1 fora de
 * `canonical`: `legacy` é 409 `CREATION_REOPEN_REQUIRED` (o V1 serve) e `frozen` é 503
 * `CREATION_SOURCE_MIGRATING` com `retry-after` e o marcador da pausa planejada. A exceção é o
 * canário: o perfil da escola nos rascunhos da aula segue a regra do C3b em qualquer modo.
 */
import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { type AnyElysia, Elysia } from 'elysia'
import { CanonicalLessonCreationAccess } from '../../src/application/creations/canonical-lesson-creation-access'
import { LearningExecutionService } from '../../src/application/learning/learning-execution.service'
import type { Course, LessonWithContent } from '../../src/domain/course/course'
import { canonicalCreationSourceRefusal } from '../../src/domain/creations/canonical-creation-source'
import {
  CreationReopenRequiredError,
  CreationSourceMigratingError,
} from '../../src/domain/creations/creation.errors'
import type { AuthorizedLessonCreationContext } from '../../src/domain/creations/lesson-creation-context'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import type { CreationSourceMode } from '../../src/domain/ports/creation-source-mode.port'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import {
  NATIVE_FREE_CREATIONS_SMALL_BODY_BYTES,
  NATIVE_FREE_PINTA_PROOF_BODY_BYTES,
  nativeFreeCreationsBodyLimit,
} from '../../src/interfaces/http/native-free-creations-body-limit'
import { canonicalLessonCreationsRoutes } from '../../src/interfaces/http/routes/canonical-lesson-creations.routes'
import {
  type CanonicalPintaCausalRoutesDeps,
  canonicalPintaCausalRoutes,
} from '../../src/interfaces/http/routes/canonical-pinta-causal.routes'
import { nativeFreeCreationsRoutes } from '../../src/interfaces/http/routes/native-free-creations.routes'
import { buildApp } from '../helpers'
import {
  NATIVE_FREE_ID,
  nativeFreeActors,
  nativeFreeTransportFixture,
} from '../support/native-free-creations-transport-fixture'

async function rejection(work: Promise<unknown>) {
  try {
    await work
    return null
  } catch (error) {
    return error
  }
}
const TOKEN = 'canonical-transport-test-token'
function post(
  app: { handle(request: Request): Promise<Response> },
  path: string,
  body: unknown,
  token = TOKEN,
) {
  return app.handle(
    new Request(`http://members${path}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-internal-token': token,
        'x-consumer-id': 'member-shell',
      },
      body: JSON.stringify(body),
    }),
  )
}
/**
 * O servidor de verdade já monta as rotas da aula com o token dele; aqui elas ficam sozinhas, com o
 * mesmo `onError` global da borda.
 */
function isolated(routes: AnyElysia) {
  return new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const mapped = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
      set.status = mapped.status
      if (mapped.headers) for (const [k, v] of Object.entries(mapped.headers)) set.headers[k] = v
      return mapped.body
    })
    .use(routes)
}
async function code(response: Response) {
  const body = (await response.json()) as { error?: { code?: string } }
  return body.error?.code
}

describe('a regra única da fonte (domínio)', () => {
  test('só `canonical` passa; legacy pede para reabrir pelo V1; frozen é a pausa', () => {
    expect(canonicalCreationSourceRefusal('canonical')).toBeNull()
    expect(canonicalCreationSourceRefusal('legacy')).toBeInstanceOf(CreationReopenRequiredError)
    expect(canonicalCreationSourceRefusal('frozen')).toBeInstanceOf(CreationSourceMigratingError)
  })
})

describe('NativeFree montado e escuro', () => {
  function fixture() {
    const f = nativeFreeTransportFixture()
    const app = buildApp().app.use(nativeFreeCreationsRoutes({ ...f.deps, internalToken: TOKEN }))
    return { ...f, app }
  }
  const list = { tool: 'studio', catalogAudience: 'kids' }

  test('legacy: 409 CREATION_REOPEN_REQUIRED antes de qualquer trabalho, nos dois sujeitos', async () => {
    const f = fixture()
    f.source.mode = 'legacy'
    for (const [kind, actor, audience] of [
      ['learner', nativeFreeActors.learner, 'kids'],
      ['adult', nativeFreeActors.adult, 'adult'],
    ] as const) {
      const response = await post(f.app, `/members/internal/free-creations/${kind}/list`, {
        actor,
        input: { ...list, catalogAudience: audience },
      })
      expect(response.status).toBe(409)
      const body = (await response.json()) as {
        error: { code: string }
        details?: { creationSource?: string }
      }
      expect(body.error.code).toBe('CREATION_REOPEN_REQUIRED')
      // Lote V6: o cliente volta ao V1 pela recusa (`legacy`).
      expect(body.details?.creationSource).toBe('legacy')
      expect(response.headers.get('retry-after')).toBeNull()
    }
    const inspect = await post(f.app, '/members/internal/free-creations/learner/inspect', {
      actor: nativeFreeActors.learner,
      input: {
        resource: { kind: 'free_tool', tool: 'pinta' },
        operation: 'inspect',
        catalogAudience: 'kids',
      },
    })
    expect(inspect.status).toBe(409)
    expect(f.calls).toEqual([])
  })

  test('frozen: 503 da pausa com retry-after e o marcador, sem trabalho', async () => {
    const f = fixture()
    f.source.mode = 'frozen'
    const response = await post(f.app, '/members/internal/free-creations/learner/list', {
      actor: nativeFreeActors.learner,
      input: list,
    })
    expect(response.status).toBe(503)
    expect(await code(response)).toBe('CREATION_SOURCE_MIGRATING')
    expect(response.headers.get('retry-after')).toBe('30')
    expect(response.headers.get('x-sz-planned-pause')).toBe('creation-source')
    expect(f.calls).toEqual([])
  })

  test('canonical: o comando chega ao serviço', async () => {
    const f = fixture()
    const response = await post(f.app, '/members/internal/free-creations/learner/list', {
      actor: nativeFreeActors.learner,
      input: list,
    })
    expect(response.status).toBe(200)
    expect(f.calls.map((call) => call.operation)).toEqual(['list'])
  })

  test('a origem é conferida antes do modo: token errado não lê a fonte', async () => {
    const f = fixture()
    f.source.mode = 'legacy'
    const response = await post(
      f.app,
      '/members/internal/free-creations/learner/list',
      { actor: nativeFreeActors.learner, input: list },
      'outro-token',
    )
    expect(response.status).toBe(401)
    expect(f.source.reads).toBe(0)
  })
})

describe('Pinta causal canônico montado e escuro', () => {
  function fixture(mode: CreationSourceMode) {
    const calls: string[] = []
    const stub =
      (name: string) =>
      async (..._args: unknown[]) => {
        calls.push(name)
        return { result: { name }, readReceipt: null }
      }
    const causal = {
      page: stub('page'),
      archivePage: stub('archivePage'),
      galleryPage: stub('galleryPage'),
      item: stub('item'),
      archiveItem: stub('archiveItem'),
      galleryItem: stub('galleryItem'),
      backfillTicket: stub('backfillTicket'),
      backfillAttest: stub('backfillAttest'),
      reserve: stub('reserve'),
      status: stub('status'),
      member: stub('member'),
      attest: stub('attest'),
      abort: stub('abort'),
      commit: stub('commit'),
    } as unknown as CanonicalPintaCausalRoutesDeps['causal']
    const app = buildApp().app.use(
      canonicalPintaCausalRoutes({
        internalToken: TOKEN,
        source: { mode: async () => mode },
        causal,
      }),
    )
    return { app, calls }
  }
  const page = { actor: nativeFreeActors.learner, input: { catalogAudience: 'kids', reader: 9 } }

  test('legacy e frozen recusam com a semântica do V1; canonical despacha cada modo', async () => {
    const legacy = fixture('legacy')
    const refused = await post(
      legacy.app,
      '/members/internal/free-creations/learner/pinta/graph/page',
      page,
    )
    expect(refused.status).toBe(409)
    expect(await code(refused)).toBe('CREATION_REOPEN_REQUIRED')
    const frozen = fixture('frozen')
    const paused = await post(
      frozen.app,
      '/members/internal/free-creations/learner/pinta/units/status',
      {
        actor: nativeFreeActors.learner,
        input: { catalogAudience: 'kids', opId: randomUUID() },
      },
    )
    expect(paused.status).toBe(503)
    expect(paused.headers.get('retry-after')).toBe('30')
    expect([...legacy.calls, ...frozen.calls]).toEqual([])

    const open = fixture('canonical')
    for (const [path, body] of [
      ['graph/page', page],
      [
        'graph/page',
        { actor: nativeFreeActors.learner, input: { catalogAudience: 'kids', mode: 'gallery' } },
      ],
      [
        'graph/item',
        {
          actor: nativeFreeActors.learner,
          input: { catalogAudience: 'kids', itemId: 'a1', revision: 2, mode: 'gallery' },
        },
      ],
      [
        'units/commit',
        { actor: nativeFreeActors.learner, input: { catalogAudience: 'kids', opId: randomUUID() } },
      ],
    ] as const) {
      const response = await post(
        open.app,
        `/members/internal/free-creations/learner/pinta/${path}`,
        body,
      )
      expect(response.status).toBe(200)
    }
    expect(open.calls).toEqual(['page', 'galleryPage', 'galleryItem', 'commit'])
  })

  test('o ator tem de corresponder ao caminho (o adulto não usa o caminho do perfil)', async () => {
    const open = fixture('canonical')
    const response = await post(
      open.app,
      '/members/internal/free-creations/learner/pinta/graph/page',
      {
        actor: nativeFreeActors.adult,
        input: { catalogAudience: 'adult', reader: 9 },
      },
    )
    expect(response.status).toBe(400)
    expect(open.calls).toEqual([])
  })

  test('o teto do corpo: as provas do Pinta no teto delas, o resto pequeno', () => {
    expect(
      nativeFreeCreationsBodyLimit('/members/internal/free-creations/adult/pinta/units/attest'),
    ).toBe(NATIVE_FREE_PINTA_PROOF_BODY_BYTES)
    expect(
      nativeFreeCreationsBodyLimit(
        '/members/internal/free-creations/learner/pinta/backfill/attest',
      ),
    ).toBe(NATIVE_FREE_PINTA_PROOF_BODY_BYTES)
    expect(
      nativeFreeCreationsBodyLimit('/members/internal/free-creations/learner/pinta/graph/item'),
    ).toBe(NATIVE_FREE_CREATIONS_SMALL_BODY_BYTES)
    expect(
      nativeFreeCreationsBodyLimit('/members/internal/free-creations/learner/pinta/unknown'),
    ).toBeUndefined()
  })
})

describe('a autorização dos rascunhos da aula para todo sujeito', () => {
  const profileId = randomUUID(),
    accountId = randomUUID(),
    blockId = randomUUID(),
    lessonId = randomUUID()
  const learner = {
    kind: 'learner_profile' as const,
    actor: { userId: accountId, profileId, sessionId: randomUUID() },
    sessionExpiresAt: '2026-12-05T13:10:00.000Z',
  }
  const adult = {
    kind: 'adult_account' as const,
    accountId,
    sessionId: randomUUID(),
    sessionExpiresAt: '2026-12-05T13:10:00.000Z',
  }
  const identities = {
    institutional: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: null },
    family: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: accountId },
    adult: { kind: 'adult_account', accountId },
  } as const
  function request(actor: unknown) {
    return {
      purpose: 'lesson_creation_access_v1',
      actor,
      selection: { operation: 'read_own', tool: 'lesson-pinta', blockId, lessonId },
    }
  }
  function compose(identity: unknown, mode: CreationSourceMode) {
    const calls: string[] = [],
      creation = {
        requirePriorAdmission: () => calls.push('prior'),
        requireCanonicalSource: () => calls.push('canonical-source'),
      }
    const context = {
      identity,
      selection: request(learner).selection,
      creationContext: () => creation,
      assertCurrent: () => 0,
    } as unknown as AuthorizedLessonCreationContext
    const access = new CanonicalLessonCreationAccess({
      inner: {
        authorize: async () => {
          calls.push('inner')
          return context
        },
      },
      admission: {
        assertAdmitted: async () => {
          calls.push('admission')
        },
      },
      source: {
        mode: async () => {
          calls.push(`mode:${mode}`)
          return mode
        },
      },
    })
    return { access, calls, context }
  }

  test('o canário: o perfil da escola segue o C3b em qualquer modo, sem ler a fonte', async () => {
    for (const mode of ['legacy', 'frozen', 'canonical'] as const) {
      const { access, calls, context } = compose(identities.institutional, mode)
      expect(await access.authorize(request(learner))).toBe(context)
      expect(calls).toEqual(['inner', 'prior', 'admission'])
    }
  })

  test('a família e o adulto ganham a marca e só passam com `canonical`', async () => {
    for (const [identity, actor] of [
      [identities.family, learner],
      [identities.adult, adult],
    ] as const) {
      const legacy = compose(identity, 'legacy')
      expect(await rejection(legacy.access.authorize(request(actor)))).toBeInstanceOf(
        CreationReopenRequiredError,
      )
      expect(legacy.calls).toEqual(['inner', 'canonical-source', 'mode:legacy'])
      const frozen = compose(identity, 'frozen')
      expect(await rejection(frozen.access.authorize(request(actor)))).toBeInstanceOf(
        CreationSourceMigratingError,
      )
      const open = compose(identity, 'canonical')
      expect(await open.access.authorize(request(actor))).toBe(open.context)
      expect(open.calls).toEqual(['inner', 'canonical-source', 'mode:canonical'])
    }
  })

  test('o crachá, a falta da aula e um sujeito trocado não entram', async () => {
    const school = compose(identities.family, 'canonical')
    expect(
      await rejection(
        school.access.authorize({
          ...request(learner),
          selection: { ...request(learner).selection, lessonId: undefined },
        }),
      ),
    ).toBeInstanceOf(LearningIdentityUnavailableError)
    const swapped = compose(identities.adult, 'canonical')
    expect(await rejection(swapped.access.authorize(request(learner)))).toBeInstanceOf(
      LearningIdentityUnavailableError,
    )
    expect(school.calls).toEqual([])
  })
})

describe('as rotas dos rascunhos da aula para todo sujeito', () => {
  const blockId = randomUUID(),
    lessonId = randomUUID()
  const base = `/members/internal/lesson-creations/lesson-studio/${blockId}`

  test('sem o serviço montado: 424; o adulto e o perfil entram; o crachá não', async () => {
    const calls: unknown[] = []
    const app = isolated(
      canonicalLessonCreationsRoutes({
        internalToken: TOKEN,
        service: {
          read: async (target) => {
            calls.push(target)
            return { item: null }
          },
          download: async () => ({}) as never,
          reserve: async () => ({}) as never,
          intent: async () => ({}) as never,
          confirm: async () => ({}) as never,
          remove: async () => ({}) as never,
        },
      }),
    )
    // Os dois atores da fixture têm o mesmo sujeito (o perfil e a conta com o mesmo UUID).
    for (const actor of [nativeFreeActors.learner, nativeFreeActors.adult]) {
      const response = await post(app, `${base}/read`, {
        actor,
        subjectId: NATIVE_FREE_ID,
        lessonId,
      })
      expect(response.status).toBe(200)
    }
    expect(calls).toHaveLength(2)
    // O sujeito do corpo (o campo do limite da borda) tem de ser o do ator.
    const swapped = await post(app, `${base}/read`, {
      actor: nativeFreeActors.adult,
      subjectId: randomUUID(),
      lessonId,
    })
    expect(swapped.status).toBe(400)
    expect(calls).toHaveLength(2)
    const badge = await post(app, `${base}/read`, {
      actor: {
        kind: 'school_student',
        school: { profileId: randomUUID() },
        sessionExpiresAt: '2026-12-05T13:10:00.000Z',
      },
      subjectId: randomUUID(),
      lessonId,
    })
    expect(badge.status).toBe(400)
    const empty = isolated(canonicalLessonCreationsRoutes({ internalToken: TOKEN }))
    const unavailable = await post(empty, `${base}/read`, {
      actor: nativeFreeActors.adult,
      subjectId: NATIVE_FREE_ID,
      lessonId,
    })
    expect(unavailable.status).toBe(424)
  })
})

describe('lessonDraftSource para todo sujeito', () => {
  const course = { id: randomUUID(), slug: 'jornada', audience: 'kids' } as Course
  const profileId = randomUUID(),
    accountId = randomUUID(),
    lessonId = randomUUID()
  function open(input: {
    creator: string | null
    kind?: 'learner_profile' | 'adult_account'
    mode?: CreationSourceMode | 'fails'
    gate?: false
  }) {
    const reads: string[] = []
    const service = new LearningExecutionService({
      schoolOriginAdmission: { admitted: async () => true },
      ...(input.gate === false
        ? {}
        : {
            creationSourceGate: {
              mode: async () => {
                reads.push('mode')
                if (input.mode === 'fails') throw new Error('banco fora do ar')
                return input.mode ?? 'legacy'
              },
            },
          }),
      authorization: {
        lesson: async (_actor: unknown, _storage: unknown, id: string) => ({
          context:
            input.kind === 'adult_account'
              ? { kind: 'adult_account', accountId }
              : {
                  kind: 'learner_profile',
                  scope: { identity: { profileId, creatorAccountSnapshotId: input.creator } },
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
    return (
      service.open(home as never, course.slug, lessonId) as Promise<{ lessonDraftSource?: string }>
    ).then((view) => ({ view, reads }))
  }

  test('legacy: a família e o adulto sem o campo, como hoje', async () => {
    const family = await open({ creator: accountId, mode: 'legacy' })
    expect('lessonDraftSource' in family.view).toBe(false)
    const adult = await open({ creator: null, kind: 'adult_account', mode: 'legacy' })
    expect('lessonDraftSource' in adult.view).toBe(false)
  })

  test('canonical: `canonical_subject` (lote V6, distinto do `canonical` da escola); frozen: `migrating`', async () => {
    for (const input of [
      { creator: accountId, mode: 'canonical' as const },
      { creator: null, kind: 'adult_account' as const, mode: 'canonical' as const },
    ]) {
      const opened = await open(input)
      expect(opened.view.lessonDraftSource).toBe('canonical_subject')
      expect(opened.reads).toEqual(['mode'])
    }
    expect(
      (await open({ creator: null, kind: 'adult_account', mode: 'frozen' })).view.lessonDraftSource,
    ).toBe('migrating')
    expect((await open({ creator: accountId, mode: 'frozen' })).view.lessonDraftSource).toBe(
      'migrating',
    )
    const failed = await open({ creator: accountId, mode: 'fails' })
    expect('lessonDraftSource' in failed.view).toBe(false)
    const unmounted = await open({ creator: accountId, gate: false })
    expect('lessonDraftSource' in unmounted.view).toBe(false)
  })

  test('o canário: o perfil da escola segue o C3b, sem ler a fonte', async () => {
    for (const mode of ['legacy', 'frozen', 'canonical'] as const) {
      const school = await open({ creator: null, mode })
      expect(school.view.lessonDraftSource).toBe('canonical')
      expect(school.reads).toEqual([])
    }
  })
})
