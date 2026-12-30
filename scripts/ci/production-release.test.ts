import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { kidsJourneyTargets, productionApplicationIds } from '../release/kids-journey-targets.mjs'
import { createRailwayPorts, describeKidsJourneyRolloutFailure } from './kids-journey-rollout.mjs'
import {
  productionCiJobs,
  productionMultiplayerProofs,
  qualifyProductionRelease,
  resolveProductionSource,
  runProductionRelease,
  selectInitialProductionApplications,
  selectProductionServices,
} from './production-release.mjs'

const sha = 'a'.repeat(40)
const headSha = 'b'.repeat(40)
const tree = 'c'.repeat(40)
const target = kidsJourneyTargets.production
const env = {
  RAILWAY_PROJECT_ID: target.project,
  RAILWAY_ENVIRONMENT_ID: target.environment,
  RAILWAY_TOKEN: 'inert-only',
  HELPDESK_SERVICE_ID: '11111111-1111-4111-8111-111111111111',
  HELPDESK_APP_SERVICE_ID: '22222222-2222-4222-8222-222222222222',
  LIVE_RECORDER_SERVICE_ID: 'a4e0c11a-03be-4ada-bd79-d8f4cdf8d3fd',
}
const ids = productionApplicationIds(env)
const plan = { environmentId: target.environment, changeSet: { changes: [] } }
const promotedPr = {
  number: 42,
  merged_at: '2026-10-22T00:00:00Z',
  merge_commit_sha: sha,
  base: { ref: 'main' },
  head: { sha: headSha, ref: 'staging', repo: { full_name: 'informach/sistema-zero' } },
}

function github(
  options: {
    failedJob?: string
    failedLatest?: boolean
    drift?: boolean
    differentTree?: boolean
    wrongPlan?: boolean
    emptyPullRequests?: boolean
    headRepository?: string | null
    headBranch?: string | null
    associatedPr?: number
    emptyCommitAssociation?: boolean
    closedPullRequests?: Record<string, unknown>[]
    commitPullRequests?: Record<string, unknown>[]
  } = {},
) {
  const calls: string[] = []
  const get = async (path: string) => {
    calls.push(path)
    if (path === '/commits/main')
      return { sha: options.drift ? headSha : sha, commit: { tree: { sha: tree } } }
    if (path === `/commits/${headSha}`)
      return { sha: headSha, commit: { tree: { sha: options.differentTree ? sha : tree } } }
    if (path.startsWith(`/commits/${sha}/pulls?`))
      return options.commitPullRequests ?? (options.emptyCommitAssociation ? [] : [promotedPr])
    if (path.startsWith('/pulls?state=closed&base=main&sort=updated&direction=desc&'))
      return options.closedPullRequests ?? [promotedPr]
    if (path.startsWith('/actions/workflows/ci.yml/runs?'))
      return {
        total_count: 1,
        workflow_runs: [
          {
            id: 10,
            run_attempt: 2,
            path: '.github/workflows/ci.yml',
            event: 'pull_request',
            head_sha: headSha,
            pull_requests: options.emptyPullRequests
              ? []
              : [{ number: options.associatedPr ?? 42 }],
            head_repository:
              options.headRepository === null
                ? null
                : { full_name: options.headRepository ?? 'informach/sistema-zero' },
            head_branch: options.headBranch === null ? null : (options.headBranch ?? 'staging'),
            status: 'completed',
            conclusion: options.failedLatest ? 'failure' : 'success',
          },
        ],
      }
    if (path.startsWith('/actions/runs/10/attempts/2/jobs?'))
      return {
        total_count: productionCiJobs.length,
        jobs: productionCiJobs.map((name) => ({
          name,
          run_id: 10,
          status: 'completed',
          conclusion: name === options.failedJob ? 'failure' : 'success',
        })),
      }
    if (path.startsWith('/actions/artifacts?'))
      return {
        total_count: 1,
        artifacts: [
          {
            id: 20,
            name: `railway-production-plan-${headSha}`,
            expired: false,
            workflow_run: { id: 30, head_sha: headSha },
          },
        ],
      }
    if (path === '/actions/runs/30')
      return {
        id: 30,
        path: '.github/workflows/railway-config.yml',
        event: 'pull_request',
        head_sha: options.wrongPlan ? sha : headSha,
        status: 'completed',
        conclusion: 'success',
      }
    throw new Error(`Unexpected inert GitHub route ${path}`)
  }
  return { get, calls }
}

