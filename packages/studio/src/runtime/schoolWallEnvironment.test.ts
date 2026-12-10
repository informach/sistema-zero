import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import { StudioSchoolWallRuntimeDecisionSchema } from '@sistemazero/core/studio/runtime-authorization'
import { studioRuntimeSubject } from '@sistemazero/core/studio/runtime-subject'
import { pythonEnvironmentFixture } from '../state/fixtures/pythonEnvironment'
import { preparePythonExecutionSnapshot } from './python/snapshot'
import { assertStudioRuntimeExecutionAccess } from './registry'
import { createSchoolWallPythonRuntimeEnvironment } from './schoolWallEnvironment'

/**
 * D2 (Sistema Zero Escola): o jogo Python do mural da escola. O host manda só o envio (no endereço
 * do BFF); a decisão volta presa a quem joga, ao envio e à versão, e só executa.
 */
async function setup(kind: 'classic' | 'pro' = 'classic') {
  const { project, environment: approved } = await pythonEnvironmentFixture(kind)
  const snapshot = await preparePythonExecutionSnapshot(project)
  const sessionId = crypto.randomUUID()
  const context = {
    postId: crypto.randomUUID(),
    revision: 4,
    contentFingerprint: `v2:${'c'.repeat(64)}`,
  }
  const controller = new AbortController()
  let now = 100
  const calls: AbortSignal[] = []
  const decision = StudioSchoolWallRuntimeDecisionSchema.parse({
    version: 1,
    actor: {
      userId: sessionId,
      accountId: null,
      school: { purpose: 'school_tablet_session_v1', sessionId },
    },
    context: { kind: 'school-wall', ...context },
    projectId: project.id,
    revision: snapshot.revision,
    subjectSha256: await sha256Hex(canonicalJson(studioRuntimeSubject(project))),
    runtime: project.runtime,
    releaseStatus: 'active',
    operation: 'execute',
    capabilities: ['execute', 'pause'],
    grantedExtensionIds: [],
    catalog: approved.catalog,
    blockIds: [],
    curation: { pythonLevel: 3 },
    frame: {
      url: `https://runtime.test/v1/runtimes/${project.runtime.manifestSha256}/frame.html`,
      allowedOrigins: ['https://runtime.test'],
    },
    issuedAt: 1_000_000,
    expiresAt: 1_030_000,
  })
  let respond = async (): Promise<unknown> => decision
  const options = {
    project,
    userId: sessionId,
    context,
    signal: controller.signal,
    clock: () => now,
    request: async (signal: AbortSignal) => {
      calls.push(signal)
      return respond()
    },
  }
  return {
    project,
    snapshot,
    options,
    controller,
    decision,
    calls,
    advance: (ms: number) => {
      now += ms
    },
    respond: (handler: typeof respond) => {
      respond = handler
    },
  }
}

test('o mural só executa: sem análise, terminal, exportação nem paletas; cada início pergunta de novo', async () => {
  for (const kind of ['classic', 'pro'] as const) {
    const f = await setup(kind)
    const environment = await createSchoolWallPythonRuntimeEnvironment(f.options)
    expect(f.calls).toHaveLength(1)
    expect(environment.createPythonLanguage).toBeUndefined()
    expect(environment.requestPythonAssistance).toBeUndefined()
    expect(environment.resolvePythonWebExport).toBeUndefined()
    expect(environment.pythonAuthoring).toEqual([{ runtime: f.project.runtime, blockIds: [] }])
    expect(environment.access(f.project).grantedCapabilities).toEqual(['execute', 'pause'])
    expect(() =>
      assertStudioRuntimeExecutionAccess({
        project: f.project,
        catalog: environment.catalog,
        access: environment.access(f.project),
      }),
    ).not.toThrow()
    // O primeiro início usa a decisão inicial; o seguinte pede ao BFF de novo.
    for (const expected of [1, 2]) {
      await environment.authorize?.({
        project: f.project,
        operation: 'execute',
        revision: f.snapshot.revision,
        signal: f.controller.signal,
      })
      expect(f.calls).toHaveLength(expected)
    }
    for (const operation of ['analyze', 'python-repl'] as const)
      await expect(
        environment.authorize?.({
          project: f.project,
          operation,
          revision: f.snapshot.revision,
          signal: f.controller.signal,
        }),
      ).rejects.toThrow('mural da escola permite somente jogar')
    await expect(environment.resolvePythonAnalysis(f.project, f.controller.signal)).rejects.toThrow(
      'não está disponível',
    )
  }
})

test('a decisão precisa ser de quem joga, deste envio, desta versão e do conteúdo lido', async () => {
  for (const change of [
    // Outra sessão do tablet (a página do colega anterior) ou uma conta.
    (d: Decision) => ({
      actor: {
        ...d.actor,
        userId: crypto.randomUUID(),
      },
    }),
    () => ({ actor: { userId: crypto.randomUUID(), accountId: crypto.randomUUID() } }),
    (d: Decision) => ({ context: { ...d.context, postId: crypto.randomUUID() } }),
    (d: Decision) => ({ context: { ...d.context, revision: 5 } }),
    (d: Decision) => ({ context: { ...d.context, contentFingerprint: `v2:${'d'.repeat(64)}` } }),
    () => ({ revision: 'f'.repeat(64) }),
    () => ({ subjectSha256: 'f'.repeat(64) }),
    () => ({
      frame: { url: 'https://attacker.test/frame.html', allowedOrigins: ['https://attacker.test'] },
    }),
    () => ({ capabilities: ['edit', 'execute'] }),
    () => ({ operation: 'analyze' }),
  ]) {
    const f = await setup()
    f.respond(async () => ({ ...f.decision, ...change(f.decision) }))
    await expect(createSchoolWallPythonRuntimeEnvironment(f.options)).rejects.toThrow()
  }
})

test('a recusa do BFF (o jogo saiu do mural ou mudou) fecha a autoridade e nada mais roda', async () => {
  const f = await setup()
  const environment = await createSchoolWallPythonRuntimeEnvironment(f.options)
  f.advance(30_001)
  expect(environment.access(f.project).grantedCapabilities).toEqual([])
  f.respond(async () => {
    throw Object.assign(new Error('O jogo mudou'), { status: 409 })
  })
  await expect(
    environment.authorize?.({
      project: f.project,
      operation: 'execute',
      revision: f.snapshot.revision,
      signal: f.controller.signal,
    }),
  ).rejects.toThrow('mudou')
  expect(environment.signal?.aborted).toBe(true)
  expect(environment.access(f.project).grantedCapabilities).toEqual([])
})

test('o mural não carrega o cliente de análise do código', () => {
  const source = readFileSync(join(import.meta.dir, 'schoolWallEnvironment.ts'), 'utf8')
  expect(source.includes("from './contextEnvironment'")).toBe(false)
  expect(source.includes('python/language')).toBe(false)
})

type Decision = Awaited<ReturnType<typeof setup>>['decision']
