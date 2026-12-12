import { describe, expect, test } from 'bun:test'
import { ForbiddenError } from '@sistemazero/core/http'
import {
  LESSON_INVESTIGATIONS_PER_PROFILE_MAX,
  LESSON_INVESTIGATIONS_RECENT_LIMIT,
} from '@sistemazero/core/learning/lesson-learner-investigations'
import { Elysia } from 'elysia'
import { GetGuardianLessonNotesService } from '../../src/application/guardians/get-guardian-lesson-notes.service'
import type { NativeLearningExecutionRequest } from '../../src/application/learning/learning-execution-request'
import type { AuthorizedLearningLesson } from '../../src/application/learning/learning-lesson-authorization'
import {
  type InvestigationLearner,
  LessonInvestigationsService,
} from '../../src/application/learning/lesson-learner-investigations.service'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { guardianProgressRoutes } from '../../src/interfaces/http/routes/guardian-progress.routes'
import { InMemoryLessonInvestigationRepository } from '../fakes/lesson-learner-investigations-in-memory'
import { InMemoryLessonLearnerNoteRepository } from '../fakes/lesson-learner-notes-in-memory'

// O diário de testes do Inventor na conta (11/12/2026): cada teste pelo id da tela, a parte que
// saiu da aula vira nula, o teto por perfil, os recentes com os números e a leitura do responsável.

const PERFIL = '0b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e'
const OUTRO = '1b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e'
const CONTA = '2b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e'
const AULA = '3b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e'
const OUTRA_AULA = '8b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e'
const PARTE = '4b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e'
const PARTE_QUE_SAIU = '5b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e'
const TESTE = '6b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e'
const TESTE_2 = '7b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e'

const casa = { actor: {}, storage: {} } as unknown as NativeLearningExecutionRequest
const escola = {
  actor: { kind: 'school_student' },
  storage: {},
  source: {},
} as unknown as NativeLearningExecutionRequest

const teste = {
  sectionId: PARTE,
  caso: 'Drone com velocidade 6',
  esperava: 'Parar na parede',
  hipotese: '  Com 6 ele pula a parede  ',
  rotulo: 'vou-verificar',
  mudanca: 'Conferi antes de andar',
  resultado: '',
  estado: 'aberta',
}

function scope(
  options: { profileId?: string; adult?: boolean; privileged?: boolean; current?: boolean } = {},
  lessonId = AULA,
) {
  return {
    context: options.adult
      ? { kind: 'adult_account', accountId: CONTA }
      : {
          kind: 'learner_profile',
          scope: {
            identity: {
              kind: 'learner_profile',
              profileId: options.profileId ?? PERFIL,
              creatorAccountSnapshotId: CONTA,
            },
          },
        },
    lesson: { id: lessonId },
    course: {},
    privileged: options.privileged ?? false,
    commerceAccessSource: null,
    assertCurrent() {
      if (options.current === false) throw new Error('janela vencida')
      return 0
    },
  } as unknown as AuthorizedLearningLesson
}

function service(
  options: Parameters<typeof scope>[0] & { learner?: InvestigationLearner } = {},
  investigations = new InMemoryLessonInvestigationRepository(),
) {
  const actions: string[] = []
  let now = new Date('2026-12-11T12:00:00.000Z')
  const diario = new LessonInvestigationsService({
    lessons: {
      async authorizeLesson(_request, lessonId, action) {
        actions.push(`${action}:${lessonId}`)
        return scope(options, lessonId)
      },
    },
    content: {
      getStructure: async () => ({
        revision: 'r1',
        sections: [{ id: PARTE, title: 'Conferir antes de andar' }] as never,
      }),
    },
    investigations,
    clock: () => now,
    ...(options.learner ? { learner: options.learner } : {}),
  })
  return {
    investigations,
    actions,
    diario,
    later(ms = 60_000) {
      now = new Date(now.getTime() + ms)
    },
  }
}

