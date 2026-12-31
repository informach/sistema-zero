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
const {
  parseWorld3dMapRequest,
  readWorld3dMapReport,
  sha256Hex,
  signWorld3dMap,
  WORLD3D_MAP_LIMITS,
  WORLD3D_MAP_ROUTE,
  world3dMapRequestToken,
  world3dMapSignedMessage,
} = await import('../src/world3d-map')
type Env = import('../src/index').Env
type SignedMap = import('../src/world3d-map').SignedWorld3dMap
type SandboxFactory = NonNullable<Parameters<typeof createStudioRuntimeHandler>[0]>

const SECRET = 'segredo-da-foto-do-mundo-com-32-caracteres-ou-mais'
const MEMBERS_TOKEN = 'runtime-test-token-with-32-characters'
const NONCE = '0123456789abcdef0123456789abcdef'
const PROJECT = 'a'.repeat(64)
const DOCUMENT = `<!doctype html><script>var token = ${JSON.stringify(NONCE)};</script>`
const MAP = {
  version: 1,
  worldSize: 120,
  bounds: { minX: -60, maxX: 60, minZ: -60, maxZ: 60 },
  terrain: { rows: 2, columns: 2, heights: [0, 0, 0, 0], sizeX: 120, sizeZ: 120 },
  colliders: [{ x: 1, z: 2, r: 0.5, ground: 0 }],
  waterLevel: null,
  scene: null,
}
const body = {
  requestId: 'mundo3d-1234567890abcdef',
  projectHash: PROJECT,
  nonce: NONCE,
  document: DOCUMENT,
}
/** MP-44: a árvore do Pro da foto, em texto, com o script da foto (o nonce) num módulo dela. */
const PRO_FILES = {
  'index.html':
    '<!doctype html><html><body><script type="module" src="/src/main.js"></script></body></html>',
  'src/main.js': `var token = ${JSON.stringify(NONCE)};\n`,
}
const proBuildText = (files: Record<string, string> = PRO_FILES, extra: object = {}) =>
  JSON.stringify({ templateId: 'vanilla-vite', files, ...extra })
const PRO_BUILD = proBuildText()
const proBody = {
  requestId: body.requestId,
  projectHash: PROJECT,
  nonce: NONCE,
  proBuild: PRO_BUILD,
}
const VITE = 'vite/bin/vite.js build --config ./vite.config.mjs'

function setup(
  options: {
    report?: unknown
    ran?: boolean
    secret?: string | null
    threeD?: boolean
    /** A saída do Vite da árvore do Pro (MP-44). */
    vite?: { success: boolean; stderr: string }
  } = {},
) {
  const written = new Map<string, string>()
  const commands: string[] = []
  const namespaces: unknown[] = []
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
      if (path.endsWith('world3d-result.json'))
        return {
          content:
            typeof options.report === 'string'
              ? options.report
              : JSON.stringify(options.report ?? { ok: true, map: MAP }),
        }
      throw new Error(`arquivo inesperado: ${path}`)
    },
    exec: async (command: string) => {
      commands.push(command)
      if (command.includes('world3d-map.mjs'))
        return { success: options.ran ?? true, stdout: '', stderr: 'falhou' }
      if (command.includes(VITE) && options.vite) return { stdout: '', ...options.vite }
      return { success: true, stdout: '', stderr: '' }
    },
  }
  const factory = ((namespace: unknown) => {
    namespaces.push(namespace)
    return sandbox
  }) as unknown as SandboxFactory
  const threeD = {} as NonNullable<Env['ThreeDCheckSandbox']>
  const env = {
    CheckSandboxPools: checkPoolNamespace(),
    STUDIO_CHECK_WARMING_ENABLED: '0',
    ProBuildSandbox: {} as Env['ProBuildSandbox'],
    ...(options.threeD === false ? {} : { ThreeDCheckSandbox: threeD }),
    BUILD_RATE_LIMITER: { limit: async () => ({ success: true }) },
    INTERNAL_TOKEN: MEMBERS_TOKEN,
    PRO_ARTIFACTS: memoryArtifactBucket().bucket,
    ...(options.secret === null ? {} : { MULTIPLAYER_WORLD_MAP_SECRET: options.secret ?? SECRET }),
  } satisfies Env
  const handler = createStudioRuntimeHandler(factory)
  const call = async (payload: unknown, token?: string) => {
    type WorkerRequest = Parameters<NonNullable<typeof handler.fetch>>[0]
    return handler.fetch!(
      new Request(`https://runtime.test${WORLD3D_MAP_ROUTE}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token ?? (await world3dMapRequestToken(SECRET))}`,
          'Content-Type': 'application/json',
        },
        body: typeof payload === 'string' ? payload : JSON.stringify(payload),
      }) as unknown as WorkerRequest,
      env,
      {} as ExecutionContext,
    )
  }
  return { call, written, commands, namespaces, threeD, destroyed: () => destroyed }
}

