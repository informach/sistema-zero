import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { railwayEnvironments, validatePinnedPlan } from './railway-config.mjs'

// IDs fixos pertencem ao mesmo projeto e ao staging já conferido pelo pipeline.
const serviceIds = {
  'service.api-gateway': '2b7748bc-d3e3-4aff-bd94-3f514b53c44f',
  'service.arquipelago-api': 'ee19a264-7708-471a-adf9-c9db1cfdb9a2',
  'service.admin': 'e00eca0b-5323-4424-9b58-fdb073cfce82',
  'service.members': 'aa282801-ffba-477c-af6d-394b2f4f9af9',
  'service.community': '9df1b493-4cea-4b36-bec8-7299f054c17d',
  'service.community-kids': 'fc8a1b29-ac14-4dc9-a7b3-03d497b8bf4f',
}
const same = isDeepStrictEqual
const pathFields = ['dockerfilePath', 'watchPatterns']
const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const withoutPaths = (build) =>
  Object.fromEntries(Object.entries(build).filter(([key]) => !pathFields.includes(key)))

// A CLI projeta `after` sobre o manifesto: omite campos remotos não gerenciados.
// O patch parcial preserva esses campos. Todo campo declarado no destino ou no
// manifesto continua precisando ser idêntico; nenhuma remoção é enviada.
const unchangedManagedBuild = (before, after, approved) =>
  [...new Set([...Object.keys(after), ...Object.keys(approved)])]
    .filter((key) => !pathFields.includes(key))
    .every((key) => same(before[key], after[key]))

// Migração versionada dos servidores para receber SIGTERM no processo Bun.
// Esta fase não escreve deploy: o apply seguinte reconfere o plano e o aplica.
function approvedServerStart(change) {
  if (change.field !== 'deploy') return false
  const name = change.address.slice('service.'.length)
  if (
    ![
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
    ].includes(name)
  )
    return false
  const group = name === 'institutions' ? 'staging-services' : 'services'
  const approved = JSON.parse(
    readFileSync(new URL(`../../.railway/${group}/${name}.json`, import.meta.url), 'utf8'),
  ).deploy
  const { before, after, details } = change
  return (
    object(before) &&
    object(after) &&
    object(approved) &&
    before.startCommand === `bun run --filter @sistemazero/${name} start` &&
    typeof approved.startCommand === 'string' &&
    after.startCommand === approved.startCommand &&
    [...new Set([...Object.keys(after), ...Object.keys(approved)])]
      .filter((key) => key !== 'startCommand')
      .every((key) => same(before[key], after[key])) &&
    Array.isArray(details) &&
    details.length === 1 &&
    typeof details[0] === 'string' &&
    details[0].startsWith('deploy.startCommand (')
  )
}

function approvedBuild(address) {
  if (!Object.hasOwn(serviceIds, address)) throw new Error('Consumidor de build desconhecido')
  const name = address.slice('service.'.length)
  const definition = JSON.parse(
    readFileSync(new URL(`../../.railway/services/${name}.json`, import.meta.url), 'utf8'),
  )
  const build = definition.build
  if (
    !object(build) ||
    typeof build.builder !== 'string' ||
    typeof build.dockerfilePath !== 'string' ||
    !Array.isArray(build.watchPatterns) ||
    !build.watchPatterns.every((pattern) => typeof pattern === 'string')
  )
    throw new Error('Manifesto de caminhos de build inválido')
  return build
}

