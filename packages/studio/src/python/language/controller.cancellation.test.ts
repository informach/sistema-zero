import { expect, test } from 'bun:test'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import {
  StudioLessonRuntimeDecisionSchema,
  type StudioLessonRuntimeRequest,
} from '@sistemazero/core/studio/runtime-authorization'
import type { StudioRuntimeEnvironment } from '../../runtime/environment'
import { createLessonRuntimeEnvironment } from '../../runtime/lessonEnvironment'
import { preparePythonExecutionSnapshot } from '../../runtime/python/snapshot'
import { pythonEnvironmentFixture } from '../../state/fixtures/pythonEnvironment'
import { createPythonAnalysisController } from './controller'
import type { PythonAnalysisSession } from './session'
import type { PythonAnalysisIdentity, PythonParsedDocument } from './types'

/**
 * A Ponte parada em "Atualizando os blocos a partir do código…" sem erro no console
 * (`docs/qa/multiplayer/FALHAS-STAGING-20261230.md`, 1b; recibo
 * `docs/qa/multiplayer/PONTE-E-PUBLICACOES-20261230.md`).
 *
 * Para quem pede a análise (o `refresh` do `PythonBlocklyEditor`, a gravação dos blocos, a
 * conferência das extensões), `AbortError` quer dizer "o SEU pedido foi substituído por um mais
 * novo seu": o editor ignora e espera a análise nova. Por isso o controlador só pode rejeitar com
 * `AbortError` quando é verdade. Quando o pedido continua valendo e foi cancelado POR FORA (o host
 * descartou a autorização da análise porque outra mais nova chegou antes; o dono da análise mudou;
 * o ambiente foi encerrado), o controlador refaz o pedido com o dono novo ou recusa com o motivo.
 */
const identity: PythonAnalysisIdentity = {
  projectId: 'python-classic',
  instanceId: 'test',
  path: 'main.py',
  revision: 'a'.repeat(64),
  generation: 1,
}
const parsed = (source: string): PythonParsedDocument => ({
  language: 'python',
  version: 1,
  source,
  identity,
  tree: null,
  tokens: [],
  diagnostics: [],
})
const frame = { url: 'https://parser.test/analysis.html', allowedOrigins: ['https://parser.test'] }
/** O mesmo erro do `contextEnvironmentCore` quando uma autorização mais nova já foi instalada. */
const superseded = () => new DOMException('O contexto do projeto mudou.', 'AbortError')

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (error: unknown) => void
  const promise = new Promise<T>((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}
const tick = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve()
}

async function fixture(resolvePythonAnalysis: StudioRuntimeEnvironment['resolvePythonAnalysis']) {
  const { project, environment } = await pythonEnvironmentFixture('classic')
  environment.resolvePythonAnalysis = resolvePythonAnalysis
  let epoch = 1
  let currentProject = project
  let sessions = 0
  const controller = createPythonAnalysisController({
    project: () => currentProject,
    environment: () => environment,
    writerEpoch: () => epoch,
    mountFrame: () => ({ frame: document.createElement('iframe'), release() {} }),
    prepareSession: async () => {
      sessions++
      let closed = false
      return {
        interpreter: { pythonVersion: '3.14.2', pyodideVersion: '314.0.7' },
        async compileBytes() {
          throw new Error('Esta sessão de teste não compila bytes.')
        },
        get closed() {
          return closed
        },
        parse: async (_identity, source) => parsed(source),
        render: async () => '',
        dispose() {
          closed = true
        },
      } satisfies PythonAnalysisSession
    },
  })
  return {
    controller,
    environment,
    sessions: () => sessions,
    nextEpoch() {
      epoch++
    },
    changeManifest() {
      currentProject = {
        ...currentProject,
        runtime: { ...currentProject.runtime, manifestSha256: 'b'.repeat(64) },
      }
    },
  }
}

/**
 * O `refresh` do `PythonBlocklyEditor` (~linha 780), sem o Blockly (o happy-dom não monta o
 * workspace): "loading" até o resultado ou um erro; `AbortError` do pedido atual é ignorado.
 */
async function ponte(controller: ReturnType<typeof createPythonAnalysisController>) {
  let view = { phase: 'loading', message: 'Atualizando os blocos a partir do código…' }
  try {
    const document = await controller.run({
      current: () => true,
      execute: (analysis) => analysis.parse(identity, 'x = 1\n'),
    })
    view = { phase: 'ready', message: document.source }
  } catch (error) {
    if (!(error instanceof Error && error.name === 'AbortError'))
      view = { phase: 'error', message: error instanceof Error ? error.message : String(error) }
  }
  return view
}