async function verify(secret: string, signed: Pick<SignedMap, 'envelope' | 'signature'>) {
  const encoder = new TextEncoder()
  const key = async (bytes: Uint8Array) =>
    crypto.subtle.importKey(
      'raw',
      bytes as Uint8Array<ArrayBuffer>,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign'],
    )
  const signing = new Uint8Array(
    await crypto.subtle.sign(
      'HMAC',
      await key(encoder.encode(secret)),
      encoder.encode('sz-mp-world3d-map/signature/v1'),
    ),
  )
  const expected = new Uint8Array(
    await crypto.subtle.sign(
      'HMAC',
      await key(signing),
      encoder.encode(world3dMapSignedMessage(signed.envelope)),
    ),
  )
  return Buffer.from(expected).toString('hex') === signed.signature
}

describe(`POST ${WORLD3D_MAP_ROUTE}`, () => {
  test('monta no contêiner 3D sem internet e devolve o mapa assinado com a chave própria', async () => {
    const context = setup()
    const response = await context.call(body)
    expect(response.status).toBe(200)
    const signed = (await response.json()) as SignedMap
    expect(signed).toMatchObject({
      ok: true,
      envelope: {
        version: 1,
        projectHash: PROJECT,
        nonce: NONCE,
        documentSha256: await sha256Hex(DOCUMENT),
        mapSha256: await sha256Hex(JSON.stringify(MAP)),
      },
    })
    expect(JSON.parse(signed.map)).toEqual(MAP)
    expect(Date.parse(signed.envelope.expiresAt) - Date.parse(signed.envelope.issuedAt)).toBe(
      WORLD3D_MAP_LIMITS.validityMs,
    )
    expect(await verify(SECRET, signed)).toBe(true)
    expect(await verify(`${SECRET}-outro`, signed)).toBe(false)
    // O documento e o nonce chegam ao driver; o contêiner é o 3D do `/v1/check`.
    expect(context.written.get('world.html')).toBe(DOCUMENT)
    expect(JSON.parse(context.written.get('world3d-options.json') ?? '{}')).toMatchObject({
      nonce: NONCE,
      worldReadyMs: WORLD3D_MAP_LIMITS.worldReadyMs,
    })
    expect(context.commands).toContain('node /opt/sz-runtime/world3d-map.mjs')
    expect(context.namespaces).toEqual([context.threeD])
  })

  test('o token do Members não abre a rota; sem token nem sandbox nada roda', async () => {
    for (const token of [MEMBERS_TOKEN, '', SECRET]) {
      const context = setup()
      const response = await context.call(body, token)
      expect(response.status).toBe(401)
      expect(context.commands).toEqual([])
    }
  })

  test('sem o segredo próprio configurado (ou curto demais), a rota fica desligada', async () => {
    for (const secret of [null, 'curto']) {
      const context = setup({ secret })
      const response = await context.call(body)
      expect(response.status).toBe(503)
      expect(context.commands).toEqual([])
    }
  })

  test('pedido fora da régua é recusado antes do contêiner', async () => {
    const cases: unknown[] = [
      { ...body, projectHash: 'A'.repeat(64) },
      { ...body, nonce: 'curto' },
      { ...body, requestId: 'x' },
      { ...body, document: '' },
      { ...body, document: '<!doctype html><script>outro</script>' },
      { ...body, extra: true },
      'não é json',
    ]
    for (const payload of cases) {
      const context = setup()
      const response = await context.call(payload)
      expect(response.status).toBe(400)
      expect(context.commands).toEqual([])
    }
  })

  test('as recusas do mundo voltam sem assinatura nem mapa', async () => {
    for (const [code, expected] of [
      ['webgl', 'WORLD_WEBGL'],
      ['engine', 'WORLD_ENGINE'],
      ['pending', 'WORLD_PENDING'],
    ] as const) {
      const response = await setup({ report: { ok: false, code } }).call(body)
      expect(response.status).toBe(422)
      const answer = (await response.json()) as Record<string, unknown>
      expect(answer).toMatchObject({ ok: false, code: expected })
      expect(answer.signature).toBeUndefined()
      expect(answer.map).toBeUndefined()
    }
  })

  test('MP-44: a árvore do Pro da foto compila pelo Vite no contêiner 3D, e a assinatura cobre o texto mandado', async () => {
    const context = setup()
    const response = await context.call(proBody)
    expect(response.status).toBe(200)
    const signed = (await response.json()) as SignedMap
    expect(signed.envelope).toMatchObject({
      projectHash: PROJECT,
      nonce: NONCE,
      documentSha256: await sha256Hex(PRO_BUILD),
    })
    expect(await verify(SECRET, signed)).toBe(true)
    // Os arquivos da árvore, o package.json e o vite.config confiáveis; nenhum documento solto.
    expect(context.written.get('src/main.js')).toBe(PRO_FILES['src/main.js'])
    expect(context.written.get('index.html')).toBe(PRO_FILES['index.html'])
    expect(context.written.has('package.json')).toBe(true)
    expect(context.written.has('vite.config.mjs')).toBe(true)
    expect(context.written.has('world.html')).toBe(false)
    expect(JSON.parse(context.written.get('world3d-options.json') ?? '{}')).toMatchObject({
      mode: 'pro',
      nonce: NONCE,
    })
    // O Vite antes do driver, no contêiner 3D do `/v1/check`.
    const vite = context.commands.findIndex((command) => command.includes(VITE))
    const photo = context.commands.indexOf('node /opt/sz-runtime/world3d-map.mjs')
    expect(vite).toBeGreaterThanOrEqual(0)
    expect(photo).toBeGreaterThan(vite)
    expect(context.namespaces).toEqual([context.threeD])
  })

  test('MP-44: a árvore do Pro que o Vite não compila volta como recusa do mundo; o executor que caiu, como falha', async () => {
    const refused = await setup({
      vite: { success: false, stderr: 'error during build: src/main.js (1:4): Unexpected token' },
    }).call(proBody)
    expect(refused.status).toBe(422)
    expect(await refused.json()).toMatchObject({ ok: false, code: 'WORLD_BUILD' })
    const context = setup({ vite: { success: false, stderr: '' } })
    const failed = await context.call(proBody)
    expect(failed.status).toBe(500)
    expect(context.commands).not.toContain('node /opt/sz-runtime/world3d-map.mjs')
  })

  test('MP-44: a árvore do Pro fora da régua é recusada antes do contêiner', async () => {
    const cases: unknown[] = [
      // Sem o nonce do script da foto em nenhum arquivo.
      { ...proBody, proBuild: proBuildText({ 'index.html': PRO_FILES['index.html'] }) },
      // O documento e a árvore juntos.
      { ...proBody, document: DOCUMENT },
      // Os caminhos que a rota escreve ou lê, e a saída do Vite.
      { ...proBody, proBuild: proBuildText({ ...PRO_FILES, 'world3d-result.json': '{}' }) },
      { ...proBody, proBuild: proBuildText({ ...PRO_FILES, 'world.html': '<p></p>' }) },
      { ...proBody, proBuild: proBuildText({ ...PRO_FILES, 'dist/index.html': '<p></p>' }) },
      // Texto que não é a árvore, modelo desconhecido e campo a mais.
      { ...proBody, proBuild: 'não é json' },
      { ...proBody, proBuild: JSON.stringify({ templateId: 'outro', files: PRO_FILES }) },
      { ...proBody, proBuild: proBuildText(PRO_FILES, { extra: true }) },
      // Material que não confere com o sha256 declarado.
      {
        ...proBody,
        proBuild: proBuildText(PRO_FILES, {
          binaries: { 'public/studio-assets/a.png': { base64: 'AAAA', sha256: 'c'.repeat(64) } },
        }),
      },
    ]
    for (const payload of cases) {
      const context = setup()
      const response = await context.call(payload)
      expect(response.status).toBe(400)
      expect(context.commands).toEqual([])
    }
  })

  test('relatório quebrado, mapa grande demais ou driver que falhou nunca viram mapa assinado', async () => {
    const huge = {
      ...MAP,
      colliders: Array.from({ length: 80_000 }, () => ({
        x: 1.123456789,
        z: 2.123456789,
        r: 0.5,
        ground: 0.123456789,
      })),
    }
    for (const options of [
      { report: 'isto não é json' },
      { report: { ok: true, map: [] } },
      { report: { ok: true, map: huge } },
      { report: { ok: false, code: 'outro' } },
      { ran: false },
      { threeD: false },
    ]) {
      const context = setup(options)
      const response = await context.call(body)
      expect(response.status).toBe(500)
      expect(((await response.json()) as Record<string, unknown>).signature).toBeUndefined()
    }
  })
})