describe('approved promoted source, before provider access', () => {
  test('qualifies the exact merged PR while the commit association index is empty', async () => {
    const fixture = github({ emptyCommitAssociation: true })
    const result = await resolveProductionSource(sha, fixture.get)
    expect(result).toMatchObject({
      sha,
      approvedHead: headSha,
      tree,
      ci: { run: 10, attempt: 2, passedJobs: productionCiJobs.length },
      planArtifact: { id: 20, run: 30 },
    })
    expect(fixture.calls).toContain(
      '/pulls?state=closed&base=main&sort=updated&direction=desc&per_page=100&page=1',
    )
  })
  test.each(
    [
      [],
      [{ ...promotedPr, merged_at: null }],
      [{ ...promotedPr, merge_commit_sha: headSha }],
      [{ ...promotedPr, base: { ref: 'staging' } }],
      [{ ...promotedPr, head: { ...promotedPr.head, repo: { full_name: 'foreign/repository' } } }],
      [{ ...promotedPr, head: { ...promotedPr.head, sha: 'invalid' } }],
      [{ ...promotedPr, number: 0 }],
      [promotedPr, { ...promotedPr, number: 43 }],
    ].map((closedPullRequests) => ({ closedPullRequests })),
  )('closed-list discovery refuses invalid or ambiguous metadata %j', async ({
    closedPullRequests,
  }) => {
    const fixture = github({ emptyCommitAssociation: true, closedPullRequests })
    await expect(resolveProductionSource(sha, fixture.get)).rejects.toThrow('PR interno')
    expect(fixture.calls.some((path) => path.startsWith('/actions/'))).toBe(false)
  })
  test.each([
    { differentTree: true },
    { failedJob: 'ci' },
    { failedJob: 'studio-e2e-chromium-4' },
    { failedJob: 'studio-e2e-firefox-1' },
    { failedJob: 'studio-e2e-firefox-2' },
    { failedLatest: true },
    { wrongPlan: true },
  ])('closed-list discovery keeps all tree/CI/plan gates %j', async (options) => {
    await expect(
      resolveProductionSource(sha, github({ ...options, emptyCommitAssociation: true }).get),
    ).rejects.toThrow()
  })
  test('a conflicting nonempty association does not fall through to another source', async () => {
    const fixture = github({
      commitPullRequests: [{ ...promotedPr, merge_commit_sha: headSha }],
    })
    await expect(resolveProductionSource(sha, fixture.get)).rejects.toThrow('PR interno')
    expect(fixture.calls.some((path) => path.startsWith('/pulls?'))).toBe(false)
  })
  test('closed-list discovery reads the next page and rejects unbounded pagination', async () => {
    const fixture = github({ emptyCommitAssociation: true })
    const fullPage = Array.from({ length: 100 }, (_, index) => ({
      ...promotedPr,
      number: 100 + index,
      merge_commit_sha: headSha,
    }))
    const requests: string[] = []
    const get = async (path: string) => {
      requests.push(path)
      if (path.startsWith('/pulls?') && path.endsWith('&page=1')) return fullPage
      return fixture.get(path)
    }
    expect(await resolveProductionSource(sha, get)).toMatchObject({ approvedHead: headSha })
    expect(requests).toContain(
      '/pulls?state=closed&base=main&sort=updated&direction=desc&per_page=100&page=2',
    )
    await expect(
      resolveProductionSource(sha, (path: string) =>
        path.startsWith('/pulls?') ? Promise.resolve(fullPage) : fixture.get(path),
      ),
    ).rejects.toThrow('Limite de paginação')
  })
  test('binds every required job to one successful CI attempt and the plan to the same internal PR', async () => {
    const fixture = github()
    const result = await resolveProductionSource(sha, fixture.get)
    expect(result).toMatchObject({
      sha,
      approvedHead: headSha,
      tree,
      ci: { run: 10, attempt: 2, passedJobs: productionCiJobs.length },
      planArtifact: { id: 20, run: 30 },
    })
    expect(fixture.calls).toContain('/actions/runs/10/attempts/2/jobs?per_page=100&page=1')
  })
  test.each([
    { drift: true },
    { differentTree: true },
    { failedJob: 'ci' },
    { failedLatest: true },
    { wrongPlan: true },
  ])('refuses source/CI/plan drift %j', async (options) => {
    await expect(resolveProductionSource(sha, github(options).get)).rejects.toThrow()
  })
  test('qualifies a merged PR when GitHub clears the run association but preserves its exact internal head', async () => {
    const result = await resolveProductionSource(sha, github({ emptyPullRequests: true }).get)
    expect(result).toMatchObject({
      sha,
      approvedHead: headSha,
      ci: { run: 10, attempt: 2, passedJobs: productionCiJobs.length },
    })
  })
  test.each([
    { emptyPullRequests: true, headRepository: 'foreign/repository' },
    { emptyPullRequests: true, headRepository: null },
    { emptyPullRequests: true, headBranch: 'another-branch' },
    { emptyPullRequests: true, headBranch: null },
    { associatedPr: 99 },
  ])('refuses an unbound or conflicting CI association %j', async (options) => {
    await expect(resolveProductionSource(sha, github(options).get)).rejects.toThrow()
  })
  test('incomplete GitHub pagination cannot truncate a failed check out of the evidence', async () => {
    const fixture = github()
    await expect(
      resolveProductionSource(sha, async (path: string) =>
        path.includes('/jobs?') ? { total_count: 10, jobs: [] } : fixture.get(path),
      ),
    ).rejects.toThrow('Paginação')
  })
})

function wave(
  options: {
    native?: boolean
    missingService?: boolean
    failAuth?: boolean
    failSecondPost?: boolean
    sourceDrift?: boolean
  } = {},
) {
  const order: string[] = []
  let sources = 0
  const backend = {
    now: () => 0,
    log: () => {},
    async requireNativeDisabled() {
      order.push('native-off')
      if (options.native) throw new Error('native enabled')
    },
    async preflightApplications() {
      order.push('all-selected-inventory')
      if (options.missingService) throw new Error('missing old healthy deployment')
    },
    async preflight() {
      order.push('backend-ssh')
    },
    async deploy(service: string) {
      order.push(`POST-${service}`)
      if (options.failSecondPost && service === 'community') throw new Error('unknown POST')
      return service
    },
    async waitRetired(service: string, _id?: string, _deadline?: number) {
      order.push(`REMOVED-old-${service}`)
      if (options.failAuth && service === 'auth') throw new Error('old Auth still active')
    },
    async verifyActive() {
      order.push('members-active')
    },
  }
  return {
    order,
    ports: {
      ids,
      backend,
      now: backend.now,
      log: (entry: { stage: string }) => order.push(entry.stage),
      async checkSource() {
        order.push('source')
        if (options.sourceDrift && ++sources > 1) throw new Error('main drift')
      },
      async checkConfiguration() {
        order.push('iac-readonly')
      },
    },
  }
}

