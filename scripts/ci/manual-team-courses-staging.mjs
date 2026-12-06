import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { railwayReadQuery } from './railway-read-query.mjs'

// Staging-only operation explicitly requested by Helena. No config or production mutation.
const project = '415d5a1c-5f75-432c-8445-b395d0977ce3'
const environment = 'f634cff6-aafb-4804-8b69-172fad4e946e'
const source = process.env.RELEASE_SOURCE
const qualification = process.env.QUALIFICATION_RUN
const baseline = '5740fa1a348b0b2ec794554083221f383ce13ca3'
const services = [
  { name: 'auth', id: '8c57d71d-3a8e-48f1-9627-63f1528b9a48', previous: '1836c43a-a857-4f50-acc0-39ffc09313a4' },
  { name: 'members', id: 'aa282801-ffba-477c-af6d-394b2f4f9af9', previous: 'bd852c3f-4e89-4c49-b43d-23cd9bef5a57' },
]
const gateway = { id: '2b7748bc-d3e3-4aff-bd94-3f514b53c44f', deployment: '93418888-97f3-4c47-a94c-7a4792b3520f' }
const deadline = performance.now() + 35 * 60_000
const token = process.env.RAILWAY_TOKEN
const receipt = { kind: 'manual-team-courses-staging', project, environment, source,
  qualification, fullCi: false, state: 'PREPARING', deployments: [] }
