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
const proof = JSON.parse(readFileSync('staging-demos.json', 'utf8'))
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
  for (const name of [
    'members',
    'auth',
    'messaging',
    'api-gateway',
    'community',
    'community-kids',
  ]) {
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
    const query =
      "select exists(select 1 from members.journey_history_conversion_runs where state='applied') as converted, exists(select 1 from members.course_equivalences eq join members.courses c on eq.canonical_course_id=c.id where c.slug in ('digitacao-realizador','empreendedorismo-realizador')) as copies, not exists(select 1 from members.activity_guardian_demos) and not exists(select 1 from members.activity_guardian_demo_revisions) and not exists(select 1 from members.activity_demo_private_objects) as empty, exists(select 1 from members.activity_demo_private_operations where kind='emission_cut' and state='confirmed') as ready, exists(select 1 from information_schema.columns where table_schema='members' and table_name='access_work_starts' and column_name='owner') as migrated"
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
      '") process.exit(1);const {createDbConnection}=await import("/app/packages/members/src/infrastructure/persistence/drizzle/db.ts");const conn=createDbConnection(e.DATABASE_URL);try{const [flags]=await conn.sql.unsafe(' +
      JSON.stringify(query) +
      ');console.log("SZFLAGS"+JSON.stringify(flags))}finally{await conn.close()}'
    const flags = JSON.parse(ssh('bun', '-e', code).match(/SZFLAGS(\{[^}]+\})/)[1])
    ok(Object.keys(flags).length === 5 && Object.values(flags).every((x) => typeof x === 'boolean'))
    report('prévia', flags)
    if (!flags.ready) {
      ok(flags.migrated && flags.empty)
      etapa = 'inicialização'
      const hash = createHash('sha256').update(JSON.stringify({ proof, flags })).digest('hex')
      report('evidência', { hash })
      const out = ssh(
        'bun',
        '/app/packages/members/scripts/initialize-activity-demo-private.ts',
        '--project=' + project,
        '--environment=staging',
        '--environment-id=' + environment,
        '--members-service=' + m.id,
        '--members-deployment=' + md.id,
        '--members-sha=' + md.sha,
        '--family-service=' + f.id,
        '--family-deployment=' + fd.id,
        '--family-sha=' + fd.sha,
        '--old-demo-writers=verified-stopped',
        '--evidence-sha256=' + hash,
      )
      ok(
        out.includes('"state":"confirmed"') && out.includes('d36c047e-1b55-4e88-b8d3-b77e44d8a777'),
      )
    }
    report('demonstrações', { confirmado: true })
  } finally {
    key.dispose()
  }
} catch {
  report('interrupção', { etapa })
  process.exitCode = 1
}
