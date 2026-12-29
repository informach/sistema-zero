import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import membersDefinition from '../../.railway/services/members.json'
import { sharedApplicationIds } from '../release/kids-journey-targets.mjs'
import { validateBackendRolloutPlan } from './kids-journey-rollout.mjs'
import { railwayCliVersion, railwayEnvironments } from './railway-config.mjs'
import { buildPathsPatch } from './staging-build-paths.mjs'
import { launchCommandsPatch, reconcileLaunchCommands } from './staging-launch-commands.mjs'

const tree = 'a'.repeat(40)
const env = {
  HELPDESK_SERVICE_ID: '9afe3810-715b-48a8-9772-108d576293b4',
  AI_SERVICE_ID: 'f8d45a72-17da-4c04-aef5-ffa2baf2e770',
  INSTITUTIONS_SERVICE_ID: '3c791a84-6eff-49a1-b282-8953447eab9b',
}
const selected = [
  'api-gateway',
  'auth',
  'catalog',
  'payments',
  'messaging',
  'fiscal',
  'marketing',
  'referrals',
  'helpdesk',
  'ai',
  'institutions',
]
function fixture(names = ['auth']) {
  const config = {
    services: {} as Record<
      string,
      { deploy: Record<string, unknown>; build?: Record<string, unknown> }
    >,
  }
  const afterConfig = structuredClone(config)
  const changes = names.map((name) => {
    const directory = ['ai', 'institutions'].includes(name) ? 'staging-services' : 'services'
    const desired = JSON.parse(
      readFileSync(new URL(`../../.railway/${directory}/${name}.json`, import.meta.url), 'utf8'),
    ).deploy
    const id =
      sharedApplicationIds[name] ?? env[`${name.toUpperCase()}_SERVICE_ID` as keyof typeof env]
    const before = {
      ...desired,
      startCommand: `bun run --filter @sistemazero/${name} start`,
      runtime: 'V2',
    }
    config.services[id] = { deploy: before }
    afterConfig.services[id] = { deploy: { ...before, startCommand: desired.startCommand } }
    return {
      address: `service.${name}`,
      field: 'deploy',
      kind: 'resource.update',
      severity: 'safe',
      before,
      after: desired,
      details: ['deploy.startCommand (old → new)'],
    }
  })
  const plan = {
    kind: 'railway.config.plan',
    version: 1,
    cliVersion: railwayCliVersion,
    environmentId: railwayEnvironments.staging,
    sourceTree: tree,
    configEtag: 'observed',
    changeSetHash: 'sha256:fixture',
    destructive: false,
    changeSet: { partial: false, changes },
  }
  return { plan, config, afterConfig }
}

test('partida: onze comandos auditados em um patch sem deploy; preserva o restante da configuração', async () => {
  const f = fixture(selected),
    patch = launchCommandsPatch(f.plan, f.config, tree, env)
  expect(Object.keys(patch.services)).toHaveLength(11)
  let commits = 0,
    reads = 0
  const receipt = await reconcileLaunchCommands(
    f.plan,
    f.config,
    tree,
    {
      async assertIdle() {},
      async config() {
        return ++reads === 1 ? f.config : f.afterConfig
      },
      async commit(input: unknown) {
        commits++
        expect(input).toEqual({
          environmentId: railwayEnvironments.staging,
          skipDeploys: true,
          patch,
        })
        return 'operation/confirmed'
      },
      async wait(id: string) {
        expect(id).toBe('operation/confirmed')
      },
    },
    env,
  )
  expect(receipt).toEqual({ count: 11, patchId: 'operation/confirmed' })
  expect(commits).toBe(1)
  for (const service of Object.values(patch.services))
    expect(Object.keys(service.deploy)).toEqual(['startCommand'])
})

