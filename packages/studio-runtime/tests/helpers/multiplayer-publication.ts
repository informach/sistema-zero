import { randomUUID } from 'node:crypto'
import { mkdtemp, rmdir, unlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { isStudioClassicPublication } from '@sistemazero/core/studio'
import { runOwnedNodeProcess } from '../fixtures/owned-node-process'

/** Production Worker, native workerd/R2 and actual Bearer/owner checks, all local and disposable. */
export async function createMultiplayerPublicationRig() {
  const node = Bun.which('node')
  if (!node) throw new Error('Node é obrigatório para a prova R2 nativa.')
  const directory = await mkdtemp(join(tmpdir(), 'sz-mp-publication-'))
  const worker = join(directory, 'worker.mjs'),
    config = join(directory, 'config.json'),
    ready = join(directory, 'ready.json'),
    stop = join(directory, 'stop.json')
  const token = randomUUID() + randomUUID()
  let completion: ReturnType<typeof runOwnedNodeProcess> | undefined,
    retired = true,
    disposed = false
  const dispose = async () => {
    if (disposed) return
    let failure: unknown
    if (completion) {
      await Bun.write(stop, '{}')
      const result = await completion
      retired = result.retired
      if (result.failure || result.exit !== 0)
        failure = result.failure ?? new Error(`O Worker nativo falhou: ${result.stderr}`)
    }
    if (!retired)
      throw new Error(
        `O processo de teste não confirmou encerramento. Arquivos preservados: ${directory}`,
      )
    for (const file of [worker, config, ready, `${ready}.pending`, stop])
      await unlink(file).catch((error: unknown) => {
        if (!(error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT'))
          throw error
      })
    await rmdir(directory)
    disposed = true
    if (failure) throw failure
  }
  try {
    const build = await runOwnedNodeProcess({
      command: [
        process.execPath,
        'build',
        resolve(import.meta.dir, '../../src/index.ts'),
        '--target=browser',
        '--format=esm',
        '--external=cloudflare:workers',
        '--external=cloudflare:sockets',
        '--outfile',
        worker,
      ],
      timeoutMs: 30000,
    })
    retired = build.retired
    if (build.failure || build.exit !== 0)
      throw build.failure ?? new Error(`Build do Worker reprovado: ${build.stderr}`)
    await Bun.write(config, JSON.stringify({ token }))
    retired = false
    completion = runOwnedNodeProcess({
      command: [
        node,
        resolve(import.meta.dir, '../fixtures/multiplayer-publication-server.mjs'),
        worker,
        config,
        ready,
        stop,
      ],
      timeoutMs: 120000,
    })
    let outcome: Awaited<ReturnType<typeof runOwnedNodeProcess>> | undefined
    let startupFailure: unknown
    void completion.then(
      (result) => {
        outcome = result
      },
      (error: unknown) => {
        startupFailure = error
      },
    )
    const deadline = Date.now() + 30000
    while (!(await Bun.file(ready).exists())) {
      if (startupFailure) throw startupFailure
      if (outcome) throw outcome.failure ?? new Error(`O Worker não iniciou: ${outcome.stderr}`)
      if (Date.now() > deadline) throw new Error('O Worker não ficou pronto no prazo.')
      await Bun.sleep(25)
    }
    const location: unknown = await Bun.file(ready).json()
    if (
      !location ||
      typeof location !== 'object' ||
      !('url' in location) ||
      typeof location.url !== 'string'
    )
      throw new Error('Endereço do Worker inválido.')
    const parsed = new URL(location.url)
    if (parsed.protocol !== 'http:' || parsed.hostname !== '127.0.0.1' || !parsed.port)
      throw new Error('O Worker precisa usar loopback com porta própria.')
    const url = parsed.origin
    const command = async (body: Record<string, unknown>, credential = token) => {
      const response = await fetch(`${url}/v1/publications`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${credential}` },
        body: JSON.stringify(body),
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
      })
      const value: unknown = await response.json()
      return { status: response.status, body: value }
    }
    return {
      url,
      token,
      command,
      async promote(input: {
        publicationId: string
        ownerHash: string
        expectedVersion?: number
        code?: string
      }) {
        const source = JSON.stringify({
          id: 'mp-ownership-fixture',
          name: 'Projeto sintético',
          files: {
            'index.html': '',
            'style.css': '',
            'script.js': input.code ?? 'const value = 1',
          },
        })
        const response = await command({
          operation: 'promote-classic',
          playId: input.publicationId,
          owner: input.ownerHash,
          expectedVersion: input.expectedVersion ?? 0,
          requestId: randomUUID(),
          projectId: 'mp-ownership-fixture',
          parentOrigin: 'https://kids.fixture.invalid',
          source,
        })
        if (response.status !== 200 || !isStudioClassicPublication(response.body))
          throw new Error('A publicação real da fixture foi recusada.')
        return response.body
      },
      dispose,
    }
  } catch (error) {
    try {
      await dispose()
    } catch (cleanup) {
      throw new AggregateError([error, cleanup], 'Falha na preparação e limpeza do Worker nativo.')
    }
    throw error
  }
}
