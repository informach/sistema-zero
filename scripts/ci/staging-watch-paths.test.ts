import { expect, test } from 'bun:test'
import { railwayCliVersion, railwayEnvironments } from './railway-config.mjs'
import {
  reconcileWatchPaths,
  waitForWatchWorkflow,
  watchPathsPatch,
} from './staging-watch-paths.mjs'

const tree = 'a'.repeat(40)
const id = 'e00eca0b-5323-4424-9b58-fdb073cfce82'
const before = {
  builder: 'DOCKERFILE',
  dockerfilePath: 'packages/admin/Dockerfile',
  watchPatterns: ['/old/**'],
}
const after = { ...before, watchPatterns: ['/old/**', '/new/**'] }
function fixture() {
  return {
    plan: {
      kind: 'railway.config.plan',
      version: 1,
      cliVersion: railwayCliVersion,
      environmentId: railwayEnvironments.staging,
      sourceTree: tree,
      configEtag: 'etag',
      changeSetHash: 'sha256:x',
      destructive: false,
      changeSet: {
        partial: false,
        changes: [
          {
            address: 'service.admin',
            field: 'build',
            kind: 'resource.update',
            severity: 'safe',
            before,
            after,
            details: ['build.watchPatterns (old → new)'],
          },
        ],
      },
    },
    config: { services: { [id]: { build: before } } },
  }
}

test('Members inclui Molda nos caminhos de build sem iniciar deployment', () => {
  const { plan } = fixture()
  const serviceId = 'aa282801-ffba-477c-af6d-394b2f4f9af9'
  const change = plan.changeSet.changes[0]
  if (!change) throw new Error('Fixture vazia')
  const previous = {
    builder: 'DOCKERFILE',
    dockerfilePath: 'packages/members/Dockerfile',
    watchPatterns: ['/packages/members/**', '/packages/core/**'],
  }
  const desired = { ...previous, watchPatterns: [...previous.watchPatterns, '/packages/molda/**'] }
  const memberChange = {
    ...change,
    address: 'service.members',
    before: previous,
    after: desired,
  }
  plan.changeSet.changes = [memberChange]
  const config = { services: { [serviceId]: { build: previous } } }
  expect(watchPathsPatch(plan, config, tree)).toEqual({
    services: { [serviceId]: { build: { watchPatterns: desired.watchPatterns } } },
  })
  for (const unexpected of [
    { ...memberChange, after: { ...desired, builder: 'RAILPACK' } },
    { ...memberChange, after: { ...desired, dockerfilePath: 'other/Dockerfile' } },
    { ...memberChange, field: 'deploy', details: ['deploy.startCommand (a → b)'] },
    { ...memberChange, details: ['build.watchPatterns (old → new)', 'build.builder (a → b)'] },
  ]) {
    expect(() =>
      watchPathsPatch(
        {
          ...plan,
          changeSet: { ...plan.changeSet, changes: [unexpected] },
        },
        config,
        tree,
      ),
    ).toThrow()
  }
})