const file = join(process.env.RUNNER_TEMP ?? '.', 'manual-team-courses-staging.json')
const save = () => writeFileSync(file, `${JSON.stringify(receipt, null, 2)}\n`)
const read = (query, variables) => railwayReadQuery(query, variables, { token, deadline })
async function deployment(id) {
  return (await read('query($id:String!){deployment(id:$id){id projectId environmentId serviceId status meta}}', { id })).deployment
}
async function active(serviceId) {
  const data = await read('query($s:String!,$e:String!){serviceInstance(serviceId:$s,environmentId:$e){activeDeployments{id status meta}}}', { s: serviceId, e: environment })
  if (!Array.isArray(data.serviceInstance?.activeDeployments)) throw Error('Inventário remoto indisponível')
  return data.serviceInstance.activeDeployments
}
async function noPending(serviceId) {
  const data = await read('query($input:DeploymentListInput!){deployments(input:$input,first:1){edges{node{id status}} pageInfo{hasNextPage}}}',
    { input: { projectId: project, environmentId: environment, serviceId,
      status: { notIn: ['SUCCESS','FAILED','CRASHED','REMOVED','SKIPPED'] } } })
  if (!Array.isArray(data.deployments?.edges) || data.deployments.edges.length || data.deployments.pageInfo?.hasNextPage !== false)
    throw Error('Outra publicação em andamento; conferir antes de mutar')
}
async function stable(serviceId, expectedId, expectedSource) {
  const toggle = await read('query($p:String!,$e:String!,$s:String!){serviceInstanceAutoDeployStatus(projectId:$p,environmentId:$e,serviceId:$s){enabled}}',
    { p: project, e: environment, s: serviceId })
  if (toggle.serviceInstanceAutoDeployStatus?.enabled !== false) throw Error('Autodeploy nativo ativo ou desconhecido')
  await noPending(serviceId)
  const rows = await active(serviceId)
  if (rows.length !== 1 || rows[0].id !== expectedId || rows[0].status !== 'SUCCESS' || rows[0].meta?.commitHash !== expectedSource)
    throw Error('Baseline mudou; nova candidata precisa incluir a publicação atual')
}
async function mutate(serviceId) {
  // Exactly once. Lost ACK remains UNKNOWN in the durable receipt; never blind retry.
  const response = await fetch('https://backboard.railway.com/graphql/v2', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15_000),
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ query: 'mutation($s:String!,$e:String!,$c:String){serviceInstanceDeployV2(serviceId:$s,environmentId:$e,commitSha:$c)}',
      variables: { s: serviceId, e: environment, c: source } }),
  })
  if (!response.ok) throw Error('Publicação sem ACK HTTP')
  const result = await response.json()
  const id = result.data?.serviceInstanceDeployV2
  if (result.errors || typeof id !== 'string' || !/^[a-f0-9-]{36}$/.test(id)) throw Error('ACK de implantação inválido')
  return id
}
async function wait(entry) {
  while (performance.now() < deadline) {
    const item = await deployment(entry.id)
    if (!item || item.projectId !== project || item.environmentId !== environment || item.serviceId !== entry.service ||
      (item.meta?.commitHash != null && item.meta.commitHash !== source) || (item.status === 'SUCCESS' && item.meta?.commitHash !== source))
      throw Error('Identidade da publicação divergiu')
    if (['FAILED','CRASHED','REMOVED','SKIPPED'].includes(item.status)) throw Error('Publicação não terminou com sucesso')
    entry.status = item.status
    entry.previousStatus = (await deployment(entry.previous))?.status ?? 'UNKNOWN'
    save()
    if (entry.status === 'SUCCESS' && entry.previousStatus === 'REMOVED') {
      await stable(entry.service, entry.id, source)
      return
    }
    await new Promise(resolve => setTimeout(resolve, 15_000))
  }
  throw Error('Prazo esgotado; conferir recibo antes de retomar')
}
try {
  if (!token || !process.env.GH_TOKEN || !process.env.RUNNER_TEMP) throw Error('Contexto privado do runner ausente')
  if (!/^[a-f0-9]{40}$/.test(source ?? '') || !/^[1-9][0-9]{1,15}$/.test(qualification ?? ''))
    throw Error('Fonte ou qualificação explícita inválida')
  const response = await fetch(`https://api.github.com/repos/informach/sistema-zero/actions/runs/${qualification}`, {
    headers: { authorization: `Bearer ${process.env.GH_TOKEN}`, accept: 'application/vnd.github+json' },
    redirect: 'error', signal: AbortSignal.timeout(15_000),
  })
  if (!response.ok) throw Error('Qualificação não conferida')
  const run = await response.json()
  if (run.head_sha !== source || run.status !== 'completed' || run.conclusion !== 'success' ||
    run.path !== '.github/workflows/staging-team-courses.yml' || run.head_branch !== 'fix/staging-team-courses-20261206')
    throw Error('Fonte exata ainda não qualificada')
  await stable(gateway.id, gateway.deployment, baseline)
  for (const service of services) await stable(service.id, service.previous, baseline)
  receipt.state = 'BASELINE_VERIFIED'
  save()
  // Auth emits the extra proof ONLY to opted-in requests. Existing clients remain unchanged.
  // Members opts in only after this producer has succeeded, then uses native current authority.
  for (const service of services) {
    await stable(gateway.id, gateway.deployment, baseline)
    for (const prior of receipt.deployments) await stable(prior.service, prior.id, source)
    await stable(service.id, service.previous, baseline)
    const entry = { name: service.name, service: service.id, previous: service.previous, outcome: 'UNKNOWN' }
    receipt.deployments.push(entry)
    receipt.state = 'MUTATION_SENT'
    save()
    entry.id = await mutate(service.id)
    entry.outcome = 'ACKNOWLEDGED'
    save()
    console.log(JSON.stringify({ name: entry.name, id: entry.id, source }))
    await wait(entry)
  }
  for (const entry of receipt.deployments) await stable(entry.service, entry.id, source)
  receipt.state = 'STAGING_MANUAL_RELEASE_VERIFIED'
  save()
  console.log(JSON.stringify({ state: receipt.state, source, fullCi: false }))
} catch (error) {
  receipt.failed = true
  save()
  console.error(error instanceof Error ? error.message : 'Publicação não confirmada')
  process.exitCode = 1
}
