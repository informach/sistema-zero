import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import adminDefinition from '../../.railway/services/admin.json'
import gatewayDefinition from '../../.railway/services/api-gateway.json'
import arquipelagoDefinition from '../../.railway/services/arquipelago-api.json'
import communityDefinition from '../../.railway/services/community.json'
import membersDefinition from '../../.railway/services/members.json'
import { sharedApplicationIds } from '../release/kids-journey-targets.mjs'
import { railwayCliVersion, railwayEnvironments } from './railway-config.mjs'
import {
  buildPathsPatch,
  reconcileBuildPaths,
  waitForBuildPathWorkflow,
} from './staging-build-paths.mjs'
import { launchCommandsPatch } from './staging-launch-commands.mjs'

const tree = 'a'.repeat(40)
const id = 'e00eca0b-5323-4424-9b58-fdb073cfce82'
const before = {
  ...adminDefinition.build,
  watchPatterns: ['/old/**'],
}
const after = adminDefinition.build

function familyFixture() {
  const { plan } = fixture()
  const serviceId = '9df1b493-4cea-4b36-bec8-7299f054c17d'
  const previous = {
    builder: 'DOCKERFILE',
    dockerfilePath: 'packages/community/Dockerfile',
    watchPatterns: ['/packages/community/**'],
  }
  const desired = communityDefinition.build
  const change = plan.changeSet.changes[0]
  if (!change) throw new Error('Fixture vazia')
  plan.changeSet.changes = [
    {
      ...change,
      address: 'service.community',
      before: previous,
      after: desired,
      details: ['build.dockerfilePath (old → new)', 'build.watchPatterns (old → new)'],
    },
  ]
  return {
    plan,
    serviceId,
    previous,
    desired,
    config: { services: { [serviceId]: { build: previous } } },
  }
}

test('Família reconcilia Dockerfile e caminhos aprovados no mesmo patch sem deploy', async () => {
  const { plan, config, serviceId, desired } = familyFixture()
  const patch = {
    services: {
      [serviceId]: {
        build: {
          dockerfilePath: desired.dockerfilePath,
          watchPatterns: desired.watchPatterns,
        },
      },
    },
  }
  expect(buildPathsPatch(plan, config, tree)).toEqual(patch)
  let reads = 0
  let commits = 0
  expect(
    await reconcileBuildPaths(plan, config, tree, {
      async assertIdle() {},
      async config() {
        reads++
        return reads === 1 ? config : { services: { [serviceId]: { build: desired } } }
      },
      async commit(input: unknown) {
        commits++
        expect(input).toEqual({
          environmentId: railwayEnvironments.staging,
          skipDeploys: true,
          patch,
        })
        return 'family-build'
      },
      async wait(id: string) {
        expect(id).toBe('family-build')
      },
    }),
  ).toEqual({ count: 1, patchId: 'family-build' })
  expect(commits).toBe(1)
})

test('Dockerfile isolado só usa o destino versionado e não regrava os caminhos observados', () => {
  const { plan, serviceId, previous, desired } = familyFixture()
  const current = { ...previous, watchPatterns: desired.watchPatterns }
  const change = plan.changeSet.changes[0]
  if (!change) throw new Error('Fixture vazia')
  change.before = current
  change.details = ['build.dockerfilePath (old → new)']
  expect(buildPathsPatch(plan, { services: { [serviceId]: { build: current } } }, tree)).toEqual({
    services: { [serviceId]: { build: { dockerfilePath: desired.dockerfilePath } } },
  })
})

