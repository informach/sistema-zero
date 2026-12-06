import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { defaultLessonSection } from '@sistemazero/core/learning'
import { canonicalHmacMessage, verifyHmacSignature } from '@sistemazero/core/security'
import { LearningExecutionService } from '../../src/application/learning/learning-execution.service'
import type { Course, LessonWithContent } from '../../src/domain/course/course'
import { LessonLockedError } from '../../src/domain/course/course.errors'
import { createSchoolLessonAssignmentHttpGateway } from '../../src/infrastructure/gateways/school-lesson-assignment-http.gateway'

/**
 * Revisão do C2 (Sistema Zero Escola), no serviço da execução nativa com dublês:
 * - a trava de sequência da aula do crachá cede só quando o serviço das escolas confirma, servidor
 *   a servidor, a atividade aberta que o aluno recebeu para esta aula; recusa, erro ou ausência da
 *   leitura mantêm a trava (423). A conta nunca consulta essa leitura;
 * - a leitura da aula do crachá diz se ela conclui no tablet pela estrutura GUARDADA (a mesma régua
 *   do cartão da professora), nunca pela vista que esconde as partes trancadas.
 */
const institutionId = randomUUID(),
  profileId = randomUUID(),
  sessionId = randomUUID(),
  courseId = randomUUID(),
  ordered = [randomUUID(), randomUUID(), randomUUID()] as const
const course = {
  id: courseId,
  slug: 'jornada-c2',
  audience: 'kids',
  modality: 'recorded',
  sequentialLock: true,
} as Course
const lesson = (id: string, blocks: LessonWithContent['blocks'] = []) =>
  ({
    id,
    courseId,
    moduleId: randomUUID(),
    slug: id,
    title: 'Aula C2',
    sortOrder: ordered.indexOf(id as (typeof ordered)[number]),
    estimatedMinutes: null,
    isPublished: true,
    blocks,
    attachments: [],
  }) satisfies LessonWithContent
const school = {
  actor: {
    kind: 'school_student' as const,
    userId: profileId,
    accountId: null,
    privileged: false as const,
    school: { purpose: 'school_learning_scope_v1' as const, profileId, sessionId, institutionId },
  },
  storage: { resolve: async () => ({}) as never },
  source: { resolve: async () => ({}) as never },
}
const account = {
  actor: { userId: randomUUID(), accountId: randomUUID(), privileged: false },
  storage: { resolve: async () => ({}) as never },
}
async function rejection(work: Promise<unknown>) {
  try {
    await work
    return null
  } catch (error) {
    return error
  }
}

function compose(
  options: {
    assigned?: boolean | Error
    completed?: string[]
    blocks?: LessonWithContent['blocks']
    structure?: { revision: string; sections: ReturnType<typeof defaultLessonSection>[] } | null
    withoutSource?: boolean
    /** C3: a conta criadora do perfil do crachá (a família, no `link_existing`). */
    creator?: string | null
    /** Revisão do C3: o modo da fonte global das criações (sem a porta, o antigo). */
    creationSource?: 'legacy' | 'frozen' | 'canonical'
  } = {},
) {
  const asked: unknown[] = [],
    viewed: unknown[] = []
  const scope = (id: string) => ({
    context: {
      kind: 'learner_profile',
      scope: { identity: { profileId, creatorAccountSnapshotId: options.creator ?? null } },
    } as never,
    course,
    lesson: lesson(id, options.blocks),
    commerceAccessSource: null,
    privileged: false,
    assertCurrent: () => Date.now(),
  })
  const service = new LearningExecutionService({
    authorization: { lesson: async (_actor: unknown, _storage: unknown, id: string) => scope(id) },
    schoolAuthorization: { lesson: async (_request: unknown, id: string) => scope(id) },
    ...(options.withoutSource
      ? {}
      : {
          schoolAssignments: {
            async assigned(input: unknown) {
              asked.push(input)
              if (options.assigned instanceof Error) throw options.assigned
              return options.assigned ?? false
            },
          },
        }),
    progress: {
      read: async () => ({
        completedLessonIds: options.completed ?? [],
        modules: [{ lessons: ordered.map((id) => ({ id })) }],
      }),
    },
    view: {
      read: async (_context: unknown, item: LessonWithContent, opened: unknown) => {
        viewed.push(opened ?? null)
        // A vista do aluno: sem a intenção e sem o critério das partes trancadas.
        return {
          id: item.id,
          blocks: [],
          sections: [{ id: 's', title: 'Parte', blockIds: [] }],
        }
      },
    },
    content: { getStructure: async () => options.structure ?? null },
    ...(options.creationSource
      ? { creationSource: { mode: async () => options.creationSource } }
      : {}),
    clock: () => new Date(),
  } as unknown as ConstructorParameters<typeof LearningExecutionService>[0])
  return { service, asked, viewed }
}