test('reconcilia os caminhos do gateway e do Arquipélago na mesma fase sem deployment', () => {
  const { plan } = fixture()
  const consumers = [
    ['api-gateway', '2b7748bc-d3e3-4aff-bd94-3f514b53c44f'],
    ['arquipelago-api', 'ee19a264-7708-471a-adf9-c9db1cfdb9a2'],
  ] as const
  const config = { services: {} as Record<string, { build: typeof before }> }
  const services: Record<string, { build: { watchPatterns: string[] } }> = {}
  plan.changeSet.changes = consumers.map(([name, serviceId]) => {
    const previous = { ...before, dockerfilePath: `packages/${name}/Dockerfile` }
    config.services[serviceId] = { build: previous }
    services[serviceId] = { build: { watchPatterns: after.watchPatterns } }
    return {
      ...plan.changeSet.changes[0]!,
      address: `service.${name}`,
      before: previous,
      after: { ...previous, watchPatterns: after.watchPatterns },
    }
  })
  expect(watchPathsPatch(plan, config, tree)).toEqual({ services })
})
test('reconcilia apenas os caminhos previstos sem iniciar deploy e confirma o estado', async () => {
  const { plan, config } = fixture()
  const calls: string[] = []
  let reads = 0
  const result = await reconcileWatchPaths(plan, config, tree, {
    async assertIdle() {
      calls.push('idle')
    },
    async commit(input: unknown) {
      calls.push('commit')
      expect(input).toEqual({
        environmentId: railwayEnvironments.staging,
        skipDeploys: true,
        patch: { services: { [id]: { build: { watchPatterns: after.watchPatterns } } } },
      })
      return 'patch-1'
    },
    async wait(patchId: string) {
      calls.push('wait')
      expect(patchId).toBe('patch-1')
    },
    async config() {
      calls.push('config')
      reads++
      return reads === 1 ? config : { services: { [id]: { build: after } } }
    },
  })
  expect(result).toEqual({ count: 1, patchId: 'patch-1' })
  expect(calls).toEqual(['idle', 'config', 'commit', 'wait', 'idle', 'config'])
})
test('recusa alterações de deploy, serviço inesperado, ambiente, árvore ou configuração divergente', () => {
  const { plan, config } = fixture()
  expect(() =>
    watchPathsPatch({ ...plan, environmentId: railwayEnvironments.production }, config, tree),
  ).toThrow()
  expect(() => watchPathsPatch(plan, config, 'b'.repeat(40))).toThrow()
  expect(() => watchPathsPatch(plan, { services: {} }, tree)).toThrow()
  expect(() =>
    watchPathsPatch(
      {
        ...plan,
        changeSet: {
          ...plan.changeSet,
          changes: [{ ...plan.changeSet.changes[0], details: ['deploy.startCommand (a → b)'] }],
        },
      },
      config,
      tree,
    ),
  ).toThrow()
  expect(() =>
    watchPathsPatch(
      {
        ...plan,
        changeSet: {
          ...plan.changeSet,
          changes: [{ ...plan.changeSet.changes[0], address: 'service.auth' }],
        },
      },
      config,
      tree,
    ),
  ).toThrow()
})
test('falha fechada se o Railway confirmar um estado diferente', async () => {
  const { plan, config } = fixture()
  await expect(
    reconcileWatchPaths(plan, config, tree, {
      async assertIdle() {},
      async commit() {
        return 'p'
      },
      async wait() {},
      async config() {
        return config
      },
    }),
  ).rejects.toThrow('divergiram')
})

test('não envia alteração quando o ambiente está ocupado ou a base mudou', async () => {
  const { plan, config } = fixture()
  let commits = 0
  const ports = {
    async assertIdle() {
      throw new Error('ocupado')
    },
    async commit() {
      commits++
      return 'p'
    },
    async wait() {},
    async config() {
      return config
    },
  }
  await expect(reconcileWatchPaths(plan, config, tree, ports)).rejects.toThrow('ocupado')
  expect(commits).toBe(0)
  await expect(
    reconcileWatchPaths(plan, config, tree, {
      ...ports,
      async assertIdle() {},
      async config() {
        return { services: {} }
      },
    }),
  ).rejects.toThrow()
  expect(commits).toBe(0)
})

test('mesmo plano vazio aguarda alterações em andamento antes de liberar o deploy', async () => {
  const { plan, config } = fixture()
  let commits = 0
  await expect(
    reconcileWatchPaths({ ...plan, changeSet: { ...plan.changeSet, changes: [] } }, config, tree, {
      async assertIdle() {
        throw new Error('ocupado')
      },
      async commit() {
        commits++
        return 'p'
      },
    }),
  ).rejects.toThrow('ocupado')
  expect(commits).toBe(0)
})

test('acompanha o identificador real do workflow e recupera falhas de leitura sem repetir a escrita', async () => {
  let now = 0
  const observed: string[] = []
  const states = ['unavailable', 'NotFound', 'Running', 'Complete']
  await waitForWatchWorkflow('commitChanges/env/op', {
    now: () => now,
    async status(id: string) {
      observed.push(id)
      const state = states.shift()
      if (state === 'unavailable') throw new Error('transitório')
      return state
    },
    async sleep(ms: number) {
      now += ms
    },
  })
  expect(observed).toEqual(Array(4).fill('commitChanges/env/op'))
  await expect(
    waitForWatchWorkflow('id', {
      now: () => now,
      async status() {
        return 'Error'
      },
      async sleep() {},
    }),
  ).rejects.toThrow('não aplicou')
})