describe('one production owner and canonical V1 barrier', () => {
  test('mission producer retires before Members, Auth and apps regardless of CSV order', async () => {
    const fixture = wave()
    const result = await runProductionRelease(
      { sha, services: 'admin,members,auth,arquipelago-api', plan },
      fixture.ports,
    )
    expect(result.state).toBe('PRODUCTION_WAVE_PASSED')
    expect(fixture.order.indexOf('REMOVED-old-arquipelago-api')).toBeLessThan(
      fixture.order.indexOf('POST-members'),
    )
    expect(fixture.order.indexOf('REMOVED-old-members')).toBeLessThan(
      fixture.order.indexOf('POST-auth'),
    )
    expect(fixture.order.indexOf('REMOVED-old-auth')).toBeLessThan(
      fixture.order.indexOf('POST-admin'),
    )
    expect(result.deployments.map((deployment: { name: string }) => deployment.name)).toEqual([
      'arquipelago-api',
      'admin',
    ])
    expect(fixture.order.filter((event) => event === 'POST-arquipelago-api')).toHaveLength(1)
  })
  test('mission producer retirement failure prevents every consumer mutation', async () => {
    const fixture = wave()
    const retire = fixture.ports.backend.waitRetired
    fixture.ports.backend.waitRetired = async (service) => {
      await retire(service)
      if (service === 'arquipelago-api') throw new Error('old mission producer still active')
    }
    await expect(
      runProductionRelease(
        { sha, services: 'members,auth,arquipelago-api,admin', plan },
        fixture.ports,
      ),
    ).rejects.toThrow('old mission producer still active')
    expect(fixture.order.filter((event) => event.startsWith('POST-'))).toEqual([
      'POST-arquipelago-api',
    ])
    expect(fixture.order).not.toContain('BACKEND_BARRIER_PASSED')
  })
  test('mission producer unknown ACK is never repeated or treated as owned success', async () => {
    const fixture = wave()
    const dispatch = fixture.ports.backend.deploy
    fixture.ports.backend.deploy = async (service) => {
      await dispatch(service)
      if (service === 'arquipelago-api') throw new Error('mission producer ACK unknown')
      return service
    }
    await expect(
      runProductionRelease(
        { sha, services: 'members,auth,arquipelago-api,admin', plan },
        fixture.ports,
      ),
    ).rejects.toThrow('mission producer ACK unknown')
    expect(fixture.order.filter((event) => event.startsWith('POST-'))).toEqual([
      'POST-arquipelago-api',
    ])
    expect(fixture.order).not.toContain('REMOVED-old-arquipelago-api')
  })
  test('mission producer timeout cannot activate Members or extend the whole-wave budget', async () => {
    const fixture = wave()
    let clock = 0
    fixture.ports.now = () => clock
    fixture.ports.backend.now = () => clock
    fixture.ports.backend.waitRetired = async (service, _id, deadline) => {
      if (service !== 'arquipelago-api') throw new Error('consumer activated too soon')
      expect(deadline).toBe(60 * 60_000)
      clock = 60 * 60_000
      throw new Error('mission producer retirement timeout')
    }
    await expect(
      runProductionRelease(
        { sha, services: 'members,auth,arquipelago-api,admin', plan },
        fixture.ports,
      ),
    ).rejects.toThrow('mission producer retirement timeout')
    expect(fixture.order.filter((event) => event.startsWith('POST-'))).toEqual([
      'POST-arquipelago-api',
    ])
  })
  test('producer elapsed time cannot give Auth a deadline beyond the whole production wave', async () => {
    const fixture = wave()
    let clock = 0
    fixture.ports.now = () => clock
    fixture.ports.backend.now = () => clock
    const retire = fixture.ports.backend.waitRetired
    fixture.ports.backend.waitRetired = async (service) => {
      if (service === 'arquipelago-api') clock = 50 * 60_000
      if (service === 'members') clock = 175 * 60_000
      await retire(service)
    }
    await expect(
      runProductionRelease(
        { sha, services: 'members,auth,arquipelago-api,admin', plan },
        fixture.ports,
      ),
    ).rejects.toThrow()
    expect(fixture.order).toContain('REMOVED-old-arquipelago-api')
    expect(fixture.order).toContain('REMOVED-old-members')
    expect(fixture.order).not.toContain('POST-auth')
    expect(fixture.order).not.toContain('POST-admin')
  })
  test('commercial backends retire before Admin even when selected after it', async () => {
    const fixture = wave()
    const result = await runProductionRelease(
      { sha, services: 'admin,payments,catalog,referrals', plan },
      fixture.ports,
    )
    expect(result.deployments).toHaveLength(4)
    for (const service of ['catalog', 'payments', 'referrals']) {
      expect(fixture.order.indexOf(`REMOVED-old-${service}`)).toBeLessThan(
        fixture.order.indexOf('POST-admin'),
      )
      expect(fixture.order.filter((event) => event === `POST-${service}`)).toHaveLength(1)
    }
  })
  test('commercial retirement failure drains all acknowledged backends and prevents Admin', async () => {
    const fixture = wave()
    const retire = fixture.ports.backend.waitRetired
    fixture.ports.backend.waitRetired = async (service) => {
      await retire(service)
      if (service === 'catalog') throw new Error('old catalog still active')
    }
    await expect(
      runProductionRelease(
        { sha, services: 'admin,catalog,payments,referrals', plan },
        fixture.ports,
      ),
    ).rejects.toThrow('old catalog still active')
    expect(fixture.order).not.toContain('POST-admin')
    expect(fixture.order).toContain('REMOVED-old-payments')
    expect(fixture.order).toContain('REMOVED-old-referrals')
  })
  test('a failed commercial POST still drains prior ACKs without starting Admin', async () => {
    const fixture = wave()
    const dispatch = fixture.ports.backend.deploy
    fixture.ports.backend.deploy = async (service) => {
      if (service === 'payments') throw new Error('commercial POST unknown')
      return dispatch(service)
    }
    await expect(
      runProductionRelease(
        { sha, services: 'admin,catalog,payments,referrals', plan },
        fixture.ports,
      ),
    ).rejects.toThrow('commercial POST unknown')
    expect(fixture.order).toContain('REMOVED-old-catalog')
    expect(fixture.order).not.toContain('POST-admin')
    expect(fixture.order).not.toContain('POST-referrals')
  })
  test('application builds longer than twenty minutes retain a bounded sixty-minute budget', async () => {
    const fixture = wave()
    let clock = 0
    fixture.ports.now = () => clock
    fixture.ports.backend.now = () => clock
    fixture.ports.backend.waitRetired = async (_service, _id, deadline) => {
      clock = 30 * 60 * 1_000
      if (deadline === undefined || clock >= deadline) throw new Error('Application budget expired')
      expect(deadline).toBe(60 * 60 * 1_000)
    }
    expect(
      (await runProductionRelease({ sha, services: 'community-kids', plan }, fixture.ports)).state,
    ).toBe('PRODUCTION_WAVE_PASSED')
  })
  test.each([
    21, 59,
  ])('an acknowledged app may finish after %i minutes without a second POST', async (minutes) => {
    const fixture = wave()
    let clock = 0
    fixture.ports.now = () => clock
    const retire = fixture.ports.backend.waitRetired
    Object.assign(fixture.ports.backend, {
      async waitRetired(service: string, _id: string, deadline: number) {
        clock += minutes * 60_000
        if (clock >= deadline) throw new Error('app retirement timeout')
        await retire(service)
      },
    })
    const result = await runProductionRelease({ sha, services: 'admin', plan }, fixture.ports)
    expect(result.state).toBe('PRODUCTION_WAVE_PASSED')
    expect(fixture.order.filter((item) => item === 'POST-admin')).toHaveLength(1)
    expect(fixture.order).toContain('REMOVED-old-admin')
  })
  test.each([
    { buildMinutes: 60, preparationMinutes: 0 },
    { buildMinutes: 56, preparationMinutes: 120 },
  ])('app wait remains bounded by both the app and whole-wave deadlines %j', async ({
    buildMinutes,
    preparationMinutes,
  }) => {
    const fixture = wave()
    let clock = 0
    fixture.ports.now = () => clock
    fixture.ports.checkConfiguration = async () => {
      clock = preparationMinutes * 60_000
    }
    Object.assign(fixture.ports.backend, {
      async waitRetired(_service: string, _id: string, deadline: number) {
        clock += buildMinutes * 60_000
        if (clock >= deadline) throw new Error('app retirement timeout')
      },
    })
    await expect(
      runProductionRelease({ sha, services: 'admin', plan }, fixture.ports),
    ).rejects.toThrow('app retirement timeout')
    expect(fixture.order.filter((item) => item === 'POST-admin')).toHaveLength(1)
  })
  test('recorder initialization is opt-in and its POST still follows V1', async () => {
    const fixture = wave()
    const result = await runProductionRelease(
      { sha, services: 'members,auth,live-recorder', plan, initializeRecorder: true },
      fixture.ports,
    )
    expect(result.initialApplications).toEqual(['live-recorder'])
    expect(fixture.order.indexOf('POST-live-recorder')).toBeGreaterThan(
      fixture.order.indexOf('BACKEND_BARRIER_PASSED'),
    )
    expect(selectInitialProductionApplications(undefined, ['live-recorder'])).toEqual([])
    expect(selectInitialProductionApplications('false', ['live-recorder'])).toEqual([])
    expect(() => selectInitialProductionApplications(true, ['admin'])).toThrow()
    expect(() => selectInitialProductionApplications('all', ['live-recorder'])).toThrow()
  })
  test('primeiro Arquipélago é explícito e fica saudável antes do gateway', async () => {
    const fixture = wave()
    const result = await runProductionRelease(
      { sha, services: 'api-gateway,arquipelago-api', plan, initializeArquipelago: true },
      fixture.ports,
    )
    expect(result.initialApplications).toEqual(['arquipelago-api'])
    expect(fixture.order.indexOf('REMOVED-old-arquipelago-api')).toBeLessThan(
      fixture.order.indexOf('POST-api-gateway'),
    )
    expect(() => selectInitialProductionApplications(false, ['api-gateway'], true)).toThrow()
  })
  test('atualizar o gateway isoladamente exige inventário saudável do jogo', async () => {
    const fixture = wave()
    let inspected: string[] = []
    Object.assign(fixture.ports.backend, {
      async preflightApplications(services: string[]) {
        inspected = services
        throw new Error('jogo indisponível')
      },
    })
    await expect(
      runProductionRelease({ sha, services: 'api-gateway', plan }, fixture.ports),
    ).rejects.toThrow('jogo indisponível')
    expect(inspected).toContain('arquipelago-api')
    expect(fixture.order).not.toContain('POST-api-gateway')
  })
  test('Members then Auth retire before any app POST, with no Kids bootstrap (lote FC2)', async () => {
    const fixture = wave()
    const result = await runProductionRelease(
      { sha, services: 'members,auth,admin', plan },
      fixture.ports,
    )
    expect(result.state).toBe('PRODUCTION_WAVE_PASSED')
    expect(result.backendBarrier).toBe('deployed')
    expect(fixture.order.indexOf('native-off')).toBeLessThan(fixture.order.indexOf('iac-readonly'))
    expect(fixture.order.indexOf('REMOVED-old-members')).toBeLessThan(
      fixture.order.indexOf('POST-auth'),
    )
    expect(fixture.order.indexOf('REMOVED-old-auth')).toBeLessThan(
      fixture.order.indexOf('BACKEND_BARRIER_PASSED'),
    )
    expect(fixture.order.indexOf('BACKEND_BARRIER_PASSED')).toBeLessThan(
      fixture.order.indexOf('POST-admin'),
    )
    expect(fixture.order).toContain('REMOVED-old-admin')
  })
  test.each([
    { native: true },
    { missingService: true },
  ])('preflight refusal prevents every POST %j', async (options) => {
    const fixture = wave(options)
    await expect(
      runProductionRelease({ sha, services: 'members,auth,admin', plan }, fixture.ports),
    ).rejects.toThrow()
    expect(fixture.order.some((entry) => entry.startsWith('POST-'))).toBe(false)
  })
  test('nonempty IaC is refused before config apply or backend mutation', async () => {
    const fixture = wave()
    await expect(
      runProductionRelease(
        {
          sha,
          services: 'members,auth,admin',
          plan: {
            ...plan,
            changeSet: { changes: [{ address: 'service.admin', field: 'deploy' }] },
          },
        },
        fixture.ports,
      ),
    ).rejects.toThrow('onda operacional')
    expect(fixture.order).toEqual([])
  })
  test('old Auth not removed prevents every app POST', async () => {
    const fixture = wave({ failAuth: true })
    await expect(
      runProductionRelease({ sha, services: 'members,auth,admin', plan }, fixture.ports),
    ).rejects.toThrow()
    expect(fixture.order).not.toContain('POST-admin')
  })
  test('app-only wave still passes the readonly backend preflight without redeploying Members/Auth', async () => {
    const fixture = wave()
    const result = await runProductionRelease({ sha, services: 'admin', plan }, fixture.ports)
    expect(result.backendBarrier).toBe('verified')
    expect(fixture.order.indexOf('backend-ssh')).toBeLessThan(
      fixture.order.indexOf('members-active'),
    )
    expect(fixture.order.indexOf('members-active')).toBeLessThan(
      fixture.order.indexOf('BACKEND_BARRIER_PASSED'),
    )
    expect(fixture.order).not.toContain('POST-members')
    expect(fixture.order).not.toContain('POST-auth')
  })
  test('a lost second ACK stops dispatch and still retires the first owned ACK; never reports PASS', async () => {
    const fixture = wave({ failSecondPost: true })
    await expect(
      runProductionRelease(
        { sha, services: 'admin,community,community-kids', plan },
        fixture.ports,
      ),
    ).rejects.toThrow('unknown POST')
    expect(fixture.order).toContain('REMOVED-old-admin')
    expect(fixture.order).not.toContain('POST-community-kids')
  })
  test('final source drift prevents a successful receipt', async () => {
    const fixture = wave({ sourceDrift: true })
    await expect(
      runProductionRelease({ sha, services: 'admin', plan }, fixture.ports),
    ).rejects.toThrow('main drift')
  })
  test('main advancing during the final native quota wait cannot receive a PASS', async () => {
    const fixture = wave()
    let nativeReads = 0
    let mainChanged = false
    const native = fixture.ports.backend.requireNativeDisabled
    fixture.ports.backend.requireNativeDisabled = async () => {
      await native()
      if (++nativeReads === 2) mainChanged = true
    }
    fixture.ports.checkSource = async () => {
      if (mainChanged) throw Error('main advanced during quota wait')
    }
    await expect(
      runProductionRelease({ sha, services: 'admin', plan }, fixture.ports),
    ).rejects.toThrow('main advanced during quota wait')
  })
  test.each([
    'all',
    'members',
    'auth,admin',
    'admin,admin',
    'imaginary',
    '',
  ])('explicit selection refuses %s', (csv) => {
    expect(() => selectProductionServices(csv, ids)).toThrow()
  })
})

