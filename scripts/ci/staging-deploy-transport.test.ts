import { expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  baselineFailureCode,
  baselineFailureDiagnostic,
  configuredServiceIds,
  createGitHubApi,
  deriveActivationSha,
  readGitAncestry,
} from './staging-deploy-baseline.mjs'

const response = (body: unknown, link = '', status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { link } })
const repository = 'example/project'
const repositoryUrl = `https://api.github.com/repos/${repository}`
const prefix = `https://api.github.com/repos/${repository}/actions/`
const canonicalPrefix = 'https://api.github.com/repositories/123/actions/'
const metadata = () => response({ id: 123, full_name: repository })

test.each([
  'timeout',
  'ECONNRESET',
  'UND_ERR_SOCKET',
])('transporte GitHub retoma o mesmo GET após falha transitória: %s', async (kind) => {
  const requested: string[] = [],
    waits: number[] = []
  const api = createGitHubApi(
    repository,
    'synthetic-test-token',
    async (url: string) => {
      if (url === repositoryUrl) return metadata()
      requested.push(url)
      if (requested.length === 1)
        throw kind === 'timeout'
          ? new DOMException('private-timeout-marker', 'TimeoutError')
          : new TypeError('private-transport-marker', {
              cause: Object.assign(new Error('private-cause'), { code: kind }),
            })
      return response({ jobs: [{ id: 10 }], total_count: 1 })
    },
    {
      sleep: async (ms: number) => {
        waits.push(ms)
      },
    },
  )
  expect(await api.listJobs(456, 2, 1)).toEqual({
    jobs: [{ id: 10 }],
    totalCount: 1,
    nextPage: null,
  })
  expect(requested).toHaveLength(2)
  expect(new Set(requested).size).toBe(1)
  expect(waits).toEqual([250])
})

test('transporte GitHub esgotado recusa com diagnóstico categórico, sem causas ou credenciais', async () => {
  const waits: number[] = []
  let requests = 0
  const api = createGitHubApi(
    repository,
    'synthetic-test-token',
    async (url: string) => {
      if (url === repositoryUrl) return metadata()
      requests++
      throw new TypeError('private-error-marker', {
        cause: Object.assign(new Error('private-cause-marker'), { code: 'ECONNRESET' }),
      })
    },
    {
      sleep: async (ms: number) => {
        waits.push(ms)
      },
    },
  )
  const error = await api.listJobs(456, 2, 1).catch((cause: unknown) => cause)
  expect(requests).toBe(3)
  expect(waits).toEqual([250, 1000])
  expect(baselineFailureCode(error)).toBe('github-unavailable')
  expect(baselineFailureDiagnostic(error)).toMatchObject({
    endpoint: 'attempt-jobs',
    runId: 456,
    attempt: 2,
    page: 1,
    requestCount: 4,
    readAttempt: 3,
    transport: 'connection',
  })
  expect(JSON.stringify(error)).not.toContain('private-')
  expect(JSON.stringify(error)).not.toContain('synthetic-test-token')
})

test.each([
  'CERT_HAS_EXPIRED',
  'ERR_TLS_CERT_ALTNAME_INVALID',
  'UND_ERR_REDIRECT',
  'ABORT_ERR',
  'UNKNOWN',
])('falha permanente de transporte não repete nem omite prova: %s', async (code) => {
  let requests = 0
  const waits: number[] = []
  const api = createGitHubApi(
    repository,
    'synthetic-test-token',
    async (url: string) => {
      if (url === repositoryUrl) return metadata()
      requests++
      throw new TypeError('private-error-marker', {
        cause: Object.assign(new Error('private-cause-marker'), { code }),
      })
    },
    {
      sleep: async (ms: number) => {
        waits.push(ms)
      },
    },
  )
  const error = await api.listJobs(456, 2, 1).catch((cause: unknown) => cause)
  expect(baselineFailureCode(error)).toBe('github-unavailable')
  expect(requests).toBe(1)
  expect(waits).toEqual([])
  expect(JSON.stringify(error)).not.toContain('private-')
})

