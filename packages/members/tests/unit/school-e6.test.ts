import { describe, expect, test } from 'bun:test'
import { SCHOOL_PROFILE_NOT_IN_CLASS } from '@sistemazero/core/institutions'
import { type AnyElysia, Elysia } from 'elysia'
import { CheckAccessService } from '../../src/application/access/check-access.service'
import {
  AI_CHAT_OFF_MESSAGE,
  ParentControlsService,
} from '../../src/application/parent-controls/parent-controls.service'
import { SchoolZappyService } from '../../src/application/school-access/school-zappy.service'
import type { Course } from '../../src/domain/course/course'
import type { CourseSession } from '../../src/domain/course/course-distribution'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import {
  hideFactsBeforeAssignment,
  type LessonEvidenceFacts,
} from '../../src/domain/lesson-sets/lesson-evidence'
import { schoolTabletCompletion } from '../../src/domain/school-access/school-lesson'
import {
  schoolContractWindow,
  schoolSourceCapacity,
  schoolStaffSource,
} from '../../src/domain/school-access/school-license'
import { createSchoolClassSessionHttpGateway } from '../../src/infrastructure/gateways/school-class-session-http.gateway'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { schoolAccessRoutes } from '../../src/interfaces/http/routes/school-access.routes'
import { schoolStudentRoutes } from '../../src/interfaces/http/routes/school-student.routes'
import { silentLogger } from '../fakes/in-memory'
import { InMemoryParentControlsRepository } from '../fakes/parent-controls-in-memory'

// Sistema Zero Escola, lote E6: as réguas puras, a Jornada do professor, a regra do Zappy da escola,
// o "Feita antes" e as guardas das rotas novas (o consumidor das vagas e a sessão do crachá).

const TOKEN = 'internal-token-16-chars!!'
const ESCOLA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const PERFIL = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
const CONTRATO = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
const AULA = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'

function app(plugin: AnyElysia) {
  return new Elysia()
    .onError(({ code, error, set }) => {
      const { status, body } = buildErrorResponse({ code, error, logger: silentLogger })
      set.status = status
      return body
    })
    .use(plugin)
}