test('plano real omite campos não gerenciados; patch os preserva e exige leitura estável', async () => {
  const { plan, config, serviceId, previous, desired } = familyFixture()
  const observed = { ...previous, buildEnvironment: 'V3' }
  plan.changeSet.changes[0]!.before = observed
  config.services[serviceId]!.build = observed
  const patch = buildPathsPatch(plan, config, tree)
  expect(patch.services[serviceId].build).toEqual({
    dockerfilePath: desired.dockerfilePath,
    watchPatterns: desired.watchPatterns,
  })
  for (const stage of ['stable', 'before-post', 'after-ack']) {
    let reads = 0
    let commits = 0
    const result = reconcileBuildPaths(plan, config, tree, {
      async assertIdle() {},
      async config() {
        reads++
        const drift =
          (stage === 'before-post' && reads === 1) || (stage === 'after-ack' && reads === 2)
        return {
          services: {
            [serviceId]: {
              build: {
                ...(reads === 1 ? observed : desired),
                buildEnvironment: drift ? 'V2' : 'V3',
              },
            },
          },
        }
      },
      async commit(input: unknown) {
        commits++
        expect(input).toEqual({
          environmentId: railwayEnvironments.staging,
          skipDeploys: true,
          patch,
        })
        return 'ack'
      },
      async wait() {},
    })
    if (stage === 'stable') await expect(result).resolves.toEqual({ count: 1, patchId: 'ack' })
    else await expect(result).rejects.toThrow()
    expect(commits).toBe(stage === 'before-post' ? 0 : 1)
  }
})

test('destino fora do manifesto e campos escondidos continuam proibidos com details válidos', () => {
  const { plan, config, desired } = familyFixture()
  const change = plan.changeSet.changes[0]
  if (!change) throw new Error('Fixture vazia')
  for (const corrupted of [
    { ...desired, dockerfilePath: 'unreviewed/Dockerfile' },
    { ...desired, watchPatterns: [...desired.watchPatterns, '/unreviewed/**'] },
    { ...desired, builder: 'RAILPACK' },
    { ...desired, buildCommand: 'unreviewed-command' },
  ]) {
    expect(() =>
      buildPathsPatch(
        { ...plan, changeSet: { ...plan.changeSet, changes: [{ ...change, after: corrupted }] } },
        config,
        tree,
      ),
    ).toThrow()
  }
})

test('recusa base Dockerfile/builder alterada antes do POST e não emite mutação', async () => {
  const { plan, config, serviceId, previous } = familyFixture()
  for (const changed of [
    { ...previous, dockerfilePath: 'concurrent/Dockerfile' },
    { ...previous, builder: 'RAILPACK' },
  ]) {
    let commits = 0
    await expect(
      reconcileBuildPaths(plan, config, tree, {
        async assertIdle() {},
        async config() {
          return { services: { [serviceId]: { build: changed } } }
        },
        async commit() {
          commits++
          return 'unexpected'
        },
        async wait() {},
      }),
    ).rejects.toThrow()
    expect(commits).toBe(0)
  }
})

test('confirma Dockerfile, caminhos e builder depois do ACK sem repetir a escrita', async () => {
  const { plan, config, serviceId, desired } = familyFixture()
  for (const changed of [
    { ...desired, dockerfilePath: 'wrong/Dockerfile' },
    { ...desired, watchPatterns: ['/wrong/**'] },
    { ...desired, builder: 'RAILPACK' },
  ]) {
    let reads = 0
    let commits = 0
    await expect(
      reconcileBuildPaths(plan, config, tree, {
        async assertIdle() {},
        async config() {
          return ++reads === 1 ? config : { services: { [serviceId]: { build: changed } } }
        },
        async commit() {
          commits++
          return 'ack'
        },
        async wait() {},
      }),
    ).rejects.toThrow('divergiram')
    expect(commits).toBe(1)
  }
})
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

function gatewayStartChange() {
  return {
    ...fixture().plan.changeSet.changes[0]!,
    address: 'service.api-gateway',
    field: 'deploy',
    before: {
      ...gatewayDefinition.deploy,
      startCommand: 'bun run --filter @sistemazero/api-gateway start',
    },
    after: gatewayDefinition.deploy,
    details: ['deploy.startCommand (old → new)'],
  }
}

const startEnv = {
  HELPDESK_SERVICE_ID: '9afe3810-715b-48a8-9772-108d576293b4',
  INSTITUTIONS_SERVICE_ID: '3c791a84-6eff-49a1-b282-8953447eab9b',
}
function startConfig(changes: ReturnType<typeof gatewayStartChange>[]) {
  return {
    services: Object.fromEntries(
      changes.map((change) => {
        const name = change.address.slice('service.'.length)
        const id =
          sharedApplicationIds[name] ??
          startEnv[`${name.toUpperCase()}_SERVICE_ID` as keyof typeof startEnv]
        return [id, { deploy: change.before }]
      }),
    ),
  }
}

