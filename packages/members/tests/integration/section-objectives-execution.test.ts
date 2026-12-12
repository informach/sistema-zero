import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { defaultLessonSection, type LessonSection } from '@sistemazero/core/learning'
import {
  ProjectCheckRejectedError,
  ProjectCheckUnavailableError,
} from '../../src/domain/learning/learning.errors'
import type {
  ProjectExecutionChecker,
  ProjectExecutionCheckInput,
} from '../../src/domain/ports/project-execution-checker.port'
import { buildApp, grantLifetime, seedSampleCourse } from '../helpers'

/**
 * Objetivos que RODAM o jogo (etapa 3, 18/10/2026): o members manda ao executor só os objetivos
 * de execução, com o tipo e o modelo do bloco AUTORADO; junta com os de estrutura; e, se o
 * executor não responder, não aprova nem guarda nada.
 */
const USER = '11111111-1111-1111-1111-111111111111'
const REVISION = '12345678901234567890123456789012'

const classico = (loops: unknown[] = []) => ({
  formatVersion: 2,
  name: 'Meu jogo',
  files: {},
  ir: {
    version: 2,
    html: [],
    css: [],
    extensions: [],
    behavior: { molds: [], start: [], events: [], loops },
  },
})
const COM_LACO = classico([{ type: 'repeat', times: { type: 'num', value: 3 }, body: [] }])
const anda = {
  type: 'behavior' as const,
  steps: [{ action: 'press' as const, key: 'ArrowRight' as const }],
  expect: { target: { kind: 'value' as const, path: 'heroi.x' }, compare: 'changed' as const },
}

function fakeExecutor(answer: (input: ProjectExecutionCheckInput) => boolean | 'fora') {
  const calls: ProjectExecutionCheckInput[] = []
  const executor: ProjectExecutionChecker = {
    async check(input) {
      calls.push(input)
      const passed = answer(input)
      if (passed === 'fora') throw new ProjectCheckUnavailableError()
      return {
        results: input.objectives.map((o) => ({
          id: o.id,
          passed,
          ...(passed ? {} : { detail: 'o herói não andou' }),
        })),
        screenshots: { anda: 'anBlZw==' },
      }
    },
  }
  return { executor, calls }
}