describe('revisão do C2: a atividade da professora decide a sequência no tablet', () => {
  test('a aula atribuída abre fora da ordem, com a pergunta ao serviço das escolas', async () => {
    const { service, asked, viewed } = compose({ assigned: true })
    const later = ordered[2]
    const scope = await service.authorizeLesson(school as never, later)
    expect(scope.lesson.id).toBe(later)
    expect(asked).toEqual([{ institutionId, profileId, lessonId: later }])
    const view = await service.open(school as never, course.slug, later)
    expect(view.id).toBe(later)
    // A vista não repete a trava: a atividade já decidiu.
    expect(viewed).toEqual([{ sequenceByAssignment: true }])
  })

  test('sem a atividade, com erro na leitura ou sem a leitura composta, a trava continua (423)', async () => {
    const later = ordered[2]
    for (const options of [
      { assigned: false },
      { assigned: new Error('serviço das escolas fora do ar') },
      { withoutSource: true },
    ]) {
      const { service } = compose(options)
      expect(await rejection(service.authorizeLesson(school as never, later))).toBeInstanceOf(
        LessonLockedError,
      )
      expect(await rejection(service.open(school as never, course.slug, later))).toBeInstanceOf(
        LessonLockedError,
      )
    }
  })

  test('a aula que a sequência já abre não pergunta nada; a conta nunca pergunta', async () => {
    const first = compose({ assigned: true })
    await first.service.authorizeLesson(school as never, ordered[0])
    const second = compose({ assigned: true, completed: [ordered[0]] })
    await second.service.open(school as never, course.slug, ordered[1])
    expect([first.asked, second.asked]).toEqual([[], []])
    expect(second.viewed).toEqual([{ sequenceByAssignment: false }])
    const own = compose({ assigned: true })
    expect(
      await rejection(own.service.authorizeLesson(account as never, ordered[2])),
    ).toBeInstanceOf(LessonLockedError)
    expect(own.asked).toEqual([])
  })
})

describe('revisão do C2: concluir no tablet pela estrutura guardada', () => {
  const sectionId = randomUUID(),
    later = randomUUID()
  test('parte de material ou ação na plataforma numa parte trancada: a vista do crachá diz que não', async () => {
    for (const sections of [
      [{ ...defaultLessonSection(sectionId, 'Baixe o material', []), intent: 'material' as const }],
      [
        defaultLessonSection(sectionId, 'Assista', []),
        {
          ...defaultLessonSection(later, 'Escolha a sua cor', []),
          completion: {
            version: 1 as const,
            blockIds: [],
            platformAction: 'change-theme' as const,
          },
        },
      ],
    ]) {
      const { service } = compose({ structure: { revision: randomUUID(), sections } })
      const view = await service.open(school as never, course.slug, ordered[0])
      expect((view as { tabletCompletion?: boolean }).tabletCompletion).toBe(false)
    }
  })

  test('a aula que só pede o que o crachá alcança conclui; a leitura da conta não muda', async () => {
    const plain = compose({
      structure: {
        revision: randomUUID(),
        sections: [defaultLessonSection(sectionId, 'Assista', [])],
      },
    })
    const view = await plain.service.open(school as never, course.slug, ordered[0])
    expect((view as { tabletCompletion?: boolean }).tabletCompletion).toBe(true)
    const own = await plain.service.open(account as never, course.slug, ordered[0])
    expect('tabletCompletion' in own).toBe(false)
  })
})