test('a autorização da análise descartada pelo host refaz a análise e a Ponte sai do loading', async () => {
  let calls = 0
  const f = await fixture(async () => {
    calls++
    if (calls === 1) throw superseded()
    return frame
  })
  try {
    expect(await ponte(f.controller)).toEqual({ phase: 'ready', message: 'x = 1\n' })
    expect(calls).toBe(2)
    expect(f.sessions()).toBe(1)
  } finally {
    f.controller.dispose()
  }
})

test('o ambiente de verdade: a execução autorizada depois responde antes e a análise não fica presa', async () => {
  const { project, environment: approved } = await pythonEnvironmentFixture('classic')
  if (project.kind !== 'classic') throw new Error('Esperava um projeto do Clássico.')
  const scope = {
    userId: '11111111-1111-4111-8111-111111111111',
    lessonId: '22222222-2222-4222-8222-222222222222',
    blockId: '33333333-3333-4333-8333-333333333333',
    baselineId: 'b'.repeat(64),
  }
  const host = new AbortController()
  const decision = async (input: StudioLessonRuntimeRequest) =>
    StudioLessonRuntimeDecisionSchema.parse({
      version: 1,
      actor: { userId: scope.userId, accountId: scope.userId },
      context: {
        kind: 'lesson',
        lessonId: scope.lessonId,
        blockId: scope.blockId,
        baselineId: scope.baselineId,
      },
      projectId: input.subject.id,
      revision: input.revision,
      subjectSha256: await sha256Hex(canonicalJson(input.subject)),
      runtime: project.runtime,
      releaseStatus: 'active',
      operation: input.operation,
      capabilities:
        input.operation === 'analyze'
          ? ['edit', 'export-source']
          : ['edit', 'execute', 'export-source', 'python-repl'],
      grantedExtensionIds: approved.access(project).grantedExtensionIds,
      catalog: approved.catalog,
      blockIds: ['py_print'],
      curation: { pythonLevel: 2 },
      frame: {
        url: `https://runtime.test/v1/runtimes/${project.runtime.manifestSha256}/frame.html`,
        allowedOrigins: ['https://runtime.test'],
      },
      issuedAt: 1_000_000,
      expiresAt: 1_030_000,
    })
  const operations: string[] = []
  const analysisGate = deferred<void>()
  const analysisAsked = deferred<void>()
  let gateAnalysis = false
  const environment = await createLessonRuntimeEnvironment({
    project,
    scope,
    signal: host.signal,
    languageRequest: globalThis.fetch,
    clock: () => 100,
    request: async (input: StudioLessonRuntimeRequest) => {
      operations.push(input.operation)
      if (gateAnalysis && input.operation === 'analyze') {
        gateAnalysis = false
        analysisAsked.resolve()
        await analysisGate.promise
      }
      return decision(input)
    },
  })
  // O modo mudou (Blocos → Ponte): a autorização de análise do começo não vale mais.
  const current = { ...project, mode: 'bridge' as const }
  const controller = createPythonAnalysisController({
    project: () => current,
    environment: () => environment,
    mountFrame: () => ({ frame: document.createElement('iframe'), release() {} }),
    prepareSession: async () =>
      ({
        closed: false,
        interpreter: { pythonVersion: '3.14.2', pyodideVersion: '314.0.7' },
        async compileBytes() {
          throw new Error('Esta sessão de teste não compila bytes.')
        },
        parse: async (_identity, source) => parsed(source),
        render: async () => '',
        dispose() {},
      }) satisfies PythonAnalysisSession,
  })
  try {
    gateAnalysis = true
    const view = ponte(controller)
    await analysisAsked.promise
    // A prévia pede a execução do mesmo projeto ao mesmo tempo, e a resposta dela chega antes.
    const snapshot = await preparePythonExecutionSnapshot(current)
    await environment.authorize!({
      project: current,
      operation: 'execute',
      revision: snapshot.revision,
      signal: host.signal,
    })
    // Agora chega a resposta da análise, mais velha: o ambiente a descarta com `AbortError`.
    analysisGate.resolve()
    expect(await view).toEqual({ phase: 'ready', message: 'x = 1\n' })
    expect(operations).toEqual(['analyze', 'analyze', 'execute', 'analyze'])
  } finally {
    controller.dispose()
    host.abort()
  }
})

