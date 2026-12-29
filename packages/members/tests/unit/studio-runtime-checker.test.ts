import { describe, expect, test } from 'bun:test'
import { ValidationError } from '@sistemazero/core/errors'
import { createEmptyProject } from '@sistemazero/studio/project'
import { prepareClassicCheckDocument } from '@sistemazero/studio/server-check'
import { generateProjectFiles } from '../../../studio/src/generators/project'
import { rotatingCubeExample } from '../../../studio/src/official-extensions/game-3d/examples'
import { gameThreeDManifest } from '../../../studio/src/official-extensions/game-3d/manifest'
import {
  ProjectCheckBusyError,
  ProjectCheckRejectedError,
  ProjectCheckUnavailableError,
} from '../../src/domain/learning/learning.errors'
import { createStudioRuntimeChecker } from '../../src/infrastructure/gateways/studio-runtime-checker'

const objective = {
  id: 'anda',
  rule: {
    type: 'behavior' as const,
    steps: [],
    expect: { target: { kind: 'text' as const }, compare: 'truthy' as const },
  },
}
const project = createEmptyProject('p1', 'Jogo')

function setup(reply: (body: Record<string, unknown>) => Response | Promise<Response>) {
  const bodies: Record<string, unknown>[] = []
  let clock = 0
  const checker = createStudioRuntimeChecker({
    runtimeUrl: 'https://runtime.test/',
    runtimeToken: 'token-with-enough-length',
    now: () => clock,
    fetchImpl: async (url, init) => {
      expect(String(url)).toBe('https://runtime.test/v1/check')
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>
      bodies.push(body)
      return reply(body)
    },
  })
  const run = (screenshots?: boolean, currentProject = project) =>
    checker.check({
      requester: 'u1',
      project: currentProject,
      kind: 'classic',
      objectives: [objective],
      ...(screenshots ? { screenshots } : {}),
    })
  return { checker, run, bodies, advance: (ms: number) => (clock += ms) }
}
const ok = (passed = true) =>
  Response.json({ ok: true, results: [{ id: 'anda', passed, detail: 'viu' }] })