test('corpo interrompido por socket repete o GET, JSON malformado continua sendo recusado', async () => {
  let requests = 0
  const waits: number[] = []
  const api = createGitHubApi(
    repository,
    'synthetic-test-token',
    async (url: string) => {
      if (url === repositoryUrl) return metadata()
      requests++
      if (requests === 1)
        return new Response(
          new ReadableStream({
            start(controller) {
              controller.error(
                new TypeError('private-body-error', {
                  cause: Object.assign(new Error('private-cause-marker'), {
                    code: 'UND_ERR_SOCKET',
                  }),
                }),
              )
            },
          }),
        )
      return response({ jobs: [{ id: 10 }], total_count: 1 })
    },
    {
      sleep: async (ms: number) => {
        waits.push(ms)
      },
    },
  )
  expect(await api.listJobs(456, 2, 1)).toEqual({
    jobs: [{ id: 10 }],
    totalCount: 1,
    nextPage: null,
  })
  expect(requests).toBe(2)
  expect(waits).toEqual([250])
})

test('GitHub metadata read resumes the exact attempt after a transient 502', async () => {
  const requested: string[] = [],
    waits: number[] = []
  let failures = 0
  const api = createGitHubApi(
    repository,
    'synthetic-test-token',
    async (url: string) => {
      requested.push(url)
      if (url === repositoryUrl) return metadata()
      if (failures++ === 0) return response({ private: 'not-evidence' }, '', 502)
      return response({ jobs: [{ id: 10 }], total_count: 1 })
    },
    {
      sleep: async (delay: number) => {
        waits.push(delay)
      },
    },
  )
  expect(await api.listJobs(456, 2, 1)).toEqual({
    jobs: [{ id: 10 }],
    totalCount: 1,
    nextPage: null,
  })
  expect(requested).toEqual([
    repositoryUrl,
    `${prefix}runs/456/attempts/2/jobs?per_page=100&page=1`,
    `${prefix}runs/456/attempts/2/jobs?per_page=100&page=1`,
  ])
  expect(waits).toEqual([250])
})

test('GitHub rate limit cancels queued parallel starts without another HTTP request', async () => {
  const requested: string[] = []
  const api = createGitHubApi(repository, 'synthetic-test-token', async (url: string) => {
    requested.push(url)
    if (url === repositoryUrl) return metadata()
    return response({ private: 'not-evidence' }, '', 429)
  })
  const results = await Promise.allSettled([api.getRun(201), api.getRun(202), api.getRun(203)])
  expect(results.every((result) => result.status === 'rejected')).toBe(true)
  expect(requested).toHaveLength(2)
  expect(requested[0]).toBe(repositoryUrl)
  expect(requested[1]).toBe(`${prefix}runs/201`)
})

test('GitHub transient retry exhaustion refuses the baseline with final diagnostics and no response body', async () => {
  const statuses = [502, 503, 504],
    waits: number[] = [],
    requested: string[] = []
  const api = createGitHubApi(
    repository,
    'synthetic-test-token',
    async (url: string) => {
      if (url === repositoryUrl) return metadata()
      requested.push(url)
      return response({ private: 'private-body-marker' }, '', statuses[requested.length - 1])
    },
    {
      sleep: async (delay: number) => {
        waits.push(delay)
      },
    },
  )
  const error = await api.listJobs(456, 2, 1).catch((cause: unknown) => cause)
  expect(baselineFailureCode(error)).toBe('github-http')
  expect(baselineFailureDiagnostic(error)).toMatchObject({
    endpoint: 'attempt-jobs',
    runId: 456,
    attempt: 2,
    page: 1,
    requestCount: 4,
    status: 504,
  })
  expect(requested).toHaveLength(3)
  expect(new Set(requested).size).toBe(1)
  expect(waits).toEqual([250, 1000])
  expect(JSON.stringify(error)).not.toContain('private-body-marker')
  expect(JSON.stringify(error)).not.toContain('synthetic-test-token')
})

