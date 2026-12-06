import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { railwayReadQuery } from './railway-read-query.mjs'

// Operação excepcional de staging autorizada pela Helena. Não possui destino de produção.
const project = '415d5a1c-5f75-432c-8445-b395d0977ce3'
const environment = 'f634cff6-aafb-4804-8b69-172fad4e946e'
const source = '304507dd7da9191018396e3e94e0eb07200b3e3d'
const qualification = 47649661304
const baseline = '61c448e45d8eaed45b75999d35e0cade13493e77'
const services = [
  { name: 'members', id: 'aa282801-ffba-477c-af6d-394b2f4f9af9', previous: '2bb98309-0cd0-4156-85f5-fb37da6d5607' },
  { name: 'community-kids', id: 'fc8a1b29-ac14-4dc9-a7b3-03d497b8bf4f', previous: '6b91031b-8d2d-4f96-885b-f5a3c8cbe41e' },
]
const dependencies = ['8c57d71d-3a8e-48f1-9627-63f1528b9a48', '2b7748bc-d3e3-4aff-bd94-3f514b53c44f']
const receipt = { kind: 'manual-jornada-staging', project, environment, source, qualification,
  fullCi: false, state: 'PREPARING', deployments: [], dependencies: [] }
const file = join(process.env.RUNNER_TEMP ?? '.', 'manual-jornada-staging.json')
const save = () => writeFileSync(file, `${JSON.stringify(receipt, null, 2)}\n`)
const token = process.env.RAILWAY_TOKEN
const deadline = performance.now() + 35 * 60_000
const read = (query, variables) => railwayReadQuery(query, variables, { token, deadline })
async function deployment(id) {
  return (await read('query($id:String!){deployment(id:$id){id projectId environmentId serviceId status meta}}', { id })).deployment
}
async function active(service) {
  const result = await read('query($s:String!,$e:String!){serviceInstance(serviceId:$s,environmentId:$e){activeDeployments{id status meta}}}', { s: service, e: environment })
  const rows = result.serviceInstance?.activeDeployments
  if (!Array.isArray(rows)) throw Error('Inventário de staging inválido')
  return rows
}
async function noPending(service) {
  const result = await read('query($input:DeploymentListInput!){deployments(input:$input,first:1){edges{node{id status}} pageInfo{hasNextPage}}}',
    { input: { projectId: project, environmentId: environment, serviceId: service,
      status: { notIn: ['SUCCESS', 'FAILED', 'CRASHED', 'REMOVED', 'SKIPPED'] } } })
  if (!Array.isArray(result.deployments?.edges) || result.deployments.edges.length || result.deployments.pageInfo?.hasNextPage !== false)
    throw Error('Outra implantação está em andamento; nenhuma nova mutação é permitida')
}
async function stable(service, expectedId) {
  const toggle = await read(
    'query($p:String!,$e:String!,$s:String!){serviceInstanceAutoDeployStatus(projectId:$p,environmentId:$e,serviceId:$s){enabled}}',
    { p: project, e: environment, s: service },
  )
  if (toggle.serviceInstanceAutoDeployStatus?.enabled !== false)
    throw Error('Autodeploy ativo ou desconhecido na staging')
  await noPending(service)
  const rows = await active(service)
  if (rows.length !== 1 || rows[0].status !== 'SUCCESS' || rows[0].meta?.commitHash !== baseline ||
    (expectedId && rows[0].id !== expectedId)) throw Error('A baseline da staging mudou')
  return rows[0].id
}
async function mutate(service) {
  // Sem retry: timeout depois do envio tem resultado desconhecido, preservado no recibo.
  const response = await fetch('https://backboard.railway.com/graphql/v2', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15_000),
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ query: 'mutation($s:String!,$e:String!,$c:String){serviceInstanceDeployV2(serviceId:$s,environmentId:$e,commitSha:$c)}',
      variables: { s: service, e: environment, c: source } }),
  })
  if (!response.ok) throw Error('Publicação não confirmada pela API')
  const result = await response.json()
  const id = result.data?.serviceInstanceDeployV2
  if (result.errors || typeof id !== 'string' || !/^[a-f0-9-]{36}$/.test(id)) throw Error('ACK da publicação indisponível')
  return id
}
try {
  if (!token || !process.env.GH_TOKEN || !process.env.RUNNER_TEMP) throw Error('Contexto privado do runner ausente')
  const response = await fetch(`https://api.github.com/repos/informach/sistema-zero/actions/runs/${qualification}`, {
    headers: { authorization: `Bearer ${process.env.GH_TOKEN}`, accept: 'application/vnd.github+json' },
    redirect: 'error', signal: AbortSignal.timeout(15_000),
  })
  if (!response.ok) throw Error('Qualificação não pôde ser conferida')
  const run = await response.json()
  if (run.head_sha !== source || run.status !== 'completed' || run.conclusion !== 'success')
    throw Error('Fonte exata ainda não qualificada nos testes focais e tipos')
  for (const id of dependencies) receipt.dependencies.push({ service: id, deployment: await stable(id) })
  for (const service of services) await stable(service.id, service.previous)
  receipt.state = 'BASELINE_VERIFIED'
  save()
  for (const service of services) {
    for (const dependency of receipt.dependencies) await stable(dependency.service, dependency.deployment)
    await stable(service.id, service.previous)
    const entry = { name: service.name, service: service.id, previous: service.previous, outcome: 'UNKNOWN' }
    receipt.deployments.push(entry)
    receipt.state = 'DEPLOY_MUTATION_SENT'
    save()
    entry.id = await mutate(service.id)
    entry.outcome = 'ACKNOWLEDGED'
    save()
    console.log(JSON.stringify({ name: entry.name, id: entry.id, source, outcome: entry.outcome }))
  }
  while (performance.now() < deadline) {
    let complete = true
    for (const entry of receipt.deployments) {
      const item = await deployment(entry.id)
      if (!item || item.projectId !== project || item.environmentId !== environment || item.serviceId !== entry.service ||
        (item.meta?.commitHash != null && item.meta.commitHash !== source) ||
        (item.status === 'SUCCESS' && item.meta?.commitHash !== source)) throw Error('Identidade do artefato implantado divergente')
      if (['FAILED', 'CRASHED', 'REMOVED', 'SKIPPED'].includes(item.status)) throw Error('A implantação não concluiu com sucesso')
      const previous = await deployment(entry.previous)
      entry.status = item.status
      entry.previousStatus = previous?.status ?? 'UNKNOWN'
      if (item.status !== 'SUCCESS' || previous?.status !== 'REMOVED') complete = false
    }
    save()
    if (complete) {
      for (const entry of receipt.deployments) {
        await noPending(entry.service)
        const rows = await active(entry.service)
        if (rows.length !== 1 || rows[0].id !== entry.id || rows[0].status !== 'SUCCESS')
          throw Error('Outra frente alterou a implantação durante a conferência')
      }
      receipt.state = 'STAGING_MANUAL_RELEASE_VERIFIED'
      save()
      console.log(JSON.stringify({ state: receipt.state, source, fullCi: false }))
      break
    }
    await new Promise((resolve) => setTimeout(resolve, 15_000))
  }
  if (receipt.state !== 'STAGING_MANUAL_RELEASE_VERIFIED') throw Error('Prazo do rollout excedido; conferir recibo antes de retomar')
} catch (error) {
  receipt.failed = true
  save()
  console.error(error instanceof Error ? error.message : 'Publicação não confirmada')
  process.exitCode = 1
}