test('comando aprovado passa pela fase própria sem enfraquecer a fase de caminhos', async () => {
  const { plan } = fixture()
  const pending = { ...plan, changeSet: { ...plan.changeSet, changes: [gatewayStartChange()] } }
  let commits = 0
  expect(() => buildPathsPatch(pending, { services: {} }, tree)).toThrow()
  expect(
    launchCommandsPatch(pending, startConfig(pending.changeSet.changes), tree, startEnv),
  ).toEqual({
    services: {
      [sharedApplicationIds['api-gateway']]: {
        deploy: { startCommand: gatewayDefinition.deploy.startCommand },
      },
    },
  })
  await expect(
    reconcileBuildPaths(
      { ...pending, changeSet: { ...pending.changeSet, changes: [] } },
      { services: {} },
      tree,
      {
        async assertIdle() {},
        async commit() {
          commits++
          return 'unexpected'
        },
      },
    ),
  ).resolves.toEqual({ count: 0 })
  expect(commits).toBe(0)
})

test('onze transições aprovadas, inclusive Members legado, produzem somente comandos sem deploy', () => {
  const { plan } = fixture()
  const changes = [
    'api-gateway',
    'auth',
    'catalog',
    'fiscal',
    'helpdesk',
    'institutions',
    'marketing',
    'members',
    'messaging',
    'payments',
    'referrals',
  ].map((name) => {
    const group = name === 'institutions' ? 'staging-services' : 'services'
    const approved = JSON.parse(
      readFileSync(new URL(`../../.railway/${group}/${name}.json`, import.meta.url), 'utf8'),
    ).deploy
    return {
      ...gatewayStartChange(),
      address: `service.${name}`,
      before: { ...approved, startCommand: `bun run --filter @sistemazero/${name} start` },
      after: approved,
    }
  })
  const patch = launchCommandsPatch(
    { ...plan, changeSet: { ...plan.changeSet, changes } },
    startConfig(changes),
    tree,
    startEnv,
  )
  expect(Object.keys(patch.services)).toHaveLength(11)
  for (const service of Object.values(patch.services))
    expect(Object.keys(service.deploy)).toEqual(['startCommand'])
})

test('exceção de inicialização recusa comandos não aprovados e mudanças adicionais', () => {
  const { plan } = fixture()
  const change = gatewayStartChange()
  for (const unexpected of [
    { ...change, after: { ...change.after, startCommand: 'bun unreviewed.ts' } },
    { ...change, after: { ...change.after, healthcheckPath: '/unreviewed' } },
    { ...change, details: [...change.details, 'deploy.healthcheckPath (a → b)'] },
    { ...change, before: { ...change.before, startCommand: 'unreviewed-command' } },
  ]) {
    expect(() =>
      launchCommandsPatch(
        { ...plan, changeSet: { ...plan.changeSet, changes: [unexpected] } },
        startConfig([change]),
        tree,
        startEnv,
      ),
    ).toThrow()
  }
})

test('comando e caminhos do mesmo serviço preservam a confirmação da base do build', async () => {
  const { plan } = fixture()
  const serviceId = '2b7748bc-d3e3-4aff-bd94-3f514b53c44f'
  const desired = gatewayDefinition.build
  const previous = { ...desired, watchPatterns: ['/old/**'] }
  const pending = {
    ...plan,
    changeSet: {
      ...plan.changeSet,
      changes: [
        gatewayStartChange(),
        {
          ...plan.changeSet.changes[0]!,
          address: 'service.api-gateway',
          before: previous,
          after: desired,
        },
      ],
    },
  }
  const initial = {
    services: { [serviceId]: { build: previous, deploy: gatewayStartChange().before } },
  }
  expect(launchCommandsPatch(pending, initial, tree, startEnv)).toEqual({
    services: { [serviceId]: { deploy: { startCommand: gatewayDefinition.deploy.startCommand } } },
  })
  const freshPlan = {
    ...pending,
    changeSet: {
      ...pending.changeSet,
      changes: pending.changeSet.changes.filter((change) => change.field === 'build'),
    },
  }
  let reads = 0
  await expect(
    reconcileBuildPaths(freshPlan, { services: { [serviceId]: { build: previous } } }, tree, {
      async assertIdle() {},
      async config() {
        return { services: { [serviceId]: { build: ++reads === 1 ? previous : desired } } }
      },
      async commit(input: { patch: unknown; skipDeploys: boolean }) {
        expect(input.patch).toEqual({
          services: { [serviceId]: { build: { watchPatterns: desired.watchPatterns } } },
        })
        expect(input.skipDeploys).toBe(true)
        return 'build-only'
      },
      async wait() {},
    }),
  ).resolves.toEqual({ count: 1, patchId: 'build-only' })
})

