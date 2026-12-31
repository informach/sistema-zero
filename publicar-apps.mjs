import { execFileSync } from 'node:child_process'
import { railwayReadQuery } from './scripts/ci/railway-read-query.mjs'
const projectId = '415d5a1c-5f75-432c-8445-b395d0977ce3',
  environmentId = 'f634cff6-aafb-4804-8b69-172fad4e946e'
const alvos = {
  community: ['9df1b493-4cea-4b36-bec8-7299f054c17d', 'e7846df13e'],
  'community-kids': ['fc8a1b29-ac14-4dc9-a7b3-03d497b8bf4f', '2023ab29b2'],
}
const sha = '1872b24de2a64b58dbd5df753bc8e11672b5d090'
const read = (query, variables) =>
  railwayReadQuery(query, variables, {
    token: process.env.RAILWAY_TOKEN,
    deadline: performance.now() + 55000,
  })
const head = () =>
  execFileSync('gh', ['api', 'repos/informach/sistema-zero/commits/staging', '--jq', '.sha'], {
    encoding: 'utf8',
  }).trim()
const reg = (evento, dados) =>
  console.log('[aceite] ' + JSON.stringify({ t: new Date().toISOString(), evento, ...dados }))
try {
  if (
    Date.now() > Date.parse('2026-12-31T18:30:00Z') ||
    head() !== sha ||
    process.env.GITHUB_RUN_ATTEMPT !== '1'
  )
    throw Error()
  for (const [nome, [serviceId, anterior]] of Object.entries(alvos)) {
    const { serviceInstance } = await read(
      'query($s:String!,$e:String!){serviceInstance(serviceId:$s,environmentId:$e){activeDeployments{id status meta}}}',
      { s: serviceId, e: environmentId },
    )
    const active = serviceInstance.activeDeployments
    reg('ativos', { nome, n: active.length, atual: active.some((x) => x.meta?.commitHash === sha) })
    if (
      active.length !== 1 ||
      active[0].status !== 'SUCCESS' ||
      !active[0].meta?.commitHash?.startsWith(anterior)
    )
      continue
    const { deployments } = await read(
      'query($input:DeploymentListInput!){deployments(input:$input,first:1){edges{node{id status}} pageInfo{hasNextPage}}}',
      {
        input: {
          projectId,
          environmentId,
          serviceId,
          status: { notIn: ['SUCCESS', 'FAILED', 'CRASHED', 'REMOVED', 'SKIPPED'] },
        },
      },
    )
    const livre = deployments.edges.length === 0 && deployments.pageInfo.hasNextPage === false
    reg('fila', { nome, livre })
    if (!livre || head() !== sha) continue
    const r = await fetch('https://backboard.railway.com/graphql/v2', {
      method: 'POST',
      redirect: 'error',
      headers: {
        authorization: 'Bearer ' + process.env.RAILWAY_TOKEN,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        query:
          'mutation($s:String!,$e:String!,$c:String){serviceInstanceDeployV2(serviceId:$s,environmentId:$e,commitSha:$c)}',
        variables: { s: serviceId, e: environmentId, c: sha },
      }),
    })
    const data = await r.json()
    const ok = !!data.data?.serviceInstanceDeployV2
    reg('pedido', { nome, ok })
    if (!ok) throw Error()
  }
} catch {
  reg('interrompido', {})
  process.exitCode = 1
}