/** Só caminhos de build aprovados no tree pinado; nunca builder, source, segredos ou deploy. */
export function buildPathsPatch(plan, config, tree) {
  validatePinnedPlan(plan, 'staging', tree)
  const services = {}
  for (const change of plan.changeSet.changes) {
    if (approvedServerStart(change)) continue
    const id = Object.hasOwn(serviceIds, change.address) ? serviceIds[change.address] : undefined
    if (!id && !['service.auth', 'service.members'].includes(change.address)) continue
    const before = change.before
    const after = change.after
    const approved = id ? approvedBuild(change.address) : undefined
    if (
      !id ||
      change.field !== 'build' ||
      change.kind !== 'resource.update' ||
      change.severity !== 'safe' ||
      !object(before) ||
      !object(after) ||
      !Array.isArray(change.details) ||
      !Array.isArray(before.watchPatterns) ||
      !Array.isArray(after.watchPatterns) ||
      !after.watchPatterns.every((pattern) => typeof pattern === 'string') ||
      !unchangedManagedBuild(before, after, approved) ||
      !object(config.services?.[id]?.build) ||
      !same(withoutPaths(config.services[id].build), withoutPaths(before)) ||
      !same(config.services?.[id]?.build?.watchPatterns, before.watchPatterns) ||
      config.services?.[id]?.build?.builder !== before.builder ||
      config.services?.[id]?.build?.dockerfilePath !== before.dockerfilePath ||
      services[id]
    )
      throw new Error('Plano de caminhos não é exclusivo, conhecido ou atual')
    const changed = pathFields.filter((field) => !same(before[field], after[field]))
    if (
      !changed.length ||
      change.details.length !== changed.length ||
      !changed.every((field) =>
        change.details.some(
          (detail) => typeof detail === 'string' && detail.startsWith(`build.${field} (`),
        ),
      ) ||
      after.builder !== approved.builder ||
      !pathFields.every((field) => same(after[field], approved[field]))
    )
      throw new Error('Destinos dos caminhos não correspondem ao manifesto aprovado')
    services[id] = { build: Object.fromEntries(changed.map((field) => [field, after[field]])) }
  }
  return { services }
}

export async function reconcileBuildPaths(plan, config, tree, ports) {
  const patch = buildPathsPatch(plan, config, tree)
  const ids = Object.keys(patch.services)
  await ports.assertIdle()
  if (!ids.length) return { count: 0 }
  // O histórico pode demorar a ser consultado: reconfira a base imediatamente antes do POST.
  const fresh = buildPathsPatch(plan, await ports.config(), tree)
  if (!same(fresh, patch)) throw new Error('Plano mudou antes da atualização dos caminhos')
  // Uma única mutação explícita: o Railway não deve lançar aplicações nesta fase.
  const id = await ports.commit({
    environmentId: railwayEnvironments.staging,
    patch,
    skipDeploys: true,
  })
  if (typeof id !== 'string' || !id)
    throw new Error('Railway não confirmou a alteração dos caminhos')
  ports.acknowledged?.(id)
  await ports.wait(id)
  await ports.assertIdle()
  const actual = await ports.config()
  for (const serviceId of ids) {
    const address = Object.keys(serviceIds).find((key) => serviceIds[key] === serviceId)
    const approved = approvedBuild(address)
    const before = plan.changeSet.changes.find(
      (change) => change.address === address && change.field === 'build',
    ).before
    if (
      !object(actual.services?.[serviceId]?.build) ||
      !same(withoutPaths(actual.services[serviceId].build), withoutPaths(before)) ||
      !['builder', ...pathFields].every((field) =>
        same(actual.services?.[serviceId]?.build?.[field], approved[field]),
      )
    )
      throw new Error('Caminhos divergiram após a confirmação do Railway')
  }
  return { count: ids.length, patchId: id }
}