test('partida e caminhos: plano misto passa pelas fases próprias antes da barreira de Auth/Members', () => {
  const f = fixture(),
    id = sharedApplicationIds.members,
    previous = { ...membersDefinition.build, watchPatterns: ['/old/**'] }
  f.config.services[id] = { deploy: {}, build: previous }
  const memberChange = {
    address: 'service.members',
    field: 'build',
    kind: 'resource.update',
    severity: 'safe',
    before: previous,
    after: membersDefinition.build,
    details: ['build.watchPatterns (old → new)'],
  }
  const mixed = {
    ...f.plan,
    changeSet: { ...f.plan.changeSet, changes: [...f.plan.changeSet.changes, memberChange] },
  }
  // A falha real562719: o conciliador de caminhos recusa um deploy de Auth no plano recebido.
  expect(() => buildPathsPatch(mixed, f.config, tree)).toThrow()
  expect(() => validateBackendRolloutPlan(mixed)).toThrow()
  expect(launchCommandsPatch(mixed, f.config, tree, env)).toEqual({
    services: {
      [sharedApplicationIds.auth]: { deploy: { startCommand: 'bun packages/auth/src/index.ts' } },
    },
  })
  const refreshed = { ...mixed, changeSet: { ...mixed.changeSet, changes: [memberChange] } }
  expect(buildPathsPatch(refreshed, f.config, tree)).toEqual({
    services: { [id]: { build: { watchPatterns: membersDefinition.build.watchPatterns } } },
  })
  expect(() =>
    validateBackendRolloutPlan({ ...mixed, changeSet: { ...mixed.changeSet, changes: [] } }),
  ).not.toThrow()
})

test('partida: destino arbitrário, outros campos, duplicidade e mudança remota são recusados', () => {
  const f = fixture(),
    change = f.plan.changeSet.changes[0]
  if (!change) throw new Error('Fixture vazia.')
  for (const changed of [
    { ...change, after: { ...change.after, startCommand: 'bun unreviewed.ts' } },
    { ...change, after: { ...change.after, healthcheckPath: '/different' } },
    { ...change, after: { ...change.after, restartPolicyMaxRetries: 99 } },
    { ...change, details: ['deploy.healthcheckPath (a → b)'] },
    { ...change, details: [...change.details, 'deploy.healthcheckPath (a → b)'] },
  ])
    expect(() =>
      launchCommandsPatch(
        { ...f.plan, changeSet: { ...f.plan.changeSet, changes: [changed] } },
        f.config,
        tree,
        env,
      ),
    ).toThrow()
  expect(() =>
    launchCommandsPatch(
      { ...f.plan, changeSet: { ...f.plan.changeSet, changes: [change, change] } },
      f.config,
      tree,
      env,
    ),
  ).toThrow()
  const drift = structuredClone(f.config)
  drift.services[sharedApplicationIds.auth]!.deploy.startCommand = 'changed concurrently'
  expect(() => launchCommandsPatch(f.plan, drift, tree, env)).toThrow()
  expect(() =>
    launchCommandsPatch(
      { ...f.plan, environmentId: railwayEnvironments.production },
      f.config,
      tree,
      env,
    ),
  ).toThrow()
  expect(() => launchCommandsPatch(f.plan, f.config, 'b'.repeat(40), env)).toThrow()
})

test('partida: ids provisionados precisam corresponder ao staging conferido', () => {
  const f = fixture(['ai'])
  for (const current of [
    {},
    { AI_SERVICE_ID: sharedApplicationIds.auth },
    { AI_SERVICE_ID: 'not-an-id' },
  ])
    expect(() => launchCommandsPatch(f.plan, f.config, tree, current)).toThrow()
  expect(Object.keys(launchCommandsPatch(f.plan, f.config, tree, env).services)).toEqual([
    env.AI_SERVICE_ID,
  ])
})

test('partida: deriva antes do POST não muta; deriva depois do ACK não repete a escrita', async () => {
  for (const stage of ['before-post', 'after-ack']) {
    const f = fixture(),
      drift = structuredClone(f.afterConfig)
    drift.services[sharedApplicationIds.auth]!.deploy.healthcheckPath = '/unexpected'
    let reads = 0,
      commits = 0
    const result = reconcileLaunchCommands(
      f.plan,
      f.config,
      tree,
      {
        async assertIdle() {},
        async config() {
          reads++
          return stage === 'before-post' || reads > 1 ? drift : f.config
        },
        async commit() {
          commits++
          return 'operation/once'
        },
        async wait() {},
      },
      env,
    )
    await expect(result).rejects.toThrow()
    expect(commits).toBe(stage === 'before-post' ? 0 : 1)
  }
})

test('partida: ambiente ocupado impede escrita e plano vazio conserva a mesma cerca', async () => {
  for (const empty of [false, true]) {
    const f = fixture(),
      plan = empty ? { ...f.plan, changeSet: { ...f.plan.changeSet, changes: [] } } : f.plan
    let commits = 0
    await expect(
      reconcileLaunchCommands(
        plan,
        f.config,
        tree,
        {
          async assertIdle() {
            throw new Error('Operação em andamento')
          },
          async commit() {
            commits++
            return 'unexpected'
          },
        },
        env,
      ),
    ).rejects.toThrow('Operação em andamento')
    expect(commits).toBe(0)
  }
})