describe('a aula grava e lê os testes do diário do Inventor, na conta', () => {
  test('grava pelo id da tela; gravar de novo troca o teste e mantém o início', async () => {
    const { diario, investigations, actions, later } = service()
    const primeiro = await diario.write(casa, AULA, TESTE, teste)
    expect(primeiro.investigation).toEqual({
      id: TESTE,
      lessonId: AULA,
      sectionId: PARTE,
      caso: 'Drone com velocidade 6',
      esperava: 'Parar na parede',
      hipotese: 'Com 6 ele pula a parede',
      rotulo: 'vou-verificar',
      mudanca: 'Conferi antes de andar',
      resultado: '',
      estado: 'aberta',
      spoken: false,
      createdAt: '2026-12-11T12:00:00.000Z',
      updatedAt: '2026-12-11T12:00:00.000Z',
    })
    later()
    const trocado = await diario.write(casa, AULA, TESTE, {
      ...teste,
      resultado: 'Parou na parede.',
      estado: 'confirmada',
      spoken: true,
    })
    expect(trocado.investigation).toMatchObject({
      resultado: 'Parou na parede.',
      estado: 'confirmada',
      spoken: true,
      createdAt: '2026-12-11T12:00:00.000Z',
      updatedAt: '2026-12-11T12:01:00.000Z',
    })
    expect(investigations.rows).toHaveLength(1)
    expect(investigations.rows[0]?.profileId).toBe(PERFIL)
    const lidos = await diario.list(casa, AULA)
    expect(lidos).toEqual({ lessonId: AULA, investigations: [trocado.investigation] })
    // Gravar pede a aula liberada para continuar; ler, só para abrir.
    expect(actions).toEqual([`continue:${AULA}`, `continue:${AULA}`, `read:${AULA}`])
  })

  test('a parte que saiu da aula vira nula; o início vem do aparelho, nunca no futuro', async () => {
    const { diario } = service()
    const semParte = await diario.write(casa, AULA, TESTE, {
      ...teste,
      sectionId: PARTE_QUE_SAIU,
      createdAt: '2026-12-10T09:30:00.000Z',
    })
    expect(semParte.investigation.sectionId).toBe(null)
    expect(semParte.investigation.createdAt).toBe('2026-12-10T09:30:00.000Z')
    expect(semParte.investigation.updatedAt).toBe('2026-12-11T12:00:00.000Z')
    const futuro = await diario.write(casa, AULA, TESTE_2, {
      ...teste,
      sectionId: null,
      createdAt: '2027-01-01T00:00:00.000Z',
    })
    expect(futuro.investigation.sectionId).toBe(null)
    expect(futuro.investigation.createdAt).toBe('2026-12-11T12:00:00.000Z')
  })

  test('a forma é a do core: id, hipótese, rótulo, estado e campo a mais', async () => {
    const { diario, investigations, actions } = service()
    for (const [id, input] of [
      ['nao-e-uuid', teste],
      [TESTE, { ...teste, hipotese: '   ' }],
      [TESTE, { ...teste, hipotese: 'x'.repeat(281) }],
      [TESTE, { ...teste, caso: 'x'.repeat(281) }],
      [TESTE, { ...teste, rotulo: 'acho' }],
      [TESTE, { ...teste, estado: 'fechada' }],
      [TESTE, { ...teste, createdAt: 'ontem' }],
      [TESTE, { ...teste, profileId: OUTRO }],
    ] as const)
      await expect(diario.write(casa, AULA, id, input)).rejects.toMatchObject({
        code: 'VALIDATION_ERROR',
      })
    expect(investigations.rows).toEqual([])
    expect(actions).toEqual([])
  })

  test('o id de outro perfil ou de outra aula não é trocado', async () => {
    const investigations = new InMemoryLessonInvestigationRepository()
    await service({ profileId: OUTRO }, investigations).diario.write(casa, AULA, TESTE, teste)
    const { diario } = service({}, investigations)
    await expect(diario.write(casa, AULA, TESTE, teste)).rejects.toMatchObject({
      code: 'LESSON_INVESTIGATION_TAKEN',
    })
    await diario.write(casa, AULA, TESTE_2, teste)
    await expect(diario.write(casa, OUTRA_AULA, TESTE_2, teste)).rejects.toMatchObject({
      code: 'LESSON_INVESTIGATION_TAKEN',
    })
    expect(
      investigations.rows.map((row) => [row.id, row.profileId, row.lessonId, row.hipotese]),
    ).toEqual([
      [TESTE, OUTRO, AULA, 'Com 6 ele pula a parede'],
      [TESTE_2, PERFIL, AULA, 'Com 6 ele pula a parede'],
    ])
  })

  test('o adulto, a prévia da equipe e o tablet da escola não gravam; a leitura vem vazia', async () => {
    for (const options of [{ adult: true }, { privileged: true }]) {
      const { diario, investigations } = service(options)
      await expect(diario.write(casa, AULA, TESTE, teste)).rejects.toBeInstanceOf(ForbiddenError)
      expect((await diario.list(casa, AULA)).investigations).toEqual([])
      expect(investigations.rows).toEqual([])
    }
    const { diario, actions } = service()
    await expect(diario.write(escola, AULA, TESTE, teste)).rejects.toBeInstanceOf(ForbiddenError)
    await expect(diario.list(escola, AULA)).rejects.toBeInstanceOf(ForbiddenError)
    // O padrão da leitura do perfil todo também recusa o crachá antes de ler a identidade.
    await expect(diario.recent(escola)).rejects.toBeInstanceOf(ForbiddenError)
    expect(actions).toEqual([])
  })

  test('a janela da autorização vencida não grava', async () => {
    const { diario, investigations } = service({ current: false })
    await expect(diario.write(casa, AULA, TESTE, teste)).rejects.toThrow('janela vencida')
    expect(investigations.rows).toEqual([])
  })

  test(`o perfil guarda até ${LESSON_INVESTIGATIONS_PER_PROFILE_MAX} testes: os mais antigos saem`, async () => {
    const investigations = new InMemoryLessonInvestigationRepository()
    const { diario, later } = service({}, investigations)
    const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
    for (let n = 0; n <= LESSON_INVESTIGATIONS_PER_PROFILE_MAX; n++) {
      await diario.write(casa, AULA, id(n), { ...teste, sectionId: null })
      later(1000)
    }
    // O irmão não perde nada com os testes do outro perfil.
    await service({ profileId: OUTRO }, investigations).diario.write(casa, AULA, TESTE, teste)
    const meus = investigations.rows.filter((row) => row.profileId === PERFIL)
    expect(meus).toHaveLength(LESSON_INVESTIGATIONS_PER_PROFILE_MAX)
    expect(meus.some((row) => row.id === id(0))).toBe(false)
    expect(meus.some((row) => row.id === id(LESSON_INVESTIGATIONS_PER_PROFILE_MAX))).toBe(true)
    expect(investigations.rows.filter((row) => row.profileId === OUTRO)).toHaveLength(1)
  })
})

