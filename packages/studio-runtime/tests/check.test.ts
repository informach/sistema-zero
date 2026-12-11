import { describe, expect, mock, test } from 'bun:test'
import { memoryArtifactBucket } from './artifact-bucket'
import { checkPoolNamespace } from './check-pool-sqlite'

mock.module('@cloudflare/sandbox', () => ({
  getSandbox: () => {
    throw new Error('O teste precisa fornecer o sandbox.')
  },
  Sandbox: class {},
}))

const { createStudioRuntimeHandler } = await import('../src/index')
const { parseCheckRequest, proCheckEntry, proCheckModules, withCheckEntry, CHECK_ENTRY_PATH } =
  await import('../src/check')
type Env = import('../src/index').Env
type SandboxFactory = NonNullable<Parameters<typeof createStudioRuntimeHandler>[0]>

const TOKEN = 'runtime-test-token-with-32-characters'
const SCOPE = '__sz0123456789abcdef01234567'
const anda = {
  id: 'anda',
  rule: {
    type: 'behavior',
    steps: [{ action: 'press', key: 'ArrowRight' }],
    expect: { target: { kind: 'value', path: 'heroi.x' }, compare: 'changed' },
  },
}
const vitoria = {
  id: 'venceu',
  rule: {
    type: 'behavior',
    steps: [],
    expect: { target: { kind: 'game', field: 'phase' }, compare: 'equals', value: 'won' },
  },
}
const dobro = {
  id: 'dobro',
  rule: {
    type: 'functionReturns',
    name: 'dobro',
    module: 'src/regras.ts',
    cases: [{ args: [2], expected: 4 }],
  },
}
const classicBody = {
  mode: 'classic',
  executionId: 'check-1234567890abcdef',
  scope: SCOPE,
  document: '<!doctype html><title>jogo</title>',
  objectives: [anda],
}
const proBody = {
  mode: 'pro',
  executionId: 'check-1234567890abcdef',
  scope: SCOPE,
  templateId: 'canvas-puzzle',
  files: {
    'index.html': '<!doctype html><body><div id="app"></div></body>',
    'src/main.ts': "import './regras'",
    'src/regras.ts': 'export function dobro(n: number) { return n * 2 }',
  },
  objectives: [vitoria, dobro],
}