describe('actual Railway ports read the native toggle and deployment identity', () => {
  test.each([
    false,
    true,
  ])('native quota recovery still validates enabled=%s and never mutates', async (enabled) => {
    let elapsed = 0
    const queries: string[] = []
    const logs: unknown[] = []
    const ports = createRailwayPorts(sha, env, 'inert', {
      target: 'production',
      applications: true,
      now: () => elapsed,
      sleep: async (ms: number) => {
        elapsed += ms
      },
      log: (entry: unknown) => logs.push(entry),
      fetch: async (_url: string, request: { body: string }) => {
        queries.push(JSON.parse(request.body).query)
        return queries.length === 1
          ? new Response('private quota payload', {
              status: 429,
              headers: { 'retry-after': '120' },
            })
          : Response.json({ data: { serviceInstanceAutoDeployStatus: { enabled } } })
      },
    })
    const result = ports.requireNativeDisabled(['admin'], 180_000)
    if (enabled) await expect(result).rejects.toThrow('Trigger nativo')
    else await result
    expect(elapsed).toBe(120_000)
    expect(queries).toHaveLength(2)
    expect(queries.every((query) => query.startsWith('query'))).toBe(true)
    expect(logs).toContainEqual({
      stage: 'railway-read-backoff',
      reason: 'api-rate-limited',
      waitMs: 120_000,
    })
    expect(JSON.stringify(logs)).not.toContain('private quota payload')
  })
  test('native quota cannot extend the deadline and reports the safe failing phase', async () => {
    let elapsed = 0
    let reads = 0
    const ports = createRailwayPorts(sha, env, 'inert', {
      target: 'production',
      applications: true,
      now: () => elapsed,
      sleep: async (ms: number) => {
        elapsed += ms
      },
      log: () => {},
      fetch: async () => {
        reads++
        return new Response('', { status: 429, headers: { 'retry-after': '120' } })
      },
    })
    let failure: unknown
    try {
      await ports.requireNativeDisabled(['admin'], 60_000)
    } catch (error) {
      failure = error
    }
    expect(failure).toBeDefined()
    expect(elapsed).toBe(60_000)
    expect(reads).toBe(1)
    expect(describeKidsJourneyRolloutFailure(failure)).toMatchObject({
      step: 'admin-native-trigger-read',
      reason: 'read-deadline',
    })
  })
  test.each([
    true,
    null,
    undefined,
  ])('native status %j refuses without a mutation', async (enabled) => {
    const requests: Array<{ query: string; variables: Record<string, string> }> = []
    const ports = createRailwayPorts(sha, env, 'inert', {
      target: 'production',
      applications: true,
      fetch: async (_url: string, request: { body: string }) => {
        const body = JSON.parse(request.body)
        requests.push(body)
        return Response.json({ data: { serviceInstanceAutoDeployStatus: { enabled } } })
      },
    })
    await expect(ports.requireNativeDisabled(['admin'])).rejects.toThrow('Trigger nativo')
    expect(requests[0]!.variables).toEqual({
      p: target.project,
      e: target.environment,
      s: ids.admin,
    })
    expect(requests.every((entry) => entry.query.startsWith('query'))).toBe(true)
  })
  test('a valid explicit false is accepted; arbitrary service identity is refused locally', async () => {
    let requests = 0
    const ports = createRailwayPorts(sha, env, 'inert', {
      target: 'production',
      applications: true,
      fetch: async () => {
        requests++
        return Response.json({ data: { serviceInstanceAutoDeployStatus: { enabled: false } } })
      },
    })
    await ports.requireNativeDisabled(['admin'])
    expect(requests).toBe(1)
    await expect(ports.requireNativeDisabled(['imaginary'])).rejects.toThrow()
    expect(requests).toBe(1)
  })
})