describe('os testes recentes do perfil todo e os números do diário', () => {
  const titles = () => ({
    lessonTitle: '  O drone e a parede  ',
    courseTitle: 'Inventor de Jogos',
    courseSlug: 'inventor-de-jogos',
    sectionTitle: null,
  })
  const learner =
    (profileId: string | null, current = true): InvestigationLearner =>
    async () => ({
      profileId,
      assertCurrent() {
        if (!current) throw new Error('janela vencida')
      },
    })

  test('os mais novos primeiro, com a aula e o curso; os números contam tudo', async () => {
    const investigations = new InMemoryLessonInvestigationRepository(titles)
    const { diario, later } = service({ learner: learner(PERFIL) }, investigations)
    await diario.write(casa, AULA, TESTE, { ...teste, estado: 'confirmada' })
    later()
    await diario.write(casa, AULA, TESTE_2, teste)
    await service({ profileId: OUTRO }, investigations).diario.write(
      casa,
      AULA,
      '9b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e',
      { ...teste, estado: 'confirmada' },
    )
    const recentes = await diario.recent(casa)
    expect(recentes.totals).toEqual({ testes: 2, confirmadas: 1 })
    expect(recentes.investigations.map((item) => [item.id, item.estado])).toEqual([
      [TESTE_2, 'aberta'],
      [TESTE, 'confirmada'],
    ])
    expect(recentes.investigations[0]).toMatchObject({
      lessonId: AULA,
      lessonTitle: 'O drone e a parede',
      courseSlug: 'inventor-de-jogos',
    })
  })

  test(`a leitura traz até ${LESSON_INVESTIGATIONS_RECENT_LIMIT}; o adulto lê vazio; a janela vencida não responde`, async () => {
    const investigations = new InMemoryLessonInvestigationRepository(titles)
    const { diario, later } = service({ learner: learner(PERFIL) }, investigations)
    const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
    for (let n = 0; n < LESSON_INVESTIGATIONS_RECENT_LIMIT + 5; n++) {
      await diario.write(casa, AULA, id(n), teste)
      later(1000)
    }
    const recentes = await diario.recent(casa)
    expect(recentes.investigations).toHaveLength(LESSON_INVESTIGATIONS_RECENT_LIMIT)
    expect(recentes.totals.testes).toBe(LESSON_INVESTIGATIONS_RECENT_LIMIT + 5)
    expect(await service({ learner: learner(null) }, investigations).diario.recent(casa)).toEqual({
      investigations: [],
      totals: { testes: 0, confirmadas: 0 },
    })
    await expect(
      service({ learner: learner(PERFIL, false) }, investigations).diario.recent(casa),
    ).rejects.toThrow('janela vencida')
  })
})

