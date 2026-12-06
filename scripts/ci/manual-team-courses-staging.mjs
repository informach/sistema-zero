import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { railwayReadQuery } from './railway-read-query.mjs'

// Staging-only operation explicitly requested by Helena. No config or production mutation.
const project = '415d5a1c-5f75-432c-8445-b395d0977ce3'
const environment = 'f634cff6-aafb-4804-8b69-172fad4e946e'
const source = process.env.RELEASE_SOURCE
const qualification = process.env.QUALIFICATION_RUN
const baseline = 'febb49de057019dc75f59676e61cb24b25cd0e73'
const services = [
  { name: 'members', id: 'aa282801-ffba-477c-af6d-394b2f4f9af9', previous: '0fcf533c-7839-4a32-af25-9065fdc1dcc1' },
]
const dependencies = [
  { id: '2b7748bc-d3e3-4aff-bd94-3f514b53c44f', deployment: '93418888-97f3-4c47-a94c-7a4792b3520f', source: '5740fa1a348b0b2ec794554083221f383ce13ca3' },
  { id: '8c57d71d-3a8e-48f1-9627-63f1528b9a48', deployment: '8e7f7456-550d-4bcc-b31c-027b9dfedbbc', source: baseline },
]
const deadline = performance.now() + 35 * 60_000
const token = process.env.RAILWAY_TOKEN
const receipt = { kind: 'manual-team-courses-staging', project, environment, source,
  qualification, dependencies, fullCi: false, state: 'PREPARING', deployments: [] }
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
  const jobsResponse = await fetch(`https://api.github.com/repos/informach/sistema-zero/actions/runs/${qualification}/jobs?per_page=100`, {
    headers: { authorization: `Bearer ${process.env.GH_TOKEN}`, accept: 'application/vnd.github+json' },
    redirect: 'error', signal: AbortSignal.timeout(15_000),
  })
  if (!jobsResponse.ok) throw Error('Jobs de qualificação indisponíveis')
  const jobs = (await jobsResponse.json()).jobs
  if (!Array.isArray(jobs) || !['verify', 'types (auth)', 'types (members)'].every(name =>
    jobs.some(job => job.name === name && job.status === 'completed' && job.conclusion === 'success')))
    throw Error('A qualificação exige testes e tipos de ambos os serviços, sem jobs omitidos')
  for (const dependency of dependencies) await stable(dependency.id, dependency.deployment, dependency.source)
  for (const service of services) await stable(service.id, service.previous, baseline)
  receipt.state = 'BASELINE_VERIFIED'
  save()
  // Auth's opt-in producer already succeeded in the previous wave. This wave changes
  // only the Members route dispatch and commercial-source projection, retaining that producer.
  for (const service of services) {
    for (const dependency of dependencies) await stable(dependency.id, dependency.deployment, dependency.source)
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