test('GitHub permanent, rate-limited and malformed evidence never becomes a successful retry', async () => {
  for (const status of [401, 403, 404, 429, 501]) {
    let requests = 0
    const waits: number[] = [],
      api = createGitHubApi(
        repository,
        'synthetic-test-token',
        async (url: string) => {
          if (url === repositoryUrl) return metadata()
          requests++
          return response({ private: true }, '', status)
        },
        {
          sleep: async (delay: number) => {
            waits.push(delay)
          },
        },
      )
    const error = await api.getRun(456).catch((cause: unknown) => cause)
    expect(baselineFailureCode(error)).toBe('github-http')
    expect(requests).toBe(1)
    expect(waits).toEqual([])
  }
  let requests = 0
  const api = createGitHubApi(
    repository,
    'synthetic-test-token',
    async (url: string) => {
      if (url === repositoryUrl) return metadata()
      requests++
      return new Response('not JSON', { status: 200 })
    },
    {
      sleep: async () => {
        throw new Error('Malformed evidence must not retry')
      },
    },
  )
  expect(baselineFailureCode(await api.getRun(456).catch((cause: unknown) => cause))).toBe(
    'github-json',
  )
  expect(requests).toBe(1)
})

test('histórico com mais de mil tentativas preserva as implantações aprovadas antigas', async () => {
  // GitHub devolveu total_count=1117 nas páginas 1..10 e zero na página 11.
  // As tentativas sem sucesso não podem ser uma baseline e consumiam esse limite.
  const approved = Array.from({ length: 468 }, (_, i) => ({ id: 2000 + i }))
  const all = [...Array.from({ length: 649 }, (_, i) => ({ id: i + 1 })), ...approved]
  const api = createGitHubApi(repository, 'synthetic-test-token', async (raw: string) => {
    if (raw === repositoryUrl) return metadata()
    const url = new URL(raw)
    const page = Number(url.searchParams.get('page'))
    const rows = url.searchParams.get('status') === 'success' ? approved : all
    const start = (page - 1) * 100
    if (start >= 1000) return response({ total_count: 0, workflow_runs: [] })
    const next = new URL(url)
    next.searchParams.set('page', String(page + 1))
    return response(
      { total_count: rows.length, workflow_runs: rows.slice(start, start + 100) },
      start + 100 < rows.length ? `<${next}>; rel="next"` : '',
    )
  })
  const found: Array<{ id: number }> = []
  let page: number | null = 1
  while (page !== null) {
    const result = await api.listRuns(page)
    found.push(...result.runs)
    page = result.nextPage
  }
  expect(found).toEqual(approved)
})

test('GitHub adapter uses exact-attempt jobs and bounded read-only authenticated requests', async () => {
  const requests: Array<{ url: string; options: RequestInit }> = []
  const api = createGitHubApi(
    repository,
    'synthetic-test-token',
    async (url: string, options: RequestInit) => {
      requests.push({ url, options })
      if (url === repositoryUrl) return metadata()
      return response({ jobs: [{ id: 10 }], total_count: 1 })
    },
  )
  expect(await api.listJobs(123, 2, 1)).toEqual({
    jobs: [{ id: 10 }],
    totalCount: 1,
    nextPage: null,
  })
  expect(requests.map(({ url }) => url)).toEqual([
    repositoryUrl,
    `${prefix}runs/123/attempts/2/jobs?per_page=100&page=1`,
  ])
  for (const { options } of requests) {
    expect(options.method).toBeUndefined()
    expect(options.redirect).toBe('error')
    expect(options.signal).toBeInstanceOf(AbortSignal)
    expect(new Headers(options.headers).get('authorization')).toBe('Bearer synthetic-test-token')
  }
  await api.listJobs(123, 2, 1)
  expect(requests.filter(({ url }) => url === repositoryUrl)).toHaveLength(1)
})

test('GitHub adapter follows validated next-page metadata without changing repository', async () => {
  const next = `${prefix}workflows/ci.yml/runs?branch=staging&event=push&status=success&per_page=100&page=2`
  const api = createGitHubApi(repository, 'synthetic-test-token', async (url: string) =>
    url === repositoryUrl
      ? metadata()
      : response({ workflow_runs: [{ id: 1 }], total_count: 2 }, `<${next}>; rel="next"`),
  )
  expect(await api.listRuns(1)).toEqual({ runs: [{ id: 1 }], totalCount: 2, nextPage: 2 })
})