function setup(
  options: {
    compiled?: boolean
    silentBuild?: boolean
    ran?: boolean
    observations?: unknown[]
    rate?: boolean
    threeDConfigured?: boolean
    cleanupFails?: boolean
    warmFails?: boolean
    sandboxFactory?: NonNullable<SandboxFactory>
  } = {},
) {
  const written = new Map<string, string>()
  const commands: string[] = []
  const identities: string[] = []
  const namespaces: unknown[] = []
  const sandboxOptions: unknown[] = []
  const rateKeys: string[] = []
  let destroyed = 0
  const sandbox = {
    destroy: async () => {
      destroyed++
    },
    mkdir: async () => undefined,
    writeFile: async (path: string, content: string) => {
      written.set(path.replace(/^\/workspace\/builds\/[a-f0-9]+\//, ''), content)
    },
    readFile: async (path: string) => {
      if (path.endsWith('check-result.json'))
        return { content: JSON.stringify({ observations: options.observations ?? [] }) }
      if (path.endsWith('check-shot-0.jpg'))
        return { content: Buffer.from('jpeg').toString('base64') }
      throw new Error(`arquivo inesperado: ${path}`)
    },
    exec: async (command: string) => {
      commands.push(command)
      if (command.includes('vite/bin/vite.js'))
        return {
          success: options.compiled ?? true,
          stdout: '',
          stderr:
            options.compiled === false
              ? options.silentBuild
                ? ''
                : 'error during build:\nsrc/main.ts: erro de sintaxe'
              : '',
        }
      if (command.includes('check-objectives.mjs'))
        return { success: options.ran ?? true, stdout: '', stderr: 'falhou' }
      if (command.includes('check-warm.mjs'))
        return { success: !options.warmFails, stdout: '', stderr: '' }
      if (command.startsWith('rm -rf'))
        return { success: !options.cleanupFails, stdout: '', stderr: '' }
      return { success: true, stdout: '', stderr: '' }
    },
  }
  const factory = ((namespace: unknown, identity: string, opts: unknown) => {
    namespaces.push(namespace)
    identities.push(identity)
    sandboxOptions.push(opts)
    return sandbox
  }) as unknown as SandboxFactory
  const env = {
    CheckSandboxPools: checkPoolNamespace(),
    STUDIO_CHECK_WARMING_ENABLED: '1',
    ProBuildSandbox: {} as Env['ProBuildSandbox'],
    ...(options.threeDConfigured === false
      ? {}
      : { ThreeDCheckSandbox: {} as NonNullable<Env['ThreeDCheckSandbox']> }),
    BUILD_RATE_LIMITER: {
      limit: async ({ key }: { key: string }) => {
        rateKeys.push(key)
        return { success: options.rate ?? true }
      },
    },
    INTERNAL_TOKEN: TOKEN,
    PRO_ARTIFACTS: memoryArtifactBucket().bucket,
  } satisfies Env
  const handler = createStudioRuntimeHandler(options.sandboxFactory ?? factory)
  const call = async (body: unknown, token = TOKEN, path = '/v1/check') => {
    type WorkerRequest = Parameters<NonNullable<typeof handler.fetch>>[0]
    return handler.fetch!(
      new Request(`https://runtime.test${path}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }) as unknown as WorkerRequest,
      env,
      {} as ExecutionContext,
    )
  }
  const warm = (body: unknown, token = TOKEN) => call(body, token, '/v1/check/warm')
  return {
    factory,
    call,
    warm,
    written,
    commands,
    identities,
    namespaces,
    sandboxOptions,
    rateKeys,
    env,
    destroyed: () => destroyed,
  }
}

describe('POST /v1/check', () => {
  test('the interruption switch preserves a successful exclusive check and skips warming', async () => {
    const context = setup({
      observations: [
        {
          id: 'anda',
          type: 'behavior',
          initial: { found: true, value: 0 },
          final: { found: true, value: 1 },
        },
      ],
    })
    context.env.STUDIO_CHECK_WARMING_ENABLED = '0'
    const response = await context.call(classicBody)
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      ok: true,
      results: [{ id: 'anda', passed: true }],
    })
    expect(context.destroyed()).toBe(1)
    expect(
      await (await context.warm({ executionId: classicBody.executionId, threeD: false })).json(),
    ).toMatchObject({ ok: true, skipped: true, disabled: true })
    expect(context.env.CheckSandboxPools.allocations).toHaveLength(0)
  })
  test.each([
    'execution',
    'cleanup',
  ])('R12: a %s failure cannot kill another tab of the same profile', async (failure) => {
    const reserved = Promise.withResolvers<void>()
    const validStarted = Promise.withResolvers<void>()
    const failedFinished = Promise.withResolvers<void>()
    const ports = new Map<string, ReturnType<NonNullable<SandboxFactory>>>()
    const files = new Map<string, string>()
    const factory = new Proxy(setup().factory, {
      apply(_targetFactory, receiver, args) {
        const [namespace, id, options] = args
        const existing = ports.get(id)
        if (existing) return existing
        const context = setup({
          observations: [
            {
              id: 'anda',
              type: 'behavior',
              initial: { found: true, value: 0 },
              final: { found: true, value: 1 },
            },
          ],
        })
        const target = Reflect.apply(context.factory, receiver, [namespace, id, options])
        let destroyed = false
        const port = new Proxy(target, {
          get(target, property, receiver) {
            if (property === 'writeFile')
              return async (path: string, content: string) => {
                files.set(path, content)
                return target.writeFile(path, content)
              }
            if (property === 'destroy')
              return async () => {
                destroyed = true
                await target.destroy()
                failedFinished.resolve()
              }
            if (property === 'exec')
              return async (command: string, opts: { cwd?: string; timeout?: number }) => {
                if (command.includes('check-objectives.mjs')) {
                  const bad = files.get(`${opts.cwd}/game.html`)?.includes('bad-operation')
                  if (bad) {
                    await validStarted.promise
                    if (failure === 'execution')
                      return { success: false, stdout: '', stderr: 'expected failure' }
                  } else {
                    validStarted.resolve()
                    await failedFinished.promise
                    if (destroyed) throw new Error('Another tab destroyed the active container')
                  }
                }
                if (
                  failure === 'cleanup' &&
                  command.startsWith('rm -rf') &&
                  [...files.entries()].some(
                    ([path, body]) =>
                      body.includes('bad-operation') &&
                      command.includes(path.replace('/game.html', '')),
                  )
                )
                  return { success: false, stdout: '', stderr: 'expected cleanup failure' }
                return target.exec(command, opts)
              }
            return Reflect.get(target, property, receiver)
          },
        })
        ports.set(id, port)
        reserved.resolve()
        return port
      },
    })
    const context = setup({ sandboxFactory: factory })
    const bad = context.call({ ...classicBody, document: '<!doctype html><p>bad-operation</p>' })
    await reserved.promise
    const valid = context.call({
      ...classicBody,
      document: '<!doctype html><p>valid-operation</p>',
    })
    const [badResponse, validResponse] = await Promise.all([bad, valid])
    expect(badResponse.status).toBe(failure === 'execution' ? 500 : 200)
    expect(validResponse.status).toBe(200)
    expect(await validResponse.json()).toMatchObject({
      ok: true,
      results: [{ id: 'anda', passed: true }],
    })
    expect(
      context.env.CheckSandboxPools.allocations.map(
        (lease) => lease.kind === 'lease' && lease.pooled,
      ),
    ).toEqual([true, false])
  })

  test('o Pro convertido verifica uma cópia publicada do motor 2D antes de aplicar o teto do autor', async () => {
    const {
      currentProEngineCopies,
      PRO_ENGINE_EXTENSION_IDS,
      PRO_ENGINE_VARIANTS,
      proEngineCopyPath,
    } = await import('../../studio/src/modes/pro/proEngineCopies')
    for (const id of PRO_ENGINE_EXTENSION_IDS) {
      const copies = await currentProEngineCopies(id)
      for (const variant of PRO_ENGINE_VARIANTS) {
        const path = proEngineCopyPath(id)
        const engine = copies[variant]
        const context = setup({ compiled: false })
        const response = await context.call({
          ...proBody,
          templateId: 'vanilla-vite',
          files: { ...proBody.files, [path]: engine },
        })
        expect(response.status, `${id}/${variant}`).toBe(200)
        expect(context.written.get(path)).toBe(engine)
        // Não compilar é resposta do teste: o contêiner fica para o próximo.
        expect(context.destroyed()).toBe(0)
      }
    }
  })

  test('a conferência do Pro não isenta motor editado, motor em outro caminho nem arquivo grande do autor', async () => {
    const { currentProEngineCopies, proEngineCopyPath } = await import(
      '../../studio/src/modes/pro/proEngineCopies'
    )
    const engine = (await currentProEngineCopies('game-2d')).completo
    for (const [path, content] of [
      [proEngineCopyPath('game-2d'), `${engine} `],
      [proEngineCopyPath('game-2d-advanced'), engine],
      ['src/grande.js', 'x'.repeat(256_001)],
    ] as const) {
      const context = setup()
      const response = await context.call({
        ...proBody,
        files: { ...proBody.files, [path]: content },
      })
      expect(response.status).toBe(400)
      expect(context.commands).toHaveLength(0)
      expect(context.destroyed()).toBe(0)
    }
  })

  test('somente navegação 3D usa capacidade dedicada; ausência da capacidade falha fechada', async () => {
    const objective = {
      id: 'alvo-3d',
      rule: {
        type: 'behavior',
        steps: [
          {
            action: 'approachObject3d',
            actorPath: 'personagem',
            targetPath: 'chave',
            timeoutMs: 7000,
            walkable: [{ minX: -10, maxX: 10, minZ: -10, maxZ: 10 }],
          },
        ],
        expect: {
          target: { kind: 'value', path: 'chave.visible' },
          compare: 'equals',
          value: false,
        },
      },
    }
    const normal = setup({
      observations: [{ id: 'anda', type: 'behavior', final: { found: true, value: 1 } }],
    })
    await normal.call(classicBody)
    expect(normal.namespaces).toEqual([normal.env.ProBuildSandbox])
    const dedicated = setup({
      observations: [{ id: 'alvo-3d', type: 'behavior', actionFailure: 'navigation-blocked' }],
    })
    const result = await dedicated.call({ ...classicBody, objectives: [objective] })
    expect(result.status).toBe(200)
    expect(((await result.json()) as { results: { passed: boolean }[] }).results[0]?.passed).toBe(
      false,
    )
    expect(dedicated.namespaces).toEqual([dedicated.env.ThreeDCheckSandbox])
    const missing = setup({ threeDConfigured: false })
    expect((await missing.call({ ...classicBody, objectives: [objective] })).status).toBe(500)
    expect(missing.namespaces).toHaveLength(0)
  })
  test('directional observation remains conclusive only with its complete official idle/action evidence', async () => {
    const body = {
      ...classicBody,
      objectives: [
        {
          id: 'subir',
          rule: {
            type: 'behavior',
            observation: { type: 'idleBeforeAction', idleMs: 80 },
            steps: [{ action: 'press', key: 'ArrowUp', holdMs: 80 }],
            expect: {
              target: { kind: 'spritePosition', path: 'avatar', axis: 'y' },
              compare: 'decreased',
            },
          },
        },
      ],
    }
    const sample = (y: number, frame: number) => ({
      x: 50,
      y,
      frame,
      generation: 0,
      errors: 0,
      paused: false,
    })
    const observed = (delta: number) => ({
      id: 'subir',
      type: 'behavior',
      initial: { found: true, value: 70 },
      final: { found: true, value: 70 + delta },
      motion: {
        baselineInitial: sample(70, 1),
        baselineFinal: sample(70, 4),
        actionInitial: sample(70, 5),
        actionFinal: sample(70 + delta, 8),
      },
    })
    for (const delta of [-2, 0, 2]) {
      const context = setup({ observations: [observed(delta)] })
      const response = await context.call(body)
      expect(response.status).toBe(200)
      expect(await response.json()).toMatchObject({
        ok: true,
        results: [{ id: 'subir', passed: delta < 0 }],
      })
    }
    const earlyError = observed(-2)
    earlyError.motion.baselineInitial.errors = 1
    const noFrames = observed(-2)
    noFrames.motion.actionFinal.frame = noFrames.motion.actionInitial.frame
    for (const observation of [
      earlyError,
      noFrames,
      { id: 'subir', type: 'behavior', error: 'O personagem foi destruído.' },
    ]) {
      const context = setup({ observations: [observation] })
      const response = await context.call(body)
      expect(response.status).toBe(500)
      expect(await response.json()).toMatchObject({ ok: false, code: 'CHECK_FAILED' })
      expect(context.destroyed()).toBe(1)
    }
  })

  test('clássico: serve o documento, julga com a régua do core e devolve a captura', async () => {
    const context = setup({
      observations: [
        {
          id: 'anda',
          type: 'behavior',
          initial: { found: true, value: 10 },
          final: { found: true, value: 30 },
          screenshot: 'check-shot-0.jpg',
        },
      ],
    })
    const response = await context.call({ ...classicBody, screenshots: true })
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      ok: true,
      // `observado`: a leitura final, para a coluna "Aconteceu" do Construtor.
      results: [{ id: 'anda', passed: true, observado: '30' }],
      screenshots: { anda: Buffer.from('jpeg').toString('base64') },
    })
    expect(context.written.get('game.html')).toBe(classicBody.document)
    expect(JSON.parse(context.written.get('check-options.json') ?? '{}')).toMatchObject({
      mode: 'classic',
      scope: SCOPE,
      kit: false,
      screenshots: true,
    })
    expect(context.commands.some((command) => command.includes('vite'))).toBe(false)
    // A clean, exclusively reserved generation stays reusable; only its request directory leaves.
    expect(context.identities).toHaveLength(1)
    expect(context.identities[0]).toMatch(/^check-[a-f0-9]{32}$/)
    expect(context.commands.at(-1)).toMatch(/^rm -rf -- '\/workspace\/builds\/[a-f0-9]{32}'$/)
    expect(context.destroyed()).toBe(0)
  })

  test('relatório ausente é indisponibilidade, nunca reprovação guardável', async () => {
    const context = setup({ observations: [] })
    const response = await context.call(classicBody)
    expect(response.status).toBe(500)
    expect(await response.json()).toMatchObject({ ok: false, code: 'CHECK_FAILED' })
  })

  test('leitura truncada/erro é indisponível, mas valor divergente observado reprova', async () => {
    for (const final of [
      { found: true, value: { $sz: 'large' } },
      { found: true, value: 2, error: 'leitura incompleta' },
    ]) {
      const context = setup({ observations: [{ id: 'anda', type: 'behavior', final }] })
      const response = await context.call(classicBody)
      expect(response.status).toBe(500)
      expect(await response.json()).toMatchObject({ ok: false, code: 'CHECK_FAILED' })
    }
    const context = setup({
      observations: [
        {
          id: 'anda',
          type: 'behavior',
          initial: { found: true, value: 2 },
          final: { found: true, value: 2 },
        },
      ],
    })
    const response = await context.call(classicBody)
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      ok: true,
      results: [{ id: 'anda', passed: false }],
    })
  })

  test('Pro: compila com a entrada do teste e avisa o script que é kit', async () => {
    const context = setup({
      observations: [
        { id: 'venceu', type: 'behavior', final: { found: true, value: 'playing' } },
        { id: 'dobro', type: 'functionReturns', cases: [{ ok: true, value: 4 }] },
      ],
    })
    const body = (await (await context.call(proBody)).json()) as {
      results: { id: string; passed: boolean }[]
    }
    expect(body.results.map((r) => [r.id, r.passed])).toEqual([
      ['venceu', false],
      ['dobro', true],
    ])
    expect(context.written.get(CHECK_ENTRY_PATH)).toContain('import * as m0 from "./src/regras.ts"')
    expect(context.written.get('index.html')).toContain(
      `<script type="module" src="./${CHECK_ENTRY_PATH}"></script></body>`,
    )
    expect(JSON.parse(context.written.get('check-options.json') ?? '{}').kit).toBe(true)
  })

  test('Pro que não compila não cumpre nada (é resposta, não falha do executor)', async () => {
    const context = setup({ compiled: false })
    const response = await context.call(proBody)
    expect(response.status).toBe(200)
    const body = (await response.json()) as { results: { passed: boolean; detail: string }[] }
    expect(body.results.every((r) => !r.passed && r.detail.includes('não compilou'))).toBe(true)
    expect(context.commands.some((c) => c.includes('check-objectives.mjs'))).toBe(false)
    expect(context.destroyed()).toBe(0)
  })

  test('a verificação da criança não pede captura', async () => {
    const context = setup({ observations: [] })
    await context.call(classicBody)
    expect(JSON.parse(context.written.get('check-options.json') ?? '{}').screenshots).toBe(false)
  })

  test('objetivo que o navegador não conseguiu testar é falha do executor, não "não passou"', async () => {
    const context = setup({
      observations: [{ id: 'anda', type: 'behavior', error: 'page.goto: Timeout 15000ms' }],
    })
    const response = await context.call(classicBody)
    expect(response.status).toBe(500)
    expect(await response.json()).toMatchObject({ ok: false, code: 'CHECK_FAILED' })
  })

  test('Pro que falha sem erro do Vite (tempo esgotado) é falha do executor', async () => {
    const context = setup({ compiled: false, silentBuild: true })
    const response = await context.call(proBody)
    expect(response.status).toBe(500)
    expect(context.commands.some((c) => c.includes('check-objectives.mjs'))).toBe(false)
  })

  test('o executor que falha vira 500, nunca aprovação', async () => {
    const context = setup({ ran: false })
    const response = await context.call(classicBody)
    expect(response.status).toBe(500)
    expect(await response.json()).toMatchObject({ ok: false, code: 'CHECK_FAILED' })
    expect(context.destroyed()).toBe(1)
  })

  test('a mesma criança volta ao mesmo contêiner; outra criança tem o dela', async () => {
    const observations = [
      {
        id: 'anda',
        type: 'behavior',
        initial: { found: true, value: 1 },
        final: { found: true, value: 2 },
      },
    ]
    const context = setup({ observations })
    for (const executionId of [
      classicBody.executionId,
      classicBody.executionId,
      'check-fedcba0987654321',
    ])
      expect((await context.call({ ...classicBody, executionId })).status).toBe(200)
    expect(context.identities).toHaveLength(3)
    expect(context.identities[0]).toBe(context.identities[1])
    expect(context.identities[2]).not.toBe(context.identities[0])
    // O contêiner dorme sozinho depois de parado; nunca fica ligado para sempre.
    expect(context.sandboxOptions[0]).toEqual({
      enableDefaultSession: false,
      transport: 'rpc',
      sleepAfter: '5m',
    })
    // Cada teste tem a sua pasta.
    const folders = context.commands.filter((c) => c.startsWith('rm -rf'))
    expect(new Set(folders).size).toBe(3)
    expect(context.destroyed()).toBe(0)
  })

  test('a limpeza da pasta que falha destrói o contêiner', async () => {
    const context = setup({
      cleanupFails: true,
      observations: [
        {
          id: 'anda',
          type: 'behavior',
          initial: { found: true, value: 1 },
          final: { found: true, value: 2 },
        },
      ],
    })
    expect((await context.call(classicBody)).status).toBe(200)
    expect(context.destroyed()).toBe(1)
  })

  test('limite de frequência, token e pedido inválido', async () => {
    expect((await setup({ rate: false }).call(classicBody)).status).toBe(429)
    expect((await setup().call(classicBody, 'errado')).status).toBe(401)
    const context = setup()
    expect((await context.call({ ...classicBody, scope: 'window' })).status).toBe(400)
    expect(context.identities).toEqual([])
  })
})

describe('POST /v1/check/warm', () => {
  test('liga o mesmo contêiner da verificação e abre o Chromium', async () => {
    const context = setup({
      observations: [
        {
          id: 'anda',
          type: 'behavior',
          initial: { found: true, value: 0 },
          final: { found: true, value: 1 },
        },
      ],
    })
    const response = await context.warm({ executionId: classicBody.executionId, threeD: false })
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ ok: true })
    expect(context.identities).toHaveLength(1)
    expect(context.identities[0]).toMatch(/^check-[a-f0-9]{32}$/)
    expect(context.namespaces).toEqual([context.env.ProBuildSandbox])
    expect(context.sandboxOptions[0]).toMatchObject({ sleepAfter: '5m' })
    expect(context.commands).toEqual(['node /opt/sz-runtime/check-warm.mjs'])
    expect(context.rateKeys).toEqual(['warm-check-1234567890abcdef'])
    expect(context.destroyed()).toBe(0)
    const checked = await context.call(classicBody)
    expect(checked.status).toBe(200)
    expect(await checked.json()).toMatchObject({
      ok: true,
      results: [{ id: 'anda', passed: true }],
    })
    expect(context.identities).toHaveLength(2)
    expect(context.identities[1]).toBe(context.identities[0])
  })

  test('o 3D aquece o contêiner maior', async () => {
    const context = setup()
    const body = { executionId: classicBody.executionId, threeD: true }
    expect((await context.warm(body)).status).toBe(200)
    expect(context.namespaces).toEqual([context.env.ThreeDCheckSandbox])
    const missing = setup({ threeDConfigured: false })
    expect((await missing.warm(body)).status).toBe(500)
    expect(missing.identities).toEqual([])
  })

  test('o Chromium que não abre destrói o contêiner', async () => {
    const context = setup({ warmFails: true })
    const response = await context.warm({ executionId: classicBody.executionId, threeD: false })
    expect(response.status).toBe(500)
    expect(context.destroyed()).toBe(1)
  })

  test('token, limite e pedido inválido', async () => {
    const body = { executionId: classicBody.executionId, threeD: false }
    expect((await setup().warm(body, 'errado')).status).toBe(401)
    expect((await setup({ rate: false }).warm(body)).status).toBe(429)
    for (const invalid of [
      { executionId: 'curto', threeD: false },
      { executionId: classicBody.executionId },
      { ...body, extra: 1 },
      [],
    ]) {
      const context = setup()
      expect((await context.warm(invalid)).status).toBe(400)
      expect(context.identities).toEqual([])
    }
  })
})

describe('o pedido de teste', () => {
  test('movimento oficial é admitido no clássico e recusado no Pro antes de abrir o jogo', () => {
    const objective = {
      id: 'subir',
      rule: {
        type: 'behavior',
        observation: { type: 'idleBeforeAction', idleMs: 80 },
        steps: [{ action: 'press', key: 'ArrowUp', holdMs: 80 }],
        expect: {
          target: { kind: 'spritePosition', path: 'avatar', axis: 'y' },
          compare: 'decreased',
        },
      },
    }
    expect(parseCheckRequest({ ...classicBody, objectives: [objective] }).objectives).toHaveLength(
      1,
    )
    expect(() => parseCheckRequest({ ...proBody, objectives: [objective] })).toThrow(
      'Movimento de sprite só vale no Jogo 2D clássico JavaScript.',
    )
  })

  test.each([
    'clickTarget',
    'approachSprite',
  ])('%s é admitido no clássico e recusado no Pro antes de abrir o jogo', (action) => {
    const objective = {
      id: 'alvo',
      rule: {
        type: 'behavior',
        steps: [
          action === 'clickTarget'
            ? { action, target: { kind: 'outsideGroup', path: 'esconderijos' } }
            : { action, actorPath: 'personagem', targetPath: 'chave', timeoutMs: 7500 },
        ],
        expect: { target: { kind: 'text' }, compare: 'contains', value: 'Achados' },
      },
    }
    expect(parseCheckRequest({ ...classicBody, objectives: [objective] }).objectives).toHaveLength(
      1,
    )
    expect(() => parseCheckRequest({ ...proBody, objectives: [objective] })).toThrow(
      'Jogo 2D clássico JavaScript',
    )
  })

  test('recusa objetivo malformado, arquivo inexistente e caminho reservado', () => {
    expect(() => parseCheckRequest({ ...classicBody, objectives: [] })).toThrow()
    expect(() =>
      parseCheckRequest({
        ...classicBody,
        objectives: [{ ...anda, rule: { ...anda.rule, steps: [{ action: 'wait', ms: 60_000 }] } }],
      }),
    ).toThrow()
    expect(() =>
      parseCheckRequest({
        ...proBody,
        objectives: [{ ...dobro, rule: { ...dobro.rule, module: 'src/outro.ts' } }],
      }),
    ).toThrow('arquivo do projeto')
    expect(() =>
      parseCheckRequest({ ...proBody, files: { ...proBody.files, [CHECK_ENTRY_PATH]: 'x' } }),
    ).toThrow('reservado')
    expect(() => parseCheckRequest({ ...classicBody, objectives: [{ ...dobro }] })).toThrow('Pro')
  })

  test('navegação 3D é recusada no Pro antes de reservar o executor', () => {
    const objective = {
      id: 'alvo-3d',
      rule: {
        type: 'behavior',
        steps: [
          {
            action: 'approachObject3d',
            actorPath: 'personagem',
            targetPath: 'chave',
            timeoutMs: 7000,
            walkable: [{ minX: -10, maxX: 10, minZ: -10, maxZ: 10 }],
          },
        ],
        expect: { target: { kind: 'text' }, compare: 'contains', value: 'Chave recolhida' },
      },
    }
    expect(parseCheckRequest({ ...classicBody, objectives: [objective] }).objectives).toHaveLength(
      1,
    )
    expect(() => parseCheckRequest({ ...proBody, objectives: [objective] })).toThrow(
      'Jogo 3D clássico JavaScript',
    )
  })

  test('a regra em JavaScript vale no clássico e no Pro e só passa com true', async () => {
    const regra = {
      id: 'regra',
      rule: { type: 'script', steps: [{ action: 'wait', ms: 100 }], code: 'return jogo.score > 0' },
    }
    expect(parseCheckRequest({ ...classicBody, objectives: [regra] }).objectives).toHaveLength(1)
    expect(parseCheckRequest({ ...proBody, objectives: [regra] }).objectives).toHaveLength(1)
    const { judgeCheck } = await import('../src/check')
    expect(
      judgeCheck(
        [regra as never],
        [{ id: 'regra', type: 'script', verdict: true, returned: 'true' }],
      ),
    ).toEqual([{ id: 'regra', passed: true }])
    expect(
      judgeCheck(
        [regra as never],
        [{ id: 'regra', type: 'script', verdict: false, scriptError: 'x is not defined' }],
      )[0],
    ).toEqual({
      id: 'regra',
      passed: false,
      detail: 'A regra em JavaScript deu erro: x is not defined',
    })
  })

  test('o resultado leva o que o jogo mostrou no fim, nunca o esperado (Construtor)', async () => {
    const { judgeCheck } = await import('../src/check')
    const pontos = {
      id: 'pontos',
      rule: {
        type: 'behavior',
        steps: [],
        expect: { target: { kind: 'value', path: 'pontos' }, compare: 'equals', value: 3 },
      },
    }
    const mensagem = {
      id: 'mensagem',
      rule: {
        type: 'behavior',
        steps: [],
        expect: { target: { kind: 'text' }, compare: 'contains', value: 'Venceu' },
      },
    }
    const resultados = judgeCheck(
      [pontos as never, mensagem as never],
      [
        { id: 'pontos', type: 'behavior', final: { found: true, value: 2 } },
        { id: 'mensagem', type: 'behavior', final: { found: true, value: '  Fase\n 2  ' } },
      ],
    )
    expect(resultados[0]).toMatchObject({ id: 'pontos', passed: false, observado: '2' })
    expect(resultados[1]).toMatchObject({ id: 'mensagem', passed: false, observado: 'Fase 2' })
    // Sem leitura (o objetivo não achou o alvo): sem `observado`.
    const semLeitura = judgeCheck([pontos as never], [{ id: 'pontos', type: 'behavior' }])[0]
    expect(semLeitura && 'observado' in semLeitura).toBe(false)
  })

  test('a entrada do Pro importa cada módulo uma vez e guarda no escopo sorteado', () => {
    const entry = proCheckEntry(SCOPE, ['src/a.ts', 'src/b.ts'])
    expect(entry).toContain('import * as m1 from "./src/b.ts"')
    expect(entry).toContain(`Object.defineProperty(globalThis, "${SCOPE}"`)
    expect(withCheckEntry('<main></main>')).toEndWith(`src="./${CHECK_ENTRY_PATH}"></script>`)
  })
})

test('Pro observes an explicitly exported value from an existing project module', () => {
  const value = {
    id: 'position',
    rule: {
      type: 'behavior',
      steps: [],
      expect: {
        target: { kind: 'moduleValue', module: 'src/regras.ts', path: 'jogador.position.z' },
        compare: 'decreased',
      },
    },
  } as const
  const request = parseCheckRequest({ ...proBody, objectives: [value, dobro] })
  expect(request.mode).toBe('pro')
  expect(proCheckModules(request.objectives)).toEqual(['src/regras.ts'])
  expect(() => parseCheckRequest({ ...classicBody, objectives: [value] })).toThrow('Pro')
  expect(() =>
    parseCheckRequest({
      ...proBody,
      objectives: [
        {
          ...value,
          rule: {
            ...value.rule,
            expect: {
              ...value.rule.expect,
              target: { ...value.rule.expect.target, module: 'src/foreign.ts' },
            },
          },
        },
      ],
    }),
  ).toThrow('arquivo do projeto')
})