describe('o adaptador do studio-runtime', () => {
  test('clássico vai como documento de prévia com o escopo sorteado', async () => {
    const ctx = setup(() => ok())
    expect(await ctx.run()).toEqual({ results: [{ id: 'anda', passed: true, detail: 'viu' }] })
    const body = ctx.bodies[0] ?? {}
    expect(body.mode).toBe('classic')
    expect(String(body.scope)).toMatch(/^__sz[a-f0-9]{24}$/)
    expect(String(body.document)).toContain('<!doctype html>')
    expect(String(body.executionId)).toMatch(/^check-[a-f0-9]{40}$/)
    expect(String(body.executionId)).not.toContain('u1')
  })

  test('o mesmo projeto com as mesmas regras reaproveita o resultado; depois do prazo, não', async () => {
    const ctx = setup(() => ok())
    await ctx.run()
    await ctx.run()
    expect(ctx.bodies).toHaveLength(1)
    ctx.advance(11 * 60_000)
    await ctx.run()
    expect(ctx.bodies).toHaveLength(2)
  })

  test('dois pedidos iguais ao mesmo tempo dividem uma ida', async () => {
    let release: (() => void) | undefined
    const entered = Promise.withResolvers<void>()
    const ctx = setup(
      () =>
        new Promise<Response>((resolve) => {
          release = () => resolve(ok())
          entered.resolve()
        }),
    )
    const both = Promise.all([ctx.run(), ctx.run()])
    await entered.promise
    release?.()
    await both
    expect(ctx.bodies).toHaveLength(1)
  })

  test('falha nunca aprova: rede, 5xx, resposta incompleta', async () => {
    await expect(
      setup(() => {
        throw new Error('rede')
      }).run(),
    ).rejects.toBeInstanceOf(ProjectCheckUnavailableError)
    await expect(
      setup(() =>
        Response.json({ ok: false, code: 'CHECK_FAILED', message: 'x' }, { status: 500 }),
      ).run(),
    ).rejects.toBeInstanceOf(ProjectCheckUnavailableError)
    await expect(
      setup(() => Response.json({ ok: true, results: [] })).run(),
    ).rejects.toBeInstanceOf(ProjectCheckUnavailableError)
  })

  test('falha não fica no cache: a próxima tentativa vai de novo', async () => {
    let first = true
    const ctx = setup(() => {
      if (first) {
        first = false
        return new Response('', { status: 502 })
      }
      return ok()
    })
    await expect(ctx.run()).rejects.toBeInstanceOf(ProjectCheckUnavailableError)
    expect((await ctx.run()).results[0]?.passed).toBe(true)
  })

  test.each([
    ['item nulo', [null]],
    ['veredito ausente', [{ id: 'anda' }]],
    ['veredito texto', [{ id: 'anda', passed: 'false' }]],
    [
      'IDs duplicados',
      [
        { id: 'anda', passed: false },
        { id: 'anda', passed: true },
      ],
    ],
    [
      'ID extra não solicitado',
      [
        { id: 'anda', passed: true },
        { id: 'estranho', passed: true },
      ],
    ],
    ['motivo fora do contrato', [{ id: 'anda', passed: false, detail: 7 }]],
  ])('Runtime200 com %s é indisponível, não falso nem cache', async (_name, results) => {
    const ctx = setup(() => Response.json({ ok: true, results }))
    for (let attempt = 0; attempt < 2; attempt++) {
      const failure = await ctx.run().then(
        () => undefined,
        (error: unknown) => error,
      )
      expect(failure).toBeInstanceOf(ProjectCheckUnavailableError)
    }
    expect(ctx.bodies).toHaveLength(2)
  })

  test('false boolean continua conclusivo e pode ser reutilizado sem uma nova execução', async () => {
    const ctx = setup(() => ok(false))
    expect((await ctx.run()).results).toEqual([{ id: 'anda', passed: false, detail: 'viu' }])
    expect((await ctx.run()).results[0]?.passed).toBe(false)
    expect(ctx.bodies).toHaveLength(1)
  })

  test('o que o jogo mostrou passa adiante, cortado no teto; o executor antigo não manda', async () => {
    const ctx = setup(() =>
      Response.json({
        ok: true,
        results: [
          { id: 'anda', passed: false, detail: 'viu', observado: `Fase ${'2'.repeat(200)}` },
        ],
      }),
    )
    const [item] = (await ctx.run()).results
    expect(item?.passed).toBe(false)
    expect(item?.observado?.startsWith('Fase 2')).toBe(true)
    expect(item?.observado?.length).toBe(80)
    const antigo = setup(() => ok(true))
    expect('observado' in ((await antigo.run()).results[0] ?? {})).toBe(false)
  })

  test('muitos testes seguidos e pedido recusado têm frases próprias', async () => {
    await expect(
      setup(() =>
        Response.json({ ok: false, code: 'RATE_LIMITED', message: 'x' }, { status: 429 }),
      ).run(),
    ).rejects.toBeInstanceOf(ProjectCheckBusyError)
    // A recusa é de autoria: a criança lê a frase de sempre e a equipe recebe o motivo.
    const recusa = await setup(() =>
      Response.json(
        { ok: false, code: 'INVALID_REQUEST', message: 'Grande demais.' },
        { status: 400 },
      ),
    )
      .run()
      .catch((error: unknown) => error)
    expect(recusa).toBeInstanceOf(ProjectCheckRejectedError)
    expect(recusa).toBeInstanceOf(ProjectCheckUnavailableError)
    expect((recusa as ProjectCheckRejectedError).reason).toBe('Grande demais.')
    expect((recusa as Error).message).toBe('Não consegui testar este projeto. Peça ajuda à equipe.')
    expect(
      await setup(() => new Response('grande', { status: 413 }))
        .run()
        .catch((error: unknown) => (error as ProjectCheckRejectedError).reason),
    ).toBe('O projeto ficou grande demais para o teste.')
  })

  test('a captura só vai quando pedida e nunca entra no cache', async () => {
    const ctx = setup((body) =>
      Response.json({
        ok: true,
        results: [{ id: 'anda', passed: true }],
        ...(body.screenshots ? { screenshots: { anda: 'anBlZw' } } : {}),
      }),
    )
    expect((await ctx.run()).screenshots).toBeUndefined()
    expect(ctx.bodies[0]?.screenshots).toBe(false)
    expect((await ctx.run(true)).screenshots).toEqual({ anda: 'anBlZw' })
    expect((await ctx.run(true)).screenshots).toEqual({ anda: 'anBlZw' })
    // As duas com captura foram ao executor; a da criança seguinte reaproveita o cache SEM captura.
    expect(ctx.bodies).toHaveLength(3)
    expect((await ctx.run()).screenshots).toBeUndefined()
    expect(ctx.bodies).toHaveLength(3)
  })
})