describe('as réguas puras do E6', () => {
  test('a vigência do contrato vai do começo do primeiro dia ao fim do último dia de São Paulo', () => {
    const window = schoolContractWindow({ startsOn: '2027-02-01', endsOn: '2027-06-30' })
    expect(window.startsAt.toISOString()).toBe('2027-02-01T03:00:00.000Z')
    expect(window.endsAt?.toISOString()).toBe('2027-07-01T03:00:00.000Z')
    expect(schoolContractWindow({ startsOn: '2027-02-01', endsOn: null }).endsAt).toBeNull()
  })

  test('a capacidade nunca fica abaixo das vagas já alocadas', () => {
    expect(schoolSourceCapacity(20, 3)).toBe(20)
    expect(schoolSourceCapacity(20, 25)).toBe(25)
  })

  test('revisão: a fonte do professor é a mesma com os ids em maiúsculas ou com espaços', () => {
    // A escrita chega em minúsculas (`parseSchoolStaffLicenseCommand`); a leitura, como o pedido veio.
    expect(schoolStaffSource(ESCOLA.toUpperCase(), PERFIL.toUpperCase())).toEqual(
      schoolStaffSource(ESCOLA, PERFIL),
    )
    expect(schoolStaffSource(` ${ESCOLA} `, ` ${PERFIL}`)).toEqual(
      schoolStaffSource(ESCOLA, PERFIL),
    )
  })

  test('C2: a aula conclui no tablet pela regra real; fora ficam só os caminhos que o crachá não alcança', () => {
    const block = (kind: string, extra: Record<string, unknown> = {}) =>
      ({ content: { kind, ...extra } }) as never
    // Quiz, Estúdio, Molda e parte com critério de blocos ou objetivos: a regra real decide.
    expect(
      schoolTabletCompletion(
        { blocks: [block('video'), block('quiz'), block('studio'), block('molda')] },
        [{ completion: { blockIds: ['v'] } }],
      ),
    ).toBe(true)
    // O certificado, o "em breve" e a entrega pela galeria não abrem ao crachá.
    for (const closed of [
      block('certificate'),
      block('coming_soon'),
      block('studio', { gallery: { tool: 'studio' } }),
      block('pinta', { gallery: { minItems: 1, maxItems: 2 } }),
    ])
      expect(schoolTabletCompletion({ blocks: [block('video'), closed] }, [])).toBe(false)
    // C2b: o desenho do Pinta entregue na aula e o projeto Python do Estúdio concluem no tablet.
    for (const open of [
      block('pinta'),
      block('pinta', { purpose: 'experiment' }),
      block('studio', { initialProject: { programmingLanguage: 'python' } }),
    ])
      expect(schoolTabletCompletion({ blocks: [block('video'), open] }, [])).toBe(true)
    // A galeria só fecha quando é entrega obrigatória: experimento ou fora do critério das partes
    // não fecha; listada no critério de uma parte, fecha.
    const gallery = (purpose?: string) =>
      ({
        id: 'g',
        content: { kind: 'pinta', gallery: { minItems: 1, maxItems: 1 }, purpose },
      }) as never
    expect(schoolTabletCompletion({ blocks: [gallery('experiment')] }, [])).toBe(true)
    expect(
      schoolTabletCompletion({ blocks: [gallery()] }, [{ completion: { blockIds: ['v'] } }]),
    ).toBe(true)
    expect(
      schoolTabletCompletion({ blocks: [gallery()] }, [{ completion: { blockIds: ['g'] } }]),
    ).toBe(false)
    // D3: com um editor do Pinta nesta aula, a galeria obrigatória escolhe o trabalho dele e
    // conclui; com os rascunhos fechados (o perfil da família), não há o que escolher.
    const editor = { id: 'p', content: { kind: 'pinta', purpose: 'experiment' } } as never
    expect(
      schoolTabletCompletion({ blocks: [editor, gallery()] }, [
        { completion: { blockIds: ['g'] } },
      ]),
    ).toBe(true)
    expect(
      schoolTabletCompletion(
        { blocks: [editor, gallery()] },
        [{ completion: { blockIds: ['g'] } }],
        { lessonDrafts: 'closed' },
      ),
    ).toBe(false)
    // A ação na plataforma e o material para baixar também não.
    expect(
      schoolTabletCompletion({ blocks: [block('video')] }, [
        { completion: { platformAction: 'change-theme' } },
      ]),
    ).toBe(false)
    expect(
      schoolTabletCompletion({ blocks: [block('video')] }, [
        { completion: { materialItems: [{ blockId: 'm', itemIds: ['a'] }] } },
      ]),
    ).toBe(false)
    expect(schoolTabletCompletion({ blocks: [block('video')] }, [{ intent: 'material' }])).toBe(
      false,
    )
  })

  test('"Feita antes": sem a família deixar, some o que o aluno fez antes de receber', () => {
    const before = new Date('2027-03-01T10:00:00.000Z')
    const after = new Date('2027-03-12T10:00:00.000Z')
    const facts: LessonEvidenceFacts = {
      completions: [
        { profileId: 'p1', lessonId: AULA, completedAt: before },
        { profileId: 'p2', lessonId: AULA, completedAt: before },
      ],
      verifications: [
        { profileId: 'p1', lessonId: AULA, sectionId: 's', count: 2, lastAt: before },
        { profileId: 'p3', lessonId: AULA, sectionId: 's', count: 1, lastAt: after },
      ],
      passes: [
        {
          profileId: 'p1',
          lessonId: AULA,
          sectionId: 's',
          checkId: 'c',
          passedAt: before,
          tries: 1,
        },
      ],
      quizzes: [
        {
          profileId: 'p1',
          blockId: 'q',
          best: 100,
          passed: true,
          firstPassedAt: before,
          attempts: 1,
        },
      ],
      opened: [
        { profileId: 'p1', lessonId: AULA },
        { profileId: 'p3', lessonId: AULA },
      ],
    }
    const hidden = new Map([
      ['p1', new Date('2027-03-10T00:00:00.000Z')],
      ['p3', new Date('2027-03-10T00:00:00.000Z')],
    ])
    const visible = hideFactsBeforeAssignment(facts, hidden, new Map([['q', AULA]]))
    // p1 (sem permissão) perde tudo de antes, inclusive a navegação; p2 (fora do mapa) fica igual;
    // p3 continua com a verificação de depois e com a navegação.
    expect(visible.completions.map((row) => row.profileId)).toEqual(['p2'])
    expect(visible.verifications.map((row) => row.profileId)).toEqual(['p3'])
    expect(visible.passes).toEqual([])
    expect(visible.quizzes).toEqual([])
    expect(visible.opened.map((row) => row.profileId)).toEqual(['p3'])
    expect(hideFactsBeforeAssignment(facts, new Map(), new Map())).toBe(facts)
  })

  test('revisão: sem a família deixar, a conclusão de antes conta só com uma passada depois de receber, com a data dela', () => {
    const before = new Date('2027-03-01T10:00:00.000Z')
    const redo = new Date('2027-03-12T10:00:00.000Z')
    const since = new Date('2027-03-10T00:00:00.000Z')
    const facts: LessonEvidenceFacts = {
      completions: [
        // p1 fez em casa antes e refez na aula depois de receber; p2 só antes; p3 é linha antiga.
        { profileId: 'p1', lessonId: AULA, completedAt: before, lastCompletedAt: redo },
        { profileId: 'p2', lessonId: AULA, completedAt: before, lastCompletedAt: before },
        { profileId: 'p3', lessonId: AULA, completedAt: before },
      ],
      verifications: [],
      passes: [],
      quizzes: [],
      opened: [
        { profileId: 'p1', lessonId: AULA },
        { profileId: 'p2', lessonId: AULA },
      ],
    }
    const hidden = new Map([
      ['p1', since],
      ['p2', since],
      ['p3', since],
    ])
    const visible = hideFactsBeforeAssignment(facts, hidden, new Map())
    // A escola vê a passada de depois (nunca a data de antes) e a navegação de quem passou depois.
    expect(
      visible.completions.map((row) => [row.profileId, row.completedAt.toISOString()]),
    ).toEqual([['p1', redo.toISOString()]])
    expect(visible.opened.map((row) => row.profileId)).toEqual(['p1'])
  })
})

