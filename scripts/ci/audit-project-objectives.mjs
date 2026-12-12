import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, relative, resolve } from 'node:path'

// Diagnostic inventory, never a publication command. No game/learner code is executed.
const root = resolve(process.argv[2] ?? '.')
const output = resolve(process.argv[3] ?? 'output/objectives-audit.json')
const rows = [],
  sources = [],
  generators = [],
  failures = []
const objectiveKeys = new Set(['projectChecks', 'objetivos', 'studioObjectives'])
const projectKeys = new Set([
  'initialProject',
  'solutionProject',
  'finalProject',
  'projetoInicial',
  'projetoSolucao',
  'projetoFinal',
  'projectExamples',
  'assets',
  'tree',
  'files',
  'ir',
  'blocksState',
])
const namedRules = new Set([
  'declaresVariable',
  'definesFunction',
  'callsFunction',
  'functionReturns',
])
const record = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const sha = (text) => createHash('sha256').update(text).digest('hex')

function inspectRule(rule, path = 'rule', findings = [], depth = 0) {
  if (depth > 32) throw Error('Regra excede profundidade de inventário')
  if (!record(rule)) return findings
  if (namedRules.has(rule.type) && typeof rule.name === 'string')
    findings.push({
      kind: rule.module ? 'explicit-module-api' : 'identifier',
      path: `${path}.name`,
      value: rule.name,
    })
  if (rule.type === 'usesBlock') findings.push({ kind: 'block-pattern', path })
  for (const [key, value] of Object.entries(rule)) {
    const at = `${path}.${key}`
    if (
      typeof value === 'string' &&
      ['actor', 'item', 'destination', 'actorPath', 'targetPath', 'groupPath', 'path'].includes(key)
    )
      findings.push({
        kind: rule.kind === 'moduleValue' ? 'explicit-module-api' : 'symbol-or-role',
        path: at,
        value,
      })
    if (key === 'avoidPaths' && Array.isArray(value))
      value.forEach((expected, index) => {
        findings.push({ kind: 'symbol-or-role', path: `${at}[${index}]`, value: expected })
      })
    const field = (name, expected, location) =>
      findings.push({
        kind: 'field-contract-to-review',
        blockType: rule.blockType,
        field: name,
        path: location,
        value: expected,
      })
    if ((key === 'fields' || key === 'fieldOptions') && record(value))
      for (const [name, expected] of Object.entries(value)) field(name, expected, `${at}.${name}`)
    if (key === 'fieldAlternatives' && Array.isArray(value))
      value.forEach((alternative, index) => {
        if (record(alternative))
          for (const [name, expected] of Object.entries(alternative))
            field(name, expected, `${at}[${index}].${name}`)
      })
    if (Array.isArray(value))
      value.forEach((v, i) => {
        inspectRule(v, `${at}[${i}]`, findings, depth + 1)
      })
    else if (record(value)) inspectRule(value, at, findings, depth + 1)
  }
  return findings
}

function inspectDocument(value, source, location = '$', depth = 0, into = rows) {
  if (depth > 96) throw Error('Documento excede profundidade de inventário')
  if (Array.isArray(value)) {
    value.forEach((entry, i) => {
      inspectDocument(entry, source, `${location}[${i}]`, depth + 1, into)
    })
    return
  }
  if (!record(value)) return
  for (const key of objectiveKeys)
    if (Array.isArray(value[key]))
      value[key].forEach((check, i) => {
        if (!record(check) || !record(check.rule)) throw Error('Objetivo sem regra estruturada')
        into.push({
          source,
          location: `${location}.${key}[${i}]`,
          id: check.id,
          label: check.label,
          language: check.programmingLanguage ?? 'javascript',
          rule: check.rule.type,
          criterion: check.rule,
          optional: check.optional === true,
          findings: inspectRule(check.rule),
        })
      })
  for (const [key, entry] of Object.entries(value)) {
    // Project assets/IR contain their own rule-like nodes, never lesson objectives.
    if (objectiveKeys.has(key) || projectKeys.has(key)) continue
    if (entry !== null && typeof entry === 'object')
      inspectDocument(entry, source, `${location}.${key}`, depth + 1, into)
  }
}

async function walk(dir, manifestRoot = false) {
  let entries
  try {
    entries = await readdir(dir, { withFileTypes: true })
  } catch (error) {
    if (error.code === 'ENOENT') return
    throw error
  }
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) await walk(path, manifestRoot)
    else if (entry.isFile() && manifestRoot && entry.name.endsWith('.manifesto.json')) {
      const source = relative(root, path).replaceAll('\\', '/')
      try {
        const bytes = await readFile(path)
        if (bytes.length > 64_000_000) throw Error('Manifesto excede limite de leitura completa')
        const document = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''))
        const found = []
        inspectDocument(document, source, '$', 0, found)
        rows.push(...found)
        sources.push({
          source,
          sha256: sha(bytes),
          objectives: found.length,
          title: document.title ?? document.lesson?.title ?? null,
        })
      } catch (error) {
        failures.push({ source, error: error.message })
      }
    } else if (
      entry.isFile() &&
      /\.[mc]?tsx?$/.test(entry.name) &&
      !/\.test\.[mc]?tsx?$/.test(entry.name)
    ) {
      const bytes = await readFile(path),
        text = bytes.toString('utf8')
      if (
        /projectChecks|studioObjectives|Section(?:JavaScript|Python)?ProjectCheck|conteudo\.objetivos/.test(
          text,
        )
      )
        generators.push({
          source: relative(root, path).replaceAll('\\', '/'),
          sha256: sha(bytes),
          state: 'requires-generator-test-and-manifest-reconciliation',
        })
    }
  }
}
await walk(join(root, 'docs/aulas-interativas'), true)
await walk(join(root, 'docs/desafios-do-jogo'), true)
await walk(join(root, 'docs/aulas-interativas-tecnico/qa'))
if (!sources.length)
  failures.push({
    source: 'docs/aulas-interativas',
    error: 'Nenhum manifesto encontrado; inventário vazio não é cobertura',
  })
const counts = {}
for (const row of rows)
  counts[`${row.language}:${row.rule}`] = (counts[`${row.language}:${row.rule}`] ?? 0) + 1
const report = {
  version: 3,
  scope: 'repository-lesson-mission-library-manifests-all-statuses',
  caveats: [
    'Status publicado exige confronto com catálogo real.',
    'Geradores TypeScript são indexados por hash e exigem reconciliação com os manifestos; não são executados nem contados como resolvidos.',
    'Propostas sem manifesto e variantes de biblioteca persistidas exigem confronto com catálogo; não são contadas como resolvidas.',
    'Finding é demanda de revisão, nunca remoção automática do critério.',
  ],
  sources,
  generators,
  counts,
  objectives: rows,
  failures,
}
await mkdir(dirname(output), { recursive: true })
await writeFile(output, `${JSON.stringify(report, null, 2)}\n`)
console.log(
  JSON.stringify({ manifests: sources.length, objectives: rows.length, counts, failures, output }),
)
if (failures.length) process.exitCode = 1