function setup(
  executor?: ProjectExecutionChecker,
  initialProject: unknown = classico(),
  audience: 'kids' | 'adult' = 'kids',
) {
  const env = buildApp({ projectExecutor: executor })
  const course = seedSampleCourse(env.courses, 'curso-demo', 'published', audience)
  const lessonId = course.lessonIds[0]
  grantLifetime(env.entitlements, { userId: USER, courseRef: course.slug })
  env.courses.blocks = env.courses.blocks.filter((b) => b.lessonId !== lessonId)
  const studioId = randomUUID()
  env.courses.blocks.push({
    id: studioId,
    lessonId,
    kind: 'studio',
    sortOrder: 0,
    contentRevision: REVISION,
    content: { kind: 'studio', initialProject, solutionProject: COM_LACO },
  })
  const section: LessonSection = {
    ...defaultLessonSection(randomUUID(), 'Faça andar', []),
    intent: 'application',
    workspaceBlockId: studioId,
    completion: {
      version: 1,
      blockIds: [],
      projectChecks: [
        { id: 'laco', label: 'Use um laço', rule: { type: 'usesLoop' } },
        { id: 'anda', label: 'Faça o herói andar', rule: anda },
      ],
    },
  }
  const structureRevision = randomUUID()
  env.learningRepository.structures.set(lessonId, {
    revision: structureRevision,
    sections: [section],
  })
  const request = (
    path: string,
    method = 'GET',
    body?: unknown,
    headers: Record<string, string> = {},
  ) =>
    env.app.handle(
      new Request(`http://localhost/members${path}`, {
        method,
        headers: {
          'content-type': 'application/json',
          'x-auth-user-id': USER,
          ...(audience === 'kids'
            ? {
                'x-auth-account-id': headers['x-auth-user-id'] ?? USER,
                'x-auth-kids-context': 'student',
              }
            : {}),
          ...headers,
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
    )
  const check = (project: unknown, headers: Record<string, string> = {}) =>
    request(
      `/lessons/${lessonId}/sections/${section.id}/project-check`,
      'POST',
      { revision: structureRevision, project },
      headers,
    )
  const read = async () =>
    (await (await request(`/courses/${course.slug}/lessons/${lessonId}`)).json()) as {
      sections: { completion?: { projectChecks?: Record<string, unknown>[] } }[]
      sectionProgress: { sections: { objectives?: unknown }[] }
    }
  return { ...env, course, lessonId, request, check, read }
}

describe('objetivos que rodam o jogo, no servidor', () => {
  test('perfil Kids não lê aula adulta nem executa objetivos usando o acesso da conta', async () => {
    const fake = fakeExecutor(() => true)
    const ctx = setup(fake.executor, classico(), 'adult')
    const headers = {
      'x-auth-user-id': '22222222-2222-4222-8222-222222222222',
      'x-auth-account-id': USER,
      'x-auth-kids-context': 'student',
    }
    for (const role of ['customer', 'admin']) {
      const actor = { ...headers, 'x-auth-user-role': role, 'x-auth-user-status': 'active' }
      const lesson = await ctx.request(
        `/courses/${ctx.course.slug}/lessons/${ctx.lessonId}`,
        'GET',
        undefined,
        actor,
      )
      expect(lesson.status).toBe(403)
      expect((await ctx.check(COM_LACO, actor)).status).toBe(403)
    }
    expect(fake.calls).toHaveLength(0)
    expect(ctx.gamification.events).toHaveLength(0)
  })

  test('o mesmo perfil Kids conserva acesso e recompensa no curso infantil da conta', async () => {
    const fake = fakeExecutor(() => true)
    const ctx = setup(fake.executor, classico(), 'kids')
    const childId = '22222222-2222-4222-8222-222222222222'
    const headers = {
      'x-auth-user-id': childId,
      'x-auth-account-id': USER,
      'x-auth-kids-context': 'student',
    }
    expect((await ctx.check(COM_LACO, headers)).status).toBe(200)
    expect(fake.calls).toHaveLength(1)
    expect(ctx.gamification.events).toHaveLength(1)
    expect(ctx.gamification.events[0]).toMatchObject({ userId: childId, audience: 'kids' })
  })

  test.each([
    'kids',
    'adult',
  ] as const)('executor e recompensa preservam o público %s após a conciliação', async (audience) => {
    const fake = fakeExecutor(() => true)
    const ctx = setup(fake.executor, classico(), audience)
    const first = await ctx.check(COM_LACO)
    expect(first.status).toBe(200)
    expect(await first.json()).toMatchObject({ passed: true, gamification: { xpAwarded: 30 } })
    expect(ctx.gamification.events).toHaveLength(1)
    expect(ctx.gamification.events[0]).toMatchObject({
      userId: USER,
      audience,
      sourceType: 'studio_passed',
    })
    expect((await ctx.check(COM_LACO)).status).toBe(200)
    expect(ctx.gamification.events).toHaveLength(1)
    expect(fake.calls).toHaveLength(2)
  })

  test('a criança vê o tipo "o jogo faz algo" e nunca a regra', async () => {
    const ctx = setup(fakeExecutor(() => true).executor)
    const checks = (await ctx.read()).sections[0]?.completion?.projectChecks
    expect(checks?.[1]).toEqual({ id: 'anda', label: 'Faça o herói andar', kind: 'game' })
    expect(JSON.stringify(checks)).not.toContain('ArrowRight')
  })

  test('só os de execução vão ao executor, com o tipo do bloco; o resultado junta os dois', async () => {
    const fake = fakeExecutor(() => true)
    const ctx = setup(fake.executor)
    const response = await ctx.check(COM_LACO)
    expect(response.status).toBe(200)
    const body = (await response.json()) as { results: unknown; passed: boolean }
    expect(body.results).toEqual([
      { id: 'laco', passed: true },
      { id: 'anda', passed: true },
    ])
    expect(body.passed).toBe(true)
    expect(fake.calls).toHaveLength(1)
    expect(fake.calls[0]).toMatchObject({ kind: 'classic', requester: USER })
    expect(fake.calls[0]?.objectives).toEqual([{ id: 'anda', rule: anda }])
    // A criança não recebe o motivo nem a captura (são da equipe).
    expect(JSON.stringify(body)).not.toContain('anBlZw')
  })

  test('a resposta leva o que o jogo mostrou (coluna "Aconteceu"), sem guardar no progresso', async () => {
    const executor: ProjectExecutionChecker = {
      async check(input) {
        return {
          results: input.objectives.map((o) => ({ id: o.id, passed: false, observado: '42' })),
        }
      },
    }
    const ctx = setup(executor)
    const body = (await (await ctx.check(COM_LACO)).json()) as { results: unknown }
    expect(body.results).toEqual([
      { id: 'laco', passed: true },
      { id: 'anda', passed: false, observado: '42' },
    ])
    expect(JSON.stringify((await ctx.read()).sectionProgress)).not.toContain('observado')
  })

  test('o objetivo de execução que falha tranca a parte, mesmo com a estrutura certa', async () => {
    const ctx = setup(fakeExecutor(() => false).executor)
    const body = (await (await ctx.check(COM_LACO)).json()) as { passed: boolean; results: unknown }
    expect(body.passed).toBe(false)
    expect(JSON.stringify(body)).not.toContain('não andou')
  })

  test('executor fora do ar: 424 (fora do disjuntor do gateway) com frase de criança, nada guardado', async () => {
    const ctx = setup(fakeExecutor(() => 'fora').executor)
    const response = await ctx.check(COM_LACO)
    expect(response.status).toBe(424)
    expect(((await response.json()) as { error: { message: string } }).error.message).toBe(
      'Não consegui testar o seu jogo agora. Tente de novo.',
    )
    expect((await ctx.read()).sectionProgress.sections[0]?.objectives).toBeUndefined()
  })

  test('sem executor configurado: 424, nunca aprovação', async () => {
    const ctx = setup(undefined)
    expect((await ctx.check(COM_LACO)).status).toBe(424)
  })

  test('Pro: o modelo vem do projeto inicial da autora, não do que a criança mandou', async () => {
    const fake = fakeExecutor(() => true)
    const ctx = setup(fake.executor, {
      kind: 'pro',
      tree: {},
      proMeta: { templateId: 'canvas-puzzle' },
    })
    await ctx.check({ kind: 'pro', tree: {}, proMeta: { templateId: 'phaser-arcade' } })
    expect(fake.calls[0]).toMatchObject({ kind: 'pro', templateId: 'canvas-puzzle' })
  })

  test('"Testar agora" da equipe: motivo e captura, sem guardar; só equipe', async () => {
    const fake = fakeExecutor(() => false)
    const ctx = setup(fake.executor)
    const body = {
      project: COM_LACO,
      checks: [
        { id: 'laco', rule: { type: 'usesLoop' } },
        { id: 'anda', rule: anda },
      ],
    }
    const admin = { 'x-auth-user-role': 'admin', 'x-auth-user-status': 'active' }
    const response = await ctx.request('/admin/project-checks/test', 'POST', body, admin)
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      results: [
        { id: 'laco', passed: true },
        { id: 'anda', passed: false, detail: 'o herói não andou' },
      ],
      passed: false,
      screenshots: { anda: 'anBlZw==' },
    })
    expect(fake.calls[0]?.requester).toBe(`admin-${USER}`)
    // Só a equipe pede a captura; a verificação da criança nunca.
    expect(fake.calls[0]?.screenshots).toBe(true)
    await ctx.check(COM_LACO)
    expect(fake.calls[1]?.screenshots).toBeUndefined()
    expect([401, 403]).toContain(
      (await ctx.request('/admin/project-checks/test', 'POST', body)).status,
    )
    const broken = {
      ...body,
      checks: [{ id: 'x', rule: { ...anda, steps: [{ action: 'wait', ms: 99_000 }] } }],
    }
    expect((await ctx.request('/admin/project-checks/test', 'POST', broken, admin)).status).toBe(
      400,
    )
  })

  test('"Testar agora": gabarito de outro tipo que o inicial é recusado com o motivo', async () => {
    const fake = fakeExecutor(() => true)
    const ctx = setup(fake.executor)
    const admin = { 'x-auth-user-role': 'admin', 'x-auth-user-status': 'active' }
    const checks = [{ id: 'anda', rule: anda }]
    const outroTipo = await ctx.request(
      '/admin/project-checks/test',
      'POST',
      {
        project: { kind: 'pro', proMeta: { templateId: 'canvas-puzzle' } },
        initialProject: COM_LACO,
        checks,
      },
      admin,
    )
    expect(outroTipo.status).toBe(400)
    expect(JSON.stringify(await outroTipo.json())).toContain('outro tipo de projeto')
    const outroModelo = await ctx.request(
      '/admin/project-checks/test',
      'POST',
      {
        project: { kind: 'pro', proMeta: { templateId: 'canvas-puzzle' } },
        initialProject: { kind: 'pro', proMeta: { templateId: 'phaser-arcade' } },
        checks,
      },
      admin,
    )
    expect(outroModelo.status).toBe(400)
    expect(JSON.stringify(await outroModelo.json())).toContain('outro modelo Pro')
    // Nenhum dos dois chegou ao executor.
    expect(fake.calls).toHaveLength(0)
  })

  test('recusa do executor: a criança lê a frase de sempre, a equipe lê o motivo', async () => {
    const recusa: ProjectExecutionChecker = {
      async check() {
        throw new ProjectCheckRejectedError('Projeto Pro não confere variáveis diretamente.')
      },
    }
    const ctx = setup(recusa)
    const crianca = await ctx.check(COM_LACO)
    expect(crianca.status).toBe(424)
    expect(JSON.stringify(await crianca.json())).not.toContain('variáveis')
    const admin = { 'x-auth-user-role': 'admin', 'x-auth-user-status': 'active' }
    const equipe = await ctx.request(
      '/admin/project-checks/test',
      'POST',
      { project: COM_LACO, checks: [{ id: 'anda', rule: anda }] },
      admin,
    )
    expect(equipe.status).toBe(400)
    expect(JSON.stringify(await equipe.json())).toContain('não confere variáveis')
  })
})

describe('o aquecimento do contêiner ao abrir a parte (23/11/2026)', () => {
  function warmingExecutor() {
    const warmed: { requester: string; threeD: boolean }[] = []
    const executor: ProjectExecutionChecker = {
      async check(input) {
        return { results: input.objectives.map((o) => ({ id: o.id, passed: true })) }
      },
      warm(input) {
        warmed.push(input)
      },
    }
    return { executor, warmed }
  }
  const sectionOf = (ctx: ReturnType<typeof setup>) => {
    const structure = ctx.learningRepository.structures.get(ctx.lessonId)
    if (!structure) throw new Error('sem estrutura')
    return structure
  }
  const warm = (ctx: ReturnType<typeof setup>, sectionId: string, revision?: string) =>
    ctx.request(`/lessons/${ctx.lessonId}/sections/${sectionId}/project-check/warm`, 'POST', {
      revision: revision ?? sectionOf(ctx).revision,
    })

  test('a parte com objetivo que roda o jogo liga o contêiner da criança', async () => {
    const fake = warmingExecutor()
    const ctx = setup(fake.executor)
    const section = sectionOf(ctx).sections[0]!
    const response = await warm(ctx, section.id)
    expect(response.status).toBe(202)
    expect(await response.json()).toEqual({ warming: true })
    expect(fake.warmed).toEqual([{ requester: USER, threeD: false }])
  })

  test('a ida até um objeto 3D aquece o contêiner maior', async () => {
    const fake = warmingExecutor()
    const ctx = setup(fake.executor)
    const structure = sectionOf(ctx)
    const section = structure.sections[0]!
    const ida3d = {
      ...anda,
      steps: [
        {
          action: 'approachObject3d' as const,
          actorPath: 'personagem',
          targetPath: 'chave',
          timeoutMs: 7000,
          walkable: [{ minX: -10, maxX: 10, minZ: -10, maxZ: 10 }],
        },
      ],
    }
    ctx.learningRepository.structures.set(ctx.lessonId, {
      ...structure,
      sections: [
        {
          ...section,
          completion: {
            version: 1,
            blockIds: [],
            projectChecks: [{ id: 'chave', label: 'Ande até a chave', rule: ida3d }],
          },
        },
      ],
    })
    expect((await warm(ctx, section.id)).status).toBe(202)
    expect(fake.warmed).toEqual([{ requester: USER, threeD: true }])
  })

  test('sem objetivo que roda o jogo, ou só Python, nada liga', async () => {
    const fake = warmingExecutor()
    const ctx = setup(fake.executor)
    const structure = sectionOf(ctx)
    const section = structure.sections[0]!
    for (const projectChecks of [
      [{ id: 'laco', label: 'Use um laço', rule: { type: 'usesLoop' as const } }],
      [{ id: 'py', label: 'Faça andar', programmingLanguage: 'python' as const, rule: anda }],
    ]) {
      ctx.learningRepository.structures.set(ctx.lessonId, {
        ...structure,
        sections: [{ ...section, completion: { version: 1, blockIds: [], projectChecks } }],
      } as typeof structure)
      const response = await warm(ctx, section.id)
      expect(response.status).toBe(202)
      expect(await response.json()).toEqual({ warming: false })
    }
    expect(fake.warmed).toEqual([])
  })

  test('revisão velha, parte trancada e quem não tem o curso não ligam nada', async () => {
    const fake = warmingExecutor()
    const ctx = setup(fake.executor)
    const structure = sectionOf(ctx)
    const first = structure.sections[0]!
    expect((await warm(ctx, first.id, randomUUID())).status).toBe(409)
    const later: LessonSection = {
      ...first,
      id: randomUUID(),
      title: 'Depois',
      completion: {
        version: 1,
        blockIds: [],
        projectChecks: [{ id: 'anda2', label: 'Ande de novo', rule: anda }],
      },
    }
    ctx.learningRepository.structures.set(ctx.lessonId, {
      ...structure,
      sections: [first, later],
    })
    expect((await warm(ctx, later.id)).status).not.toBe(202)
    const stranger = await ctx.request(
      `/lessons/${ctx.lessonId}/sections/${first.id}/project-check/warm`,
      'POST',
      { revision: structure.revision },
      { 'x-auth-user-id': '33333333-3333-4333-8333-333333333333' },
    )
    expect(stranger.status).not.toBe(202)
    expect(fake.warmed).toEqual([])
  })
})

test.each([
  'kids',
  'adult',
] as const)('an unresolved model role returns a technical response for %s without progress or rewards', async (audience) => {
  const model = classico()
  const initial = {
    ...model,
    ir: {
      ...model.ir,
      behavior: {
        ...model.ir.behavior,
        start: [
          { type: 'var', __id: 'actor', name: 'heroi', value: { type: 'bool', value: false } },
        ],
      },
    },
  }
  const fake = fakeExecutor(() => true)
  const ctx = setup(fake.executor, initial, audience)
  const response = await ctx.check(COM_LACO)
  expect(response.status).toBe(424)
  expect(await response.json()).toMatchObject({
    error: { code: 'PROJECT_CHECK_SYMBOL_UNRESOLVED' },
  })
  expect(fake.calls).toHaveLength(0)
  expect((await ctx.read()).sectionProgress.sections[0]?.objectives).toBeUndefined()
  expect(ctx.gamification.events).toHaveLength(0)
})

test.each([
  ['kids', false],
  ['adult', false],
  ['kids', true],
  ['adult', true],
] as const)('learner-created roles use only this section private examples for %s; private update=%s', async (audience, privateUpdate) => {
  const observed: string[] = []
  let mutateReference = () => {}
  const executor: ProjectExecutionChecker = {
    async check(input) {
      return {
        results: input.objectives.map((objective) => {
          const rule = objective.rule
          if (rule.type !== 'behavior' || rule.expect.target.kind !== 'value')
            throw new Error('Wrong test criterion')
          observed.push(rule.expect.target.path)
          const captured = input.project
          if (
            typeof captured !== 'object' ||
            captured === null ||
            !('files' in captured) ||
            typeof captured.files !== 'object' ||
            captured.files === null ||
            !('script.js' in captured.files) ||
            typeof captured.files['script.js'] !== 'string'
          )
            throw new Error('Missing captured source')
          const passed = new Function(
            `${captured.files['script.js']}\ntry { return ${rule.expect.target.path} === false } catch { return false }`,
          )()
          mutateReference()
          return { id: objective.id, passed }
        }),
      }
    },
  }
  const ctx = setup(executor, classico(), audience)
  const structure = ctx.learningRepository.structures.get(ctx.lessonId)
  const section = structure?.sections[0]
  const workspace = ctx.courses.blocks.find(
    (block) => block.lessonId === ctx.lessonId && block.kind === 'studio',
  )
  if (!structure || !section || !workspace || workspace.content.kind !== 'studio')
    throw new Error('Missing fixture workspace')
  const author = (name: string, id: string) => ({
    formatVersion: 2 as const,
    name: 'Referência privada',
    installedExtensions: [],
    files: { 'index.html': '', 'style.css': '', 'script.js': `let ${name} = false;` },
    ir: {
      version: 2,
      html: [],
      css: [],
      extensions: [],
      behavior: {
        molds: [],
        loops: [],
        events: [],
        start: [{ type: 'var', __id: id, name, value: { type: 'bool', value: false } }],
      },
    },
  })
  const solutionId = randomUUID(),
    otherId = randomUUID(),
    otherSection = randomUUID()
  workspace.content.projectExamples = {
    version: 1,
    examples: {
      [solutionId]: author('temChave', 'author-memory'),
      [otherId]: author('outroPapel', 'other-memory'),
    },
    sections: {
      [section.id]: { solutionExampleId: solutionId },
      [otherSection]: { solutionExampleId: otherId },
    },
  }
  structure.sections.push({
    ...defaultLessonSection(otherSection, 'Outra parte', []),
    workspaceBlockId: workspace.id,
  })
  section.completion = {
    version: 1,
    blockIds: [],
    projectChecks: [
      {
        id: 'memory',
        label: 'Crie a lembrança',
        rule: {
          type: 'behavior',
          steps: [],
          expect: { target: { kind: 'value', path: 'temChave' }, compare: 'equals', value: false },
        },
      },
    ],
  }
  const publicRevision = workspace.contentRevision
  if (privateUpdate)
    mutateReference = () => {
      if (workspace.content.kind !== 'studio') throw new Error('Missing workspace')
      delete workspace.content.projectExamples
    }
  const response = await ctx.check(author('possoAbrir', 'learner-memory'))
  if (privateUpdate) {
    expect(workspace.contentRevision).toBe(publicRevision)
    expect(response.status).toBe(409)
    expect((await ctx.read()).sectionProgress.sections[0]?.objectives).toBeUndefined()
    expect(ctx.gamification.events).toHaveLength(0)
    return
  }
  expect(response.status).toBe(200)
  const body = await response.json()
  expect(body.passed).toBe(true)
  expect(observed).toEqual(['possoAbrir'])
  expect(JSON.stringify(body)).not.toContain('temChave')
  expect(JSON.stringify(body)).not.toContain('outroPapel')
})

test('admin execution tests bind private section references without granting learner progress', async () => {
  const executor: ProjectExecutionChecker = {
    async check(input) {
      const captured = input.project as { files: { 'script.js': string } }
      return {
        results: input.objectives.map(({ id, rule }) => {
          if (rule.type !== 'behavior' || rule.expect.target.kind !== 'value')
            throw new Error('Wrong criterion')
          return {
            id,
            passed:
              new Function(
                `${captured.files['script.js']}\nreturn ${rule.expect.target.path} === false`,
              )() === true,
          }
        }),
      }
    },
  }
  const ctx = setup(executor)
  const memory = (name: string, value: boolean) => ({
    formatVersion: 2,
    name: 'Referência privada',
    installedExtensions: [],
    files: { 'index.html': '', 'style.css': '', 'script.js': `let ${name} = ${value};` },
    ir: {
      version: 2,
      html: [],
      css: [],
      extensions: [],
      behavior: {
        molds: [],
        events: [],
        loops: [],
        start: [{ type: 'var', name, value: { type: 'bool', value } }],
      },
    },
  })
  const reference = memory('temChave', false)
  const body = {
    initialProject: classico(),
    referenceProjects: [reference],
    project: memory('possoAbrir', false),
    checks: [
      {
        id: 'memory',
        rule: {
          type: 'behavior',
          steps: [],
          expect: { target: { kind: 'value', path: 'temChave' }, compare: 'equals', value: false },
        },
      },
    ],
  }
  const admin = { 'x-auth-user-role': 'admin', 'x-auth-user-status': 'active' }
  const response = await ctx.request('/admin/project-checks/test', 'POST', body, admin)
  expect(response.status).toBe(200)
  const result = await response.json()
  expect(result.passed).toBe(true)
  expect(JSON.stringify(result)).not.toContain('temChave')
  const wrong = await ctx.request(
    '/admin/project-checks/test',
    'POST',
    { ...body, project: memory('possoAbrir', true) },
    admin,
  )
  expect((await wrong.json()).passed).toBe(false)
  for (const referenceProjects of [[{}], [reference, reference, reference]]) {
    const invalid = await ctx.request(
      '/admin/project-checks/test',
      'POST',
      { ...body, referenceProjects },
      admin,
    )
    expect([400, 422]).toContain(invalid.status)
  }
  expect([401, 403]).toContain(
    (await ctx.request('/admin/project-checks/test', 'POST', body)).status,
  )
  expect(ctx.learningRepository.sectionProgress.size).toBe(0)
  expect(ctx.gamification.events).toHaveLength(0)
})