describe('a Jornada do professor no app Escola (fonte institution_link)', () => {
  const now = new Date('2027-03-10T12:00:00.000Z')
  const teacherId = '11111111-1111-4111-8111-111111111111'
  const canonical = {
    id: '22222222-2222-4222-8222-222222222222',
    slug: 'jornada-cade',
    status: 'published',
    audience: 'kids',
    learner: 'child',
    modality: 'recorded',
    origin: 'shared_journey',
    destination: null,
  } as unknown as Course
  function access(licensed: boolean, calls: string[][] = []) {
    return new CheckAccessService(
      { findCourseById: async () => canonical, findCourseBySlug: async () => canonical } as never,
      { findActiveForCourse: async () => null, listActiveByUser: async () => [] } as never,
      { courseCurriculum: async () => ({ courseContexts: new Map() }) } as never,
      () => now,
      {} as never,
      { courseCurriculum: async () => ({ courseContexts: new Map() }) } as never,
      { adultCopiesOf: async () => [], adultJourneyConverted: async () => true },
      {
        staffJourneyLicensed: async (_user: string, ids: readonly string[]) => {
          calls.push([...ids])
          return licensed
        },
      },
    )
  }
  const teacher: CourseSession = {
    app: 'escola',
    subjectKind: 'adult_account',
    schoolStaff: true,
    schoolStaffInstitutionIds: [ESCOLA],
  }

  test('com a licença vigente, a professora abre a Jornada no Escola', async () => {
    const calls: string[][] = []
    const result = await access(true, calls).requireById(
      teacherId,
      canonical.id,
      false,
      teacherId,
      'course',
      teacher,
    )
    expect(result.entitlement.toSnapshot().sourceId).toBe('school-staff')
    expect(calls).toEqual([[ESCOLA]])
  })

  test('sem a licença, no Família ou sem o vínculo, a licença da escola não vale', async () => {
    for (const [licensed, session] of [
      [false, teacher],
      [true, { ...teacher, app: 'familia' }],
      [true, { ...teacher, schoolStaff: false, schoolStaffInstitutionIds: [] }],
    ] as const) {
      const denied = await access(licensed)
        .requireById(teacherId, canonical.id, false, teacherId, 'course', session as CourseSession)
        .then(
          () => null,
          (reason: unknown) => reason,
        )
      expect(denied).toBeInstanceOf(AccessDeniedError)
    }
  })

  test('revisão: antes da conversão, a licença abre só pela cópia provada; depois, pelo canônico', async () => {
    const copy = { id: '33333333-3333-4333-8333-333333333333', slug: 'jornada-cade-adulto' }
    let curriculumReads = 0
    const licenses = (copies: { id: string; slug: string }[], converted: boolean) =>
      new CheckAccessService(
        { findCourseById: async () => canonical, findCourseBySlug: async () => canonical } as never,
        { findActiveForCourse: async () => null, listActiveByUser: async () => [] } as never,
        {
          courseCurriculum: async () => ({ courseContexts: new Map() }),
        } as never,
        () => now,
        {} as never,
        {
          courseCurriculum: async () => {
            curriculumReads++
            return { courseContexts: new Map() }
          },
        } as never,
        { adultCopiesOf: async () => copies, adultJourneyConverted: async () => converted },
        { staffJourneyLicensed: async () => true },
      )
    const open = (service: CheckAccessService) =>
      service.requireById(teacherId, canonical.id, false, teacherId, 'course', teacher)
    // Antes da conversão e sem cópia provada, o curso ainda não está na Jornada adulta.
    expect(
      await open(licenses([], false)).then(
        () => null,
        (reason: unknown) => reason,
      ),
    ).toBeInstanceOf(AccessDeniedError)
    expect(curriculumReads).toBe(0)
    // Com a cópia provada: abre e lê o currículo (a posição na Jornada não trava mais, T7/T8).
    const opened = await open(licenses([copy], false))
    expect(opened.entitlement.toSnapshot().sourceId).toBe('school-staff')
    expect(curriculumReads).toBe(1)
    // Depois da conversão: o canônico, mesmo sem cópia.
    expect((await open(licenses([], true))).entitlement.toSnapshot().sourceId).toBe('school-staff')
    expect(curriculumReads).toBe(2)
  })
})