/** Observa o ID da operação devolvido pelo Railway sem repetir a mutação. */
export async function waitForBuildPathWorkflow(id, ports, timeoutMs = 120_000) {
  const deadline = ports.now() + timeoutMs
  while (ports.now() < deadline) {
    let status
    try {
      status = await ports.status(id)
    } catch {
      await ports.sleep(2_000)
      continue
    }
    if (status === 'Complete') return
    if (status === 'Error') throw new Error('Railway não aplicou os caminhos')
    if (!['Running', 'NotFound'].includes(status)) throw new Error('Estado inesperado da operação')
    await ports.sleep(2_000)
  }
  throw new Error('Tempo esgotado aguardando os caminhos do Railway')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const env = { ...process.env }
  for (const key of ['RAILWAY_PROJECT_ID', 'RAILWAY_ENVIRONMENT_ID', 'RAILWAY_SERVICE_ID', '_'])
    delete env[key]
  if (env.RAILWAY_API_TOKEN) delete env.RAILWAY_TOKEN
  const cli = (...args) => {
    try {
      return execFileSync(env.RAILWAY_CLI_EXECUTABLE || 'railway', args, {
        encoding: 'utf8',
        env,
        stdio: ['ignore', 'pipe', 'pipe'],
        timeout: 60_000,
      })
    } catch {
      // stdout de `environment config` pode conter variáveis: não reproduzir a exceção bruta.
      throw new Error('Não foi possível consultar ou alterar a configuração do Railway')
    }
  }
  const api = (query, variables) =>
    JSON.parse(cli('api', query, '--variables', JSON.stringify(variables), '--compact')).data
  const config = () =>
    JSON.parse(cli('environment', 'config', '--environment', railwayEnvironments.staging, '--json'))
  const tree = execFileSync('git', ['rev-parse', 'HEAD:.railway'], { encoding: 'utf8' }).trim()
  if (execFileSync('git', ['status', '--porcelain', '--', '.railway'], { encoding: 'utf8' }).trim())
    throw new Error('Configuração Railway não está limpa')
  const plan = JSON.parse(readFileSync(process.argv[2], 'utf8'))
  const result = await reconcileBuildPaths(plan, config(), tree, {
    async assertIdle() {
      const staged = api('query($id:String!){environmentStagedChanges(environmentId:$id){id}}', {
        id: railwayEnvironments.staging,
      })
      if (staged?.environmentStagedChanges?.id !== '<empty>')
        throw new Error('Há uma alteração de staging aguardando revisão')
      let after = null
      for (let page = 0; page < 20; page++) {
        const data = api(
          'query($id:String!,$after:String){environmentPatches(environmentId:$id,first:100,after:$after){pageInfo{hasNextPage endCursor} edges{node{status appliedAt}}}}',
          { id: railwayEnvironments.staging, after },
        )
        const patches = data?.environmentPatches
        if (
          !patches ||
          !Array.isArray(patches.edges) ||
          typeof patches.pageInfo?.hasNextPage !== 'boolean'
        )
          throw new Error('Não foi possível conferir as alterações em andamento')
        if (
          patches.edges.some(
            ({ node }) =>
              node?.status === 'APPLYING' || (node?.status === 'COMMITTED' && !node.appliedAt),
          )
        )
          throw new Error('Há uma alteração de staging ainda em andamento')
        if (!patches.pageInfo.hasNextPage) return
        if (!patches.pageInfo.endCursor || patches.pageInfo.endCursor === after)
          throw new Error('Paginação de alterações incompleta')
        after = patches.pageInfo.endCursor
      }
      throw new Error('Histórico de alterações excedeu o limite da conferência')
    },
    async commit(input) {
      return api(
        'mutation($environmentId:String!,$patch:EnvironmentConfig,$skipDeploys:Boolean){environmentPatchCommit(environmentId:$environmentId,patch:$patch,skipDeploys:$skipDeploys)}',
        input,
      )?.environmentPatchCommit
    },
    acknowledged(id) {
      console.log(`Railway confirmou a operação ${id}; aguardando conclusão sem repetir a mutação`)
    },
    async wait(id) {
      await waitForBuildPathWorkflow(id, {
        now: Date.now,
        async status(workflowId) {
          return api('query($id:String!){workflowStatus(workflowId:$id){status}}', {
            id: workflowId,
          })?.workflowStatus?.status
        },
        async sleep(ms) {
          await new Promise((resolve) => setTimeout(resolve, ms))
        },
      })
    },
    async config() {
      return config()
    },
  })
  console.log(`Staging: ${result.count} caminhos de build reconciliados sem disparar deploys`)
}
