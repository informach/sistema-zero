import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'

// Advisory Git inventory only. It neither selects a deployable package nor touches a provider.
const sha = /^[a-f0-9]{40}$/
const candidate = process.env.OBJECTIVES_CANDIDATE_SHA
const production = process.env.OBJECTIVES_PRODUCTION_SHA
const first = process.env.OBJECTIVES_FIRST_COMMIT
for (const ref of [candidate, production, first])
  assert(sha.test(ref ?? ''), 'Explicit SHA required')
const git = (args) =>
  execFileSync('git', ['-c', 'core.fsmonitor=false', ...args], {
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
    timeout: 60_000,
  })
const split = (text) => text.split('\0').filter(Boolean)
const files = (ref) => new Set(split(git(['ls-tree', '-r', '--name-only', '-z', ref])))
const changed = (base, head) =>
  new Set(split(git(['diff', '--no-renames', '--name-only', '-z', base, head, '--'])))
git(['merge-base', '--is-ancestor', first, candidate])
const featureBase = git(['rev-parse', `${first}^`]).trim()
const mainFiles = files(production)
const baseFiles = files(featureBase)
const candidateFiles = files(candidate)
const completeChanges = changed(production, candidate)
const beforeFeatureChanges = changed(production, featureBase)
const commits = git([
  'log',
  '--first-parent',
  '--reverse',
  '--format=%H%x09%P%x09%s',
  `${featureBase}..${candidate}`,
])
  .trim()
  .split('\n')
  .filter(Boolean)
  .map((line) => {
    const [id, parents, ...subject] = line.split('\t')
    return { id, parents: parents.split(' '), subject: subject.join('\t') }
  })
assert(commits.length > 0 && commits.length < 1500, 'Bounded feature history required')
const direct = new Map()
const merged = new Set()
for (const commit of commits) {
  const paths = changed(commit.parents[0], commit.id)
  if (commit.parents.length > 1) {
    for (const path of paths) merged.add(path)
  } else {
    for (const path of paths) {
      const history = direct.get(path) ?? []
      history.push({ id: commit.id, subject: commit.subject })
      direct.set(path, history)
    }
  }
}
const featureFiles = [...direct.keys()]
  .filter((path) => completeChanges.has(path))
  .sort()
  .map((path) => ({
    path,
    existsInProduction: mainFiles.has(path),
    existsBeforeFeature: baseFiles.has(path),
    existsInCandidate: candidateFiles.has(path),
    changedBeforeFeature: beforeFeatureChanges.has(path),
    changedByFeatureIntegration: merged.has(path),
    commits: direct.get(path),
  }))
const scopes = {}
for (const path of completeChanges) {
  const scope = path.split('/').slice(0, 2).join('/')
  scopes[scope] = (scopes[scope] ?? 0) + 1
}
const migrations = []
for (const service of ['members', 'auth']) {
  const directory = `packages/${service}/src/infrastructure/persistence/drizzle/migrations`
  const journal = `${directory}/meta/_journal.json`
  assert(mainFiles.has(journal) && candidateFiles.has(journal), `Missing ${service} journal`)
  const old = JSON.parse(git(['show', `${production}:${journal}`])).entries
  const next = JSON.parse(git(['show', `${candidate}:${journal}`])).entries
  assert(Array.isArray(old) && Array.isArray(next))
  const tags = new Set(old.map((entry) => entry.tag))
  migrations.push({
    service,
    productionEntries: old.length,
    candidateEntries: next.length,
    added: next.filter((entry) => !tags.has(entry.tag)),
    removed: old.filter((entry) => !next.some((item) => item.tag === entry.tag)),
    changedExisting: old.filter((entry) => {
      const same = next.find((item) => item.tag === entry.tag)
      return same && JSON.stringify(same) !== JSON.stringify(entry)
    }),
    modifiedMigrationFiles: [...completeChanges].filter((path) => path.startsWith(`${directory}/`)),
  })
}
const report = {
  readOnly: true,
  automaticReleaseSelection: false,
  production,
  candidate,
  firstFeatureCommit: first,
  featureBase,
  sourceOfReport: process.env.GITHUB_SHA,
  completeChangedFiles: completeChanges.size,
  directlyTouchedFeatureFiles: featureFiles.length,
  sharedBeforeFeature: featureFiles.filter((file) => file.changedBeforeFeature).length,
  sharedWithIntegrations: featureFiles.filter((file) => file.changedByFeatureIntegration).length,
  notDirectlyTouchedByFeature: completeChanges.size - featureFiles.length,
  firstParentCommits: commits.length,
  integrationCommits: commits.filter((commit) => commit.parents.length > 1),
  scopes,
  featureFiles,
  migrations,
}
const directory = 'output/objectives-production-inventory'
mkdirSync(directory, { recursive: true })
writeFileSync(`${directory}/inventory.json`, `${JSON.stringify(report, null, 2)}\n`)
const summary = [
  '# Inventário de dependências da promoção dos objetivos',
  '',
  'Somente leitura de Git. Não seleciona arquivos para publicação automaticamente.',
  '',
  `Produção: ${production}; candidata funcional: ${candidate}; base da frente: ${featureBase}.`,
  '',
  `- Delta completo: ${report.completeChangedFiles} arquivos.`,
  `- Arquivos tocados diretamente pela frente: ${report.directlyTouchedFeatureFiles}.`,
  `- Entre eles, já divergentes antes da frente: ${report.sharedBeforeFeature}.`,
  `- Entre eles, alterados também por integrações: ${report.sharedWithIntegrations}.`,
  '',
  'Copiar um arquivo compartilhado inteiro pode incluir alterações anteriores ou de outras frentes.',
  'A ancestralidade da imagem qualificada não equivale à aprovação dessas outras entregas.',
  '',
  '## Migrações do código',
  '',
  ...migrations.map(
    (item) =>
      `- ${item.service}: ${item.productionEntries} → ${item.candidateEntries}; ${item.added.length} novas, ${item.removed.length} ausentes, ${item.changedExisting.length} entradas anteriores modificadas.`,
  ),
  '',
  'O journal do repositório não comprova quais migrações estão aplicadas no banco real.',
  '',
  '## Arquivos compartilhados que exigem revisão',
  '',
  ...featureFiles
    .filter((file) => file.changedBeforeFeature || file.changedByFeatureIntegration)
    .map((file) => `- ${file.path}`),
  '',
]
writeFileSync(`${directory}/summary.md`, summary.join('\n'))
console.log(
  JSON.stringify({
    readOnly: true,
    production,
    candidate,
    completeChangedFiles: report.completeChangedFiles,
    directlyTouchedFeatureFiles: report.directlyTouchedFeatureFiles,
    sharedBeforeFeature: report.sharedBeforeFeature,
    sharedWithIntegrations: report.sharedWithIntegrations,
    migrations: migrations.map(({ service, added, removed, changedExisting }) => ({
      service,
      added: added.length,
      removed: removed.length,
      changedExisting: changedExisting.length,
    })),
  }),
)
