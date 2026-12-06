import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { dirname, join, relative, resolve } from 'node:path'

// Diagnostic inventory, never a publication command. No game/learner code is executed.
const root = resolve(process.argv[2] ?? '.')
const output = resolve(process.argv[3] ?? 'output/objectives-audit.json')
const rows = [], sources = [], failures = []
const namedRules = new Set(['declaresVariable', 'definesFunction', 'callsFunction', 'functionReturns'])
const record = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const sha = (text) => createHash('sha256').update(text).digest('hex')

function inspectRule(rule, path = 'rule', findings = [], depth = 0) {
  if (!record(rule) || depth > 32) return findings
  if (namedRules.has(rule.type) && typeof rule.name === 'string')
    findings.push({ kind: 'identifier', path: `${path}.name`, value: rule.name })
  if (rule.type === 'usesBlock') findings.push({ kind: 'block-pattern', path })
  for (const [key, value] of Object.entries(rule)) {
    const at = `${path}.${key}`
    if (typeof value === 'string' &&
      (['actor', 'item', 'destination', 'actorPath', 'targetPath', 'path'].includes(key)))
      findings.push({ kind: 'symbol-or-role', path: at, value })
    if (key === 'fields' && record(value))
      for (const [field, expected] of Object.entries(value))
        findings.push({ kind: 'field-contract-to-review', path: `${at}.${field}`, value: expected })
    if (Array.isArray(value)) value.forEach((v, i) => inspectRule(v, `${at}[${i}]`, findings, depth + 1))
    else if (record(value)) inspectRule(value, at, findings, depth + 1)
  }
  return findings
}

function inspectDocument(value, source, location = '$', depth = 0) {
  if (depth > 96) throw Error('Documento excede profundidade de inventário')
  if (Array.isArray(value)) {
    value.forEach((entry, i) => inspectDocument(entry, source, `${location}[${i}]`, depth + 1))
    return
  }
  if (!record(value)) return
  if (Array.isArray(value.projectChecks))
    value.projectChecks.forEach((check, i) => {
      if (!record(check) || !record(check.rule)) throw Error('Objetivo sem regra estruturada')
      rows.push({ source, location: `${location}.projectChecks[${i}]`, id: check.id,
        label: check.label, language: check.programmingLanguage ?? 'javascript',
        rule: check.rule.type, optional: check.optional === true, findings: inspectRule(check.rule) })
    })
  for (const [key, entry] of Object.entries(value)) {
    // Project assets/IR contain their own rule-like nodes, never lesson objectives.
    if (['projectChecks', 'initialProject', 'solutionProject', 'finalProject', 'assets', 'tree', 'files'].includes(key)) continue
    if (entry !== null && typeof entry === 'object') inspectDocument(entry, source, `${location}.${key}`, depth + 1)
  }
}

async function walk(dir) {
  let entries
  try { entries = await readdir(dir, { withFileTypes: true }) }
  catch (error) { if (error.code === 'ENOENT') return; throw error }
  for (const entry of entries.sort((a,b) => a.name.localeCompare(b.name))) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) await walk(path)
    else if (entry.isFile() && entry.name.endsWith('.manifesto.json')) {
      const source = relative(root, path).replaceAll('\\', '/')
      try {
        const bytes = await readFile(path)
        if (bytes.length > 64_000_000) throw Error('Manifesto excede limite de leitura completa')
        const document = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''))
        const before = rows.length
        inspectDocument(document, source)
        sources.push({ source, sha256: sha(bytes), objectives: rows.length - before,
          title: document.title ?? document.lesson?.title ?? null })
      } catch (error) { failures.push({ source, error: error.message }) }
    }
  }
}
await walk(join(root, 'docs/aulas-interativas'))
if (!sources.length) failures.push({ source: 'docs/aulas-interativas', error: 'Nenhum manifesto encontrado; inventário vazio não é cobertura' })
const counts = {}
for (const row of rows) counts[`${row.language}:${row.rule}`] = (counts[`${row.language}:${row.rule}`] ?? 0) + 1
const report = { version: 1, scope: 'repository-manifests-all-statuses',
  caveats: ['Status publicado exige confronto com catálogo real.',
    'Geradores TypeScript, missões e propostas sem manifesto exigem cobertura própria; não estão contados como resolvidos.',
    'Finding é demanda de revisão, nunca remoção automática do critério.'],
  sources, counts, objectives: rows, failures }
await mkdir(dirname(output), { recursive: true })
await writeFile(output, `${JSON.stringify(report, null, 2)}\n`)
console.log(JSON.stringify({ manifests: sources.length, objectives: rows.length, counts, failures, output }))
if (failures.length) process.exitCode = 1
