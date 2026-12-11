import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { prepareSsh } from '../ci/kids-journey-rollout.mjs'

const remote = "import postgres from 'postgres';\nconst expected={environment:'f634cff6-aafb-4804-8b69-172fad4e946e',service:'00b27b18-0587-460b-ba90-b6b24c423e45',deployment:'018b4dc4-d1b4-419b-9fd2-8355f9729296',sha:'a61e0cc88e202713382f2b419b3cd511c374cf3a'};\nif(process.env.RAILWAY_ENVIRONMENT_ID!==expected.environment||process.env.RAILWAY_SERVICE_ID!==expected.service||process.env.RAILWAY_DEPLOYMENT_ID!==expected.deployment||process.env.RAILWAY_GIT_COMMIT_SHA!==expected.sha)throw new Error('TARGET_CONTEXT_MISMATCH');\nconst sql=postgres(process.env.DATABASE_URL,{max:1,onnotice:()=>{}});\ntry{\nconst rows=await sql.begin('read only',async tx=>{await tx`SET LOCAL statement_timeout='5s'`;return tx`SELECT id,slug,audience,access_config AS \"accessConfig\" FROM hub.spaces WHERE audience='kids' AND institution_id IS NULL ORDER BY slug LIMIT 101`});\nif(rows.length>100)throw new Error('INVENTORY_TOO_LARGE');\nconst canonical=rows.map(s=>({id:s.id,slug:s.slug,audience:s.audience,accessConfig:s.accessConfig})).sort((a,b)=>a.slug.localeCompare(b.slug));\nconst stable=v=>Array.isArray(v)?v.map(stable):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;\nconst bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(stable(canonical))));\nconsole.log(JSON.stringify({status:200,total:rows.length,slugs:canonical.map(s=>s.slug),hasAccessConfig:rows.every(s=>s.accessConfig!==undefined),hashProtocol:'sha256-recursive-sorted-object-keys-v2',commercialIdentityHash:Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('')}));\n}finally{await sql.end({timeout:5})}"
const identity = prepareSsh(process.env)
const cliEnv = { ...process.env, RAILWAY_API_TOKEN: process.env.RAILWAY_TOKEN }
for (const key of ['RAILWAY_TOKEN', 'RAILWAY_SSH_PRIVATE_KEY', 'RAILWAY_SSH_KNOWN_HOSTS']) delete cliEnv[key]
try {
  const output = execFileSync('railway', [
    'ssh', '-p', '415d5a1c-5f75-432c-8445-b395d0977ce3',
    '-e', 'f634cff6-aafb-4804-8b69-172fad4e946e',
    '-s', '00b27b18-0587-460b-ba90-b6b24c423e45', '-i', identity.identity,
    '--', 'bun', '--cwd', '/app/packages/hub', '-e', remote,
  ], { env: cliEnv, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 90000, maxBuffer: 262144 })
  const value = JSON.parse(output.trim())
  if (value.status !== 200 || !Number.isInteger(value.total) || !Array.isArray(value.slugs)
    || value.slugs.length !== value.total || value.hasAccessConfig !== true
    || value.hashProtocol !== 'sha256-recursive-sorted-object-keys-v2'
    || !/^[a-f0-9]{64}$/.test(value.commercialIdentityHash)) throw new Error('INVALID_READONLY_RECEIPT')
  const artifact = {
    kind: 'staging-global-kids-space-identity-after',
    capturedAt: new Date().toISOString(),
    commit: 'a61e0cc88e202713382f2b419b3cd511c374cf3a',
    hubDeployment: '018b4dc4-d1b4-419b-9fd2-8355f9729296',
    source: 'Official Railway SSH, Hub, PostgreSQL READ ONLY transaction',
    scope: 'Global Kids spaces only. Same id/slug/audience/accessConfig fields and recursive canonicalization as the authenticated Admin baseline; no user rows, raw IDs or configuration values exported.',
    ...value,
  }
  writeFileSync(join(process.env.RUNNER_TEMP, 'kids-commercial-after.json'), JSON.stringify(artifact, null, 2) + '\n')
  console.log(JSON.stringify({ status: 'readonly-receipt-written', total: value.total, slugs: value.slugs }))
} catch {
  console.error('READONLY_COMMERCIAL_PROBE_FAILED; no raw command, exception, connection string or environment values emitted')
  process.exitCode = 1
} finally { identity.dispose() }