test('actual GitHub numeric-repository Link is accepted only after matching repository metadata', async () => {
  // Sanitized shape observed in run39533010730: the named endpoint returns a
  // Link under /repositories/1254724087; no run bodies or credentials are kept.
  const name = 'informach/sistema-zero'
  const calls: string[] = []
  const api = createGitHubApi(name, 'synthetic-test-token', async (url: string) => {
    calls.push(url)
    if (url === `https://api.github.com/repos/${name}`)
      return response({ id: 1254724087, full_name: 'Informach/Sistema-Zero' })
    return response(
      { workflow_runs: [{ id: 1 }], total_count: 815 },
      '<https://api.github.com/repositories/1254724087/actions/workflows/ci.yml/runs?branch=staging&event=push&status=success&per_page=100&page=2>; rel="next", <https://api.github.com/repositories/1254724087/actions/workflows/ci.yml/runs?branch=staging&event=push&status=success&per_page=100&page=9>; rel="last"',
    )
  })
  expect(await api.listRuns(1)).toEqual({ runs: [{ id: 1 }], totalCount: 815, nextPage: 2 })
  expect(calls).toEqual([
    `https://api.github.com/repos/${name}`,
    `https://api.github.com/repos/${name}/actions/workflows/ci.yml/runs?branch=staging&event=push&status=success&per_page=100&page=1`,
  ])
})

for (const defect of [
  'http',
  'network',
  'json',
  'count',
  'cross-origin',
  'wrong-path',
  'nonadvancing',
  'malformed-link',
  'malformed-with-next',
  'duplicate-next',
]) {
  test(`GitHub adapter refuses ${defect} without exposing response or token`, async () => {
    const marker = 'synthetic-private-response-marker'
    const api = createGitHubApi(repository, 'synthetic-test-token', async (url: string) => {
      if (url === repositoryUrl) return metadata()
      if (defect === 'network') throw new Error(marker)
      if (defect === 'http') return response({ marker }, '', 403)
      if (defect === 'json') return new Response(marker)
      if (defect === 'count') return response({ jobs: [{ id: 1 }], total_count: 0 })
      const links: Record<string, string> = {
        'cross-origin': '<https://evil.invalid/runs?page=2>; rel="next"',
        'wrong-path': `<${prefix}runs/another?page=2>; rel="next"`,
        nonadvancing: `<${prefix}runs/1/attempts/1/jobs?page=1>; rel="next"`,
        'malformed-link': marker,
        'malformed-with-next': `<${prefix}runs/1/attempts/1/jobs?page=2>; rel="next", malformed`,
        'duplicate-next': `<${prefix}runs/1/attempts/1/jobs?page=2>; rel="next", <${prefix}runs/1/attempts/1/jobs?page=3>; rel="next"`,
      }
      return response({ jobs: [], total_count: 0 }, links[defect])
    })
    const error = await api.listJobs(1, 1, 1).then(
      () => null,
      (error) => error,
    )
    expect(error).toBeInstanceOf(Error)
    expect(error.message).not.toContain(marker)
    expect(error.message).not.toContain('synthetic-test-token')
    const expectedCodes: Record<string, string> = {
      http: 'github-http',
      network: 'github-unavailable',
      json: 'github-json',
      count: 'github-page',
    }
    expect(baselineFailureCode(error)).toBe(expectedCodes[defect] ?? 'github-pagination')
  })
}