describe('C3: o crachá do perfil criado pela família', () => {
  const sectionId = randomUUID()
  const studio = {
    id: 'bloco-estudio',
    kind: 'studio',
    content: { kind: 'studio' },
  } as unknown as LessonWithContent['blocks'][number]
  const structure = {
    revision: randomUUID(),
    sections: [defaultLessonSection(sectionId, 'Faça o jogo', ['bloco-estudio'])],
  }
  test('os rascunhos da aula ficam fechados e a entrega obrigatória do Estúdio não promete concluir', async () => {
    const family = compose({ creator: randomUUID(), blocks: [studio], structure })
    const view = (await family.service.open(school as never, course.slug, ordered[0])) as {
      tabletCompletion?: boolean
      tabletLessonDrafts?: string
    }
    expect(view.tabletLessonDrafts).toBe('family_profile')
    expect(view.tabletCompletion).toBe(false)
  })

  test('revisão do C3: com a fonte global ainda antiga (ou congelada) o perfil da família segue fechado', async () => {
    for (const creationSource of ['legacy', 'frozen'] as const) {
      const family = compose({ creator: randomUUID(), blocks: [studio], structure, creationSource })
      const view = (await family.service.open(school as never, course.slug, ordered[0])) as {
        tabletCompletion?: boolean
        tabletLessonDrafts?: string
      }
      expect(view.tabletLessonDrafts).toBe('family_profile')
      expect(view.tabletCompletion).toBe(false)
    }
  })

  test('revisão do C3: com a fonte global canônica o perfil da família guarda os rascunhos e conclui', async () => {
    const family = compose({
      creator: randomUUID(),
      blocks: [studio],
      structure,
      creationSource: 'canonical',
    })
    const view = (await family.service.open(school as never, course.slug, ordered[0])) as {
      tabletCompletion?: boolean
      tabletLessonDrafts?: string
    }
    expect(view.tabletLessonDrafts).toBe('available')
    expect(view.tabletCompletion).toBe(true)
  })

  test('o perfil de origem da escola guarda os rascunhos e conclui pela mesma aula', async () => {
    const original = compose({ creator: null, blocks: [studio], structure })
    const view = (await original.service.open(school as never, course.slug, ordered[0])) as {
      tabletCompletion?: boolean
      tabletLessonDrafts?: string
    }
    expect(view.tabletLessonDrafts).toBe('available')
    expect(view.tabletCompletion).toBe(true)
    const own = await original.service.open(account as never, course.slug, ordered[0])
    expect('tabletLessonDrafts' in own).toBe(false)
  })
})

describe('revisão do C2: a leitura da atividade da aula no serviço das escolas', () => {
  test('pela borda, HMAC do members; só a resposta exata com a atividade diz que sim', async () => {
    const calls: { url: string; init: RequestInit }[] = []
    let reply: () => Response | Promise<Response> = () =>
      Response.json({ assigned: true, assignmentId: randomUUID() })
    const gateway = createSchoolLessonAssignmentHttpGateway({
      gatewayUrl: 'http://borda/',
      hmacSecret: 'segredo-do-members',
      timeoutMs: 50,
      fetchImpl: async (url, init) => {
        calls.push({ url: String(url), init: init ?? {} })
        return reply()
      },
    })
    const lessonId = randomUUID()
    const pedido = { institutionId: institutionId.toUpperCase(), profileId, lessonId }
    expect(await gateway.assigned(pedido)).toBe(true)
    const path = '/institutions/internal/school-student/lesson-assignment'
    expect(calls[0]?.url).toBe(`http://borda${path}`)
    const headers = calls[0]?.init.headers as Record<string, string>
    const body = String(calls[0]?.init.body)
    expect(JSON.parse(body)).toEqual({ institutionId, profileId, lessonId })
    expect(headers['x-consumer-id']).toBe('members')
    expect(
      verifyHmacSignature({
        secret: 'segredo-do-members',
        body: canonicalHmacMessage({ method: 'POST', path, body }),
        signatureHeader: headers['x-signature'],
        nowSeconds: Math.floor(Date.now() / 1000),
        toleranceSeconds: 60,
      }).valid,
    ).toBe(true)
    for (const next of [
      () => Response.json({ assigned: false, assignmentId: null }),
      () => Response.json({ assigned: true, assignmentId: null }),
      () => Response.json({ assigned: true, assignmentId: randomUUID(), turma: 'x' }),
      () => Response.json({ error: { code: 'SCHOOL_NOT_FOUND' } }, { status: 404 }),
      () => Response.json({ assigned: true, assignmentId: randomUUID() }, { status: 201 }),
      () => new Response('{', { status: 200 }),
      () => {
        throw new TypeError('rede')
      },
      // Mais lento que o prazo: a pergunta é abandonada e a trava continua.
      () =>
        new Promise<Response>((resolve) =>
          setTimeout(() => resolve(Response.json({ assigned: true, assignmentId: lessonId })), 200),
        ),
    ]) {
      reply = next
      expect(await gateway.assigned(pedido)).toBe(false)
    }
  })
})