function application(
  options: {
    oldActive?: boolean
    wrongSha?: boolean
    skipped?: boolean
    wrongContext?: boolean
    blockedCheckpoint?: boolean
    service?: 'admin' | 'live-recorder' | 'arquipelago-api'
    initiallyEmpty?: boolean
    concurrentActive?: boolean
    pending?: boolean
    history?: boolean
  } = {},
) {
  const old = '44444444-4444-4444-8444-444444444444'
  const fresh = '55555555-5555-4555-8555-555555555555'
  let deployed = false
  let clock = 0
  let mutations = 0
  let activeReads = 0
  const ports = createRailwayPorts(sha, env, 'inert', {
    target: 'production',
    applications: true,
    now: () => clock,
    sleep: async (ms: number) => {
      clock += ms
    },
    log: () => {},
    beforeDeploy: async () => {
      if (options.blockedCheckpoint) throw new Error('checkpoint persistence failed')
    },
    async fetch(_url: string, request: { body: string }) {
      const { query, variables } = JSON.parse(request.body)
      if (query.startsWith('mutation')) {
        mutations++
        deployed = true
        return Response.json({ data: { serviceInstanceDeployV2: fresh } })
      }
      if (query.includes('activeDeployments')) {
        activeReads++
        return Response.json({
          data: {
            serviceInstance: {
              activeDeployments:
                options.initiallyEmpty &&
                !deployed &&
                (!options.concurrentActive || activeReads === 1)
                  ? []
                  : [
                      {
                        id: deployed ? fresh : old,
                        status: 'SUCCESS',
                        meta: { commitHash: deployed ? sha : headSha },
                      },
                    ],
            },
          },
        })
      }
      if (query.includes('deployments(input:'))
        return Response.json({
          data: {
            deployments: {
              edges:
                options.pending || (options.history && !variables.input?.status)
                  ? [{ node: { id: old, status: options.pending ? 'BUILDING' : 'FAILED' } }]
                  : [],
              pageInfo: { hasNextPage: false },
            },
          },
        })
      if (query.includes('deployment(id:'))
        return Response.json({
          data: {
            deployment: {
              id: variables.id,
              projectId: target.project,
              environmentId: options.wrongContext
                ? kidsJourneyTargets.staging.environment
                : target.environment,
              serviceId: ids[options.service ?? 'admin'],
              status:
                variables.id === old
                  ? deployed && !options.oldActive
                    ? 'REMOVED'
                    : 'SUCCESS'
                  : options.skipped
                    ? 'SKIPPED'
                    : 'SUCCESS',
              meta: {
                commitHash: variables.id === old ? headSha : options.wrongSha ? headSha : sha,
              },
            },
          },
        })
      throw new Error('Unexpected inert provider operation')
    },
  })
  return { ports, mutations: () => mutations }
}

