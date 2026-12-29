import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { isDeepStrictEqual as same } from 'node:util'
import { railwayEnvironments } from './railway-config.mjs'

export async function reconcileStagingConfigPatch(plan, config, tree, ports, projection) {
  const patch = projection.patch(plan, config, tree)
  const ids = Object.keys(patch.services)
  await ports.assertIdle()
  if (!ids.length) return { count: 0 }
  const fresh = projection.patch(plan, await ports.config(), tree)
  if (!same(fresh, patch)) throw new Error('Plano mudou antes da atualização da configuração')
  const id = await ports.commit({
    environmentId: railwayEnvironments.staging,
    patch,
    skipDeploys: true,
  })
  if (typeof id !== 'string' || !id)
    throw new Error('Railway não confirmou a alteração da configuração')
  ports.acknowledged?.(id)
  await ports.wait(id)
  await ports.assertIdle()
  projection.verify(plan, await ports.config(), tree, ids)
  return { count: ids.length, patchId: id }
}

export async function waitForStagingConfigWorkflow(id, ports, timeoutMs = 120_000) {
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
    if (status === 'Error') throw new Error('Railway não aplicou a configuração')
    if (!['Running', 'NotFound'].includes(status)) throw new Error('Estado inesperado da operação')
    await ports.sleep(2_000)
  }
  throw new Error('Tempo esgotado aguardando a configuração do Railway')
}

export async function runStagingConfigPatch(planPath, reconcile, label, inspect) {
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
  const parse = (value) => {
    try {
      return JSON.parse(value)
    } catch {
      throw new Error('Resposta da configuração Railway inválida')
    }
  }
  const api = (query, variables) =>
    parse(cli('api', query, '--variables', JSON.stringify(variables), '--compact')).data
  const config = () =>
    parse(cli('environment', 'config', '--environment', railwayEnvironments.staging, '--json'))
  const tree = execFileSync('git', ['rev-parse', 'HEAD:.railway'], { encoding: 'utf8' }).trim()
  if (execFileSync('git', ['status', '--porcelain', '--', '.railway'], { encoding: 'utf8' }).trim())
    throw new Error('Configuração Railway não está limpa')
  const plan = parse(readFileSync(planPath, 'utf8'))
  const observed = config()
  if (inspect) {
    const patch = inspect(plan, observed, tree)
    if (!same(patch, inspect(plan, config(), tree)))
      throw new Error('Configuração mudou durante a conferência readonly')
    const result = {
      kind: 'staging-config-preview',
      phase: label,
      serviceCount: Object.keys(patch.services).length,
    }
    console.log(JSON.stringify(result))
    return result
  }
  const result = await reconcile(plan, observed, tree, {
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
      await waitForStagingConfigWorkflow(id, {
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
  console.log(`Staging: ${result.count} ${label} reconciliados sem disparar deploys`)
}