test('Members inclui Molda nos caminhos de build sem iniciar deployment', () => {
  const { plan } = fixture()
  const serviceId = 'aa282801-ffba-477c-af6d-394b2f4f9af9'
  const change = plan.changeSet.changes[0]
  if (!change) throw new Error('Fixture vazia')
  const desired = membersDefinition.build
  const previous = {
    ...desired,
    watchPatterns: desired.watchPatterns.filter((pattern) => pattern !== '/packages/molda/**'),
  }
  const memberChange = {
    ...change,
    address: 'service.members',
    before: previous,
    after: desired,
  }
  plan.changeSet.changes = [memberChange]
  const config = { services: { [serviceId]: { build: previous } } }
  expect(buildPathsPatch(plan, config, tree)).toEqual({
    services: { [serviceId]: { build: { watchPatterns: desired.watchPatterns } } },
  })
  for (const unexpected of [
    { ...memberChange, after: { ...desired, builder: 'RAILPACK' } },
    { ...memberChange, after: { ...desired, dockerfilePath: 'other/Dockerfile' } },
    { ...memberChange, field: 'deploy', details: ['deploy.startCommand (a → b)'] },
    { ...memberChange, details: ['build.watchPatterns (old → new)', 'build.builder (a → b)'] },
  ]) {
    expect(() =>
      buildPathsPatch(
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
    ['api-gateway', '2b7748bc-d3e3-4aff-bd94-3f514b53c44f', gatewayDefinition],
    ['arquipelago-api', 'ee19a264-7708-471a-adf9-c9db1cfdb9a2', arquipelagoDefinition],
  ] as const
  const config = { services: {} as Record<string, { build: typeof before }> }
  const services: Record<string, { build: { watchPatterns: string[] } }> = {}
  plan.changeSet.changes = consumers.map(([name, serviceId, definition]) => {
    const desired = definition.build
    const previous = { ...desired, watchPatterns: ['/old/**'] }
    config.services[serviceId] = { build: previous }
    services[serviceId] = { build: { watchPatterns: desired.watchPatterns } }
    return {
      ...plan.changeSet.changes[0]!,
      address: `service.${name}`,
      before: previous,
      after: desired,
    }
  })
  expect(buildPathsPatch(plan, config, tree)).toEqual({ services })
})
test('reconcilia apenas os caminhos previstos sem iniciar deploy e confirma o estado', async () => {
  const { plan, config } = fixture()
  const calls: string[] = []
  let reads = 0
  const result = await reconcileBuildPaths(plan, config, tree, {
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
    buildPathsPatch({ ...plan, environmentId: railwayEnvironments.production }, config, tree),
  ).toThrow()
  expect(() => buildPathsPatch(plan, config, 'b'.repeat(40))).toThrow()
  expect(() => buildPathsPatch(plan, { services: {} }, tree)).toThrow()
  expect(() =>
    buildPathsPatch(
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
    buildPathsPatch(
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
    reconcileBuildPaths(plan, config, tree, {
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
  await expect(reconcileBuildPaths(plan, config, tree, ports)).rejects.toThrow('ocupado')
  expect(commits).toBe(0)
  await expect(
    reconcileBuildPaths(plan, config, tree, {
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
    reconcileBuildPaths({ ...plan, changeSet: { ...plan.changeSet, changes: [] } }, config, tree, {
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
  await waitForBuildPathWorkflow('commitChanges/env/op', {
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
    waitForBuildPathWorkflow('id', {
      now: () => now,
      async status() {
        return 'Error'
      },
      async sleep() {},
    }),
  ).rejects.toThrow('não aplicou')
})