describe('apps reuse the real canonical deployment ports, without an SSH backend probe', () => {
  test('first Arquipélago deployment requires its exact identity and proves readiness', async () => {
    const fixture = application({ service: 'arquipelago-api', initiallyEmpty: true })
    await fixture.ports.preflightApplications(['arquipelago-api'], Infinity, ['arquipelago-api'])
    const id = await fixture.ports.deploy('arquipelago-api')
    await fixture.ports.waitRetired('arquipelago-api', id)
    expect(fixture.mutations()).toBe(1)
  })
  test('previous failed game deployment blocks automatic first-deploy retry', async () => {
    const fixture = application({ service: 'arquipelago-api', initiallyEmpty: true, history: true })
    await expect(
      fixture.ports.preflightApplications(['arquipelago-api'], Infinity, ['arquipelago-api']),
    ).rejects.toThrow('histórico')
    expect(fixture.mutations()).toBe(0)
  })
  test('first recorder deployment uses its exact identity, then proves unique healthy readiness', async () => {
    const fixture = application({ service: 'live-recorder', initiallyEmpty: true })
    await fixture.ports.preflightApplications(['live-recorder'], Infinity, ['live-recorder'])
    const id = await fixture.ports.deploy('live-recorder')
    await fixture.ports.waitRetired('live-recorder', id)
    expect(fixture.mutations()).toBe(1)
  })
  test('no healthy recorder remains a refusal without explicit initialization', async () => {
    const fixture = application({ service: 'live-recorder', initiallyEmpty: true })
    await expect(fixture.ports.preflightApplications(['live-recorder'])).rejects.toThrow()
    expect(fixture.mutations()).toBe(0)
  })
  test('a substituted recorder service ID refuses before any provider call', async () => {
    let calls = 0
    const ports = createRailwayPorts(
      sha,
      { ...env, LIVE_RECORDER_SERVICE_ID: '33333333-3333-4333-8333-333333333333' },
      'inert',
      {
        target: 'production',
        applications: true,
        fetch: async () => {
          calls++
          throw new Error('provider must not be called')
        },
      },
    )
    await expect(
      ports.preflightApplications(['live-recorder'], Infinity, ['live-recorder']),
    ).rejects.toThrow('explicitamente provisionados')
    expect(calls).toBe(0)
  })
  test.each([
    'admin',
    'members',
    'auth',
    'unknown',
  ])('initialization cannot weaken an existing backend/app: %s', async (service) => {
    const fixture = application({ initiallyEmpty: true })
    await expect(
      fixture.ports.preflightApplications([service], Infinity, [service]),
    ).rejects.toThrow()
    expect(fixture.mutations()).toBe(0)
  })
  test.each([
    { pending: true },
    { concurrentActive: true },
  ])('a pending/concurrent recorder prevents a duplicate POST: %j', async (options) => {
    const fixture = application({ service: 'live-recorder', initiallyEmpty: true, ...options })
    await expect(
      (async () => {
        await fixture.ports.preflightApplications(['live-recorder'], Infinity, ['live-recorder'])
        await fixture.ports.deploy('live-recorder')
      })(),
    ).rejects.toThrow()
    expect(fixture.mutations()).toBe(0)
  })
  test('an existing healthy recorder refuses first-deployment mode', async () => {
    const fixture = application({ service: 'live-recorder' })
    await expect(
      fixture.ports.preflightApplications(['live-recorder'], Infinity, ['live-recorder']),
    ).rejects.toThrow('já tem')
    expect(fixture.mutations()).toBe(0)
  })
  test('exact app SHA/context plus unique active and old REMOVED permits completion', async () => {
    const fixture = application()
    await fixture.ports.preflightApplications(['admin'])
    const id = await fixture.ports.deploy('admin')
    await fixture.ports.waitRetired('admin', id)
    expect(fixture.mutations()).toBe(1)
  })
  test.each([
    { oldActive: true },
    { wrongSha: true },
    { skipped: true },
  ])('actual readiness refusal remains strict %j', async (options) => {
    const fixture = application(options)
    await fixture.ports.preflightApplications(['admin'])
    const id = await fixture.ports.deploy('admin')
    await expect(fixture.ports.waitRetired('admin', id)).rejects.toThrow()
    expect(fixture.mutations()).toBe(1)
  })
  test('foreign context refuses before every app POST', async () => {
    const fixture = application({ wrongContext: true })
    await expect(fixture.ports.preflightApplications(['admin'])).rejects.toThrow('Identidade')
    expect(fixture.mutations()).toBe(0)
  })
  test('failed durable checkpoint or fresh-source gate prevents the POST, without retry', async () => {
    const fixture = application({ blockedCheckpoint: true })
    await fixture.ports.preflightApplications(['admin'])
    await expect(fixture.ports.deploy('admin')).rejects.toThrow('checkpoint')
    expect(fixture.mutations()).toBe(0)
  })
})