for (const [defect, transform] of [
  [
    'wrong repository ID',
    (url: URL) => {
      url.pathname = url.pathname.replace('/123/', '/124/')
    },
  ],
  [
    'wrong endpoint',
    (url: URL) => {
      url.pathname = url.pathname.replace('ci.yml', 'other.yml')
    },
  ],
  [
    'wrong origin',
    (url: URL) => {
      url.hostname = 'api.example.invalid'
    },
  ],
  [
    'wrong branch',
    (url: URL) => {
      url.searchParams.set('branch', 'main')
    },
  ],
  [
    'wrong event',
    (url: URL) => {
      url.searchParams.set('event', 'workflow_dispatch')
    },
  ],
  [
    'wrong page size',
    (url: URL) => {
      url.searchParams.set('per_page', '50')
    },
  ],
  [
    'skipped page',
    (url: URL) => {
      url.searchParams.set('page', '3')
    },
  ],
  [
    'duplicate page',
    (url: URL) => {
      url.searchParams.append('page', '2')
    },
  ],
  [
    'extra query',
    (url: URL) => {
      url.searchParams.set('unexpected', 'value')
    },
  ],
  [
    'userinfo',
    (url: URL) => {
      url.username = 'someone'
    },
  ],
  [
    'fragment',
    (url: URL) => {
      url.hash = 'untrusted'
    },
  ],
] as const) {
  test(`numeric-repository Link refuses ${defect} without following it`, async () => {
    const target = new URL(
      `${canonicalPrefix}workflows/ci.yml/runs?branch=staging&event=push&status=success&per_page=100&page=2`,
    )
    transform(target)
    const requests: string[] = []
    const api = createGitHubApi(repository, 'synthetic-test-token', async (url: string) => {
      requests.push(url)
      return url === repositoryUrl
        ? metadata()
        : response({ workflow_runs: [], total_count: 0 }, `<${target}>; rel="next"`)
    })
    const error = await api.listRuns(1).catch((error) => error)
    expect(baselineFailureCode(error)).toBe('github-pagination')
    expect(requests).toEqual([
      repositoryUrl,
      `${prefix}workflows/ci.yml/runs?branch=staging&event=push&status=success&per_page=100&page=1`,
    ])
  })
}

for (const record of [
  null,
  {},
  { id: 123, full_name: 'example/other' },
  { id: 123, full_name: `${repository}/extra` },
  ...[0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, '123'].map((id) => ({ id, full_name: repository })),
]) {
  test(`repository identity is required before Actions requests: ${JSON.stringify(record)}`, async () => {
    const calls: string[] = []
    const api = createGitHubApi(repository, 'synthetic-test-token', async (url: string) => {
      calls.push(url)
      return response(record)
    })
    expect(baselineFailureCode(await api.listRuns(1).catch((error) => error))).toBe(
      'github-repository',
    )
    expect(calls).toEqual([repositoryUrl])
  })
}

for (const defect of ['http', 'network', 'json']) {
  test(`unavailable repository metadata (${defect}) fails closed after bounded reads without raw diagnostics`, async () => {
    const marker = 'synthetic-private-metadata-marker'
    const calls: string[] = []
    const api = createGitHubApi(
      repository,
      'synthetic-test-token',
      async (url: string) => {
        calls.push(url)
        if (defect === 'network') throw new Error(marker)
        return defect === 'http' ? response({ marker }, '', 503) : new Response(marker)
      },
      { sleep: async () => {} },
    )
    const error = await api.getRun(1).catch((error) => error)
    expect(baselineFailureCode(error)).toBe(
      defect === 'http' ? 'github-http' : defect === 'json' ? 'github-json' : 'github-unavailable',
    )
    expect(error.message).not.toContain(marker)
    expect(error.message).not.toContain('synthetic-test-token')
    await api.listRuns(1).catch(() => undefined)
    expect(calls).toEqual(Array(defect === 'http' ? 3 : 1).fill(repositoryUrl))
  })
}

test('diagnostic codes never trust arbitrary error messages or code fields', () => {
  expect(
    baselineFailureCode(Object.assign(new Error('private marker'), { code: 'github-http' })),
  ).toBe('unexpected')
  expect(baselineFailureCode(null)).toBe('unexpected')
})

test('falha GitHub conserva diagnóstico HTTP permitido sem corpo, URL ou credencial', async () => {
  const api = createGitHubApi(repository, 'synthetic-test-token', async (url: string) =>
    url === repositoryUrl
      ? metadata()
      : new Response('synthetic-private-body', {
          status: 403,
          headers: {
            'x-ratelimit-limit': '1000',
            'x-ratelimit-remaining': '0',
            'x-ratelimit-reset': '1796076000',
            'x-ratelimit-resource': 'core',
            'retry-after': '60',
            'x-github-request-id': 'AB12:1CD3:4EF5:6789',
            'x-private': 'synthetic-private-header',
          },
        }),
  )
  const error = await api.getRun(123).catch((cause) => cause)
  expect(baselineFailureCode(error)).toBe('github-http')
  expect(error).toMatchObject({
    diagnostic: {
      endpoint: 'workflow-run',
      status: 403,
      requestCount: 2,
      runId: 123,
      rateLimit: 1000,
      rateRemaining: 0,
      rateReset: 1796076000,
      rateResource: 'core',
      retryAfterSeconds: 60,
      requestId: 'AB12:1CD3:4EF5:6789',
    },
  })
  expect(JSON.stringify(error)).not.toContain('synthetic-private')
  expect(JSON.stringify(error)).not.toContain('synthetic-test-token')
})

