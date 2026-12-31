import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { prepareSsh } from './scripts/ci/kids-journey-rollout.mjs'
import { railwayReadQuery } from './scripts/ci/railway-read-query.mjs'
const ok = (x) => {
  if (!x) throw Error()
}
const report = (evento, dados) =>
  console.log('[aceite] ' + JSON.stringify({ t: new Date().toISOString(), evento, ...dados }))
const proof = JSON.parse(readFileSync('staging-jornada.json', 'utf8'))
const { project, environment, services } = proof
let etapa = 'contexto'
try {
  ok(
    process.env.GITHUB_REPOSITORY === 'informach/sistema-zero' &&
      process.env.GITHUB_REF === 'refs/heads/validacao/digitacao-oficina-0b73d27',
  )
  ok(
    project === '415d5a1c-5f75-432c-8445-b395d0977ce3' &&
      environment === 'f634cff6-aafb-4804-8b69-172fad4e946e',
  )
  ok(Math.abs(Date.now() - Date.parse(proof.time)) < 3600_000)
  const deadline = performance.now() + 240_000
  for (const name of ['members', 'community']) {
    etapa = 'verificar ' + name
    const s = services[name],
      d = s.deployments[0]
    ok(s.deployments.length === 1 && d.status === 'SUCCESS' && /^[0-9a-f]{40}$/.test(d.sha))
    const r = await railwayReadQuery(
      'query($s:String!,$e:String!){serviceInstance(serviceId:$s,environmentId:$e){activeDeployments{id status meta}}}',
      { s: s.id, e: environment },
      { token: process.env.RAILWAY_TOKEN, deadline },
    )
    const a = r.serviceInstance.activeDeployments
    ok(
      a.length === 1 &&
        a[0].id === d.id &&
        a[0].status === 'SUCCESS' &&
        a[0].meta.commitHash === d.sha,
    )
    report('versão', { name, sha: d.sha.slice(0, 10) })
  }
  const m = services.members,
    f = services.community,
    md = m.deployments[0],
    fd = f.deployments[0]
  etapa = 'sessão do operador'
  const key = prepareSsh(process.env)
  try {
    const env = { ...process.env, RAILWAY_API_TOKEN: process.env.RAILWAY_TOKEN }
    for (const k of ['RAILWAY_TOKEN', 'RAILWAY_SSH_PRIVATE_KEY', 'RAILWAY_SSH_KNOWN_HOSTS'])
      delete env[k]
    function ssh(...args) {
      return execFileSync(
        'railway',
        ['ssh', '-p', project, '-e', environment, '-s', m.id, '-i', key.identity, '--', ...args],
        { env, encoding: 'utf8', timeout: 90000, stdio: ['ignore', 'pipe', 'pipe'] },
      )
    }
    etapa = 'estado de staging'
    const code =
      'const e=process.env;if(e.RAILWAY_ENVIRONMENT_NAME!=="staging"||e.RAILWAY_PROJECT_ID!=="' +
      project +
      '"||e.RAILWAY_ENVIRONMENT_ID!=="' +
      environment +
      '"||e.RAILWAY_SERVICE_ID!=="' +
      m.id +
      '"||e.RAILWAY_DEPLOYMENT_ID!=="' +
      md.id +
      '"||e.RAILWAY_GIT_COMMIT_SHA!=="' +
      md.sha +
      '") process.exit(1);' +
      readFileSync('jornada-remota.mjs', 'utf8')
    const out = ssh('bun', '-e', code)
    for (const line of out.split(/\r?\n/)) {
      const m = line.match(/SZJOURNEY(\{.*\})/)
      if (m) {
        const { fase, ...data } = JSON.parse(m[1])
        report(fase, data)
      }
    }
    ok(out.includes('SZJOURNEY_OK'))
  } finally {
    key.dispose()
  }
} catch {
  report('interrupção', { etapa })
  process.exitCode = 1
}