describe('o aquecimento do contêiner (23/11/2026)', () => {
  function warmSetup(status = 200) {
    const calls: { url: string; body: Record<string, unknown> }[] = []
    let clock = 0
    const checker = createStudioRuntimeChecker({
      runtimeUrl: 'https://runtime.test/',
      runtimeToken: 'token-with-enough-length',
      now: () => clock,
      fetchImpl: async (url, init) => {
        const body = JSON.parse(String(init?.body)) as Record<string, unknown>
        calls.push({ url: String(url), body })
        if (String(url).endsWith('/v1/check/warm'))
          return Response.json({ ok: status === 200 }, { status })
        return ok()
      },
    })
    return { checker, calls, advance: (ms: number) => (clock += ms) }
  }

  test('liga o MESMO contêiner que a verificação vai usar, sem esperar a resposta', async () => {
    const ctx = warmSetup()
    ctx.checker.warm?.({ requester: 'u1', threeD: true })
    await ctx.checker.check({ requester: 'u1', project, kind: 'classic', objectives: [objective] })
    const warm = ctx.calls.find((call) => call.url === 'https://runtime.test/v1/check/warm')
    const check = ctx.calls.find((call) => call.url === 'https://runtime.test/v1/check')
    expect(warm?.body).toEqual({ executionId: check?.body.executionId, threeD: true })
  })

  test('no máximo um aquecimento por criança a cada 3 minutos; outra criança é outra conta', async () => {
    const ctx = warmSetup()
    ctx.checker.warm?.({ requester: 'u1', threeD: false })
    ctx.checker.warm?.({ requester: 'u1', threeD: false })
    ctx.checker.warm?.({ requester: 'u2', threeD: false })
    await Bun.sleep(1)
    expect(ctx.calls).toHaveLength(2)
    ctx.advance(3 * 60_000)
    ctx.checker.warm?.({ requester: 'u1', threeD: false })
    await Bun.sleep(1)
    expect(ctx.calls).toHaveLength(3)
  })

  test('aquecimento que falha deixa a próxima abertura tentar de novo', async () => {
    const ctx = warmSetup(500)
    ctx.checker.warm?.({ requester: 'u1', threeD: false })
    await Bun.sleep(1)
    ctx.checker.warm?.({ requester: 'u1', threeD: false })
    await Bun.sleep(1)
    expect(ctx.calls).toHaveLength(2)
  })
})

test('salvar de novo sem mudar o programa mantém o documento exato e reaproveita o executor', async () => {
  const later = { ...project, updatedAt: project.updatedAt + 1000 }
  const scope = '__sz0123456789abcdef01234567'
  expect(await prepareClassicCheckDocument(later, scope)).toBe(
    await prepareClassicCheckDocument(project, scope),
  )
  const ctx = setup(() => ok())
  await ctx.run()
  await ctx.run(false, later)
  expect(ctx.bodies).toHaveLength(1)
})

test('o salvamento não apaga mudanças de código da identidade da verificação', async () => {
  const ctx = setup(() => ok())
  await ctx.run()
  await ctx.run(false, {
    ...project,
    updatedAt: project.updatedAt + 1000,
    files: { ...project.files, 'script.js': 'console.log("Mudou de verdade")' },
  })
  expect(ctx.bodies).toHaveLength(2)
})