describe('MP-60: provas obrigatórias do Multiplayer na mesma tentativa', () => {
  type Job = { name: string; run_id: number; status: string; conclusion: string | null }
  const proofs = Object.keys(
    productionMultiplayerProofs,
  ) as (keyof typeof productionMultiplayerProofs)[]
  function releaseFixture(
    options: { missingProof?: keyof typeof productionMultiplayerProofs; job?: Partial<Job> } = {},
  ) {
    const missing = new Set<string>(
      options.missingProof ? productionMultiplayerProofs[options.missingProof] : [],
    )
    return {
      runId: 10,
      jobs: productionCiJobs
        .filter((name) => !missing.has(name))
        .map((name) => ({ name, run_id: 10, status: 'completed', conclusion: 'success' }) as Job),
    }
  }

  test('as sete provas do plano, cada uma com jobs reais do ci.yml', () => {
    expect(proofs.sort()).toEqual(
      [
        'multiplayer-artifact-integrity',
        'multiplayer-browser-matrix',
        'multiplayer-contracts',
        'multiplayer-kernel-parity',
        'multiplayer-native-matrix',
        'multiplayer-sql-rights',
        'multiplayer-wss-recovery',
      ].sort(),
    )
    const workflow = readFileSync(
      new URL('../../.github/workflows/ci.yml', import.meta.url),
      'utf8',
    )
    const localOs = /multiplayer-pacote-local:[\s\S]*?os: \[([^\]]+)\]/.exec(workflow)?.[1]
    const localJobs = (localOs ?? '')
      .split(',')
      .map((os) => `multiplayer-pacote-local-${os.trim()}`)
    // MP-51: os exemplos de referência, por navegador e parte, e o pacote local por sistema.
    const examples =
      /\n {2}multiplayer-exemplos:[\s\S]*?navegador: \[([^\]]+)\][\s\S]*?parte: \[([^\]]+)\]/.exec(
        workflow,
      )
    const exampleJobs = (examples?.[1] ?? '')
      .split(',')
      .flatMap((browser) =>
        (examples?.[2] ?? '')
          .split(',')
          .map((part) => `multiplayer-exemplos-${browser.trim()}-${part.trim()}`),
      )
    const nativeBlock =
      /\n {2}multiplayer-exemplos-nativo:[\s\S]*?include:([\s\S]*?)\n {4}defaults:/.exec(
        workflow,
      )?.[1] ?? ''
    const nativeJobs = [...nativeBlock.matchAll(/- os: (\S+)/g)].map(
      (match) => `multiplayer-exemplos-nativo-${match[1]}`,
    )
    const matrixJobs = [...localJobs, ...exampleJobs, ...nativeJobs]
    for (const proof of proofs) {
      expect(productionMultiplayerProofs[proof].length).toBeGreaterThan(0)
      for (const job of productionMultiplayerProofs[proof]) {
        expect(productionCiJobs).toContain(job)
        const declared = workflow.includes(`\n    name: ${job}\n`) || matrixJobs.includes(job)
        expect(declared).toBe(true)
      }
    }
    // Os três sistemas do pacote local, nenhum a menos.
    expect(localJobs).toHaveLength(3)
    for (const job of localJobs) expect(productionCiJobs).toContain(job)
    // As seis partes dos exemplos no navegador e os três sistemas dos exemplos baixados.
    expect(exampleJobs).toHaveLength(6)
    expect(nativeJobs).toHaveLength(3)
    for (const job of exampleJobs)
      expect(productionMultiplayerProofs['multiplayer-browser-matrix']).toContain(job)
    for (const job of nativeJobs)
      expect(productionMultiplayerProofs['multiplayer-native-matrix']).toContain(job)
  })

  test('release com UI verde e paridade ausente não qualifica', () => {
    expect(
      qualifyProductionRelease(releaseFixture({ missingProof: 'multiplayer-kernel-parity' })),
    ).toMatchObject({ allowed: false })
  })

  test('todas as provas verdes na mesma tentativa qualificam', () => {
    expect(qualifyProductionRelease(releaseFixture())).toEqual({
      allowed: true,
      failedJobs: [],
      missingProofs: [],
    })
  })

  test.each(
    proofs,
  )('falha simulada da prova %s: ausente, reprovada, pulada, cancelada ou de outro run', (proof) => {
    for (const job of productionMultiplayerProofs[proof]) {
      const outcomes: ((entry: Job) => Job | null)[] = [
        () => null,
        (entry) => ({ ...entry, conclusion: 'failure' }),
        (entry) => ({ ...entry, conclusion: 'skipped' }),
        (entry) => ({ ...entry, conclusion: 'cancelled' }),
        (entry) => ({ ...entry, status: 'in_progress', conclusion: null }),
        (entry) => ({ ...entry, run_id: 11 }),
      ]
      for (const outcome of outcomes) {
        const fixture = releaseFixture()
        const jobs = fixture.jobs.flatMap((entry) => {
          if (entry.name !== job) return [entry]
          const changed = outcome(entry)
          return changed ? [changed] : []
        })
        const result = qualifyProductionRelease({ runId: 10, jobs })
        expect(result.allowed).toBe(false)
        expect(result.failedJobs).toContain(job)
        expect(result.missingProofs).toContain(proof)
      }
    }
  })

  test('job repetido no mesmo run não é prova', () => {
    const fixture = releaseFixture()
    const duplicated = fixture.jobs.find((entry) => entry.name === 'multiplayer-online-browser')
    if (!duplicated) throw new Error('fixture')
    expect(
      qualifyProductionRelease({ runId: 10, jobs: [...fixture.jobs, duplicated] }),
    ).toMatchObject({ allowed: false, missingProofs: ['multiplayer-browser-matrix'] })
  })

  test('o controller recusa a fonte com o nome da prova que falta', async () => {
    await expect(
      resolveProductionSource(sha, github({ failedJob: 'multiplayer-python-browser' }).get),
    ).rejects.toThrow('multiplayer-browser-matrix')
    await expect(
      resolveProductionSource(
        sha,
        github({ failedJob: 'multiplayer-pacote-local-macos-latest' }).get,
      ),
    ).rejects.toThrow('multiplayer-native-matrix')
  })
})