describe('a criança da leitura do perfil todo vem da identidade da sessão', () => {
  test('a sessão adulta da conta lê o diário vazio, sem tocar no repositório', async () => {
    const adulto = {
      actor: {},
      storage: { resolve: async () => ({ kind: 'adult_account', accountId: CONTA }) },
    } as unknown as NativeLearningExecutionRequest
    const investigations = new InMemoryLessonInvestigationRepository()
    let reads = 0
    investigations.totals = async () => {
      reads++
      return { testes: 9, confirmadas: 9 }
    }
    expect(await service({}, investigations).diario.recent(adulto)).toEqual({
      investigations: [],
      totals: { testes: 0, confirmadas: 0 },
    })
    expect(reads).toBe(0)
  })
})

describe('o responsável lê os testes recentes com a guarda atual (read_progress)', () => {
  const actor = {
    userId: 'a1d2e3f4-5b6c-4d7e-8f90-1a2b3c4d5e6f',
    sessionId: 'b1d2e3f4-5b6c-4d7e-8f90-1a2b3c4d5e6f',
  }
  const now = new Date('2026-12-11T15:00:00.000Z')
  function reader(allowed: boolean, investigations?: InMemoryLessonInvestigationRepository) {
    const requests: unknown[] = []
    return {
      requests,
      reader: new GetGuardianLessonNotesService({
        clock: () => now,
        authority: {
          async authorize(request) {
            requests.push(request)
            return {
              ...request,
              allowed,
              authorizationVersion: allowed ? 1 : null,
              validUntil: new Date(now.getTime() + 1000).toISOString(),
            }
          },
        },
        notes: new InMemoryLessonLearnerNoteRepository(),
        ...(investigations ? { investigations } : {}),
      }),
    }
  }
  async function filled() {
    const investigations = new InMemoryLessonInvestigationRepository((_lessonId, sectionId) => ({
      lessonTitle: 'O drone e a parede',
      courseTitle: 'Inventor de Jogos',
      courseSlug: 'inventor-de-jogos',
      sectionTitle: sectionId ? 'Conferir antes de andar' : null,
    }))
    const base = {
      caso: 'Drone com velocidade 6',
      esperava: 'Parar na parede',
      hipotese: 'Com 6 ele pula a parede',
      mudanca: 'Conferi antes de andar',
      spoken: false,
      maxPerProfile: LESSON_INVESTIGATIONS_PER_PROFILE_MAX,
    }
    await investigations.upsert(PERFIL, AULA, TESTE, {
      ...base,
      sectionId: PARTE,
      rotulo: 'vou-verificar',
      resultado: 'Parou na parede.',
      estado: 'confirmada',
      createdAt: new Date('2026-12-10T10:00:00.000Z'),
      now: new Date('2026-12-10T10:00:00.000Z'),
    })
    await investigations.upsert(PERFIL, AULA, TESTE_2, {
      ...base,
      sectionId: null,
      rotulo: 'suponho',
      resultado: '',
      estado: 'aberta',
      createdAt: new Date('2026-12-11T10:00:00.000Z'),
      now: new Date('2026-12-11T10:00:00.000Z'),
    })
    await investigations.upsert(OUTRO, AULA, '9b6c2f8e-3d4a-4e5b-9c7d-1f2a3b4c5d6e', {
      ...base,
      sectionId: null,
      rotulo: 'sei',
      resultado: '',
      estado: 'aberta',
      createdAt: new Date('2026-12-11T11:00:00.000Z'),
      now: new Date('2026-12-11T11:00:00.000Z'),
    })
    return investigations
  }

  test('com a guarda: a aula, o curso, a parte, a hipótese e o resultado, do mais novo', async () => {
    const { reader: leitor, requests } = reader(true, await filled())
    expect(await leitor.investigations(actor, PERFIL)).toEqual({
      profileId: PERFIL,
      investigations: [
        {
          lessonId: AULA,
          lessonTitle: 'O drone e a parede',
          courseTitle: 'Inventor de Jogos',
          sectionTitle: null,
          caso: 'Drone com velocidade 6',
          hipotese: 'Com 6 ele pula a parede',
          rotulo: 'suponho',
          resultado: '',
          estado: 'aberta',
          updatedAt: '2026-12-11T10:00:00.000Z',
        },
        {
          lessonId: AULA,
          lessonTitle: 'O drone e a parede',
          courseTitle: 'Inventor de Jogos',
          sectionTitle: 'Conferir antes de andar',
          caso: 'Drone com velocidade 6',
          hipotese: 'Com 6 ele pula a parede',
          rotulo: 'vou-verificar',
          resultado: 'Parou na parede.',
          estado: 'confirmada',
          updatedAt: '2026-12-10T10:00:00.000Z',
        },
      ],
    })
    expect(requests).toEqual([{ actor, profileId: PERFIL, permission: 'read_progress' }])
  })

  test('sem a guarda, o perfil não aparece; sem a porta, indisponível', async () => {
    await expect(
      reader(false, await filled()).reader.investigations(actor, PERFIL),
    ).rejects.toMatchObject({ code: 'CONTENT_NOT_FOUND' })
    await expect(reader(true).reader.investigations(actor, PERFIL)).rejects.toBeInstanceOf(Error)
  })
})