test('datas diferentes do mesmo programa em voo compartilham apenas a execução, não o estado do aluno', async () => {
  const entered = Promise.withResolvers<void>()
  const released = Promise.withResolvers<Response>()
  const ctx = setup(() => {
    entered.resolve()
    return released.promise
  })
  const first = ctx.run()
  await entered.promise
  const second = ctx.run(false, { ...project, updatedAt: project.updatedAt + 1000 })
  released.resolve(ok())
  expect(await first).toEqual(await second)
  expect(ctx.bodies).toHaveLength(1)
})

test('a data de salvamento não faz a verificação ignorar regras novas', async () => {
  const ctx = setup(() => ok())
  await ctx.run()
  await ctx.checker.check({
    requester: 'u1',
    kind: 'classic',
    project: { ...project, updatedAt: project.updatedAt + 1000 },
    objectives: [
      {
        ...objective,
        rule: {
          ...objective.rule,
          expect: { target: { kind: 'text' }, compare: 'contains', value: 'Outra condição' },
        },
      },
    ],
  })
  expect(ctx.bodies).toHaveLength(2)
})

test('um estado de blocos inválido continua recusado mesmo com resultado anterior', async () => {
  const ctx = setup(() => ok())
  await ctx.run()
  // A semântica do IR ainda será conferida pelo preparador; nunca removê-lo da impressão.
  const changed = {
    ...project,
    updatedAt: project.updatedAt + 1000,
    blocksState: { changed: true },
  }
  await expect(ctx.run(false, changed)).rejects.toBeInstanceOf(ValidationError)
  expect(ctx.bodies).toHaveLength(1)
})

test('o programa equivalente de outro perfil tem sua própria execução', async () => {
  const ctx = setup(() => ok())
  await ctx.run()
  await ctx.checker.check({
    requester: 'outro-perfil',
    kind: 'classic',
    project,
    objectives: [objective],
  })
  expect(ctx.bodies).toHaveLength(2)
})

test('o documento 3D oficial também é idêntico após somente salvar novamente', async () => {
  const cube = createEmptyProject('cache-3d', 'Cubo')
  cube.ir = rotatingCubeExample.ir
  cube.files = generateProjectFiles({ ir: rotatingCubeExample.ir, projectName: 'Cubo' })
  cube.installedExtensions = [
    { id: gameThreeDManifest.id, version: gameThreeDManifest.version, installedAt: 0 },
  ]
  const later = { ...cube, updatedAt: cube.updatedAt + 1000 }
  const scope = '__sz0123456789abcdef01234567'
  expect(await prepareClassicCheckDocument(later, scope)).toBe(
    await prepareClassicCheckDocument(cube, scope),
  )
  const ctx = setup(() => ok())
  await ctx.run(false, cube)
  await ctx.run(false, later)
  expect(ctx.bodies).toHaveLength(1)
  expect(String(ctx.bodies[0]?.document)).toContain('SZGame3D')
})

test('a impressão e a execução usam a mesma cópia mesmo se o chamador editar durante o preparo', async () => {
  const current = createEmptyProject('captured-program', 'Jogo')
  current.files['script.js'] = 'console.log("CACHE_SNAPSHOT_ORIGINAL_20261205")'
  const preserved = { ...current, files: { ...current.files } }
  const ctx = setup(() => ok())
  const run = (value: unknown) =>
    ctx.checker.check({ requester: 'u1', kind: 'classic', project: value, objectives: [objective] })
  const pending = run(current)
  current.files['script.js'] = 'console.log("CACHE_SNAPSHOT_EDITED_20261205")'
  await pending
  expect(ctx.bodies[0]?.document).toBe(
    await prepareClassicCheckDocument(preserved, String(ctx.bodies[0]?.scope)),
  )
  await run(current)
  expect(ctx.bodies[1]?.document).toBe(
    await prepareClassicCheckDocument(current, String(ctx.bodies[1]?.scope)),
  )
  await run(preserved)
  expect(ctx.bodies).toHaveLength(2)
})