describe('MP-60: Multiplayer na lista fechada de produção, depois do Members', () => {
  const multiplayerId = '33333333-3333-4333-8333-333333333333'

  test('o id vem só da variável de repositório; ausente, o serviço fica fora da onda', () => {
    expect(productionApplicationIds(env)).not.toHaveProperty('multiplayer')
    expect(productionApplicationIds({ ...env, MULTIPLAYER_SERVICE_ID: '' })).not.toHaveProperty(
      'multiplayer',
    )
    expect(
      productionApplicationIds({ ...env, MULTIPLAYER_SERVICE_ID: multiplayerId }).multiplayer,
    ).toBe(multiplayerId)
    for (const wrong of ['nao-e-id', target.members])
      expect(() => productionApplicationIds({ ...env, MULTIPLAYER_SERVICE_ID: wrong })).toThrow()
    expect(() => selectProductionServices('multiplayer', ids)).toThrow('desconhecido')
  })

  test('Members e Auth retirados, depois o Multiplayer retirado, só então a borda e os apps', async () => {
    const fixture = wave()
    const withMultiplayer = productionApplicationIds({
      ...env,
      MULTIPLAYER_SERVICE_ID: multiplayerId,
    })
    const result = await runProductionRelease(
      { sha, services: 'community-kids,api-gateway,multiplayer,members,auth', plan },
      { ...fixture.ports, ids: withMultiplayer },
    )
    expect(result.state).toBe('PRODUCTION_WAVE_PASSED')
    const at = (event: string) => fixture.order.indexOf(event)
    expect(at('REMOVED-old-members')).toBeLessThan(at('POST-multiplayer'))
    expect(at('BACKEND_BARRIER_PASSED')).toBeLessThan(at('POST-multiplayer'))
    for (const app of ['api-gateway', 'community-kids'])
      expect(at('REMOVED-old-multiplayer')).toBeLessThan(at(`POST-${app}`))
    expect(fixture.order.filter((event) => event === 'POST-multiplayer')).toHaveLength(1)
  })

  test('Multiplayer que não se retira impede a borda e os apps', async () => {
    const fixture = wave()
    const retire = fixture.ports.backend.waitRetired
    fixture.ports.backend.waitRetired = async (service) => {
      await retire(service)
      if (service === 'multiplayer') throw new Error('old multiplayer still active')
    }
    const withMultiplayer = productionApplicationIds({
      ...env,
      MULTIPLAYER_SERVICE_ID: multiplayerId,
    })
    await expect(
      runProductionRelease(
        { sha, services: 'members,auth,multiplayer,api-gateway', plan },
        { ...fixture.ports, ids: withMultiplayer },
      ),
    ).rejects.toThrow('old multiplayer still active')
    expect(fixture.order).not.toContain('POST-api-gateway')
  })
})

test('a primeira publicação da plataforma exige ids de produção e seleção explícita', () => {
  const id = 'b17a9c56-af5d-47d6-b931-b68270c9fd16'
  const qualified = productionApplicationIds({
    ...env,
    PRODUCTION_PLATFORM_ID: id,
    MULTIPLAYER_SERVICE_ID: id,
  })
  expect(() => productionApplicationIds({ ...env, PRODUCTION_PLATFORM_ID: id })).toThrow(
    'divergente',
  )
  const services = selectProductionServices(
    'members,auth,institutions,ai,multiplayer,escola',
    qualified,
  )
  expect(selectInitialProductionApplications(false, services, false, true)).toEqual([
    'institutions',
    'ai',
    'multiplayer',
    'escola',
  ])
  expect(selectInitialProductionApplications(false, services, false, false)).toEqual([])
  expect(() => selectInitialProductionApplications(false, ['community'], false, true)).toThrow(
    'sem serviço',
  )
  expect(() => selectProductionServices('palco-gravacao', qualified)).toThrow('desconhecido')
})
