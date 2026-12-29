import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  blockCheckpoint,
  defaultLessonSection,
  type InteractiveBlock,
  type LessonSection,
  type SectionProgressView,
} from '@sistemazero/core/learning'
import { sceneSegmentAnswers } from '@sistemazero/core/learning/scene'
import { createBlankProjectSnapshot } from '@sistemazero/studio/blank-project'
import { buildApp, grantLifetime, quizRevisionForTest, seedSampleCourse } from '../helpers'

type Payload = {
  blocks: { id: string }[]
  sectionProgress: SectionProgressView
  learningProgress: { sectionId: string | null }
  passed: boolean
}
const json = async (response: Promise<Response>): Promise<Payload> =>
  (await response).json() as Promise<Payload>

const USER = '11111111-1111-1111-1111-111111111111'
/** Um projeto de verdade do Estúdio (tipo, modo e os três arquivos), como o navegador o envia. */
const studioProject = (name: string) => ({
  ...createBlankProjectSnapshot(randomUUID(), 'Projeto da fixture'),
  formatVersion: 2,
  mode: 'blocks',
  name,
  files: { 'index.html': '', 'style.css': '', 'script.js': '' },
})
const REVISION = '12345678901234567890123456789012'
function setup() {
  const env = buildApp()
  // A fixture usa a conta como perfil Kids admitido (o acesso ao curso Kids confere o registro).
  env.kidsJourneySnapshots.owners.set(USER, USER)
  const course = seedSampleCourse(env.courses)
  const lessonId = course.lessonIds[0]
  grantLifetime(env.entitlements, { userId: USER, courseRef: course.slug })
  env.courses.blocks = env.courses.blocks.filter((b) => b.lessonId !== lessonId)
  const ids = [randomUUID(), randomUUID(), randomUUID()]
  const sections = ids.map((id, index) => ({
    ...defaultLessonSection(randomUUID(), `Etapa ${index + 1}`, [id]),
    completion: { version: 1 as const, blockIds: [id] },
  }))
  const content: InteractiveBlock = {
    kind: 'interactive',
    title: 'Confira',
    instructions: 'Prepare antes de desenhar.',
    required: false,
    hints: ['Leia a explicação.'],
    activity: { type: 'html', html: '<p>Prepare antes de desenhar.</p>' },
    checkpoint: {
      prompt: 'O que vem antes?',
      choices: [
        { id: 'prepare', label: 'Preparar' },
        { id: 'draw', label: 'Desenhar' },
      ],
      correctChoiceId: 'prepare',
      explanation: 'Prepare primeiro.',
    },
  }
  for (const [index, id] of ids.entries())
    env.courses.blocks.push({
      id,
      lessonId,
      content,
      kind: 'interactive',
      sortOrder: index,
      contentRevision: REVISION,
    })
  const structureRevision = randomUUID()
  env.learningRepository.structures.set(lessonId, { revision: structureRevision, sections })
  const request = (path: string, method = 'GET', body?: unknown, user = USER) =>
    env.app.handle(
      new Request(`http://localhost/members${path}`, {
        method,
        headers: { 'content-type': 'application/json', 'x-auth-user-id': user },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
    )
  const read = () => request(`/courses/${course.slug}/lessons/${lessonId}`)
  const attempt = (index: number, answer = 'prepare', id = randomUUID()) =>
    request(`/lessons/${lessonId}/blocks/${ids[index]}/learning-attempts`, 'POST', {
      id,
      revision: REVISION,
      answers: { participated: true, checkpoint: answer },
      hintsUsed: 0,
    })
  return { ...env, course, lessonId, ids, sections, structureRevision, request, read, attempt }
}

describe('section gates across HTTP and persistence', () => {
  test.each([
    'adult',
    'kids',
  ] as const)('%s conserva a parte escolhida para revisar uma atividade já cumprida', async (audience) => {
    const ctx = setup()
    const course = ctx.courses.courses.find((c) => c.id === ctx.course.courseId)
    const first = ctx.sections[0]
    if (!course || !first) throw new Error('Missing review fixture')
    course.audience = audience
    course.learner = 'child'
    expect((await ctx.attempt(0)).status).toBe(200)
    expect(
      (await ctx.request(`/lessons/${ctx.lessonId}/navigation`, 'PUT', { sectionId: first.id }))
        .status,
    ).toBe(200)
    expect((await json(ctx.read())).sectionProgress.sections[0]?.status).toBe('completed')
    expect((await json(ctx.read())).learningProgress.sectionId).toBe(first.id)
    expect((await ctx.attempt(1)).status).toBe(200)
    expect((await ctx.attempt(2)).status).toBe(200)
    expect((await json(ctx.read())).learningProgress.sectionId).toBe(first.id)
  })
  test('o responsável retoma a primeira parte pendente sem repetir as concluídas', async () => {
    const ctx = setup()
    const course = ctx.courses.courses.find((c) => c.id === ctx.course.courseId)
    const first = ctx.sections[0],
      second = ctx.sections[1],
      third = ctx.sections[2]
    if (!course || !first || !second || !third) throw new Error('Missing parents fixture')
    course.audience = 'kids'
    course.learner = 'parents'
    await ctx.learningRepository.saveNavigation(
      { userId: USER, subjectKind: 'adult_account' as const, accountId: USER },
      ctx.lessonId,
      first.id,
    )
    expect((await ctx.attempt(0)).status).toBe(200)
    expect((await json(ctx.read())).learningProgress.sectionId).toBe(second.id)
    expect((await ctx.attempt(1)).status).toBe(200)
    expect((await json(ctx.read())).learningProgress.sectionId).toBe(third.id)
    expect((await ctx.attempt(2)).status).toBe(200)
    expect((await json(ctx.read())).learningProgress.sectionId).toBe(third.id)
    expect((await ctx.request(`/lessons/${ctx.lessonId}/complete`, 'POST')).status).toBe(200)
    // Depois de concluir a aula, o responsável continua podendo rever a parte escolhida.
    expect((await json(ctx.read())).learningProgress.sectionId).toBe(first.id)
  })
  test('two explorations interleave independent goals in the same Studio before delivery', async () => {
    const ctx = setup()
    const projectId = randomUUID()
    const activity = { type: 'experimentation', scene: 'layers' } as const
    for (const id of ctx.ids.slice(0, 2)) {
      const block = ctx.courses.blocks.find((b) => b.id === id)
      if (!block) throw new Error('Missing exploration fixture')
      block.content = {
        kind: 'interactive',
        title: 'Camadas',
        instructions: 'Mude a ordem.',
        required: false,
        hints: [],
        activity,
      }
    }
    ctx.courses.blocks.push({
      id: projectId,
      lessonId: ctx.lessonId,
      kind: 'studio',
      sortOrder: 4,
      contentRevision: REVISION,
      content: { kind: 'studio', initialProject: studioProject('Projeto da aula') as never },
    })
    const firstGoal: LessonSection = {
      ...defaultLessonSection(randomUUID(), 'Criar repetição', []),
      intent: 'application',
      workspaceBlockId: projectId,
      completion: {
        version: 1,
        blockIds: [],
        projectChecks: [{ id: 'loop', label: 'Repetição', rule: { type: 'usesLoop' } }],
      },
    }
    const secondGoal: LessonSection = {
      ...defaultLessonSection(randomUUID(), 'Acrescentar pontos', []),
      intent: 'application',
      workspaceBlockId: projectId,
      completion: {
        version: 1,
        blockIds: [],
        projectChecks: [
          { id: 'variable', label: 'Pontos', rule: { type: 'declaresVariable', name: 'pontos' } },
        ],
      },
    }
    const closing = ctx.sections[2]
    if (!closing || !ctx.sections[0] || !ctx.sections[1]) throw new Error('Missing sections')
    const sections: LessonSection[] = [
      ctx.sections[0],
      firstGoal,
      ctx.sections[1],
      secondGoal,
      {
        ...closing,
        intent: 'closing',
        blockIds: [...closing.blockIds, projectId],
        completion: { version: 1, blockIds: [...closing.blockIds, projectId] },
      },
    ]
    ctx.learningRepository.structures.set(ctx.lessonId, {
      revision: ctx.structureRevision,
      sections,
    })
    const answers = {
      ...sceneSegmentAnswers({
        sessionId: 'sessao-camadas',
        segmentId: 'segmento-1',
        baseSequence: 0,
        // ⚠️ Mudou de propósito (lote 5 do Raio-X): a `layers` pede DUAS descobertas (o Dino na
        // frente e, só trocando a ordem, escondido de novo) e a montagem assentada no fim.
        commands: [
          { type: 'layer', front: true },
          { type: 'layer', front: false },
          { type: 'layer', front: true },
        ],
      }),
    }
    /**
     * Descobrir é um fluxo de dois passos: o progresso vai primeiro (é ele que carrega a
     * evidência) e a tentativa depois confere o que o servidor guardou. Um bloco ainda
     * trancado recusa já no primeiro passo.
     */
    const discover = async (index: number) => {
      const caminho = `/lessons/${ctx.lessonId}/blocks/${ctx.ids[index]}`
      const gravado = await ctx.request(`${caminho}/learning-progress`, 'PUT', {
        revision: REVISION,
        answers,
        hintsUsed: 0,
        positionSeconds: null,
      })
      if (gravado.status !== 200) return gravado
      const salvo = (await gravado.json()) as { answers: Record<string, unknown> }
      // ⚠️ A experimentação herda do modelo da cena a pergunta que fecha o bloco (o terceiro
      // tempo do ciclo), e o caminho da criança passa por respondê-la.
      const conteudo = ctx.courses.blocks.find((b) => b.id === ctx.ids[index])?.content
      const explica = blockCheckpoint(conteudo as InteractiveBlock)
      return ctx.request(`${caminho}/learning-attempts`, 'POST', {
        id: randomUUID(),
        revision: REVISION,
        answers: {
          ...salvo.answers,
          ...(explica ? { checkpoint: explica.correctChoiceId } : {}),
        },
        hintsUsed: 0,
      })
    }
    const project = {
      ...studioProject('Mesmo Dino'),
      ir: {
        version: 2,
        html: [],
        css: [],
        extensions: [],
        behavior: {
          start: [],
          molds: [],
          events: [],
          loops: [{ type: 'repeat', times: { type: 'num', value: 3 }, body: [] }],
        },
      },
    }
    const check = (section: LessonSection, snapshot: unknown = project) =>
      ctx.request(`/lessons/${ctx.lessonId}/sections/${section.id}/project-check`, 'POST', {
        revision: ctx.structureRevision,
        project: snapshot,
      })
    const submit = (snapshot: unknown = project) =>
      ctx.request(`/lessons/${ctx.lessonId}/blocks/${projectId}/studio-submission`, 'POST', {
        operationId: randomUUID(),
        revision: REVISION,
        project: snapshot,
      })
    expect((await discover(1)).status).toBe(423)
    expect((await discover(0)).status).toBe(200)
    expect((await json(ctx.read())).sectionProgress.completed).toBe(1)
    expect((await json(ctx.read())).blocks.filter((b) => b.id === projectId)).toHaveLength(1)
    expect((await json(check(firstGoal))).passed).toBe(true)
    expect((await submit()).status).toBe(423)
    expect((await discover(1)).status).toBe(200)
    expect((await json(ctx.read())).sectionProgress.completed).toBe(3)
    expect((await json(check(secondGoal))).passed).toBe(false)
    expect((await json(ctx.read())).sectionProgress.completed).toBe(3)
    expect((await json(ctx.read())).blocks.filter((b) => b.id === projectId)).toHaveLength(1)
    const extended = {
      ...project,
      ir: {
        ...project.ir,
        behavior: {
          ...project.ir.behavior,
          start: [{ type: 'var', name: 'pontos', value: { type: 'num', value: 0 } }],
        },
      },
    }
    expect((await json(check(secondGoal, extended))).passed).toBe(true)
    expect((await json(ctx.read())).sectionProgress.completed).toBe(4)
    expect(await ctx.studioSubmissions.getOne(USER, projectId)).toBeNull()
    expect((await ctx.attempt(2)).status).toBe(200)
    expect((await submit(extended)).status).toBe(200)
    expect((await json(ctx.read())).sectionProgress.percent).toBe(100)
  })
  test('a selected formative quiz allows an immediate retry and reports the same state on reload', async () => {
    const ctx = setup(),
      quizId = randomUUID()
    const section = ctx.sections[0]
    if (!section) throw new Error('Missing section')
    ctx.courses.blocks.push({
      id: quizId,
      lessonId: ctx.lessonId,
      kind: 'quiz',
      sortOrder: 4,
      contentRevision: REVISION,
      content: {
        kind: 'quiz',
        passingScore: 100,
        questions: [
          {
            id: 'q',
            prompt: 'Qual?',
            choices: [
              { id: 'yes', label: 'Sim' },
              { id: 'no', label: 'Não' },
            ],
            correctChoiceIds: ['yes'],
          },
        ],
      },
    })
    section.blockIds.push(quizId)
    section.completion.blockIds = [quizId]
    const attempt = async (answer: string) =>
      ctx.request(`/lessons/${ctx.lessonId}/blocks/${quizId}/quiz-attempts`, 'POST', {
        operationId: randomUUID(),
        revision: await quizRevisionForTest(ctx.app, quizId),
        answers: { q: [answer] },
      })
    const wrong = await attempt('no')
    expect(wrong.status).toBe(200)
    expect(await wrong.json()).toMatchObject({ passed: false, retryAvailableAt: null })
    const state = (await (await ctx.read()).json()) as {
      blocks: { id: string; quizState?: { retryAvailableAt: string | null } }[]
    }
    expect(state.blocks.find((b) => b.id === quizId)?.quizState?.retryAvailableAt).toBeNull()
    expect((await attempt('yes')).status).toBe(200)
    expect((await json(ctx.read())).sectionProgress.completed).toBe(1)
  })
  test('"explique em uma frase" fica com a tentativa do quiz, aparada e fora da nota', async () => {
    const ctx = setup(),
      quizId = randomUUID()
    ctx.courses.blocks.push({
      id: quizId,
      lessonId: ctx.lessonId,
      kind: 'quiz',
      sortOrder: 4,
      contentRevision: REVISION,
      content: {
        kind: 'quiz',
        passingScore: 100,
        questions: [
          {
            id: 'q',
            prompt: 'Qual critério decidiu?',
            choices: [
              { id: 'casos', label: 'Passa nos três casos' },
              { id: 'menor', label: 'Código menor' },
            ],
            correctChoiceIds: ['casos'],
          },
        ],
      },
    })
    ctx.sections[0]?.blockIds.push(quizId)
    const res = await ctx.request(
      `/lessons/${ctx.lessonId}/blocks/${quizId}/quiz-attempts`,
      'POST',
      {
        operationId: randomUUID(),
        revision: await quizRevisionForTest(ctx.app, quizId),
        answers: { q: ['casos'] },
        explanation: '  O pulo por tempo passou no teto baixo.  ',
      },
    )
    expect(res.status).toBe(200)
    expect((await res.json()).passed).toBe(true)
    const saved = ctx.quizAttempts.attempts.find((attempt) => attempt.blockId === quizId)
    expect(saved?.explanation).toBe('O pulo por tempo passou no teto baixo.')
    const longa = await ctx.request(
      `/lessons/${ctx.lessonId}/blocks/${quizId}/quiz-attempts`,
      'POST',
      {
        operationId: randomUUID(),
        revision: await quizRevisionForTest(ctx.app, quizId),
        answers: { q: ['casos'] },
        explanation: 'x'.repeat(601),
      },
    )
    expect(longa.status).toBe(400)
  })
  test.each([
    'quiz',
    'interactive',
  ] as const)('unselected %s blocks do not add hidden section requirements', async (kind) => {
    const ctx = setup()
    const blockId = randomUUID()
    const firstBlock = ctx.courses.blocks.find((b) => b.id === ctx.ids[0])
    const firstSection = ctx.sections[0]
    if (firstBlock?.content.kind !== 'interactive' || !firstSection)
      throw new Error('Missing fixture')
    const content =
      kind === 'quiz'
        ? {
            kind: 'quiz' as const,
            passingScore: 100,
            questions: [
              {
                id: 'q',
                prompt: 'Qual?',
                choices: [
                  { id: 'yes', label: 'Sim' },
                  { id: 'no', label: 'Não' },
                ],
                correctChoiceIds: ['yes'],
              },
            ],
          }
        : { ...firstBlock.content, required: true }
    ctx.courses.blocks.push({
      id: blockId,
      lessonId: ctx.lessonId,
      kind,
      sortOrder: 9,
      contentRevision: REVISION,
      content,
    })
    firstSection.blockIds.push(blockId)
    const view = await json(ctx.attempt(0))
    expect(view.sectionProgress.completed).toBe(1)
    expect(view.sectionProgress.sections[1]?.status).toBe('available')
  })
  test('seção sem critério de conclusão vira um item de AUTORIA (a faixa o troca fora do ensaio)', async () => {
    const ctx = setup()
    ctx.sections[0]!.completion = { version: 1, blockIds: [] }
    const view = await json(ctx.read())
    const itens = view.sectionProgress.sections[0]!.pendingItems as { kind: string; text: string }[]
    expect(itens.length).toBeGreaterThan(0)
    expect(itens.every((item) => item.kind === 'authoring')).toBe(true)
    expect(itens.map((item) => item.text)).toContain(
      'A verificação desta seção precisa ser configurada pelo professor.',
    )
  })
  test('o objetivo escrito de cada parte chega a quem aprende, e o vazio não vai', async () => {
    const ctx = setup()
    const [first, second] = ctx.sections
    if (!first || !second) throw new Error('Missing sections')
    first.objective = '  Escolha o pulo que funciona nos três casos de teste.  '
    second.objective = ''
    const view = (await (await ctx.read()).json()) as {
      sections: Array<{ objective?: string }>
    }
    expect(view.sections[0]?.objective).toBe('Escolha o pulo que funciona nos três casos de teste.')
    expect(view.sections[1] && 'objective' in view.sections[1]).toBe(false)
  })
  test('hides future content and refuses navigation, draft saves and attempts there', async () => {
    const ctx = setup()
    const view = await json(ctx.read())
    expect(Object.keys(view.sectionProgress.sections[2]!).sort()).toEqual([
      'id',
      'pending',
      'pendingItems',
      'status',
      'title',
    ])
    expect(view.blocks.map((b: { id: string }) => b.id)).toEqual([ctx.ids[0]!])
    expect(view.sectionProgress).toMatchObject({ completed: 0, total: 3, percent: 0 })
    // Os itens TIPADOS (30/09/2026): a razão do requisito na seção aberta, `locked` nas travadas,
    // e `pending` é o texto dos mesmos itens.
    expect(view.sectionProgress.sections[0]!.pendingItems).toEqual([
      { kind: 'LEARNING_GATE_INCOMPLETE', text: 'Termine o experimento' },
    ])
    expect(view.sectionProgress.sections[0]!.pending).toEqual(['Termine o experimento'])
    expect(view.sectionProgress.sections[1]!.pendingItems).toEqual([
      { kind: 'locked', text: 'Conclua a parte anterior' },
    ])
    expect(view.sectionProgress.sections.map((s: { status: string }) => s.status)).toEqual([
      'available',
      'locked',
      'locked',
    ])
    expect((await ctx.attempt(2)).status).toBe(423)
    expect(
      (
        await ctx.request(`/lessons/${ctx.lessonId}/navigation`, 'PUT', {
          sectionId: ctx.sections[2]?.id,
        })
      ).status,
    ).toBe(423)
    expect(
      (
        await ctx.request(
          `/lessons/${ctx.lessonId}/blocks/${ctx.ids[2]}/learning-progress`,
          'PUT',
          {
            revision: REVISION,
            answers: { checkpoint: 'prepare', passed: true },
            hintsUsed: 0,
            positionSeconds: null,
          },
        )
      ).status,
    ).toBe(423)
  })
  test('saving an answer and wrong attempts do not count; passing unlocks exactly the next section', async () => {
    const ctx = setup()
    await ctx.request(`/lessons/${ctx.lessonId}/blocks/${ctx.ids[0]}/learning-progress`, 'PUT', {
      revision: REVISION,
      answers: { checkpoint: 'prepare' },
      hintsUsed: 0,
      positionSeconds: null,
    })
    expect((await json(ctx.read())).sectionProgress.completed).toBe(0)
    expect((await ctx.attempt(0, 'draw')).status).toBe(200)
    expect((await json(ctx.read())).sectionProgress.completed).toBe(0)
    const response = await json(ctx.attempt(0))
    expect(response.sectionProgress.completed).toBe(1)
    const view = await json(ctx.read())
    expect(view.blocks).toHaveLength(2)
    expect(view.sectionProgress.sections.map((s: { status: string }) => s.status)).toEqual([
      'completed',
      'available',
      'locked',
    ])
  })
  test('review, retries and navigation never regress or duplicate milestones', async () => {
    const ctx = setup(),
      id = randomUUID()
    await ctx.attempt(0, 'prepare', id)
    await ctx.attempt(0, 'prepare', id)
    await ctx.attempt(0, 'draw')
    await ctx.request(`/lessons/${ctx.lessonId}/navigation`, 'PUT', {
      sectionId: ctx.sections[0]?.id,
    })
    const saved = await ctx.learningRepository.getSectionProgress(
      { userId: USER, subjectKind: 'adult_account' as const, accountId: USER },
      ctx.lessonId,
    )
    expect(saved.filter((s) => s.completedAt)).toHaveLength(1)
    expect((await json(ctx.read())).sectionProgress.completed).toBe(1)
  })
  test('the final section is required before completing the lesson', async () => {
    const ctx = setup()
    await ctx.attempt(0)
    await ctx.attempt(1)
    expect((await ctx.request(`/lessons/${ctx.lessonId}/complete`, 'POST')).status).toBe(409)
    expect((await json(ctx.read())).sectionProgress.percent).toBeLessThan(100)
    await ctx.attempt(2)
    expect((await json(ctx.read())).sectionProgress.percent).toBe(100)
    expect((await ctx.request(`/lessons/${ctx.lessonId}/complete`, 'POST')).status).toBe(200)
  })
  test('an old saved position cannot unlock a future section and profiles do not share evidence', async () => {
    const ctx = setup()
    await ctx.learningRepository.saveNavigation(
      { userId: USER, subjectKind: 'adult_account' as const, accountId: USER },
      ctx.lessonId,
      ctx.sections[2]!.id,
    )
    expect((await json(ctx.read())).learningProgress.sectionId).toBe(ctx.sections[0]!.id)
    await ctx.attempt(0)
    const other = randomUUID()
    grantLifetime(ctx.entitlements, { userId: other, courseRef: ctx.course.slug })
    const view = await json(
      ctx.request(`/courses/${ctx.course.slug}/lessons/${ctx.lessonId}`, 'GET', undefined, other),
    )
    expect(view.sectionProgress.completed).toBe(0)
  })
  test('completed legacy lessons remain reviewable without manufacturing section records', async () => {
    const ctx = setup()
    await ctx.progress.markComplete(
      USER,
      ctx.lessonId,
      ctx.course.courseId,
      new Date(),
      'adult_account',
    )
    const view = await json(ctx.read())
    expect(view.sectionProgress.percent).toBe(100)
    expect(view.blocks).toHaveLength(3)
    expect(
      await ctx.learningRepository.getSectionProgress(
        { userId: USER, subjectKind: 'adult_account' as const, accountId: USER },
        ctx.lessonId,
      ),
    ).toHaveLength(0)
  })
  test('direct quiz requests cannot reveal answers or record attempts in a future section', async () => {
    const ctx = setup(),
      quizId = randomUUID()
    ctx.courses.blocks.push({
      id: quizId,
      lessonId: ctx.lessonId,
      kind: 'quiz',
      sortOrder: 5,
      contentRevision: REVISION,
      content: {
        kind: 'quiz',
        passingScore: 100,
        questions: [
          {
            id: 'q',
            prompt: 'Qual?',
            choices: [
              { id: 'yes', label: 'Sim' },
              { id: 'no', label: 'Não' },
            ],
            correctChoiceIds: ['yes'],
          },
        ],
      },
    })
    ctx.sections[1]!.blockIds.push(quizId)
    const response = await ctx.request(
      `/lessons/${ctx.lessonId}/blocks/${quizId}/quiz-attempts`,
      'POST',
      {
        operationId: randomUUID(),
        revision: await quizRevisionForTest(ctx.app, quizId),
        answers: { q: ['yes'] },
      },
    )
    expect(response.status).toBe(423)
    expect(await response.text()).not.toContain('correctChoiceIds')
    expect(await ctx.quizAttempts.summarizeByBlockIds(USER, [quizId])).toEqual(new Map())
  })
  test('optional quizzes can be answered before and after completing the sections', async () => {
    const ctx = setup(),
      quizId = randomUUID()
    ctx.courses.blocks.push({
      id: quizId,
      lessonId: ctx.lessonId,
      kind: 'quiz',
      sortOrder: 4,
      contentRevision: REVISION,
      content: {
        kind: 'quiz',
        questions: [
          {
            id: 'q',
            prompt: 'O que vem primeiro?',
            choices: [
              { id: 'prepare', label: 'Preparar' },
              { id: 'draw', label: 'Desenhar' },
            ],
            correctChoiceIds: ['prepare'],
          },
        ],
      },
    })
    // O quiz opcional mora na PRIMEIRA seção, fora do critério de conclusão dela: não existe mais
    // lugar fora das seções, e sem nota de corte ele segue sendo conteúdo livre.
    ctx.learningRepository.structures.set(ctx.lessonId, {
      revision: ctx.structureRevision,
      sections: ctx.sections.map((section, index) =>
        index === 0 ? { ...section, blockIds: [...section.blockIds, quizId] } : section,
      ),
    })
    expect((await json(ctx.read())).blocks.some((b) => b.id === quizId)).toBe(true)
    const answer = async () =>
      ctx.request(`/lessons/${ctx.lessonId}/blocks/${quizId}/quiz-attempts`, 'POST', {
        operationId: randomUUID(),
        revision: await quizRevisionForTest(ctx.app, quizId),
        answers: { q: ['prepare'] },
      })
    expect((await answer()).status).toBe(200)
    expect((await json(ctx.read())).sectionProgress.completed).toBe(0)
    for (let index = 0; index < ctx.sections.length; index++) await ctx.attempt(index)
    expect((await json(ctx.read())).sectionProgress.percent).toBe(100)
    expect((await answer()).status).toBe(200)
  })
  test('a changed checkpoint revision rejects stale attempts; confirmed milestones survive edits', async () => {
    const ctx = setup()
    await ctx.attempt(0)
    const first = ctx.courses.blocks.find((b) => b.id === ctx.ids[0])
    const second = ctx.courses.blocks.find((b) => b.id === ctx.ids[1])
    if (!first || !second) throw new Error('Missing fixtures')
    first.contentRevision = 'new-first'
    second.contentRevision = 'new-second'
    expect((await ctx.attempt(1)).status).toBe(409)
    expect((await json(ctx.read())).sectionProgress.completed).toBe(1)
  })
  test('delivery requires the final section even if an earlier one is labeled closing', async () => {
    const ctx = setup(),
      projectId = randomUUID()
    ctx.courses.blocks.push({
      id: projectId,
      lessonId: ctx.lessonId,
      kind: 'studio',
      sortOrder: 4,
      contentRevision: REVISION,
      content: { kind: 'studio', initialProject: studioProject('Projeto da aula') as never },
    })
    const first = ctx.sections[0]
    if (!first) throw new Error('Missing fixture')
    const closing = {
      ...first,
      intent: 'closing' as const,
      blockIds: [...first.blockIds, projectId],
      completion: { ...first.completion, blockIds: [...first.completion.blockIds, projectId] },
    }
    const construction = ctx.sections.slice(1).map((s) => ({ ...s, workspaceBlockId: projectId }))
    ctx.learningRepository.structures.set(ctx.lessonId, {
      revision: ctx.structureRevision,
      sections: [closing, ...construction],
    })
    const submit = () =>
      ctx.request(`/lessons/${ctx.lessonId}/blocks/${projectId}/studio-submission`, 'POST', {
        operationId: randomUUID(),
        revision: REVISION,
        project: studioProject('Meu projeto'),
      })
    expect((await submit()).status).toBe(423)
    expect(await ctx.studioSubmissions.getOne(USER, projectId)).toBeNull()
    ctx.learningRepository.structures.set(ctx.lessonId, {
      revision: randomUUID(),
      sections: [...construction, closing],
    })
    expect((await submit()).status).toBe(423)
    await ctx.attempt(1)
    await ctx.attempt(2)
    await ctx.attempt(0)
    expect((await submit()).status).toBe(200)
    expect((await json(ctx.read())).sectionProgress.percent).toBe(100)
  })
  test('workspace is accessible before closing but cannot be submitted early; project check is separate', async () => {
    const ctx = setup(),
      projectId = randomUUID()
    ctx.courses.blocks.push({
      id: projectId,
      lessonId: ctx.lessonId,
      kind: 'studio',
      sortOrder: 4,
      contentRevision: REVISION,
      content: { kind: 'studio', initialProject: studioProject('Projeto da aula') as never },
    })
    const first = ctx.sections[0],
      last = ctx.sections[2]
    if (!first || !last) throw new Error('Missing fixtures')
    first.workspaceBlockId = projectId
    const sections = ctx.sections.map((s) =>
      s.id === first.id
        ? {
            ...s,
            completion: {
              ...s.completion,
              projectChecks: [
                { id: 'loop', label: 'Usar repetição', rule: { type: 'usesLoop' as const } },
                {
                  id: 'variable',
                  label: 'Criar pontos',
                  rule: { type: 'declaresVariable' as const, name: 'pontos' },
                },
                {
                  id: 'function',
                  label: 'Definir somar',
                  rule: { type: 'definesFunction' as const, name: 'somar' },
                },
                {
                  id: 'call',
                  label: 'Chamar somar',
                  rule: { type: 'callsFunction' as const, name: 'somar' },
                },
              ],
            },
          }
        : s.id === last.id
          ? {
              ...s,
              intent: 'closing' as const,
              blockIds: [...s.blockIds, projectId],
              completion: { ...s.completion, blockIds: [...s.completion.blockIds, projectId] },
            }
          : s,
    )
    ctx.learningRepository.structures.set(ctx.lessonId, {
      revision: ctx.structureRevision,
      sections,
    })
    expect((await json(ctx.read())).blocks.some((b: { id: string }) => b.id === projectId)).toBe(
      true,
    )
    expect(
      (
        await ctx.request(
          `/lessons/${ctx.lessonId}/blocks/${projectId}/studio-submission`,
          'POST',
          {
            operationId: randomUUID(),
            revision: REVISION,
            project: studioProject('Meu projeto'),
          },
        )
      ).status,
    ).toBe(423)
    const path = `/lessons/${ctx.lessonId}/sections/${first.id}/project-check`
    expect((await ctx.request(path, 'POST', { revision: randomUUID(), project: {} })).status).toBe(
      409,
    )
    const wrong = await json(
      ctx.request(path, 'POST', { revision: ctx.structureRevision, project: {}, passed: true }),
    )
    expect(wrong.passed).toBe(false)
    await ctx.attempt(0)
    expect((await json(ctx.read())).sectionProgress.completed).toBe(0)
    const good = await json(
      ctx.request(path, 'POST', {
        revision: ctx.structureRevision,
        project: {
          ir: {
            version: 2,
            html: [],
            css: [],
            extensions: [],
            behavior: {
              start: [{ type: 'var', name: 'pontos', value: { type: 'num', value: 0 } }],
              molds: [{ type: 'funcDecl', name: 'somar', params: [], body: [] }],
              events: [{ type: 'callFunction', name: 'somar', args: [] }],
              loops: [{ type: 'repeat', times: { type: 'num', value: 3 }, body: [] }],
            },
          },
        },
      }),
    )
    expect(good.passed).toBe(true)
    expect(good.sectionProgress.completed).toBe(1)
    expect(await ctx.studioSubmissions.getOne(USER, projectId)).toBeNull()
  })
})
