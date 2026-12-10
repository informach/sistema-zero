import { describe, expect, test } from 'bun:test'
import { kidsJourneyTargets } from '../release/kids-journey-targets.mjs'
import { createRailwayPorts, runKidsJourneyRollout } from './kids-journey-rollout.mjs'

const target = kidsJourneyTargets.production
const sha = 'a'.repeat(40)
const oldSha = 'b'.repeat(40)
const ids = {
  members: [
    '11111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222222',
    // Um deployment de Members que outro operador pôs no ar durante a espera do Auth.
    '66666666-6666-4666-8666-666666666666',
  ],
  auth: ['33333333-3333-4333-8333-333333333333', '44444444-4444-4444-8444-444444444444'],
}
const localEnv = {
  RAILWAY_TOKEN: 'inert-test-only',
  RAILWAY_PROJECT_ID: target.project,
  RAILWAY_ENVIRONMENT_ID: target.environment,
}
function fixture(
  options: {
    retire?: boolean
    wrongContext?: boolean
    wrongProjectProbe?: boolean
    membersDrift?: boolean
    /** A resposta da porta da ancestralidade (o `git merge-base` do CI). */
    ancestor?: boolean | 'throw'
  } = {},
) {
  const retire = options.retire !== false
  const calls: Array<{ query: string; variables: Record<string, unknown> }> = []
  const commands: string[][] = []
  const order: string[] = []
  const deployed = new Set<string>()
  const ancestry: string[][] = []
  let clock = 0
  const ports = createRailwayPorts(sha, localEnv, '/inert-existing-identity', {
    target: 'production',
    isAncestor(ancestor: string, descendant: string) {
      ancestry.push([ancestor, descendant])
      if (options.ancestor === 'throw') throw new Error('histórico ausente')
      return options.ancestor !== false
    },
    now: () => clock,
    sleep: async (ms: number) => {
      clock += ms
    },
    log: () => {},
    exec(command: string, args: string[]) {
      commands.push([command, ...args])
      if (command === 'ssh') return ''
      if (args[0] === '--version') return 'railway 5.62.1\n'
      const cmd = args.slice(args.indexOf('--') + 1)
      if (cmd[1] === '-e') {
        const nonce = /nonce:"([a-f0-9]{32})"/.exec(cmd[2])?.[1]
        return JSON.stringify({
          nonce,
          bun: '1.3.11',
          checks: {
            project: !options.wrongProjectProbe,
            environment: true,
            service: true,
            deployment: true,
            commit: true,
            required: true,
          },
        })
      }
      // Lote FC2: a onda não roda mais comando remoto além da sonda readonly acima.
      throw new Error('Unexpected remote command')
    },
    async fetch(_url: string, request: { body: string }) {
      const { query, variables } = JSON.parse(request.body)
      calls.push({ query, variables })
      const service = variables.s === target.auth ? 'auth' : 'members'
      let data: unknown
      if (query.startsWith('mutation')) {
        deployed.add(service)
        order.push(`deploy-${service}`)
        data = { serviceInstanceDeployV2: ids[service][1] }
      } else if (query.includes('activeDeployments'))
        data = {
          serviceInstance: {
            activeDeployments: [
              {
                id:
                  options.membersDrift && service === 'members' && deployed.has('auth')
                    ? ids.members[2]
                    : ids[service][deployed.has(service) ? 1 : 0],
                status: 'SUCCESS',
                meta: { commitHash: deployed.has(service) ? sha : oldSha },
              },
            ],
          },
        }
      else if (query.includes('deployments(input:'))
        data = { deployments: { edges: [], pageInfo: { hasNextPage: false } } }
      else {
        const rowService = Object.entries(ids).find(([, values]) =>
          values.includes(variables.id),
        )?.[0]
        if (rowService !== 'members' && rowService !== 'auth')
          throw new Error('Unexpected inert deployment')
        const old = variables.id === ids[rowService][0]
        data = {
          deployment: {
            id: variables.id,
            projectId: options.wrongContext ? 'inert-wrong-project' : target.project,
            environmentId: target.environment,
            serviceId: target[rowService],
            status: old && deployed.has(rowService) && retire ? 'REMOVED' : 'SUCCESS',
            meta: { commitHash: old ? oldSha : sha },
          },
        }
      }
      return { ok: true, json: async () => ({ data }) }
    },
  })
  return { ports, calls, commands, order, ancestry }
}