describe('a regra do Zappy da escola, junto das chaves dos pais', () => {
  const BAND: Record<string, string> = {
    ef4: 'explorador',
    ef5: 'construtor',
    ef7: 'inventor',
    em2: 'visionario',
  }
  const status = (grade: string, zappy: string, zappyOn: boolean) => ({
    institutionId: ESCOLA,
    classId: CONTRATO,
    grade,
    ageBand: BAND[grade],
    zappy,
    open: zappyOn,
    sessionId: null,
    closesAt: null,
    zappyWindow: zappyOn,
    zappyOn,
  })
  function zappy(seat: boolean, answer: unknown, calls = { n: 0 }) {
    return new SchoolZappyService({
      seats: { seatInstitutions: async () => (seat ? [ESCOLA] : []) },
      classes: {
        status: async () => {
          calls.n++
          return answer as never
        },
      },
      clock: () => new Date('2027-03-10T12:00:00.000Z'),
      logger: silentLogger,
    })
  }

  test('sem vaga numa escola, nada muda (nem pergunta à escola)', async () => {
    const calls = { n: 0 }
    expect(await zappy(false, null, calls).control(PERFIL)).toBeNull()
    expect(calls.n).toBe(0)
  })

  test('Faísca e Explorador, desligado; Construtor a Arquiteto, só com a aula aberta; Visionário, pela turma', async () => {
    expect(await zappy(true, status('ef4', 'desligado', false)).control(PERFIL)).toEqual({
      aiChat: false,
      rule: 'desligado',
      reason: 'faixa',
    })
    // O 5º ano é Construtor: o Zappy vale na aula aberta, não fica desligado pelo ano.
    expect(await zappy(true, status('ef5', 'em_aula', false)).control(PERFIL)).toMatchObject({
      aiChat: false,
      reason: 'aula',
    })
    expect(await zappy(true, status('ef7', 'em_aula', false)).control(PERFIL)).toEqual({
      aiChat: false,
      rule: 'em_aula',
      reason: 'aula',
    })
    expect((await zappy(true, status('ef7', 'em_aula', true)).control(PERFIL))?.aiChat).toBe(true)
    expect(await zappy(true, status('em2', 'desligado', false)).control(PERFIL)).toMatchObject({
      aiChat: false,
      reason: 'turma',
    })
    expect((await zappy(true, status('em2', 'livre', true)).control(PERFIL))?.aiChat).toBe(true)
  })

  test('revisão: só o 404 do serviço das escolas com o código de "fora da turma" vira sem regra', async () => {
    const reply = (status: number, body: string) =>
      createSchoolClassSessionHttpGateway({
        gatewayUrl: 'http://borda.local/',
        hmacSecret: 'segredo-hmac-de-teste-0123456789',
        fetchImpl: async () =>
          new Response(body, { status, headers: { 'content-type': 'application/json' } }),
      }).status(ESCOLA, PERFIL)
    const envelope = (code: string) => JSON.stringify({ error: { code, message: 'Não achei.' } })
    expect(await reply(404, envelope(SCHOOL_PROFILE_NOT_IN_CLASS))).toBe('none')
    // A borda sem as rotas do serviço das escolas, outro 404 do serviço, corpo torto: indisponível.
    expect(await reply(404, envelope('NOT_FOUND'))).toBeNull()
    expect(await reply(404, envelope('SCHOOL_NOT_FOUND'))).toBeNull()
    expect(await reply(404, 'Not Found')).toBeNull()
    expect(await reply(503, envelope(SCHOOL_PROFILE_NOT_IN_CLASS))).toBeNull()
  })

  test('sem conseguir ler a regra, desligado; fora de uma turma da escola, sem regra', async () => {
    expect(await zappy(true, null).control(PERFIL)).toMatchObject({
      aiChat: false,
      reason: 'indisponivel',
    })
    expect(await zappy(true, 'none').control(PERFIL)).toBeNull()
  })

  test('lote F: a vaga para os pais vem da concessão do perfil, com a regra do Zappy junto', async () => {
    const calls = { n: 0 }
    expect(await zappy(false, null, calls).parentView(PERFIL)).toBeNull()
    expect(calls.n).toBe(0)
    expect(await zappy(true, status('ef4', 'desligado', false)).parentView(PERFIL)).toEqual({
      aiChat: false,
      reason: 'faixa',
    })
    expect(await zappy(true, status('em2', 'livre', true)).parentView(PERFIL)).toEqual({
      aiChat: true,
      reason: null,
    })
    // A vaga existe, mas o perfil saiu da turma: a escola não desliga nada.
    expect(await zappy(true, 'none').parentView(PERFIL)).toEqual({ aiChat: true, reason: null })
    expect(await zappy(true, null).parentView(PERFIL)).toEqual({
      aiChat: false,
      reason: 'indisponivel',
    })
  })

  test('a leitura fica 15 s no processo (a falha não fica presa)', async () => {
    const calls = { n: 0 }
    const service = zappy(true, status('ef7', 'em_aula', true), calls)
    await service.control(PERFIL)
    await service.control(PERFIL)
    expect(calls.n).toBe(1)
    const failing = { n: 0 }
    const down = zappy(true, null, failing)
    await down.control(PERFIL)
    await down.control(PERFIL)
    expect(failing.n).toBe(2)
  })

  test('os pais desligam primeiro; a escola desliga depois; ninguém liga além da escola', async () => {
    const repo = new InMemoryParentControlsRepository()
    const clock = () => new Date('2027-03-10T12:00:00.000Z')
    const actor = { userId: PERFIL, accountId: PERFIL, privileged: false }
    const school = zappy(true, status('ef4', 'desligado', false))
    const parents = new ParentControlsService(repo, clock, undefined, school)
    expect(await parents.aiChatRefusal(actor)).toBe(
      'Na sua faixa, a escola deixa o Zappy desligado.',
    )
    expect(await parents.aiChatAllowed(actor)).toBe(false)
    repo.rows.set(PERFIL, {
      aiChat: false,
      streak: true,
      clube: true,
      ranking: true,
      dailyLimitMinutes: null,
      limitWarning: true,
      shareJourneyCompletionsWithSchool: false,
      liveVoice: true,
      liveChat: true,
      recordedVoices: false,
      updatedBy: PERFIL,
      updatedAt: clock(),
    })
    expect(await parents.aiChatRefusal(actor)).toBe(AI_CHAT_OFF_MESSAGE)
    // A equipe e o adulto passam sem consulta.
    expect(await parents.aiChatRefusal({ ...actor, privileged: true })).toBeNull()
    expect(await parents.aiChatRefusal({ ...actor, audience: 'adult' })).toBeNull()
  })
})

