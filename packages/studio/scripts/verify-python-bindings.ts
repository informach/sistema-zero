import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { StudioPythonStructureFactsSchema } from '@sistemazero/core/studio/python-structure'
import { readPythonAnalysisResult } from '../src/python/language/readResult'

const source = process.argv[2]
if (!source) throw new Error('Usage: verify-python-bindings.ts <native fixture report>')
const results: unknown = JSON.parse(await readFile(source, 'utf8'))
assert(
  Array.isArray(results) && results.length >= 10,
  'Native fixtures must run before the detached reader.',
)
for (const result of results) {
  const read = readPythonAnalysisResult(JSON.stringify(result), 0)
  assert(
    read.ok && 'compiledBytes' in read && read.structure,
    'Native byte compilation and structure required.',
  )
  const facts = StudioPythonStructureFactsSchema.parse(read.structure)
  assert.equal(facts.version, 2)
  assert.equal(facts.bindings.version, 2)
  assert(facts.bindings.scopes.length > 0)
}
console.log(JSON.stringify({ verified: true, nativeReports: results.length, format: 2 }))