describe('régua da foto do mundo', () => {
  test('o pedido só aceita o documento com o nonce do script confiável', () => {
    expect(parseWorld3dMapRequest(body)).toEqual({ kind: 'document', ...body })
    expect(() =>
      parseWorld3dMapRequest({
        ...body,
        document: 'x'.repeat(WORLD3D_MAP_LIMITS.maxDocumentChars + 1),
      }),
    ).toThrow()
  })

  test('o relatório devolve o mapa como texto e recusa o que não é da forma', () => {
    expect(readWorld3dMapReport(JSON.stringify({ ok: true, map: MAP }))).toEqual({
      ok: true,
      map: JSON.stringify(MAP),
    })
    expect(readWorld3dMapReport('null')).toBeNull()
    expect(readWorld3dMapReport(JSON.stringify({ ok: true }))).toBeNull()
  })

  test('a assinatura cobre cada campo do envelope', async () => {
    const signed = await signWorld3dMap(SECRET, {
      projectHash: PROJECT,
      documentSha256: 'b'.repeat(64),
      nonce: NONCE,
      map: JSON.stringify(MAP),
      now: new Date('2026-12-23T12:00:00.000Z'),
    })
    expect(await verify(SECRET, signed)).toBe(true)
    for (const field of [
      'projectHash',
      'documentSha256',
      'nonce',
      'issuedAt',
      'expiresAt',
      'mapSha256',
    ] as const) {
      const changed = {
        ...signed,
        envelope: { ...signed.envelope, [field]: `${signed.envelope[field]}0` },
      }
      expect(await verify(SECRET, changed as SignedMap)).toBe(false)
    }
  })
})