describe('as guardas das rotas novas do Members', () => {
  const service = {
    contract: async () => ({ journey: 'created', library: 'unchanged', libraryMissing: false }),
    seats: async () => ({ allocated: 1, released: 0, unchanged: 0 }),
    staff: async () => ({ change: 'created' }),
  } as never
  const put = (path: string, body: unknown, headers: Record<string, string>) =>
    new Request(`http://local${path}`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    })

  test('as vagas: só o consumidor institutions com o token interno; o contrato do corpo é o do caminho', async () => {
    const routes = app(schoolAccessRoutes({ internalToken: TOKEN, service }))
    const ok = { 'x-internal-token': TOKEN, 'x-consumer-id': 'institutions' }
    expect((await routes.handle(put('/members/internal/school-access/seats', {}, ok))).status).toBe(
      200,
    )
    expect(
      (
        await routes.handle(
          put('/members/internal/school-access/seats', {}, { ...ok, 'x-consumer-id': 'members' }),
        )
      ).status,
    ).toBe(403)
    expect(
      (
        await routes.handle(
          put('/members/internal/school-access/seats', {}, { 'x-consumer-id': 'institutions' }),
        )
      ).status,
    ).toBe(401)
    expect(
      (
        await routes.handle(
          put(
            `/members/internal/school-access/contracts/${CONTRATO}`,
            { contractId: CONTRATO },
            ok,
          ),
        )
      ).status,
    ).toBe(200)
    expect(
      (
        await routes.handle(
          put(`/members/internal/school-access/contracts/${CONTRATO}`, { contractId: AULA }, ok),
        )
      ).status,
    ).toBe(400)
  })

  test('C2: as três rotas da aula do E6 saíram; a tentativa da biblioteca continua só do crachá', async () => {
    const routes = app(schoolStudentRoutes({ internalToken: TOKEN }))
    const school = {
      'x-internal-token': TOKEN,
      'x-auth-user-id': PERFIL,
      'x-auth-user-status': 'active',
      'x-auth-kids-context': 'school',
      'x-auth-kids-session-id': CONTRATO,
      'x-auth-kids-institution-id': ESCOLA,
    }
    for (const [method, suffix] of [
      ['GET', ''],
      ['PUT', '/position'],
      ['POST', '/complete'],
    ] as const)
      expect(
        (
          await routes.handle(
            new Request(`http://local/members/school-student/lessons/${AULA}${suffix}`, {
              method,
              headers: school,
            }),
          )
        ).status,
      ).toBe(404)
    const attempt = (headers: Record<string, string>) =>
      routes.handle(
        new Request(`http://local/members/school-student/activities/${AULA}/attempt`, {
          method: 'POST',
          headers,
        }),
      )
    // Sem o serviço montado: 424 para o crachá; a criança da família e o responsável, recusados.
    expect((await attempt(school)).status).toBe(424)
    expect((await attempt({ ...school, 'x-auth-kids-context': 'student' })).status).toBe(403)
    expect((await attempt({ ...school, 'x-auth-kids-context': 'parent' })).status).toBe(403)
    const { 'x-auth-kids-institution-id': _drop, ...noInstitution } = school
    expect((await attempt(noInstitution)).status).toBe(401)
    expect((await attempt({ ...school, 'x-auth-account-id': PERFIL })).status).toBe(403)
  })
})