describe('explicit production canonical backend boundary, without remote I/O', () => {
  test('same algorithm keeps Members retired before Auth, with no Kids bootstrap, using only actual production IDs', async () => {
    const f = fixture()
    expect(await runKidsJourneyRollout({ mode: 'deploy', sha }, f.ports)).toEqual({
      status: 'deployed',
    })
    expect(f.order).toEqual(['deploy-members', 'deploy-auth'])
    for (const { variables } of f.calls) {
      if (variables.e) expect(variables.e).toBe(target.environment)
      if (variables.input)
        expect(variables.input).toMatchObject({
          projectId: target.project,
          environmentId: target.environment,
        })
    }
    for (const command of f.commands.filter((c) => c[1] === 'ssh')) {
      expect(command).toContain(target.environment)
      expect(command).not.toContain(kidsJourneyTargets.staging.environment)
    }
  })
  test('production cannot use an arbitrary local project/environment or staging disguise', () => {
    for (const env of [
      { ...localEnv, RAILWAY_PROJECT_ID: 'wrong' },
      { ...localEnv, RAILWAY_ENVIRONMENT_ID: kidsJourneyTargets.staging.environment },
      { ...localEnv, RAILWAY_ENVIRONMENT_ID: undefined },
      { ...localEnv, STAGING_ENV_ID: kidsJourneyTargets.staging.environment },
    ])
      expect(() => createRailwayPorts(sha, env, '/inert', { target: 'production' })).toThrow(
        'produção',
      )
    expect(() => createRailwayPorts(sha, localEnv, '/inert', { target: 'other' })).toThrow(
      'Destino',
    )
    expect(() => createRailwayPorts(sha, localEnv, '/inert')).toThrow('target explícito')
  })
  test('actual deployment context drift refuses production before any mutation', async () => {
    const f = fixture({ wrongContext: true })
    await expect(runKidsJourneyRollout({ mode: 'deploy', sha }, f.ports)).rejects.toThrow(
      'divergente',
    )
    expect(f.calls.some((call) => call.query.startsWith('mutation'))).toBe(false)
  })
  test('a Members deployment replaced while Auth retired blocks the production release', async () => {
    const f = fixture({ membersDrift: true })
    await expect(runKidsJourneyRollout({ mode: 'deploy', sha }, f.ports)).rejects.toThrow(
      'Members mudou durante a onda',
    )
    expect(f.order).toEqual(['deploy-members', 'deploy-auth'])
  })
  test('old production deployment still blocks the exact same algorithm before the new Auth', async () => {
    const f = fixture({ retire: false })
    await expect(runKidsJourneyRollout({ mode: 'deploy', sha }, f.ports)).rejects.toThrow(
      'não retirados',
    )
    expect(f.order).toEqual(['deploy-members'])
  })
  test('production project probe failure is refused before any mutation', async () => {
    const f = fixture({ wrongProjectProbe: true })
    await expect(runKidsJourneyRollout({ mode: 'deploy', sha }, f.ports)).rejects.toThrow(
      'identidade',
    )
    expect(f.calls.some((call) => call.query.startsWith('mutation'))).toBe(false)
  })
  test('app-only production wave verifies the versioned Members without any mutation', async () => {
    const f = fixture()
    expect(await runKidsJourneyRollout({ mode: 'verify', sha }, f.ports)).toEqual({
      status: 'verified',
    })
    expect(f.order).toEqual([])
    expect(f.calls.some((call) => call.query.startsWith('mutation'))).toBe(false)
    const drift = fixture({ wrongContext: true })
    await expect(runKidsJourneyRollout({ mode: 'verify', sha }, drift.ports)).rejects.toThrow(
      'divergente',
    )
  })
  test('app-only wave: the active Members commit must be an ancestor of the apps SHA', async () => {
    // O Members no ar está no commit antigo: a porta pergunta se ele é ancestral do SHA dos apps.
    const f = fixture()
    await runKidsJourneyRollout({ mode: 'verify', sha }, f.ports)
    expect(f.ancestry).toEqual([[oldSha, sha]])
    // Fora do histórico do SHA (outro ramo): recusa, sem nenhuma mutação.
    const otherBranch = fixture({ ancestor: false })
    await expect(runKidsJourneyRollout({ mode: 'verify', sha }, otherBranch.ports)).rejects.toThrow(
      'ancestral',
    )
    expect(otherBranch.calls.some((call) => call.query.startsWith('mutation'))).toBe(false)
    // O git sem o histórico (checkout raso, commit desconhecido) também recusa: falha fechada.
    const shallow = fixture({ ancestor: 'throw' })
    await expect(runKidsJourneyRollout({ mode: 'verify', sha }, shallow.ports)).rejects.toThrow(
      'histórico ausente',
    )
    // A onda `deploy` confere o deployment desta onda no próprio SHA, sem perguntar ao git.
    const deploy = fixture({ ancestor: false })
    expect(await runKidsJourneyRollout({ mode: 'deploy', sha }, deploy.ports)).toEqual({
      status: 'deployed',
    })
    expect(deploy.ancestry).toEqual([])
  })
})
