// Plano do CI focado das branches de teste (qa/**): os pacotes mexidos desde a staging e os que
// dependem deles. A bateria completa continua no push da staging (ci.yml), que faz o deploy.
// Uso: node scripts/ci/ci-focado-plano.mjs [base] >> "$GITHUB_OUTPUT"
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'

// Suítes com passo próprio no ci.yml (navegador, workers, CPU): o CI focado não as imita.
const SEPARATE = new Set([
  '@sistemazero/agent-runtime',
  '@sistemazero/marketing-desktop',
  '@sistemazero/molda',
  '@sistemazero/studio',
  '@sistemazero/multiplayer-sim',
  // Serviço de salas: Postgres, Redis e o kernel qualificado (scripts/multiplayer/test-foundation.ts).
  '@sistemazero/multiplayer',
])

export function readWorkspaces(root = '.') {
  return readdirSync(`${root}/packages`, { withFileTypes: true })
    .filter(
      (entry) => entry.isDirectory() && existsSync(`${root}/packages/${entry.name}/package.json`),
    )
    .map((entry) => {
      const manifest = JSON.parse(
        readFileSync(`${root}/packages/${entry.name}/package.json`, 'utf8'),
      )
      const deps = Object.keys({
        ...manifest.dependencies,
        ...manifest.devDependencies,
        ...manifest.peerDependencies,
      })
      return { dir: entry.name, name: manifest.name, scripts: manifest.scripts ?? {}, deps }
    })
}

/** Mexidos mais quem depende deles (transitivo). Nunca infere por nome de arquivo fora de packages/. */
export function planFocused(workspaces, changedFiles) {
  const byDir = new Map(workspaces.map((ws) => [ws.dir, ws]))
  const touched = new Set()
  for (const file of changedFiles) {
    const match = /^packages\/([^/]+)\//.exec(file)
    if (match && byDir.has(match[1])) touched.add(byDir.get(match[1]).name)
  }
  const selected = new Set(touched)
  let grew = true
  while (grew) {
    grew = false
    for (const ws of workspaces)
      if (!selected.has(ws.name) && ws.deps.some((dep) => selected.has(dep))) {
        selected.add(ws.name)
        grew = true
      }
  }
  const list = workspaces.filter((ws) => selected.has(ws.name))
  const typecheck = list
    .filter((ws) => ws.scripts.typecheck)
    .map((ws) => ws.name)
    .sort()
  const tests = list
    .filter((ws) => ws.scripts.test && !SEPARATE.has(ws.name))
    .map((ws) => ws.name)
    .sort()
  const skippedSeparate = list
    .filter((ws) => SEPARATE.has(ws.name))
    .map((ws) => ws.name)
    .sort()
  const membersDb = selected.has('@sistemazero/members')
  return { touched: [...touched].sort(), typecheck, tests, skippedSeparate, membersDb }
}

if (
  import.meta.url === `file://${process.argv[1]}` ||
  process.argv[1]?.endsWith('ci-focado-plano.mjs')
) {
  const base = process.argv[2] ?? 'origin/staging'
  const mergeBase = execFileSync('git', ['merge-base', base, 'HEAD'], { encoding: 'utf8' }).trim()
  const changed = execFileSync('git', ['diff', '--name-only', mergeBase, 'HEAD'], {
    encoding: 'utf8',
  })
    .split('\n')
    .filter(Boolean)
  const plan = planFocused(readWorkspaces(), changed)
  console.error(`Mexidos: ${plan.touched.join(', ') || 'nenhum pacote'}`)
  console.error(`Tipos (${plan.typecheck.length}): ${plan.typecheck.join(', ')}`)
  console.error(`Testes (${plan.tests.length}): ${plan.tests.join(', ')}`)
  if (plan.skippedSeparate.length)
    console.error(`Suítes com passo próprio, só no CI completo: ${plan.skippedSeparate.join(', ')}`)
  console.log(`typecheck=${JSON.stringify(plan.typecheck)}`)
  console.log(`tests=${JSON.stringify(plan.tests)}`)
  console.log(`members_db=${plan.membersDb}`)
  console.log(`separate=${JSON.stringify(plan.skippedSeparate)}`)
}