test('a troca do dono continua cancelando: quem pede é remontado com o dono novo', async () => {
  for (const change of ['nextEpoch', 'changeManifest'] as const) {
    const first = deferred<typeof frame>()
    let calls = 0
    const f = await fixture(async () => {
      calls++
      return calls === 1 ? first.promise : frame
    })
    try {
      const old = f.controller
        .run({ current: () => true, execute: (analysis) => analysis.parse(identity, 'velho') })
        .catch((error) => error.name)
      await tick()
      // O dono muda (a vez de escrever passou, ou o manifesto) e a resposta do dono velho chega
      // depois. O pedido dele não vale mais: o `PythonBlocklyEditor` depende da vez de escrever e
      // o `PythonClassicMode` remonta o editor quando o ambiente do projeto muda.
      f[change]()
      first.resolve(frame)
      expect(await old).toBe('AbortError')
      expect(calls).toBe(1)
      if (change === 'nextEpoch')
        expect(await ponte(f.controller)).toEqual({ phase: 'ready', message: 'x = 1\n' })
      else
        expect(await ponte(f.controller)).toEqual({
          phase: 'error',
          message: 'O analisador Python não pertence ao catálogo aprovado.',
        })
    } finally {
      f.controller.dispose()
    }
  }
})

test('o ambiente encerrado no meio da análise sai do loading com o motivo', async () => {
  const first = deferred<typeof frame>()
  const f = await fixture(() => first.promise)
  const context = new AbortController()
  f.environment.signal = context.signal
  try {
    const view = ponte(f.controller)
    await tick()
    context.abort()
    expect(await view).toEqual({
      phase: 'error',
      message: 'O ambiente Python deste editor foi encerrado. Reabra o Estúdio para continuar.',
    })
    // O pedido seguinte também explica, em vez de cancelar calado.
    expect(await ponte(f.controller)).toEqual({
      phase: 'error',
      message: 'O ambiente Python deste editor foi encerrado. Reabra o Estúdio para continuar.',
    })
  } finally {
    f.controller.dispose()
  }
})

test('a recusa do host com motivo chega à tela com o motivo dele', async () => {
  const first = deferred<typeof frame>()
  const f = await fixture(() => first.promise)
  const context = new AbortController()
  f.environment.signal = context.signal
  try {
    const view = ponte(f.controller)
    await tick()
    context.abort(new Error('Seu acesso mudou. Reabra o ambiente para continuar.'))
    expect(await view).toEqual({
      phase: 'error',
      message: 'Seu acesso mudou. Reabra o ambiente para continuar.',
    })
  } finally {
    f.controller.dispose()
  }
})

test('cancelamentos por fora sem fim não prendem a Ponte: o motivo aparece', async () => {
  let calls = 0
  const f = await fixture(async () => {
    calls++
    throw superseded()
  })
  try {
    const view = await ponte(f.controller)
    expect(view.phase).toBe('error')
    expect(view.message).toBe(
      'A análise do código foi interrompida mais de uma vez. Tente de novo.',
    )
    expect(calls).toBe(3)
  } finally {
    f.controller.dispose()
  }
})

test('o pedido substituído por um mais novo do mesmo editor continua cancelado calado', async () => {
  const first = deferred<typeof frame>()
  let calls = 0
  const f = await fixture(async () => {
    calls++
    return calls === 1 ? first.promise : frame
  })
  try {
    const old = f.controller
      .run({ current: () => true, execute: (analysis) => analysis.parse(identity, 'velho') })
      .catch((error) => error.name)
    await tick()
    const latest = f.controller.run({
      current: () => true,
      execute: (analysis) => analysis.parse(identity, 'novo'),
    })
    first.resolve(frame)
    expect(await old).toBe('AbortError')
    expect((await latest).source).toBe('novo')
    // E o pedido que deixou de valer para quem pediu (`current` falso) também.
    let fresh = true
    const stale = f.controller
      .run({
        current: () => fresh,
        execute: async (analysis) => {
          fresh = false
          return analysis.parse(identity, 'velho')
        },
      })
      .catch((error) => error.name)
    expect(await stale).toBe('AbortError')
  } finally {
    f.controller.dispose()
  }
})