test('diagnóstico rejeita campos externos, formatos inesperados e erros não produzidos pelo adapter', async () => {
  expect(
    baselineFailureDiagnostic(
      Object.assign(new Error('private'), {
        code: 'github-http',
        diagnostic: { endpoint: 'repository', status: 403, token: 'private-token' },
      }),
    ),
  ).toBeNull()
  const api = createGitHubApi(
    repository,
    'synthetic-test-token',
    async () =>
      new Response('', {
        status: 503,
        headers: {
          'x-ratelimit-remaining': '-1',
          'x-ratelimit-resource': 'private-resource',
          'retry-after': 'https://private.invalid',
          'x-github-request-id': 'private-token',
        },
      }),
    { sleep: async () => {} },
  )
  const error = await api.getRun(1).catch((cause) => cause)
  error.diagnostic = { ...error.diagnostic, url: 'https://private.invalid', token: 'private-token' }
  expect(baselineFailureDiagnostic(error)).toEqual({
    endpoint: 'repository',
    status: 503,
    requestCount: 3,
  })
  expect(JSON.stringify(baselineFailureDiagnostic(error))).not.toContain('private')
})

test('actual checked-in workflow service map is accepted without provider access', () => {
  const ids = configuredServiceIds(readFileSync('.github/workflows/ci.yml', 'utf8'))
  expect(Object.keys(ids)).toHaveLength(17)
  expect(ids['palco-gravacao']).toBe('a9c67d3c-9880-4707-bb16-22a5e7a52c30')
  expect(ids['arquipelago-api']).toBe('ee19a264-7708-471a-adf9-c9db1cfdb9a2')
  expect(ids.members).toBe('aa282801-ffba-477c-af6d-394b2f4f9af9')
})

test('real temporary Git history derives the epoch and ancestry leaves the event loop available', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'staging-epoch-test-'))
  const git = (args: string[]) => {
    const result = spawnSync('git', args, {
      cwd: directory,
      encoding: 'utf8',
      timeout: 10_000,
      windowsHide: true,
      env: {
        ...process.env,
        GIT_AUTHOR_NAME: 'Test',
        GIT_AUTHOR_EMAIL: 'test@example.invalid',
        GIT_COMMITTER_NAME: 'Test',
        GIT_COMMITTER_EMAIL: 'test@example.invalid',
      },
    })
    if (result.error || result.status !== 0) throw new Error('temporary Git control failed')
    return result.stdout
  }
  try {
    git(['init', '--quiet'])
    mkdirSync(join(directory, '.github'))
    writeFileSync(join(directory, '.github/staging-deploy-epoch-v1.json'), '{"version":1}\n')
    git(['add', '.github/staging-deploy-epoch-v1.json'])
    git(['-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'introduce epoch'])
    const activation = git(['rev-parse', 'HEAD']).trim()
    git(['-c', 'commit.gpgsign=false', 'commit', '--quiet', '--allow-empty', '-m', 'later push'])
    const head = git(['rev-parse', 'HEAD']).trim()
    expect(head).not.toBe(activation)
    expect(deriveActivationSha(head, git)).toBe(activation)
    let completed = false
    const pending = Promise.resolve(readGitAncestry(activation, head, directory)).then((value) => {
      completed = true
      return value
    })
    await Promise.resolve()
    expect(completed).toBe(false)
    expect(await pending).toBe(true)
    expect(await readGitAncestry(head, activation, directory)).toBe(false)
    await expect(
      Promise.resolve().then(() => readGitAncestry('f'.repeat(40), head, directory)),
    ).rejects.toThrow('Git ancestry read failed')
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})