describe('a rota do responsável no Members', () => {
  const TOKEN = 'investigations-private'
  const SESSAO = 'c1d2e3f4-5b6c-4d7e-8f90-1a2b3c4d5e6f'
  function app(investigations: (actor: unknown, profileId: string) => Promise<unknown>) {
    return new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const result = buildErrorResponse({
          code,
          error,
          logger: { debug() {}, info() {}, warn() {}, error() {} },
        })
        set.status = result.status
        return result.body
      })
      .use(
        guardianProgressRoutes({
          service: undefined,
          lessonNotes: {
            execute: async () => {
              throw new Error('não usado')
            },
            drawings: async () => {
              throw new Error('não usado')
            },
            investigations: investigations as never,
          },
          internalToken: TOKEN,
        }),
      )
  }
  const request = (path: string, extra: Record<string, string> = {}) =>
    new Request(`http://members.test${path}`, {
      headers: {
        'x-internal-token': TOKEN,
        'x-auth-user-id': CONTA,
        'x-auth-user-status': 'active',
        'x-auth-regular-session-id': SESSAO,
        ...extra,
      },
    })

  test('a sessão do responsável chega ao serviço; filtro e sessão da criança não passam', async () => {
    const calls: unknown[] = []
    const rotas = app(async (actor, profileId) => {
      calls.push([actor, profileId])
      return { profileId, investigations: [] }
    })
    const path = `/members/parents/children/${PERFIL}/investigations`
    const ok = await rotas.handle(request(path))
    expect(ok.status).toBe(200)
    expect(ok.headers.get('cache-control')).toBe('private, no-store')
    expect(await ok.json()).toEqual({ profileId: PERFIL, investigations: [] })
    expect(calls).toEqual([[{ userId: CONTA, sessionId: SESSAO }, PERFIL]])
    expect((await rotas.handle(request(`${path}?limit=50`))).status).toBe(400)
    const crianca = await rotas.handle(
      request(path, { 'x-auth-kids-context': 'student', 'x-auth-account-id': CONTA }),
    )
    expect(crianca.status).toBeGreaterThanOrEqual(400)
    expect((await rotas.handle(request(path, { 'x-internal-token': 'outro' }))).status).toBe(401)
    expect(calls).toHaveLength(1)
  })
})
